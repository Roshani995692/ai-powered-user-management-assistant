
const express = require("express");
const mongoose = require("mongoose");

const app = express();
const PORT = 3003;

app.use(express.json({ limit: "2mb" }));

// Message schema
const messageSchema = new mongoose.Schema({
    role: {
        type: String,
        enum: ["user", "assistant"],
        required: true
    },
    content: {
        type: String,
        required: true
    },
    regeneratable: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Conversation schema
const chatSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        maxlength: 120
    },
    messages: [messageSchema],
    legacy: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true,
    collection: "chats"
});

const Chat = mongoose.model("Chat", chatSchema);

// Validate chat ID
function validChatId(id) {
    return typeof id === "string" &&
        /^[a-fA-F0-9]{24}$/.test(id);
}

// Error handling
function api(handler) {
    return async (req, res) => {
        try {
            await handler(req, res);
        } catch (error) {
            console.error(error);

            res.status(500).json({
                message: "Chat operation failed"
            });
        }
    };
}

// Health check
app.get("/", (req, res) => {
    res.json({
        service: "Chat Service",
        status: "Running",
        port: PORT
    });
});

// Get all conversations
app.get("/chats", api(async (req, res) => {
    const chats = await Chat.find()
        .select("title updatedAt")
        .sort({ updatedAt: -1 })
        .lean();

    res.json(chats);
}));

// Get a specific conversation
app.get("/chats/:id", api(async (req, res) => {
    if (!validChatId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid chat ID"
        });
    }

    const chat = await Chat.findById(
        req.params.id
    ).lean();

    if (!chat) {
        return res.status(404).json({
            message: "Conversation not found"
        });
    }

    res.json(chat);
}));

// Create a conversation
app.post("/chats", api(async (req, res) => {
    const { title = "New Chat" } = req.body || {};

    if (
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 120
    ) {
        return res.status(400).json({
            message: "Invalid chat title"
        });
    }

    const chat = await Chat.create({
        title: title.trim(),
        messages: []
    });

    res.status(201).json(chat);
}));

// Rename a conversation
app.patch("/chats/:id", api(async (req, res) => {
    const { title } = req.body || {};

    if (
        !validChatId(req.params.id) ||
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 120
    ) {
        return res.status(400).json({
            message: "Invalid chat ID or title"
        });
    }

    const chat = await Chat.findByIdAndUpdate(
        req.params.id,
        { $set: { title: title.trim() } },
        {
            returnDocument: "after",
            runValidators: true
        }
    );

    if (!chat) {
        return res.status(404).json({
            message: "Conversation not found"
        });
    }

    res.json(chat);
}));

// Save conversation messages
app.post("/chats/:id/messages", api(async (req, res) => {
    const { messages } = req.body || {};

    if (
        !validChatId(req.params.id) ||
        !Array.isArray(messages) ||
        messages.length === 0 ||
        messages.length > 20
    ) {
        return res.status(400).json({
            message: "Invalid chat ID or messages"
        });
    }

    const valid = messages.every(message =>
        message &&
        ["user", "assistant"].includes(message.role) &&
        typeof message.content === "string" &&
        message.content.trim() &&
        message.content.length <= 100000
    );

    if (!valid) {
        return res.status(400).json({
            message: "Invalid message format"
        });
    }

    const safeMessages = messages.map(message => ({
        role: message.role,
        content: message.content,
        regeneratable: false,
        createdAt: new Date()
    }));

    const chat = await Chat.findByIdAndUpdate(
        req.params.id,
        {
            $push: {
                messages: {
                    $each: safeMessages
                }
            }
        },
        {
            returnDocument: "after",
            runValidators: true
        }
    );

    if (!chat) {
        return res.status(404).json({
            message: "Conversation not found"
        });
    }

    res.json(chat);
}));

// Delete a conversation
app.delete("/chats/:id", api(async (req, res) => {
    if (!validChatId(req.params.id)) {
        return res.status(400).json({
            message: "Invalid chat ID"
        });
    }

    const chat = await Chat.findByIdAndDelete(
        req.params.id
    );

    if (!chat) {
        return res.status(404).json({
            message: "Conversation not found"
        });
    }

    res.json({
        message: "Conversation deleted successfully"
    });
}));

// Connect MongoDB
async function start() {
    await mongoose.connect(
        "mongodb://127.0.0.1:27017/user_crud_db"
    );

    await Chat.init();

    console.log("MongoDB Connected Successfully");

    app.listen(PORT, "127.0.0.1", () => {
        console.log("Chat Microservice Running");
        console.log("http://localhost:" + PORT);
    });
}

start().catch(async error => {
    console.error("Startup failed:", error);
    await mongoose.disconnect();
    process.exit(1);
});
