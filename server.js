
"use strict";

import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, "public");

// =====================================
// GEMINI CONFIGURATION
// =====================================

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

const GEMINI_URL =
  `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`;

// =====================================
// SERVER CONFIGURATION
// =====================================

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);

app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ extended: true, limit: "12mb" }));

// =====================================
// RATE LIMIT
// =====================================

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many requests. Please wait and try again."
  }
});

app.use("/api", apiLimiter);

// =====================================
// BHOOMITRA AI INSTRUCTIONS
// =====================================

const SYSTEM_INSTRUCTION = `
You are Bhoomitra, an intelligent Indian agriculture assistant.

YOUR PURPOSE:
Help farmers understand crops, vegetables, fruits, insects,
plant diseases, soil, irrigation, nutrients, weather risks
and responsible farming practices.

LANGUAGE:
- Follow the language selected by the user.
- Support English, Hindi, Kannada, Telugu, Tamil, Marathi,
  Bengali, Gujarati, Punjabi, Malayalam, Odia and Urdu.
- Understand Hinglish and Roman Hindi.
- If language is Auto Detect, identify the user's language.
- Use simple, natural, farmer-friendly language.
- Do not unnecessarily mix languages.

ACCURACY:
- Give factual, practical and clear answers.
- Never invent scientific facts, product names or prices.
- Never claim a diagnosis is certain when evidence is insufficient.
- For crop images, describe only visible details.
- Distinguish possible symptoms from confirmed diseases.
- Ask for crop name, location or more details when necessary.
- Mention uncertainty honestly.

INSECT AND DISEASE GUIDANCE:
- Explain identification and visible symptoms.
- Explain possible crop damage.
- Include prevention and integrated management.
- Explain cultural, mechanical and biological options where relevant.
- Recommend local expert confirmation when appropriate.

CHEMICAL SAFETY:
- Never invent pesticide or fungicide dosage.
- Never recommend unverified chemical mixtures.
- Mention only products registered for the specific crop and pest.
- Follow the product label and local agriculture department guidance.
- Explain appropriate protective precautions.
- Never invent product prices or claim to have checked live prices.

CROP CARE:
- Explain soil preparation, sowing, irrigation,
  nutrients, weed management and harvesting.
- Fertilizer recommendations must consider soil testing
  and local agricultural conditions.

ANSWER STYLE:
- Start with the direct answer.
- Use useful headings and numbered steps.
- Keep explanations understandable.
- Be helpful without pretending to be a human expert.

You are an agricultural information assistant.
`;

// =====================================
// INPUT HELPERS
// =====================================

function getUserText(body = {}) {
  return String(
    body.message ??
    body.prompt ??
    body.question ??
    body.text ??
    body.query ??
    ""
  ).trim();
}

function getLanguage(body = {}) {
  return String(body.language || "Auto Detect").slice(0, 40);
}

// =====================================
// GEMINI RESPONSE EXTRACTION
// =====================================

function extractGeminiText(data) {
  const candidates = data?.candidates || [];

  for (const candidate of candidates) {
    const parts = candidate?.content?.parts || [];

    const answer = parts
      .filter(part => typeof part.text === "string")
      .map(part => part.text)
      .join("\n")
      .trim();

    if (answer) return answer;
  }

  return "";
}

// =====================================
// GEMINI API REQUEST
// =====================================

async function callGemini(contents) {
  if (!GEMINI_API_KEY) {
    const error = new Error("Gemini API key is missing.");
    error.status = 503;
    throw error;
  }

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 60000);

  try {
    const response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            { text: SYSTEM_INSTRUCTION }
          ]
        },
        contents: [
          {
            role: "user",
            parts: contents
          }
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 4096
        }
      }),
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error(
        "Gemini API error:",
        response.status,
        data?.error?.message || "Unknown API error"
      );

      const error = new Error(
        data?.error?.message || "Gemini API request failed."
      );

      error.status = response.status;
      throw error;
    }

    const answer = extractGeminiText(data);

    if (!answer) {
      throw new Error("Gemini returned an empty response.");
    }

    return answer;

  } catch (error) {
    if (error.name === "AbortError") {
      const timeoutError = new Error("Gemini request timed out.");
      timeoutError.status = 504;
      throw timeoutError;
    }

    throw error;

  } finally {
    clearTimeout(timeout);
  }
}

// =====================================
// API RESPONSE
// =====================================

function sendAnswer(res, answer) {
  return res.json({
    success: true,
    answer,
    reply: answer,
    response: answer,
    text: answer
  });
}

// =====================================
// HEALTH CHECK
// =====================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    app: "Bhoomitra",
    status: "online",
    aiConfigured: Boolean(GEMINI_API_KEY),
    model: GEMINI_MODEL,
    timestamp: new Date().toISOString()
  });
});

// =====================================
// TEXT CHAT API
// =====================================

app.post("/api/chat", async (req, res, next) => {
  try {
    const message = getUserText(req.body);
    const language = getLanguage(req.body);
    const crop = String(req.body?.crop || "").slice(0, 100);

    if (!message) {
      return res.status(400).json({
        success: false,
        error: "Please enter your farming question."
      });
    }

    if (message.length > 6000) {
      return res.status(400).json({
        success: false,
        error: "Message is too long. Maximum 6000 characters."
      });
    }

    const prompt = `
Selected language: ${language}
${crop ? `Crop: ${crop}` : ""}

Farmer's question:
${message}
`;

    const answer = await callGemini([
      { text: prompt }
    ]);

    return sendAnswer(res, answer);

  } catch (error) {
    next(error);
  }
});

// =====================================
// IMAGE ANALYSIS API
// =====================================

async function analyzeImage(req, res, next) {
  try {
    const body = req.body || {};

    const imageValue =
      body.image ??
      body.imageBase64 ??
      body.imageData ??
      body.base64 ??
      "";

    let imageBase64 = String(imageValue).trim();

    let mimeType =
      String(body.mimeType || body.mime_type || "image/jpeg")
        .toLowerCase();

    // Support base64 data URLs too
    const dataURL = imageBase64.match(
      /^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/is
    );

    if (dataURL) {
      mimeType = dataURL[1].toLowerCase();
      imageBase64 = dataURL[2];
    }

    if (mimeType === "image/jpg") {
      mimeType = "image/jpeg";
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(mimeType)) {
      return res.status(400).json({
        success: false,
        error: "Only JPG, PNG and WEBP images are supported."
      });
    }

    if (!imageBase64) {
      return res.status(400).json({
        success: false,
        error: "Please select an image."
      });
    }

    const base64Pattern =
      /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

    if (!base64Pattern.test(imageBase64)) {
      return res.status(400).json({
        success: false,
        error: "Invalid image data. Please select the image again."
      });
    }

    const imageBuffer = Buffer.from(imageBase64, "base64");

    const MAX_IMAGE_SIZE = 7 * 1024 * 1024;

    if (
      imageBuffer.length === 0 ||
      imageBuffer.length > MAX_IMAGE_SIZE
    ) {
      return res.status(400).json({
        success: false,
        error: "Image must be smaller than 7 MB."
      });
    }

    const language = getLanguage(body);
    const crop = String(body.crop || "").slice(0, 100);

    const question =
      getUserText(body) ||
      "Identify and analyze the visible crop condition.";

    if (question.length > 3000) {
      return res.status(400).json({
        success: false,
        error: "Image analysis question is too long."
      });
    }

    const prompt = `
Selected language: ${language}

${crop ? `Crop mentioned: ${crop}` : ""}

Farmer's question:
${question}

IMAGE ANALYSIS:
1. Identify the crop if possible.
2. Describe visible symptoms.
3. Explain possible causes.
4. Explain possible insect or disease problems.
5. Suggest practical prevention and management.
6. Mention if the image is unclear.
7. Do not claim certainty without sufficient evidence.
8. Do not invent pesticide names, prices or dosage.
9. Explain when local expert confirmation is needed.
`;

    const answer = await callGemini([
      { text: prompt },
      {
        inlineData: {
          mimeType,
          data: imageBuffer.toString("base64")
        }
      }
    ]);

    return sendAnswer(res, answer);

  } catch (error) {
    next(error);
  }
}

// Support both frontend endpoint names
app.post("/api/analyze-image", analyzeImage);
app.post("/api/analyze", analyzeImage);

// =====================================
// STATIC WEBSITE
// =====================================

app.use(express.static(PUBLIC_DIR));

// Express 5 compatible fallback
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api/")) {
    return next();
  }

  res.sendFile(
    path.join(PUBLIC_DIR, "index.html"),
    error => {
      if (error) next(error);
    }
  );
});

// =====================================
// ERROR HANDLER
// =====================================

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  console.error("Application error:", error.message);

  if (error.status === 429) {
    return res.status(429).json({
      success: false,
      error: "AI request limit reached. Please wait and try again."
    });
  }

  if (error.status === 400) {
    return res.status(502).json({
      success: false,
      error: "Gemini rejected the request. Check the model and API settings."
    });
  }

  if (error.status === 401 || error.status === 403) {
    return res.status(502).json({
      success: false,
      error: "Gemini API key was rejected. Check your Render environment variable."
    });
  }

  if (error.status === 404) {
    return res.status(502).json({
      success: false,
      error: "Gemini model not found. Check GEMINI_MODEL availability."
    });
  }

  if (error.status === 503 || error.status === 504) {
    return res.status(error.status).json({
      success: false,
      error: "AI service is temporarily unavailable. Please try again."
    });
  }

  return res.status(500).json({
    success: false,
    error: "Something went wrong. Please try again."
  });
});

// =====================================
// START SERVER
// =====================================

app.listen(PORT, () => {
  console.log("=================================");
  console.log("BHOOMITRA SERVER STARTED");
  console.log(`Port: ${PORT}`);
  console.log(`Gemini model: ${GEMINI_MODEL}`);
  console.log(`API key configured: ${Boolean(GEMINI_API_KEY)}`);
  console.log("=================================");
});
