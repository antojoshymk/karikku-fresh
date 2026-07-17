import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";

const router = express.Router();

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

// REGISTER
router.post("/register", async (req, res) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({
        message: "Database is not connected. Start MongoDB and try again."
      });
    }

    const { username, email, password } = req.body;

    // Validate all fields
    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists" });
    }

    // Create and save user (plain text password)
    const newUser = new User({ username, email, password });
    await newUser.save();

    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    // Handle duplicate email error from MongoDB unique index
    if (err.code === 11000) {
      return res.status(400).json({ message: "Email already exists" });
    }
    res.status(500).json({ message: "Error registering user" });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    if (!isDatabaseConnected()) {
      return res.status(503).json({
        message: "Database is not connected. Start MongoDB and try again."
      });
    }

    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // Compare password directly (plain text)
    if (user.password !== password) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // Return success message only
    res.json({ message: "Login successful" });
  } catch (err) {
    res.status(500).json({ message: "Login error" });
  }
});

export default router;