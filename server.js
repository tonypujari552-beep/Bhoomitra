
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({
  contentSecurityPolicy: false
}));

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(morgan("combined"));

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    service: "Fasal Mitra Pro",
    status: "online"
  });
});

app.post("/api/ask", async (req, res) => {
  try {
    const { question, language = "English" } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter your farming question."
      });
    }

    if (question.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Question is too long. Maximum 5000 characters."
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        success: false,
        message: "AI service is not configured."
      });
    }

    const genAI = new GoogleGenerativeAI(
      process.env.GEMINI_API_KEY
    );

    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash"
    });

    const prompt = `
You are Fasal Mitra Pro, an agricultural assistant.

Answer the farmer in ${language}.

Instructions:
- Give practical and easy-to-understand farming guidance.
- Identify crops, pests and diseases carefully.
- Never invent pesticide prices or product availability.
- Recommend chemical treatments only when identification is sufficiently reliable.
- Explain that pesticide labels and local agricultural expert guidance must be followed.
- Mention safe, integrated pest management options.
- If information is insufficient, ask for more details.
- Never pretend that an uncertain diagnosis is confirmed.

Farmer's question:
${question.trim()}
`;

    const result = await model.generateContent(prompt);
    const answer = result.response.text();

    return res.json({
      success: true,
      answer,
      language
    });

  } catch (error) {
    console.error("AI ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: "AI service is temporarily unavailable. Please try again."
    });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Fasal Mitra Pro running on port ${PORT}`);
});
