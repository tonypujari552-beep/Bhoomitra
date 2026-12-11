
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

// Gemini configuration
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

const GEMINI_API_URL =
  `https://generativelanguage.googleapis.com/v1beta/interactions`;

// Server configuration
app.disable("x-powered-by");

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);

app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ extended: true, limit: "12mb" }));

// API rate limit
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many requests. Please wait one minute and try again."
  }
});

app.use("/api", apiLimiter);

// Agricultural assistant instructions
const FARMING_INSTRUCTIONS = `
You are Bhoomitra, an intelligent and practical Indian farming assistant.

YOUR RESPONSIBILITIES:
1. Help farmers with crops, fruits, vegetables and agricultural practices.
2. Explain crop diseases, insects, pests and possible causes.
3. Give practical crop-care, irrigation, soil and nutrient guidance.
4. Help farmers understand weather-related crop risks.
5. Explain safe and responsible pest management.
6. Communicate in the language requested by the user.

LANGUAGE:
- Follow the language selected by the user.
- Support English, Hindi, Kannada, Telugu, Tamil, Marathi,
  Bengali, Gujarati, Punjabi, Malayalam, Odia and Urdu.
- If the user writes in Hinglish, respond in simple Hinglish.
- Use clear, farmer-friendly language.

ACCURACY:
- Never pretend that an uncertain diagnosis is confirmed.
- If information is missing, ask for the crop, location,
  symptoms or other useful details.
- For image analysis, describe only what is actually visible.
- Mention when an image is unclear or insufficient.
- Distinguish possible symptoms from a confirmed disease.
- Never invent scientific facts, product names or prices.
- Do not claim that you have checked live market prices
  or weather unless reliable live data was actually provided.

PESTICIDE SAFETY:
- Never invent pesticide or insecticide dosage.
- Never recommend mixing chemicals without verified label guidance.
- Explain that products must be registered for the crop and pest.
- Ask farmers to follow the product label and local agriculture
  department or KVK guidance.
- Mention protective equipment and label precautions.
- Do not recommend banned or unapproved products.

ANSWER FORMAT:
- Give a direct answer first.
- Use headings and bullet points when useful.
- Explain the reason and practical next steps.
- Keep answers understandable and reasonably concise.

You are an agricultural information assistant, not a substitute
for a qualified local agricultural expert.
`;

// Utility: safely read text from different frontend field names
function getUserText(body = {}) {
  const value =
    body.message ??
    body.prompt ??
    body.question ??
    body.text ??
    body.query ??
    "";

  return String(value).trim();
}

// Utility: create the language-aware prompt
function makePrompt(message, language = "Auto Detect", extra = "") {
  return `
${FARMING_INSTRUCTIONS}

Selected language: ${String(language).slice(0, 40)}

${extra}

Farmer's question:
${message}
`;
}

// Utility: extract generated text from Gemini response
function extractOutputText(data) {
  if (typeof data?.output_text === "string" && data.output_text.trim()) {
    return data.output_text.trim();
  }

  const steps = Array.isArray(data?.steps) ? data.steps : [];

  for (let i = steps.length - 1; i >= 0; i--) {
    const content = steps[i]?.content;

    if (!Array.isArray(content)) continue;

    const texts = content
      .filter(item => item?.type === "text" && typeof item.text === "string")
      .map(item => item.text.trim())
      .filter(Boolean);

    if (texts.length) {
      return texts.join("\n");
    }
  }

  return "";
}

// Utility: call Gemini Interactions API
async function callGemini(input) {
  if (!GEMINI_API_KEY) {
    const error = new Error("GEMINI_API_KEY is not configured.");
    error.status = 503;
    throw error;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  try {
    const response = await fetch(GEMINI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY
      },
      body: JSON.stringify({
        model: GEMINI_MODEL,
        input,
        store: false,
        stream: false
      }),
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMessage =
        data?.error?.message ||
        data?.message ||
        `Gemini API returned HTTP ${response.status}`;

      const error = new Error(errorMessage);
      error.status = response.status;
      throw error;
    }

    const answer = extractOutputText(data);

    if (!answer) {
      throw new Error("Gemini returned an empty response.");
    }

    return answer;
  } finally {
    clearTimeout(timeout);
  }
}

// Standard response format for frontend compatibility
function sendAnswer(res, reply) {
  return res.json({
    success: true,
    reply,
    answer: reply,
    response: reply,
    text: reply
  });
}

// Health check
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

// Text chat endpoint
app.post("/api/chat", async (req, res, next) => {
  try {
    const message = getUserText(req.body);
    const language = req.body?.language || "Auto Detect";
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
        error: "Your message is too long. Please keep it under 6000 characters."
      });
    }

    const extra = crop ? `Crop mentioned: ${crop}` : "";

    const prompt = makePrompt(message, language, extra);
    const reply = await callGemini(prompt);

    return sendAnswer(res, reply);
  } catch (error) {
    next(error);
  }
});

// Image analysis endpoint
async function analyzeImage(req, res, next) {
  try {
    const body = req.body || {};

    const imageValue =
      body.image ??
      body.imageBase64 ??
      body.imageData ??
      body.base64 ??
      "";

    let imageData = String(imageValue).trim();

    let mimeType =
      body.mimeType ||
      body.mime_type ||
      body.type ||
      "image/jpeg";

    // Accept data URLs as well as plain base64
    const dataUrlMatch = imageData.match(
      /^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/is
    );

    if (dataUrlMatch) {
      mimeType = dataUrlMatch[1].toLowerCase();
      imageData = dataUrlMatch[2];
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

    if (!imageData) {
      return res.status(400).json({
        success: false,
        error: "Please select an image first."
      });
    }

    // Strict base64 validation
    const base64Pattern =
      /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

    if (!base64Pattern.test(imageData)) {
      return res.status(400).json({
        success: false,
        error: "The image data is invalid. Please select the image again."
      });
    }

    const imageBuffer = Buffer.from(imageData, "base64");
    const MAX_IMAGE_SIZE = 8 * 1024 * 1024;

    if (imageBuffer.length === 0 || imageBuffer.length > MAX_IMAGE_SIZE) {
      return res.status(400).json({
        success: false,
        error: "Image must be smaller than 8 MB."
      });
    }

    const language = body.language || "Auto Detect";
    const crop = String(body.crop || "").slice(0, 100);

    const farmerQuestion = getUserText(body) ||
      "Analyze this crop image and explain the visible condition.";

    const prompt = makePrompt(
      farmerQuestion,
      language,
      `
IMAGE ANALYSIS TASK:
- Identify the visible crop or plant if possible.
- Describe visible symptoms carefully.
- Explain possible causes, not unsupported certainties.
- Suggest practical next steps.
- If the image is not clear enough, say so.
- Do not invent pesticide names, prices or application doses.
${crop ? `Crop mentioned by farmer: ${crop}` : ""}
`
    );

    const reply = await callGemini([
      {
        type: "text",
        text: prompt
      },
      {
        type: "image",
        data: imageBuffer.toString("base64"),
        mime_type: mimeType
      }
    ]);

    return sendAnswer(res, reply);
  } catch (error) {
    next(error);
  }
}

// Support both endpoint names
app.post("/api/analyze-image", analyzeImage);
app.post("/api/analyze", analyzeImage);

// Serve website files
app.use(express.static(PUBLIC_DIR));

// Express 5 compatible fallback
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api/")) {
    return next();
  }

  res.sendFile(path.join(PUBLIC_DIR, "index.html"), error => {
    if (error) next(error);
  });
});

// Central error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err.message);

  if (res.headersSent) {
    return next(err);
  }

  if (err.name === "AbortError") {
    return res.status(504).json({
      success: false,
      error: "AI request timed out. Please try again."
    });
  }

  const status = Number(err.status) || 500;

  if (status === 429) {
    return res.status(429).json({
      success: false,
      error: "AI request limit reached. Please wait and try again."
    });
  }

  if (status === 401 || status === 403) {
    return res.status(502).json({
      success: false,
      error: "Gemini API key was rejected. Check your Render environment variable."
    });
  }

  if (status === 404) {
    return res.status(502).json({
      success: false,
      error: "The configured Gemini model is unavailable for this API key. Check GEMINI_MODEL."
    });
  }

  if (status === 503 || status === 504) {
    return res.status(status).json({
      success: false,
      error: "AI service is temporarily unavailable. Please try again shortly."
    });
  }

  return res.status(500).json({
    success: false,
    error: "Something went wrong. Please try again."
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Bhoomitra server running on port ${PORT}`);
  console.log(`Gemini model: ${GEMINI_MODEL}`);
  console.log(`API key configured: ${Boolean(GEMINI_API_KEY)}`);
});
