document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const errorMessageDiv = document.getElementById('error-message');

    function showErrorMessage(message) {
        errorMessageDiv.textContent = message;
        errorMessageDiv.style.display = 'block';
    }

    function clearErrorMessage() {
        errorMessageDiv.textContent = '';
        errorMessageDiv.style.display = 'none';
    }

    // Function to check if user is already logged in
    async function checkLoginStatus() {
        try {
            const response = await fetch('http://127.0.0.1:5000/check_session', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include' // Important for sending cookies
            });
            const data = await response.json();
            if (data.logged_in) {
                window.location.href = 'chat.html'; // Redirect to chat page if logged in
            }
        } catch (error) {
            console.error('Error checking login status:', error);
            // Don't show error to user, just proceed to show login/register forms
        }
    }

    // Check login status on page load for both login and register pages
    checkLoginStatus();

    if (registerForm) {
        registerForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            clearErrorMessage();

            const username = registerForm.username.value;
            const email = registerForm.email.value;
            const password = registerForm.password.value;

            try {
                const response = await fetch('http://127.0.0.1:5000/register', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ username, email, password })
                });

                const data = await response.json();

                if (response.ok) {
                    alert('Inscription réussie! Veuillez vous connecter.');
                    window.location.href = 'login.html'; // Redirect to login page
                } else {
                    showErrorMessage(data.error || 'Erreur lors de l\'inscription.');
                }
            } catch (error) {
                console.error('Error during registration:', error);
                showErrorMessage('Une erreur réseau est survenue lors de l\'inscription.');
            }
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            clearErrorMessage();

            const email = loginForm.email.value;
            const password = loginForm.password.value;

            try {
                const response = await fetch('http://127.0.0.1:5000/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ email, password }),
                    credentials: 'include' // Important for receiving and sending cookies
                });

                const data = await response.json();

                if (response.ok) {
                    window.location.href = 'chat.html'; // Redirect to chat page
                } else {
                    showErrorMessage(data.error || 'Erreur lors de la connexion.');
                }
            } catch (error) {
                console.error('Error during login:', error);
                showErrorMessage('Une erreur réseau est survenue lors de la connexion.');
            }
        });
    }
});
