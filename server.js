
import express from "express";
import dotenv from "dotenv";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { GoogleGenAI } from "@google/genai";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

app.use(express.json({ limit: "12mb" }));
app.use(express.static(path.join(__dirname, "public")));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 25,
  standardHeaders: "draft-7",
  legacyHeaders: false
});

app.use("/api/", limiter);

const apiKey = process.env.GEMINI_API_KEY;

const ai = apiKey
  ? new GoogleGenAI({ apiKey })
  : null;

const PRIMARY_MODEL =
  process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";

const BACKUP_MODEL =
  process.env.GEMINI_BACKUP_MODEL || "gemini-2.5-flash";

const SYSTEM_PROMPT = `
You are Bhoomitra, an intelligent agricultural assistant.

Your purpose is to help farmers with:
1. Crop cultivation.
2. Insect identification.
3. Crop disease identification.
4. Crop care.
5. Soil health.
6. Irrigation.
7. Fertilizers.
8. Pest management.
9. Weather-related farming guidance.

RULES:

- Respond in the user's requested language.
- Use simple, understandable language.
- Be accurate and practical.
- Never invent scientific facts.
- Clearly mention uncertainty when identification is uncertain.
- For image analysis, describe visible evidence.
- Distinguish between insect damage and disease symptoms.
- Never claim a diagnosis is certain from an unclear image.
- Recommend checking local agricultural extension guidance.
- Do not invent pesticide prices or product availability.
- Give pesticide information only with appropriate safety precautions.
- Never recommend mixing pesticides without verified label instructions.
- Explain prevention and integrated pest management.
- Structure answers with headings and bullet points.
- Use clear, readable formatting.
`;

async function generateAI(prompt, image = null) {
  if (!ai) {
    throw new Error("AI_API_KEY_MISSING");
  }

  const contents = [];

  if (image) {
    contents.push({
      inlineData: {
        mimeType: image.mimeType,
        data: image.data
      }
    });
  }

  contents.push({
    text: `${SYSTEM_PROMPT}\n\nUser question:\n${prompt}`
  });

  let lastError;

  for (const model of [PRIMARY_MODEL, BACKUP_MODEL]) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          temperature: 0.2,
          maxOutputTokens: 1800
        }
      });

      const answer = response.text;

      if (!answer) {
        throw new Error("EMPTY_AI_RESPONSE");
      }

      return {
        answer,
        model
      };

    } catch (error) {
      lastError = error;
      console.error(`Model ${model} failed:`, error.message);
    }
  }

  throw lastError || new Error("AI_UNAVAILABLE");
}

app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    service: "Bhoomitra",
    aiConfigured: Boolean(ai)
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, language = "English" } = req.body;

    if (!message || typeof message !== "string" ||
        message.length > 5000) {
      return res.status(400).json({
        success: false,
        error: "Please enter a valid message."
      });
    }

    const result = await generateAI(
      `Respond in ${language}.\n${message}`
    );

    res.json({
      success: true,
      answer: result.answer,
      model: result.model
    });

  } catch (error) {
    console.error("Chat error:", error.message);

    res.status(503).json({
      success: false,
      error: "AI service is temporarily unavailable. Please try again."
    });
  }
});

app.post("/api/analyze-image", async (req, res) => {
  try {
    const { image, mimeType, question, language = "English" } = req.body;

    if (!image || !mimeType) {
      return res.status(400).json({
        success: false,
        error: "Please upload an image."
      });
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
      return res.status(400).json({
        success: false,
        error: "Only JPEG, PNG and WEBP images are supported."
      });
    }

    const cleanImage = image.replace(
      /^data:image\/(jpeg|png|webp);base64,/,
      ""
    );

    if (
      !/^[A-Za-z0-9+/]*={0,2}$/.test(cleanImage) ||
      cleanImage.length > 10 * 1024 * 1024
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid or oversized image."
      });
    }

    const result = await generateAI(
      `Respond in ${language}.
       Analyze this agricultural image.
       ${question || "Identify visible crop, insect or disease symptoms."}
       Explain:
       1. What is visible?
       2. Possible identification.
       3. Confidence and uncertainty.
       4. Symptoms or evidence.
       5. Safe management and prevention.
       6. Whether expert confirmation is needed.`,
      {
        mimeType,
        data: cleanImage
      }
    );

    res.json({
      success: true,
      answer: result.answer,
      model: result.model
    });

  } catch (error) {
    console.error("Image analysis error:", error.message);

    res.status(503).json({
      success: false,
      error: "Image analysis is temporarily unavailable."
    });
  }
});

app.get("*", (req, res) => {
  res.sendFile(
    path.join(__dirname, "public", "index.html")
  );
});

app.listen(PORT, () => {
  console.log(`Bhoomitra running on port ${PORT}`);
});
