
const chatBox = document.getElementById("chatBox");
const promptInput = document.getElementById("prompt");
const sendButton = document.getElementById("sendButton");
const sidebar = document.getElementById("sidebar");
const menuButton = document.getElementById("menuButton");
const newChatButton = document.getElementById("newChatButton");
const chatHistoryList = document.getElementById("chatHistoryList");

let currentChatId = null;
let busy = false;

const stopButton = document.getElementById("stopButton");

let activeController = null;

stopButton.addEventListener("click", () => {
    if (activeController) {
        activeController.abort();
        stopButton.hidden = true;
    }
});

// Render formatted AI responses safely

// Render formatted AI responses safely
function renderMarkdown(element, content) {

    if (!window.marked || !window.DOMPurify) {
        element.textContent = content;
    } else {
        const html = marked.parse(content);

        element.innerHTML = DOMPurify.sanitize(html, {
            USE_PROFILES: { html: true },
            FORBID_TAGS: ["img", "iframe", "form", "style"],
            FORBID_ATTR: ["style"]
        });
    }

    // Create copy button
    function createCopyButton(label, text) {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "copy-button";
        button.textContent = label;

        button.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(text);

                button.textContent = "Copied!";

                setTimeout(() => {
                    button.textContent = label;
                }, 1500);

            } catch (error) {
                button.textContent = "Copy failed";
            }
        });

        return button;
    }

    // Highlight code and add Copy code buttons
    element.querySelectorAll("pre code").forEach(block => {

        const codeText = block.textContent;

        if (window.hljs) {
            hljs.highlightElement(block);
        }

        const toolbar = document.createElement("div");
        toolbar.className = "code-toolbar";

        toolbar.appendChild(
            createCopyButton("Copy code", codeText)
        );

        block.parentElement.before(toolbar);
    });
// Hide response buttons while waiting or generating
 if (!content.trim() || content === "AI is thinking...") {
    return;
} 
  
    // Copy complete AI response
    const actions = document.createElement("div");
    actions.className = "response-actions";

    actions.appendChild(
        createCopyButton("Copy response", content)
    );

    
element.appendChild(actions);

}


// Display messages
function addMessage(message, className) {
    const div = document.createElement("div");
    div.className = className;
    if (className === "bot-message") {
    renderMarkdown(div, message);
} else {
    div.textContent = message;
}

    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;

    return div;
}

// API helper
async function api(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.answer || data.message || "Request failed"
        );
    }

    return data;
}

// Disable controls while processing
function setBusy(value) {
    busy = value;
    sendButton.disabled = value;
    newChatButton.disabled = value;
    chatHistoryList.inert = value;
}

// Toggle sidebar
menuButton.addEventListener("click", () => {
    sidebar.classList.toggle("hidden");
});

// Start a new conversation
function newChat() {
    if (busy) return;

    currentChatId = null;
    chatBox.replaceChildren();

    addMessage(
        "Hello! How can I help you today?",
        "bot-message"
    );

    document.querySelectorAll(".history-item")
        .forEach(item => item.classList.remove("active"));

    promptInput.value = "";
    promptInput.focus();
}

newChatButton.addEventListener("click", newChat);

// Load saved conversations
async function loadHistory() {
    const chats = await api("/chats");

    chatHistoryList.replaceChildren();

    chats.forEach(chat => {
        const item = document.createElement("div");
        item.className = "history-item";

        if (chat._id === currentChatId) {
            item.classList.add("active");
        }

        const title = document.createElement("span");
        title.textContent = chat.title || "New Chat";

        title.addEventListener("click", () => {
            openChat(chat._id);
        });

        const menu = document.createElement("button");
        menu.textContent = "⋯";
        menu.title = "Conversation options";
        menu.style.cssText =
            "float:right;background:none;color:white;" +
            "border:none;cursor:pointer;font-size:18px;";

        menu.addEventListener("click", event => {
            event.stopPropagation();
            chatOptions(chat);
        });

        item.appendChild(menu);
        item.appendChild(title);
        chatHistoryList.appendChild(item);
    });
}

// Open an existing conversation
async function openChat(id) {
    if (busy) return;

    setBusy(true);

    try {
        const chat = await api("/chats/" + id);

        currentChatId = id;
        chatBox.replaceChildren();

        chat.messages.forEach(message => {
            addMessage(
                message.content,
                message.role === "user"
                    ? "user-message"
                    : "bot-message"
            );
        });

        await loadHistory();

    } catch (error) {
        alert(error.message);
    } finally {
        setBusy(false);
    }
}

// Rename or delete a conversation
async function chatOptions(chat) {
    if (busy) return;

    const choice = window.prompt(
        "Enter 1 to rename or 2 to delete this chat."
    );

    if (choice !== "1" && choice !== "2") return;

    setBusy(true);

    try {
        if (choice === "1") {
            const title = window.prompt(
                "Enter new chat name:",
                chat.title
            );

            if (title && title.trim()) {
                await api("/chats/" + chat._id, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        title: title.trim()
                    })
                });
            }
        }

        if (choice === "2") {
            if (confirm("Permanently delete this conversation?")) {
                await api("/chats/" + chat._id, {
                    method: "DELETE"
                });

                if (currentChatId === chat._id) {
                    currentChatId = null;
                    chatBox.replaceChildren();
                    addMessage(
                        "Start a new conversation.",
                        "bot-message"
                    );
                }
            }
        }

        await loadHistory();

    } catch (error) {
        alert(error.message);
    } finally {
        setBusy(false);
    }
}

// Format AI responses and user records

function formatReply(data) {
    let reply = data.answer || data.message || "";

    function escapeText(value) {
        return String(value ?? "")
            .replace(/[&<>]/g, char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;"
            })[char])
            .replace(/[\\`*_{}\[\]()#+!|~]/g, "\\$&")
            .replace(/[\r\n]+/g, " ");
    }

    function formatUser(user) {
        return "**ID:** " + escapeText(user.id) +
            "\n\n**Name:** " + escapeText(user.name) +
            "\n\n**Email:** " + escapeText(user.email);
    }

    if (Array.isArray(data.users)) {
        reply += "\n\n" +
            data.users.map(formatUser).join("\n\n---\n\n");

    } else if (data.user) {
        reply += "\n\n" + formatUser(data.user);
    }

    return reply || "No response received.";
}

// Send message to AI

// Send message to AI with real-time streaming
async function sendPrompt() {
    const prompt = promptInput.value.trim();

    if (!prompt || busy) return;

    setBusy(true);

    addMessage(prompt, "user-message");
    promptInput.value = "";

    const loading = addMessage(
        "AI is thinking...",
        "bot-message"
    );

    let fullAnswer = "";

activeController = new AbortController();

    try {
        const response = await fetch("/ai", {
    signal: activeController.signal,
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                prompt: prompt,
                chatId: currentChatId,
                stream: true
            })
        });

        const contentType =
            response.headers.get("content-type") || "";

        // Handle normal JSON responses for CRUD
        if (contentType.includes("application/json")) {

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.answer ||
                    data.message ||
                    "Request failed"
                );
            }

            if (data.chatId) {
                currentChatId = data.chatId;
            }

            renderMarkdown(loading, formatReply(data));

        } else if (
            response.ok &&
            contentType.includes("application/x-ndjson")
        ) {

            // Handle real-time AI streaming
stopButton.hidden = false;
            if (!response.body) {
                throw new Error("Streaming unavailable");
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            let buffer = "";
            let completed = false;

            function processLine(line) {
                if (!line.trim()) return;

                const data = JSON.parse(line);

                if (data.chatId) {
                    currentChatId = data.chatId;
                }

                if (data.type === "token") {
                    fullAnswer += data.content || "";

                    renderMarkdown(loading, fullAnswer);

                    chatBox.scrollTop =
                        chatBox.scrollHeight;
                }

                if (data.type === "done") {
                    completed = true;
                }

                if (data.type === "error") {
                    throw new Error(
                        data.message ||
                        "Streaming interrupted"
                    );
                }
            }

            try {
                while (true) {
                    const { done, value } =
                        await reader.read();

                    if (done) break;

                    buffer += decoder.decode(value, {
                        stream: true
                    });

                    const lines = buffer.split("\n");

                    buffer = lines.pop();

                    for (const line of lines) {
                        processLine(line);
                    }
                }

                buffer += decoder.decode();

                if (buffer.trim()) {
                    processLine(buffer);
                }

                if (!completed) {
                    throw new Error(
                        "Incomplete AI response"
                    );
                }

            } finally {
                await reader.cancel().catch(() => {});
                reader.releaseLock();
            }

            renderMarkdown(
    loading,
    fullAnswer || "No response received."
);        } else {
            throw new Error(
                "Unexpected server response"
            );
        }

        chatBox.scrollTop = chatBox.scrollHeight;

} catch (error) {

    if (error.name === "AbortError") {
        renderMarkdown(loading, fullAnswer + "\n\n[Generation stopped]");
    } else {
        loading.textContent =
            (fullAnswer ? fullAnswer + "\n\n" : "") +
            "Error: " + error.message;
    }

} finally {

    stopButton.hidden = true;
    activeController = null;

    try {
        await loadHistory();
    } catch (error) {
        console.error(
            "Chat history refresh failed:",
            error
        );
    }

    setBusy(false);
    promptInput.focus();
}

    }

// Send button
sendButton.addEventListener("click", sendPrompt);

// Send using Enter
promptInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        sendPrompt();
    }
});

// Load conversations when page opens
loadHistory().catch(error => {
    console.error("Chat history unavailable:", error);
});
