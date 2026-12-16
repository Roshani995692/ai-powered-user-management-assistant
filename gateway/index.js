
const express = require("express");
const path = require("path");

const app = express();
const PORT = 3000;

// Microservice addresses
const USER_SERVICE = "http://127.0.0.1:3001";
const AI_SERVICE = "http://127.0.0.1:3002";
const CHAT_SERVICE = "http://127.0.0.1:3003";

app.use(express.json({ limit: "2mb" }));

// Serve existing chatbot frontend
app.use(express.static(
    path.join(__dirname, "../public")
));

// Forward requests to microservices
async function forward(req, res, service, target) {
    try {
        const options = {
            method: req.method,
            headers: {
                "Content-Type": "application/json"
            },
            signal: AbortSignal.timeout(180000)
        };

        if (!["GET", "HEAD"].includes(req.method)) {
            options.body = JSON.stringify(req.body || {});
        }

        const response = await fetch(
            service + target,
            options
        );

        const contentType = response.headers.get(
            "content-type"
        );

        res.status(response.status);

        if (contentType) {
            res.setHeader("Content-Type", contentType);
        }

        if (response.body) {
            for await (const chunk of response.body) {
                if (res.destroyed) break;
                res.write(Buffer.from(chunk));
            }
        }

        res.end();

    } catch (error) {
        console.error("Gateway error:", error.message);

        if (!res.headersSent) {
            res.status(502).json({
                message: "Microservice unavailable"
            });
        } else {
            res.end();
        }
    }
}

// Gateway health check
app.get("/health", async (req, res) => {
    const services = [
        { name: "User Service", url: USER_SERVICE },
        { name: "AI Service", url: AI_SERVICE },
        { name: "Chat Service", url: CHAT_SERVICE }
    ];

    const results = await Promise.all(
        services.map(async service => {
            try {
                const response = await fetch(
                    service.url,
                    { signal: AbortSignal.timeout(5000) }
                );

                return {
                    service: service.name,
                    status: response.ok
                        ? "Running"
                        : "Unavailable"
                };

            } catch {
                return {
                    service: service.name,
                    status: "Unavailable"
                };
            }
        })
    );

    res.json({
        gateway: "Running",
        port: PORT,
        services: results
    });
});

// User Service routes
app.use("/users", (req, res) => {
    return forward(
        req, res, USER_SERVICE, req.originalUrl
    );
});

// Chat Service routes
app.use("/chats", (req, res) => {
    return forward(
        req, res, CHAT_SERVICE, req.originalUrl
    );
});

// AI Service routes
app.post("/ai/chat", (req, res) => {
    return forward(
        req, res, AI_SERVICE, "/chat"
    );
});

app.post("/ai/classify", (req, res) => {
    return forward(
        req, res, AI_SERVICE, "/classify"
    );
});
// Connect AI workflow
const handleAI = require("./ai-workflow");

app.post("/ai", handleAI);

// Start API Gateway
app.listen(PORT, "127.0.0.1", () => {
    console.log("API Gateway Running");
    console.log("User Service: Port 3001");
    console.log("AI Service: Port 3002");
    console.log("Chat Service: Port 3003");
    console.log("http://localhost:3000");
});
