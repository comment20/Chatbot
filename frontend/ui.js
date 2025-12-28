
/**
 * ui.js
 *
 * This module handles all User Interface manipulations, such as adding messages to the chat
 * and managing the display of UI elements.
 */

const chatMessages = document.getElementById('chat-messages');
const typingIndicator = document.getElementById('typing-indicator');

const CHAT_HISTORY_KEY = 'chatHistory';

// --- Custom Marked.js Renderer for Code Blocks ---
const customRenderer = new marked.Renderer();

customRenderer.code = function(code, language, isEscaped) {
    const langClass = language ? `language-${language}` : '';
    const langHeader = language ? `<div class="code-language-header">${language}</div>` : '';

    return `
        <div class="code-block-container">
            ${langHeader}
            <button class="copy-code-btn" data-code="${encodeURIComponent(code)}">Copier</button>
            <pre><code class="${langClass}">${code}</code></pre>
        </div>
    `;
};

marked.use({ renderer: customRenderer });

/**
 * Saves the current chat history to localStorage.
 * @param {Array<Object>} history The chat history array to save.
 */
function saveChatHistory(history) {
    localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(history));
}

/**
 * Loads the chat history from localStorage.
 * @returns {Array<Object>} The loaded chat history, or an empty array if none exists.
 */
export function loadChatHistory() {
    const history = localStorage.getItem(CHAT_HISTORY_KEY);
    return history ? JSON.parse(history) : [];
}

/**
 * Adds a message to the chat display and saves it to history.
 * @param {string} message The text content of the message.
 * @param {'user'|'bot'} sender The sender of the message ('user' or 'bot').
 * @param {boolean} parseMarkdown Whether to parse the message content as Markdown (for bot messages).
 */
export function addMessage(message, sender, parseMarkdown = false) {
    const messageElement = document.createElement('div');
    messageElement.classList.add('message');
    messageElement.classList.add(sender === 'user' ? 'user-message' : 'bot-message');
    
    const messageText = document.createElement('p');
    if (parseMarkdown) {
        messageText.innerHTML = marked.parse(message);
    } else {
        messageText.textContent = message; // Use textContent for user messages for security
    }
    messageElement.appendChild(messageText);

    const deleteBtn = document.createElement('button');
    deleteBtn.innerHTML = '&times;'; // A simple 'x' for the delete button
    deleteBtn.classList.add('delete-btn');
    deleteBtn.addEventListener('click', () => {
        messageElement.remove();
        // Remove from history as well
        let history = loadChatHistory();
        // Find and remove the exact message (might need a more robust identifier for complex messages)
        history = history.filter(item => !(item.message === message && item.sender === sender));
        saveChatHistory(history);
    });
    messageElement.appendChild(deleteBtn);

    chatMessages.appendChild(messageElement);
    // Scroll to the bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // Save to history
    const history = loadChatHistory();
    history.push({ message, sender, parseMarkdown });
    saveChatHistory(history);

    // Add event listeners for copy buttons in the newly added message
    if (sender === 'bot' && parseMarkdown) {
        messageElement.querySelectorAll('.copy-code-btn').forEach(button => {
            button.addEventListener('click', async () => {
                const codeToCopy = decodeURIComponent(button.dataset.code);
                try {
                    await navigator.clipboard.writeText(codeToCopy);
                    const originalText = button.textContent;
                    button.textContent = 'Copié!';
                    setTimeout(() => {
                        button.textContent = originalText;
                    }, 2000);
                } catch (err) {
                    console.error('Failed to copy code: ', err);
                }
            });
        });
    }
}

/**
 * Displays a typing indicator in the chat window.
 */
export function showTypingIndicator() {
    typingIndicator.style.display = 'block';
    chatMessages.scrollTop = chatMessages.scrollHeight; // Scroll to the bottom
}

/**
 * Hides the typing indicator.
 */
export function hideTypingIndicator() {
    typingIndicator.style.display = 'none';
}
