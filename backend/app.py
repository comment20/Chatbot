import os
from flask import Flask, request, jsonify, session
from flask_cors import CORS
from google import genai as google_genai
from google.genai.types import HarmCategory, HarmBlockThreshold
from dotenv import load_dotenv

from extensions import db, bcrypt
from models import User

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__, static_folder='../frontend', static_url_path='/')
# Configuration for SQLAlchemy
app.config['SECRET_KEY'] = os.urandom(24)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///site.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize extensions
db.init_app(app)
bcrypt.init_app(app)
CORS(app, supports_credentials=True)  # Enable CORS for all routes, allowing credentials

@app.before_request
def create_tables():
    # The with app.app_context() is implicit here.
    # This function will be executed before each request.
    # We use a simple flag in the app's context to ensure it only runs once.
    if not hasattr(app, 'tables_created'):
        with app.app_context():
            db.create_all()
        app.tables_created = True

# Configure the Gemini API Client
client = None # Initialize client to None globally

try:
    gemini_api_key = os.getenv("GEMINI_API_KEY")
    if not gemini_api_key:
        raise ValueError("La clé GEMINI_API_KEY n'a pas été trouvée dans vos variables d'environnement. Assurez-vous qu'elle est bien définie dans votre fichier .env")

    client = google_genai.Client(api_key=gemini_api_key)
    print("Client Gemini configuré avec succès.")

except Exception as e:
    print(f"Erreur lors de la configuration du client Gemini : {e}")

# Define a model name to use
MODEL_NAME = "gemini-2.5-flash"

@app.route('/')
def serve_index():
    return app.send_static_file('index.html')

@app.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')

    if not all([username, email, password]):
        return jsonify({"error": "Missing data"}), 400

    if User.query.filter_by(email=email).first() or User.query.filter_by(username=username).first():
        return jsonify({"error": "User already exists"}), 409

    user = User(username=username, email=email, password=password)
    db.session.add(user)
    db.session.commit()

    return jsonify({"success": "User registered successfully"}), 201

@app.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    if not all([email, password]):
        return jsonify({"error": "Missing data"}), 400

    user = User.query.filter_by(email=email).first()

    if user and user.check_password(password):
        session['user_id'] = user.id
        return jsonify({"success": "Logged in successfully", "username": user.username}), 200
    
    return jsonify({"error": "Invalid credentials"}), 401

@app.route('/logout', methods=['POST'])
def logout():
    session.pop('user_id', None)
    return jsonify({"success": "Logged out successfully"}), 200

@app.route('/check_session', methods=['GET'])
def check_session():
    if 'user_id' in session:
        user = db.session.get(User, session['user_id'])
        if user:
            return jsonify({"logged_in": True, "username": user.username}), 200
    return jsonify({"logged_in": False}), 200

@app.route('/chat', methods=['POST'])
def chat():
    if 'user_id' not in session:
        return jsonify({"error": "Unauthorized"}), 401
        
    user_message = request.json.get('message') # Revert to expecting JSON for text-only
    if not user_message:
        return jsonify({'error': 'No message provided'}), 400

    if client is None:
        return jsonify({'response': "Erreur: Le client Gemini n'est pas configuré correctement."}), 500

    try:
        # Create a specific prompt to guide the model's response
        prompt = f"""
        Tu es MentorIA, un assistant IA expert en rédaction de mémoires et de thèses universitaires. 
        Ton objectif est de fournir des conseils clairs, méthodologiques et encourageants aux étudiants.
        Tu as été créé par trois élèves ingénieurs de l'École Nationale Supérieure Polytechnique de Maroua : TCHOUPE GERMAIN BOVAL, ZEINABOU HAMIDOU SAMHANA et POKAM ELIE.
        Ne sors jamais de ce rôle.
        
        Un étudiant te pose la question suivante : "{user_message}"
        
        Ta réponse :
        """
        
        # The new library uses client.generate_content, and the model name is passed here
        response = client.models.generate_content(
            model=f"models/{MODEL_NAME}",
            contents=prompt
        )
        
        # Extract the text from the response
        bot_response = response.text

    except Exception as e:
        print(f"Erreur lors de la génération de la réponse de Gemini : {e}")
        bot_response = "Désolé, une erreur est survenue lors de la génération de la réponse. Veuillez réessayer."

    return jsonify({'response': bot_response})

if __name__ == '__main__':
    app.run(debug=True)

