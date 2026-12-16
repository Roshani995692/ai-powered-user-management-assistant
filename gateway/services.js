
const USER_SERVICE = "http://127.0.0.1:3001";
const AI_SERVICE = "http://127.0.0.1:3002";
const CHAT_SERVICE = "http://127.0.0.1:3003";

async function request(base, route, method = "GET", body) {
    const options = {
        method,
        headers: {
            "Content-Type": "application/json"
        },
        signal: AbortSignal.timeout(180000)
    };

    if (body !== undefined) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(base + route, options);
    const data = await response.json();

    if (!response.ok) {
        const error = new Error(
            data.message || data.answer || "Service request failed"
        );

        error.status = response.status;
        throw error;
    }

    return data;
}

// User Microservice
const users = {
    list: () =>
        request(USER_SERVICE, "/users"),

    get: id =>
        request(USER_SERVICE, "/users/" + id),

    create: (name, email) =>
        request(USER_SERVICE, "/users", "POST", {
            name,
            email
        }),

    update: (id, changes) =>
        request(USER_SERVICE, "/users/" + id, "PUT", changes),

    remove: id =>
        request(USER_SERVICE, "/users/" + id, "DELETE")
};

// Chat Microservice
const chats = {
    list: () =>
        request(CHAT_SERVICE, "/chats"),

    get: id =>
        request(CHAT_SERVICE, "/chats/" + id),

    create: title =>
        request(CHAT_SERVICE, "/chats", "POST", {
            title
        }),

    saveMessages: (id, messages) =>
        request(
            CHAT_SERVICE,
            "/chats/" + id + "/messages",
            "POST",
            { messages }
        )
};

// AI Microservice
const ai = {
    classify: prompt =>
        request(AI_SERVICE, "/classify", "POST", {
            prompt
        }),

    chat: (prompt, messages = []) =>
        request(AI_SERVICE, "/chat", "POST", {
            prompt,
            messages,
            stream: false
        }),

    chatStream: async (prompt, messages = [], signal) => {
        const response = await fetch(
            AI_SERVICE + "/chat",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                signal: signal || AbortSignal.timeout(180000),
                body: JSON.stringify({
                    prompt,
                    messages,
                    stream: true
                })
            }
        );

        if (!response.ok) {
            throw new Error("AI streaming request failed");
        }

        if (!response.body) {
            throw new Error("Streaming unavailable");
        }

        return response.body;
    }
};

module.exports = {
    users,
    chats,
    ai
};
