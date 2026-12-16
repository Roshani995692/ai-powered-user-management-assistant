
const { users, chats, ai } = require("./services");

let busy = false;
const pendingDeletes = new Map();
async function saveCrudConversation(chatId, input, answer) {
    let chat;

    if (chatId != null) {
        if (typeof chatId !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(chatId)) {
            throw new Error("Invalid chat ID");
        }

        chat = await chats.get(chatId);
    } else {
        chat = await chats.create(input.slice(0, 60));
    }

    const id = String(chat._id);

    await chats.saveMessages(id, [
        {
            role: "user",
            content: input,
            regeneratable: false
        },
        {
            role: "assistant",
            content: answer,
            regeneratable: false
        }
    ]);

    return id;
}
async function handleAI(req, res) {
    const { prompt, chatId } = req.body || {};

    if (typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({
            answer: "Please enter a message."
        });
    }

    if (busy) {
        return res.status(429).json({
            answer: "Please wait for the previous response."
        });
    }

    busy = true;

    try {
        const input = prompt.trim();
        if (chatId != null) {
            if (typeof chatId !== "string" || !/^[a-fA-F0-9]{24}$/.test(chatId)) {
                return res.status(400).json({answer: "Invalid chat ID."});
            }
            await chats.get(chatId);
        }
        async function reply(answer, sessionId = chatId) {
            const savedChatId = await saveCrudConversation(sessionId, input, answer);
            return res.json({answer, chatId: savedChatId, regeneratable: false});
        }
        function formatUser(user) {
            const clean = value => String(value ?? "").replace(/[&<>]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;"})[c]).replace(/[\r\n]+/g, " ");
            return `**ID:** ${clean(user.id)}\n\n**Name:** ${clean(user.name)}\n\n**Email:** ${clean(user.email)}`;
        }

        // Classify the request

// Handle pending deletion confirmation
if (chatId && pendingDeletes.has(chatId)) {

    const pending = pendingDeletes.get(chatId);

    if (Date.now() > pending.expiresAt) {
        pendingDeletes.delete(chatId);

        return await reply("Confirmation expired. Please request deletion again.");
    }

    if (/^(no|cancel)$/i.test(input)) {
        pendingDeletes.delete(chatId);

        return await reply("Deletion cancelled. No user was deleted.");
    }

    if (/^yes$/i.test(input)) {
        pendingDeletes.delete(chatId);

        await users.remove(pending.id);

        return await reply(pending.name + " has been deleted successfully!");
    }

    return await reply("Please reply Yes or No to confirm deletion.");
}


        const command = await ai.classify(input);

        // Handle READ operation
if (command.action === "READ") {

    const records = await users.list();

    let answer = `There are ${records.length} registered users.`;

    for (const user of records) {
        answer += `\n\n**ID:** ${user.id}`;
        answer += `\n\n**Name:** ${user.name}`;
        answer += `\n\n**Email:** ${user.email}`;
        answer += "\n\n---";
    }

    const savedChatId = await saveCrudConversation(
        chatId,
        input,
        answer
    );

    return res.json({
        answer,
        chatId: savedChatId,
        regeneratable: false
    });
}
// Handle CREATE operation
if (command.action === "CREATE") {

    const name = typeof command.name === "string"
        ? command.name.trim() : "";

    const email = typeof command.email === "string"
        ? command.email.trim() : "";

    if (!/\b(create|add|register)\b/i.test(input)) {
        return await reply("Please explicitly request user creation.");
    }

    if (!name || !email) {
        return await reply("Please provide both name and email.");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return await reply("Please provide a valid email address.");
    }

    if (!input.toLowerCase().includes(name.toLowerCase()) ||
        !input.toLowerCase().includes(email.toLowerCase())) {
        return await reply("Please explicitly provide the name and email.");
    }

    const result = await users.create(name, email);

    return await reply(name + " has been created successfully!\n\n" + formatUser(result.user || result));
}


// Handle UPDATE operation
if (command.action === "UPDATE") {

    const id = Number(command.id);

    if (!/\b(update|change|modify|edit)\b/i.test(input)) {
        return await reply("Please explicitly request an update.");
    }

    if (!Number.isSafeInteger(id) || id <= 0 ||
        !new RegExp("\\b" + id + "\\b").test(input)) {
        return await reply("Please provide a valid user ID.");
    }

    const changes = {};

    if (typeof command.name === "string" &&
        command.name.trim()) {

        const name = command.name.trim();

        if (!input.toLowerCase().includes(name.toLowerCase())) {
            return await reply("Please explicitly provide the new name.");
        }

        changes.name = name;
    }

    if (typeof command.email === "string" &&
        command.email.trim()) {

        const email = command.email.trim();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            !input.toLowerCase().includes(email.toLowerCase())) {
            return await reply("Please provide a valid new email.");
        }

        changes.email = email;
    }

    if (Object.keys(changes).length === 0) {
        return await reply("Please provide a new name or email.");
    }

    const result = await users.update(id, changes);

    return await reply("User updated successfully!\n\n" + formatUser(result.user || result));
}


// Handle DELETE operation
if (command.action === "DELETE") {

    const id = Number(command.id);

    if (!/^(delete|remove)\s+user\s+ID\s+\d+\.?$/i.test(input) ||
        !Number.isSafeInteger(id) || id <= 0 ||
        Number(input.match(/\d+/)[0]) !== id) {

        return await reply("Please enter: Delete user ID followed by the ID.");
    }

    const result = await users.get(id);
    const target = result.user || result;

    if (!target || !target.name || Number(target.id) !== id) {
        return await reply("User not found.");
    }

    let session;

    if (chatId != null) {
        if (typeof chatId !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(chatId)) {
            return res.status(400).json({
                answer: "Invalid chat ID."
            });
        }

        session = await chats.get(chatId);
    } else {
        session = await chats.create(input.slice(0, 60));
    }

    const sessionId = String(session._id);

    pendingDeletes.set(sessionId, {
        id: id,
        name: target.name,
        expiresAt: Date.now() + 60000
    });

    return await reply("Are you sure you want to delete " + target.name + " (ID: " + id + ")? Reply Yes or No within 60 seconds.", sessionId);
}



// Other CRUD operations
if (command.action !== "CHAT") {
    return await reply("This operation is not integrated yet.");
}
        let chat;

        // Load or create conversation
        if (chatId != null) {
            if (
                typeof chatId !== "string" ||
                !/^[a-fA-F0-9]{24}$/.test(chatId)
            ) {
                return res.status(400).json({
                    answer: "Invalid chat ID."
                });
            }

            chat = await chats.get(chatId);
        } else {
            chat = await chats.create(
                input.slice(0, 60)
            );
        }

        const id = String(chat._id);

        // Load conversation memory
        const history = chat.messages
            .slice(-12)
            .map(message => ({
                role: message.role,
                content: message.content
            }));

       
// Generate AI streaming response

const controller = new AbortController();

res.once("close", () => {
    if (!res.writableEnded) {
        controller.abort();
    }
});

const stream = await ai.chatStream(
    input,
    history,
    AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(180000)
    ])
);

res.setHeader("Content-Type", "application/x-ndjson");
res.setHeader("Cache-Control", "no-cache");
res.flushHeaders();

const reader = stream.getReader();
const decoder = new TextDecoder();

let buffer = "";
let answer = "";
let completed = false;

function processLine(line) {
    if (!line.trim()) return;

    const data = JSON.parse(line);

    if (data.error) {
        throw new Error(data.error);
    }

    const token = data.message?.content || "";

    if (token) {
        answer += token;

        res.write(JSON.stringify({
            type: "token",
            content: token,
            chatId: id
        }) + "\n");
    }

    if (data.done === true) {
        completed = true;
    }
}

try {
    while (true) {
        const { done, value } = await reader.read();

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
} finally {
    if (!completed) {
        await reader.cancel().catch(() => {});
    }
    reader.releaseLock();
}

if (!completed || !answer.trim()) {
    throw new Error("Incomplete AI response");
}

// Save conversation
await chats.saveMessages(id, [
    {
        role: "user",
        content: input, regeneratable: false
    },
    {
        role: "assistant",
        content: answer, regeneratable: true
    }
]);

res.write(JSON.stringify({
    type: "done",
    regeneratable: true,
    chatId: id
}) + "\n");

return res.end();

    } catch (error) {
        console.error("AI workflow error:", error.message);
if (res.headersSent) {
    if (!res.destroyed && !res.writableEnded) {
        res.write(JSON.stringify({
            type: "error",
            message: "Streaming interrupted."
        }) + "\n");

        res.end();
    }
    return;
}

return res.status(502).json({
    answer: "Unable to process your request."
});

           } finally {
        busy = false;
    }
}

module.exports = handleAI;
