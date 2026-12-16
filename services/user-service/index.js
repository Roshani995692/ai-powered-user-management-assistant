
const express = require("express");
const mongoose = require("mongoose");

const app = express();
const PORT = 3001;

app.use(express.json());

// User schema
const userSchema = new mongoose.Schema({
    id: {
        type: Number,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    }
}, {
    versionKey: false,
    collection: "users"
});

const User = mongoose.model("User", userSchema);

// Counter schema
const Counter = mongoose.model(
    "Counter",
    new mongoose.Schema({
        _id: String,
        seq: Number
    })
);

const fields = "id name email -_id";

// Error handling
function api(handler) {
    return async (req, res) => {
        try {
            await handler(req, res);
        } catch (error) {
            console.error(error);

            res.status(error.code === 11000 ? 409 : 500)
                .json({
                    message: error.code === 11000
                        ? "Duplicate user record"
                        : "Database operation failed"
                });
        }
    };
}

// Validate email
function validEmail(email) {
    return typeof email === "string" &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Health check
app.get("/", (req, res) => {
    res.json({
        service: "User Service",
        status: "Running",
        port: PORT
    });
});

// READ all users
app.get("/users", api(async (req, res) => {
    const users = await User.find()
        .select(fields)
        .sort({ id: 1 })
        .lean();

    res.json(users);
}));

// READ single user
app.get("/users/:id", api(async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    const user = await User.findOne({ id })
        .select(fields)
        .lean();

    if (!user) {
        return res.status(404).json({
            message: "User not found"
        });
    }

    res.json(user);
}));

// CREATE user
app.post("/users", api(async (req, res) => {
    const { name, email } = req.body || {};

    if (
        typeof name !== "string" ||
        !name.trim() ||
        !validEmail(email)
    ) {
        return res.status(400).json({
            message: "Valid name and email are required"
        });
    }

    const counter = await Counter.findOneAndUpdate(
        { _id: "users" },
        { $inc: { seq: 1 } },
        {
            upsert: true,
            returnDocument: "after"
        }
    );

    const user = await User.create({
        id: counter.seq,
        name: name.trim(),
        email: email.toLowerCase().trim()
    });

    res.status(201).json({
        message: "User created successfully",
        user: {
            id: user.id,
            name: user.name,
            email: user.email
        }
    });
}));

// UPDATE user
app.put("/users/:id", api(async (req, res) => {
    const id = Number(req.params.id);
    const { name, email } = req.body || {};
    const changes = {};

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    if (name !== undefined) {
        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                message: "Invalid name"
            });
        }

        changes.name = name.trim();
    }

    if (email !== undefined) {
        if (!validEmail(email)) {
            return res.status(400).json({
                message: "Invalid email address"
            });
        }

        changes.email = email.toLowerCase().trim();
    }

    if (!Object.keys(changes).length) {
        return res.status(400).json({
            message: "Provide a name or email to update"
        });
    }

    const user = await User.findOneAndUpdate(
        { id },
        { $set: changes },
        {
            returnDocument: "after",
            runValidators: true
        }
    ).select(fields).lean();

    if (!user) {
        return res.status(404).json({
            message: "User not found"
        });
    }

    res.json({
        message: "User updated successfully",
        user
    });
}));

// DELETE user
app.delete("/users/:id", api(async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    const user = await User.findOneAndDelete({ id });

    if (!user) {
        return res.status(404).json({
            message: "User not found"
        });
    }

    res.json({
        message: "User deleted successfully"
    });
}));

// Connect MongoDB and start service
async function start() {
    await mongoose.connect(
        "mongodb://127.0.0.1:27017/user_crud_db"
    );

    await User.init();
    await Counter.init();

    const highest = await User.findOne()
        .sort({ id: -1 })
        .select("id")
        .lean();

    await Counter.updateOne(
        { _id: "users" },
        { $max: { seq: highest?.id || 0 } },
        { upsert: true }
    );

    console.log("MongoDB Connected Successfully");

    app.listen(PORT, "127.0.0.1", () => {
        console.log("User Microservice Running");
        console.log("http://localhost:" + PORT);
    });
}

start().catch(async error => {
    console.error("Startup failed:", error);
    await mongoose.disconnect();
    process.exit(1);
});
