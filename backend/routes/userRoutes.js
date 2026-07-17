import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

// SIGNUP API
router.post("/signup", async (req, res) => {
    const { name, email, password } = req.body;

    try {
        const exists = await User.findOne({ email });
        if (exists) return res.json({ error: "User already exists" });

        const hashed = await bcrypt.hash(password, 10);

        const user = new User({ name, email, password: hashed });
        await user.save();

        res.json({ message: "Signup successful" });
    } catch (err) {
        res.json({ error: "Signup failed" });
    }
});

// LOGIN API
router.post("/login", async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });
        if (!user) return res.json({ error: "User not found" });

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return res.json({ error: "Incorrect password" });

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.json({ message: "Login successful", token });
    } catch (err) {
        res.json({ error: "Login failed" });
    }
});

export default router;
