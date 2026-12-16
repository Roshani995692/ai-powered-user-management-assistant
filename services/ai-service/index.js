
const express = require("express");

const app = express();
const PORT = 3002;

const OLLAMA_URL = "http://127.0.0.1:11434";
const MODEL = "qwen2.5:7b";

app.use(express.json({ limit: "1mb" }));

// Validate conversation history
function validMessages(messages) {
    return Array.isArray(messages) &&
        messages.length <= 30 &&
        messages.every(message =>
            message &&
            ["user", "assistant"].includes(message.role) &&
            typeof message.content === "string"
        );
}

// Health check
app.get("/", (req, res) => {
    res.json({
        service: "AI Service",
        status: "Running",
        port: PORT,
        model: MODEL
    });
});

// Check Ollama connection
app.get("/health", async (req, res) => {
    try {
        const response = await fetch(
            OLLAMA_URL + "/api/tags",
            { signal: AbortSignal.timeout(5000) }
        );

        if (!response.ok) {
            throw new Error("Ollama unavailable");
        }

        const data = await response.json();

        const modelAvailable = data.models.some(
            model => model.name === MODEL
        );

        res.status(modelAvailable ? 200 : 503).json({
            service: "AI Service",
            ollama: "Connected",
            model: MODEL,
            modelAvailable
        });

    } catch (error) {
        res.status(503).json({
            message: "Unable to connect to Ollama"
        });
    }
});

// General AI conversation
app.post("/chat", async (req, res) => {
    const {
        prompt,
        messages = [],
        stream = false
    } = req.body || {};

    if (
        typeof prompt !== "string" ||
        !prompt.trim() ||
        !validMessages(messages)
    ) {
        return res.status(400).json({
            message: "Invalid prompt or conversation history"
        });
    }

    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        180000
    );

    res.on("close", () => {
        if (!res.writableEnded) {
            controller.abort();
        }
    });

    try {
        const response = await fetch(
            OLLAMA_URL + "/api/chat",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                signal: controller.signal,
                body: JSON.stringify({
                    model: MODEL,
                    stream: stream === true,
                    messages: [
                        {
                            role: "system",
                            content:
                                "You are a helpful AI assistant. " +
                                "Give clear and accurate answers. " +
                                "Do not claim to modify database records."
                        },
                        ...messages.slice(-12),
                        {
                            role: "user",
                            content: prompt.trim()
                        }
                    ]
                })
            }
        );

        if (!response.ok) {
            throw new Error("Ollama request failed");
        }

        // Normal response
        if (stream !== true) {
            const data = await response.json();

            return res.json({
                answer: data.message.content
            });
        }

        // Real-time streaming
        res.setHeader(
            "Content-Type",
            "application/x-ndjson; charset=utf-8"
        );

        res.setHeader("Cache-Control", "no-cache");

        for await (const chunk of response.body) {
            if (res.destroyed) break;
            res.write(Buffer.from(chunk));
        }

        res.end();

    } catch (error) {
        console.error("AI error:", error.message);

        if (res.destroyed) return;

        if (!res.headersSent) {
            res.status(502).json({
                message: "AI response failed"
            });
        } else {
            res.end(JSON.stringify({
                error: "Streaming interrupted"
            }) + "\n");
        }

    } finally {
        clearTimeout(timeout);
    }
});

// Classify user intent
app.post("/classify", async (req, res) => {
    const { prompt } = req.body || {};

    if (typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({
            message: "Prompt is required"
        });
    }

    try {
        const response = await fetch(
            OLLAMA_URL + "/api/chat",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                signal: AbortSignal.timeout(120000),
                body: JSON.stringify({
                    model: MODEL,
                    stream: false,
                    format: "json",
                    options: {
                        temperature: 0.1
                    },
                    messages: [
                        {
                            role: "system",
                            content: `
Classify the user's request.

Allowed actions:
CHAT, CREATE, READ, UPDATE, DELETE.

Return JSON with these fields:
action, id, name, email.

Use CHAT for general questions.
Use CRUD only for explicit user record requests.
Never invent IDs, names or emails.
Use null for missing information.
Do not execute any database operation.
Return only valid JSON.
`
                        },
                        {
                            role: "user",
                            content: prompt
                        }
                    ]
                })
            }
        );

        if (!response.ok) {
            throw new Error("Classification failed");
        }

        const data = await response.json();
        const command = JSON.parse(data.message.content);

        const allowed = [
            "CHAT",
            "CREATE",
            "READ",
            "UPDATE",
            "DELETE"
        ];

        if (!command || !allowed.includes(command.action)) {
            return res.json({
                action: "CHAT",
                id: null,
                name: null,
                email: null
            });
        }

        res.json({
            action: command.action,
            id: Number.isSafeInteger(command.id) &&
                command.id > 0 ? command.id : null,
            name: typeof command.name === "string"
                ? command.name : null,
            email: typeof command.email === "string"
                ? command.email : null
        });

    } catch (error) {
        console.error(error.message);

        res.status(502).json({
            message: "Intent classification failed"
        });
    }
});

// Start AI Microservice
app.listen(PORT, "127.0.0.1", () => {
    console.log("AI Microservice Running");
    console.log("Model: " + MODEL);
    console.log("http://localhost:" + PORT);
});
