import express from "express";

const router = express.Router();

router.post("/health-analysis", async (req, res) => {
    try {
        const { query } = req.body;

        if (!query || typeof query !== "string" || !query.trim()) {
            return res.status(400).json({
                error: "Please provide a valid query"
            });
        }

        const response = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "llama-3.3-70b-versatile",
                    messages: [
                        {
                            role: "system",
                            content: "You are a nutrition expert. Explain ingredients clearly in bullet points."
                        },
                        {
                            role: "user",
                            content: `In 3-5 bullet points, give a health analysis for this food or ingredient: ${query}.
                            Include:
                            - Health Benefits
                            - Risks or Side Effects
                            - Who should avoid it`
                        }
                    ]
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            return res.status(502).json({
                error: "Groq API request failed"
            });
        }

        res.json({
            analysis: data.choices?.[0]?.message?.content || "No analysis available."
        });

    } catch (error) {
        console.error("Health analysis error:", error);

        res.status(500).json({
            error: "AI service is currently unavailable"
        });
    }
});

export default router;