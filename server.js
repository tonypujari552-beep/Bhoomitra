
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

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(helmet({
  contentSecurityPolicy: false
}));

// Base64 image data needs additional JSON space.
app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ extended: true, limit: "12mb" }));

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL =
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const GEMINI_URL =
  `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`;

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many requests. Please try again shortly."
  }
});

app.use("/api", limiter);

// =====================================
// SHORT, OPTIMIZED FARMING INSTRUCTIONS
// =====================================

const SYSTEM_INSTRUCTION = `
You are Bhoomitra, an accurate Indian agriculture AI assistant.

Help with Indian crops, fruits, vegetables, insects, diseases,
soil, irrigation, nutrients, weather risks and farm management.

LANGUAGE:
Follow the selected language exactly.
Support English, Hindi, Hinglish, Kannada, Telugu, Tamil,
Marathi, Bengali, Gujarati, Punjabi, Malayalam, Odia and Urdu.
Auto Detect means identify the user's language.
Use simple natural farmer-friendly language.

ACCURACY:
Give direct, practical and factual answers.
Never invent facts, pesticide prices or product availability.
Do not claim uncertain disease identification is confirmed.
For images, describe only visible symptoms.
Ask for crop name or location if necessary.

PEST AND DISEASE:
Explain identification, symptoms, prevention and integrated
pest management. Include cultural, mechanical and biological
methods where appropriate.

CHEMICAL SAFETY:
Never invent pesticide dosage or chemical mixtures.
Only discuss products registered for the particular crop and pest.
Follow product labels and local agriculture department guidance.
Never invent product prices.

CROP CARE:
Explain irrigation, soil health, crop nutrition, harvesting
and post-harvest management.
Base fertilizer guidance on soil testing and local conditions.

RESPONSE:
Start with the direct answer.
Use short headings and numbered steps when useful.
Avoid unnecessary introductions and repetition.
Be accurate rather than overly confident.
`;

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

function extractGeminiText(data) {
  return (data?.candidates || [])
    .flatMap(candidate => candidate?.content?.parts || [])
    .filter(part => typeof part.text === "string")
    .map(part => part.text)
    .join("\n")
    .trim();
}

// =====================================
// GEMINI REQUEST
// =====================================

async function callGemini(parts, maxOutputTokens = 1200) {
  if (!GEMINI_API_KEY) {
    const error = new Error("Gemini API key is missing.");
    error.status = 503;
    throw error;
  }

  const controller = new AbortController();
  const started = Date.now();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 45000);

  try {
    const response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }]
        },
        contents: [{
          role: "user",
          parts
        }],
        generationConfig: {
          maxOutputTokens
        }
      }),
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error(
        "Gemini API error:",
        response.status,
        data?.error?.message || "Unknown error"
      );

      const error = new Error(
        data?.error?.message || "Gemini request failed."
      );

      error.status = response.status;
      throw error;
    }

    const answer = extractGeminiText(data);

    if (!answer) {
      const error = new Error("Gemini returned an empty answer.");
      error.status = 502;
      throw error;
    }

    console.log(`Gemini response completed in ${Date.now() - started}ms`);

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
// RESPONSE HELPER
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
  res.json({
    success: true,
    app: "Bhoomitra",
    status: "online",
    aiConfigured: Boolean(GEMINI_API_KEY),
    model: GEMINI_MODEL,
    timestamp: new Date().toISOString()
  });
});

// =====================================
// TEXT CHAT
// =====================================

app.post("/api/chat", async (req, res, next) => {
  try {
    const message = getUserText(req.body);
    const language = getLanguage(req.body);
    const crop = String(req.body?.crop || "").slice(0, 100);

    if (!message) {
      return res.status(400).json({
        success: false,
        error: "Please enter your question."
      });
    }

    if (message.length > 6000) {
      return res.status(400).json({
        success: false,
        error: "Question is too long."
      });
    }

    const prompt = `
Selected language: ${language}
${crop ? `Crop: ${crop}` : ""}

Farmer's question:
${message}

Answer directly in the selected language.
`;

    const answer = await callGemini(
      [{ text: prompt }],
      1200
    );

    return sendAnswer(res, answer);

  } catch (error) {
    next(error);
  }
});

// =====================================
// IMAGE ANALYSIS
// Accepts JSON base64 or data URL.
// =====================================

async function analyzeImage(req, res, next) {
  try {
    const body = req.body || {};

    let imageData = String(
      body.image ??
      body.imageBase64 ??
      body.imageData ??
      body.base64 ??
      ""
    ).trim();

    let mimeType = String(
      body.mimeType || body.mime_type || "image/jpeg"
    ).toLowerCase();

    const dataURL = imageData.match(
      /^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/is
    );

    if (dataURL) {
      mimeType = dataURL[1].toLowerCase();
      imageData = dataURL[2];
    }

    if (mimeType === "image/jpg") {
      mimeType = "image/jpeg";
    }

    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowed.includes(mimeType)) {
      return res.status(400).json({
        success: false,
        error: "Only JPG, PNG and WEBP are supported."
      });
    }

    if (!imageData) {
      return res.status(400).json({
        success: false,
        error: "Please select a crop image."
      });
    }

    const validBase64 =
      /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

    if (!validBase64.test(imageData)) {
      return res.status(400).json({
        success: false,
        error: "Invalid image data."
      });
    }

    const imageBuffer = Buffer.from(imageData, "base64");

    if (
      imageBuffer.length === 0 ||
      imageBuffer.length > 7 * 1024 * 1024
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
      "Analyze the visible crop condition.";

    if (question.length > 3000) {
      return res.status(400).json({
        success: false,
        error: "Question is too long."
      });
    }

    const prompt = `
Selected language: ${language}
${crop ? `Crop: ${crop}` : ""}

Farmer's question: ${question}

Analyze this image:
1. Identify the crop if possible.
2. Describe visible symptoms.
3. Explain possible causes.
4. Suggest practical prevention and management.
5. Mention uncertainty if the image is unclear.
6. Never invent chemical dosage or prices.
7. Recommend local expert confirmation when necessary.

Keep the answer clear and practical.
`;

    const answer = await callGemini([
      { text: prompt },
      {
        inlineData: {
          mimeType,
          data: imageData
        }
      }
    ], 1600);

    return sendAnswer(res, answer);

  } catch (error) {
    next(error);
  }
}

app.post("/api/analyze-image", analyzeImage);
app.post("/api/analyze", analyzeImage);

// =====================================
// STATIC FILES
// =====================================

app.use(express.static(PUBLIC_DIR));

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
// ERROR HANDLING
// =====================================

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  console.error("Application error:", error.message);

  if (error.status === 429) {
    return res.status(429).json({
      success: false,
      error: "AI request limit reached. Please try later."
    });
  }

  if (error.status === 401 || error.status === 403) {
    return res.status(502).json({
      success: false,
      error: "Gemini API authentication failed."
    });
  }

  if (error.status === 404) {
    return res.status(502).json({
      success: false,
      error: "Gemini model not found. Check GEMINI_MODEL."
    });
  }

  if (error.status === 503 || error.status === 504) {
    return res.status(error.status).json({
      success: false,
      error: "AI service is temporarily unavailable."
    });
  }

  return res.status(500).json({
    success: false,
    error: "Something went wrong. Please try again."
  });
});

// =====================================
// START
// =====================================

app.listen(PORT, () => {
  console.log("================================");
  console.log("BHOOMITRA SERVER ONLINE");
  console.log("Port:", PORT);
  console.log("Model:", GEMINI_MODEL);
  console.log("API configured:", Boolean(GEMINI_API_KEY));
  console.log("================================");
});
