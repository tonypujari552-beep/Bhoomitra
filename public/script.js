
"use strict";

/* =========================================
   BHOOMITRA - COMPLETE FRONTEND JAVASCRIPT
========================================= */

const $ = (id) => document.getElementById(id);

const API = {
  chat: "/api/chat",
  image: "/api/analyze-image"
};

let selectedImage = null;
let isBusy = false;

/* =========================================
   LANGUAGE SUPPORT
========================================= */

const languageNames = {
  auto: "Auto Detect",
  English: "English",
  Hindi: "हिन्दी",
  Kannada: "ಕನ್ನಡ",
  Telugu: "తెలుగు",
  Tamil: "தமிழ்",
  Marathi: "मराठी",
  Bengali: "বাংলা",
  Gujarati: "ગુજરાતી",
  Punjabi: "ਪੰਜਾਬੀ",
  Malayalam: "മലയാളം",
  Odia: "ଓଡ଼ିଆ",
  Urdu: "اردو",
  Japanese: "日本語"
};

function getLanguage() {
  return $("languageSelect")?.value || "English";
}

/* =========================================
   INSECT DATABASE
========================================= */

const insects = [
  {
    name: "Whitefly",
    scientific: "Bemisia tabaci",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Bemisia_tabaci_from_USDA_1.jpg",
    description: "A small sap-sucking insect commonly found under leaves."
  },
  {
    name: "Aphids",
    scientific: "Aphidoidea",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Aphididae.jpg",
    description: "Small insects that feed on plant sap and may spread viruses."
  },
  {
    name: "Thrips",
    scientific: "Thysanoptera",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Thrips.jpg",
    description: "Tiny insects that can cause silvery patches and leaf damage."
  },
  {
    name: "Mealybug",
    scientific: "Pseudococcidae",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Mealybug.jpg",
    description: "Soft-bodied insects often covered with a white waxy coating."
  },
  {
    name: "Leaf Miner",
    scientific: "Agromyzidae",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Leaf_miner_damage.jpg",
    description: "Larvae that feed inside leaves and create winding trails."
  },
  {
    name: "Caterpillar",
    scientific: "Lepidoptera larvae",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Caterpillar.jpg",
    description: "Larvae that may chew leaves, stems and fruits."
  }
];

/* =========================================
   CROP DISEASE DATABASE
========================================= */

const diseases = [
  {
    name: "Leaf Spot",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Leaf_spot.jpg",
    description: "Dark or brown spots appearing on leaves."
  },
  {
    name: "Powdery Mildew",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Powdery_mildew.jpg",
    description: "White powder-like growth on plant surfaces."
  },
  {
    name: "Downy Mildew",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Downy_mildew.jpg",
    description: "Yellow patches and fungal growth, often on leaf undersides."
  },
  {
    name: "Rust Disease",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Plant_rust.jpg",
    description: "Rust-coloured spots or pustules on leaves."
  }
];

/* =========================================
   CROP CARE DATABASE
========================================= */

const cropCare = [
  {
    name: "Soil Health",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800",
    description: "Soil testing, organic matter and balanced nutrients."
  },
  {
    name: "Water Management",
    image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800",
    description: "Efficient irrigation and avoiding water stress."
  },
  {
    name: "Crop Nutrition",
    image: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=800",
    description: "Crop-specific nutrient planning based on soil testing."
  },
  {
    name: "Weed Management",
    image: "https://images.unsplash.com/photo-1499529112087-3cb3b73cec95?w=800",
    description: "Identify weeds and manage them at the right growth stage."
  }
];

/* =========================================
   SAFE IMAGE FALLBACK
========================================= */

function imageFallback(img) {
  img.onerror = null;
  img.src = "https://placehold.co/600x400/e8f5e9/245b35?text=Bhoomitra";
}

/* =========================================
   GENERIC GALLERY RENDERER
========================================= */

function renderGallery(containerId, items, type) {
  const container = $(containerId);
  if (!container) return;

  container.innerHTML = "";

  items.forEach((item) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "gallery-card";

    const img = document.createElement("img");
    img.src = item.image;
    img.alt = item.name;
    img.loading = "lazy";
    img.onerror = () => imageFallback(img);

    const title = document.createElement("h3");
    title.textContent = item.name;

    const description = document.createElement("p");
    description.textContent = item.description;

    card.append(img, title, description);

    card.addEventListener("click", () => {
      if (type === "insect") {
        askAboutItem("insect", item);
      } else if (type === "disease") {
        askAboutItem("crop disease", item);
      } else {
        askAboutItem("crop care topic", item);
      }
    });

    container.appendChild(card);
  });
}

/* =========================================
   ITEM DETAILS THROUGH AI
========================================= */

function askAboutItem(type, item) {
  const message = `
Explain the following ${type} for an Indian farmer.

Name: ${item.name}
Scientific name: ${item.scientific || "Not specified"}
Description: ${item.description}

Respond in ${getLanguage()}.

Include:
1. Identification signs
2. Crops commonly affected
3. Prevention methods
4. Safe management options
5. Whether expert confirmation is needed

Do not guess pesticide names, doses or prices.
If chemical treatment is discussed, advise checking the product label
and consulting a local agriculture expert.
`;

  const chatInput = $("chatInput");
  if (chatInput) chatInput.value = message;

  sendRequest(message, null);
}

/* =========================================
   CHAT MESSAGE UI
========================================= */

function addMessage(text, sender = "bot") {
  const chatBox = $("chatMessages") ||
                  $("chatBox") ||
                  $("messages");

  if (!chatBox) return;

  const message = document.createElement("div");
  message.className = `message ${sender}-message`;
  message.textContent = text;

  chatBox.appendChild(message);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function showTyping() {
  const chatBox = $("chatMessages") ||
                  $("chatBox") ||
                  $("messages");

  if (!chatBox) return;

  const typing = document.createElement("div");
  typing.id = "typingIndicator";
  typing.className = "message bot-message";
  typing.textContent = "Bhoomitra is thinking...";

  chatBox.appendChild(typing);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function hideTyping() {
  $("typingIndicator")?.remove();
}

/* =========================================
   API RESPONSE HANDLER
========================================= */

async function readResponse(response) {
  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("Server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      data.error || data.message || `Server error: ${response.status}`
    );
  }

  const answer =
    data.answer ||
    data.reply ||
    data.response ||
    data.message ||
    data.text ||
    data.result;

  if (!answer) {
    throw new Error("AI returned an empty response.");
  }

  return answer;
}

/* =========================================
   IMAGE TO BASE64
========================================= */

function imageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Unable to read image."));
        return;
      }

      resolve(reader.result);
    };

    reader.onerror = () => reject(
      new Error("Image reading failed.")
    );

    reader.readAsDataURL(file);
  });
}

/* =========================================
   MAIN CHAT + GEMINI IMAGE ANALYSIS
========================================= */

async function sendRequest(message, image = null) {
  if (isBusy) return;

  const cleanMessage = String(message || "").trim();

  if (!cleanMessage && !image) {
    addMessage("Please enter a question or select an image.", "bot");
    return;
  }

  if (image && image.size > 7 * 1024 * 1024) {
    addMessage("Please select an image smaller than 7 MB.", "bot");
    return;
  }

  isBusy = true;
  showTyping();

  try {
    let endpoint = API.chat;

    const payload = {
      message: cleanMessage,
      language: getLanguage()
    };

    if (image) {
      endpoint = API.image;
      payload.image = await imageToBase64(image);
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const answer = await readResponse(response);

    hideTyping();
    addMessage(answer, "bot");

  } catch (error) {
    hideTyping();

    addMessage(
      `Sorry, something went wrong: ${error.message}. Please try again.`,
      "bot"
    );

    console.error("Bhoomitra API error:", error);

  } finally {
    isBusy = false;
  }
}

/* =========================================
   SEND CHAT MESSAGE
========================================= */

function handleSendMessage() {
  const input = $("chatInput");
  if (!input) return;

  const message = input.value.trim();
  if (!message) return;

  addMessage(message, "user");
  input.value = "";

  const image = selectedImage;
  selectedImage = null;

  if ($("imagePreview")) {
    $("imagePreview").innerHTML = "";
  }

  sendRequest(message, image);
}

/* =========================================
   IMAGE SELECTION + PREVIEW
========================================= */

function handleImageSelection(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    addMessage("Please select a valid image file.", "bot");
    event.target.value = "";
    return;
  }

  if (file.size > 7 * 1024 * 1024) {
    addMessage("Image size must be below 7 MB.", "bot");
    event.target.value = "";
    return;
  }

  selectedImage = file;

  const preview = $("imagePreview");
  if (!preview) return;

  preview.innerHTML = "";

  const img = document.createElement("img");
  img.src = URL.createObjectURL(file);
  img.alt = "Selected crop image";
  img.style.maxWidth = "150px";
  img.style.borderRadius = "12px";

  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Remove image";

  remove.addEventListener("click", () => {
    URL.revokeObjectURL(img.src);
    selectedImage = null;
    preview.innerHTML = "";

    const input = $("imageInput") || $("cameraInput");
    if (input) input.value = "";
  });

  preview.append(img, remove);
}

/* =========================================
   IMAGE ANALYSIS BUTTON
========================================= */

function analyzeSelectedImage() {
  if (!selectedImage) {
    addMessage("Please select a crop image first.", "bot");
    return;
  }

  const prompt =
    `Analyze this crop image carefully. Identify visible symptoms, ` +
    `possible pest or disease, confidence and alternative causes. ` +
    `Give safe prevention and management suggestions in ${getLanguage()}. ` +
    `Do not claim certainty from an unclear image.`;

  addMessage("Please analyze my selected crop image.", "user");

  const image = selectedImage;
  selectedImage = null;

  if ($("imagePreview")) $("imagePreview").innerHTML = "";

  sendRequest(prompt, image);
}

/* =========================================
   CLEAR CHAT
========================================= */

function clearChat() {
  const chatBox = $("chatMessages") ||
                  $("chatBox") ||
                  $("messages");

  if (chatBox) chatBox.innerHTML = "";

  addMessage(
    "Welcome to Bhoomitra! Ask me about crops, insects, diseases and crop care.",
    "bot"
  );
}

/* =========================================
   BUTTON CONNECTIONS
========================================= */

function connectButton(ids, callback) {
  ids.forEach((id) => {
    const element = $(id);
    if (!element) return;

    element.addEventListener("click", callback);
  });
}

/* =========================================
   INITIALIZATION
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  renderGallery("insectGallery", insects, "insect");
  renderGallery("diseaseGallery", diseases, "disease");
  renderGallery("cropCareGallery", cropCare, "care");

  connectButton(
    ["sendBtn", "sendButton", "chatSend"],
    handleSendMessage
  );

  connectButton(
    ["clearBtn", "clearChatBtn"],
    clearChat
  );

  connectButton(
    ["analyzeBtn", "analyzeImageBtn"],
    analyzeSelectedImage
  );

  connectButton(
    ["cameraBtn", "galleryBtn"],
    () => {
      ($("imageInput") || $("cameraInput"))?.click();
    }
  );

  const imageInput = $("imageInput") || $("cameraInput");

  imageInput?.addEventListener(
    "change",
    handleImageSelection
  );

  $("chatInput")?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  });

  clearChat();

  console.log("Bhoomitra initialized successfully.");
});
