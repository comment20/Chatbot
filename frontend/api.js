
/**
 * api.js
 * 
 * This module handles the communication with the backend chatbot API.
 */

/**
 * Sends a text message to the backend and returns the bot's response.
 * @param {string} message The user's text message.
 * @returns {Promise<string>} The bot's response.
 */
export async function fetchBotResponse(message) {
    try {
        const response = await fetch('http://127.0.0.1:5000/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: message }),
            credentials: 'include' // Send cookies with the request
        });

        if (response.status === 401) {
            // Unauthorized, redirect to login
            window.location.href = 'login.html';
            throw new Error('Unauthorized');
        }

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.response;

    } catch (error) {
        console.error('Error sending message:', error);
        // Re-throw the error to be handled by the caller
        throw new Error("Désolé, une erreur est survenue lors de la communication avec le chatbot.");
    }
}

