
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import express from "express";
import multer from "multer";
import cors from "cors";
import fs from "fs";
import fetch from "node-fetch";
import Groq from "groq-sdk";
import mongoose from "mongoose";
import Stripe from "stripe";

import userRoutes from "./routes/userRoutes.js";
import authRoutes from "./routes/auth.js";
<<<<<<< HEAD
import healthRoutes from "./routes/healthRoutes.js";
=======
>>>>>>> 7756d75 ( first upload full code)

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, ".env") });

console.log("ENV CHECK:", {
    PORT: process.env.PORT,
    MONGO: process.env.MONGO_URI ? "OK" : "MISSING",
    STRIPE: process.env.STRIPE_SECRET_KEY ? "OK" : "MISSING"
});

if (!process.env.STRIPE_SECRET_KEY) {
    console.warn("Warning: STRIPE_SECRET_KEY is missing in your .env file!");
}

if (!process.env.GROQ_API_KEY) {
    console.warn("Warning: GROQ_API_KEY is missing in your .env file!");
}

const app = express();

const stripe = new Stripe(
    process.env.STRIPE_SECRET_KEY || "dummy_key_to_prevent_crash"
);

// MIDDLEWARE
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(express.static(path.join(__dirname, "../")));

// ROUTES
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", healthRoutes);

// CONNECT MONGODB
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB Connected"))
    .catch(err => console.log("DB Error:", err));

// MULTER
const upload = multer({ dest: "uploads/" });

// API KEYS
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

const groq = new Groq({
    apiKey: GROQ_API_KEY || "missing-api-key"
});

// GEMINI OCR FUNCTION
async function geminiOCR(imagePath) {
    try {
        const buffer = fs.readFileSync(imagePath);
        const base64Image = buffer.toString("base64");

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [
                                {
                                    inlineData: {
                                        data: base64Image,
                                        mimeType: "image/jpeg"
                                    }
                                }
                            ]
                        }
                    ]
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error("Gemini API request failed");
        }

        return data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    } catch (err) {
        console.error("OCR ERROR:", err);
        return "";
    }
}

// GROQ ANALYSIS
async function groqAnalyze(text) {
    try {
        const completion = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [
                {
                    role: "system",
                    content: "You are a nutrition and health expert. Provide bullet-point health analysis."
                },
                {
                    role: "user",
                    content: text
                }
            ]
        });

        return completion.choices[0].message.content;

    } catch (err) {
        console.error("GROQ ERROR:", err);
        return "Groq failed to analyze. Check your API key.";
    }
}

// ROUTE: GROQ CHAT FOR RESULT PAGE
app.post("/groq-chat", async (req, res) => {
    try {
        const { text } = req.body;

        if (!text || !text.trim()) {
            return res.status(400).json({
                error: "No text provided"
            });
        }

        const completion = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [
                {
                    role: "system",
                    content: "You are a health and food analysis expert. Reply in bullet points."
                },
                {
                    role: "user",
                    content: text
                }
            ]
        });

        const reply = completion.choices[0].message.content;

        res.json({ reply });

    } catch (err) {
        console.error("GROQ CHAT ERROR:", err);

        res.status(500).json({
            error: "Groq chat failed"
        });
    }
});

// API: IMAGE → OCR
app.post("/api/ocr", upload.single("image"), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "NO_IMAGE" });
    }

    const imgPath = req.file.path;

    try {
        const ocrText = await geminiOCR(imgPath);
        res.json({ ocrText });
    } finally {
        if (fs.existsSync(imgPath)) {
            fs.unlinkSync(imgPath);
        }
    }
});

// API: TEXT → GROQ
app.post("/api/analyze", async (req, res) => {
    try {
        const { text } = req.body;

        if (!text?.trim()) {
            return res.status(400).json({ error: "NO_TEXT" });
        }

        const result = await groqAnalyze(text);

        res.json({ analysis: result });

    } catch (err) {
        console.error("ANALYSIS ERROR:", err);

        res.status(500).json({
            error: "Analysis failed"
        });
    }
});

// STRIPE PAYMENT ROUTE
app.post("/api/payment/create-checkout-session", async (req, res) => {
    try {
        const { items } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({
                error: "No items in cart"
            });
        }

        const line_items = items.map(item => ({
            price_data: {
                currency: "inr",
                product_data: {
                    name: item.name,
                    images: [
                        item.src.startsWith("http")
                            ? item.src
                            : `${req.protocol}://${req.get("host")}/${item.src}`
                    ]
                },
                unit_amount: Math.round(item.discount_price * 100)
            },
            quantity: item.quantity
        }));

        const frontendUrl =
            req.get("origin") ||
            `${req.protocol}://${req.get("host")}`;

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ["card"],
            line_items,
            mode: "payment",
            success_url: `${frontendUrl}/success.html`,
            cancel_url: `${frontendUrl}/index.html`
        });

        res.json({ url: session.url });

    } catch (err) {
        console.error("STRIPE ERROR:", err);

        res.status(500).json({
            error: "Failed to create payment session"
        });
    }
});

// COMMON INGREDIENTS DB
const commonItems = {
    sugar: "Excess sugar increases diabetes risk and inflammation.",
    salt: "Too much salt raises blood pressure.",
    caffeine: "Boosts alertness but can cause anxiety or sleep issues.",
    gluten: "Safe for most people; bad for gluten-sensitive users.",
    msg: "Enhances taste but may cause headaches in some individuals."
};

app.get("/api/search", (req, res) => {
    const q = req.query.q?.toLowerCase();

    res.json({
        item: q,
        info: commonItems[q] || "Not found in ingredient database."
    });
});

// START SERVER
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
});
