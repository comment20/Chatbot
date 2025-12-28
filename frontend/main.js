
import { fetchBotResponse } from './api.js';
import { addMessage, showTypingIndicator, hideTypingIndicator, loadChatHistory } from './ui.js';

document.addEventListener('DOMContentLoaded', async () => {
    const userInput = document.getElementById('user-input');
    const sendButton = document.getElementById('send-button');
    const logoutButton = document.getElementById('logout-button');

    // Check authentication status
    async function checkAuthentication() {
        try {
            const response = await fetch('http://127.0.0.1:5000/check_session', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include'
            });
            const data = await response.json();
            if (!data.logged_in) {
                window.location.href = 'login.html'; // Redirect to login page if not logged in
            }
        } catch (error) {
            console.error('Error checking authentication status:', error);
            window.location.href = 'login.html'; // Redirect on network error or any other issue
        }
    }
    await checkAuthentication(); // Check authentication on page load

    const chatHistory = loadChatHistory();
    if (chatHistory.length === 0) {
        // Initial bot message if no history exists
        const initialBotMessage = "Bonjour ! Je suis MentorIA, votre assistant pour la rédaction de mémoire. Posez-moi vos questions !";
        addMessage(initialBotMessage, 'bot', true);
    } else {
        // Display existing messages
        chatHistory.forEach(msg => {
            addMessage(msg.message, msg.sender, msg.parseMarkdown);
        });
    }

    // Function to send message to the backend
    async function sendMessage() {
        const message = userInput.value.trim();
        if (message === '') return;

        addMessage(message, 'user');
        userInput.value = ''; // Clear input field

        showTypingIndicator(); // Show typing indicator

        try {
            const botResponse = await fetchBotResponse(message);
            addMessage(botResponse, 'bot', true);
        } catch (error) {
            console.error('Error sending message:', error);
            addMessage(error.message, 'bot'); // Display the error message from api.js
        } finally {
            hideTypingIndicator(); // Hide typing indicator
        }
    }

    // Function to handle logout
    async function logout() {
        try {
            const response = await fetch('http://127.0.0.1:5000/logout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include'
            });

            if (response.ok) {
                // Clear local storage as well
                localStorage.removeItem('chatHistory');
                window.location.href = 'login.html'; // Redirect to login page
            } else {
                console.error('Logout failed.');
                alert('Erreur lors de la déconnexion.');
            }
        } catch (error) {
            console.error('Error during logout:', error);
            alert('Une erreur réseau est survenue lors de la déconnexion.');
        }
    }

    // Event listeners
    sendButton.addEventListener('click', sendMessage);
    userInput.addEventListener('keypress', (event) => {
        if (event.key === 'Enter') {
            sendMessage();
        }
    });
    logoutButton.addEventListener('click', logout);
});
