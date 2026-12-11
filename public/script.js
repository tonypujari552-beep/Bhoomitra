
"use strict";

/* ==========================================
   BHOOMITRA - COMPLETE FRONTEND SCRIPT
   Compatible with the supplied index.html
========================================== */

const API = {
  chat: "/api/chat",
  image: "/api/analyze-image"
};

const $ = (id) => document.getElementById(id);

let selectedImage = null;
let isBusy = false;
let currentObjectURL = null;

/* ==========================================
   FARMING DATABASE
========================================== */

const database = {
  insects: {
    title: "Common Crop Insects",
    description: "Select an insect to understand its symptoms and management.",
    items: [
      {
        name: "Whitefly",
        scientific: "Bemisia tabaci",
        image: "https://commons.wikimedia.org/wiki/Special:FilePath/Bemisia_tabaci_from_USDA_1.jpg",
        description: "A small sap-sucking insect commonly found underneath leaves."
      },
      {
        name: "Aphids",
        scientific: "Aphidoidea",
        image: "https://commons.wikimedia.org/wiki/Special:FilePath/Aphididae.jpg",
        description: "Small sap-feeding insects that may also spread plant viruses."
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
    ]
  },

  diseases: {
    title: "Crop Diseases",
    description: "Select a disease to learn about symptoms and possible causes.",
    items: [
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
        description: "Yellow patches and growth often visible on leaf undersides."
      },
      {
        name: "Rust Disease",
        image: "https://commons.wikimedia.org/wiki/Special:FilePath/Plant_rust.jpg",
        description: "Rust-coloured spots or pustules on leaves."
      }
    ]
  },

  care: {
    title: "Crop Care",
    description: "Explore practical methods for better everyday farm management.",
    items: [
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
    ]
  }
};

/* ==========================================
   LANGUAGE
========================================== */

function getLanguage() {
  return $("language")?.value || "auto";
}

/* ==========================================
   IMAGE FALLBACK
========================================== */

function setImageFallback(img) {
  img.onerror = null;
  img.src = "https://placehold.co/600x400/e8f5e9/245b35?text=Bhoomitra";
}

/* ==========================================
   CHAT MESSAGES
========================================== */

function addMessage(message, sender = "assistant") {
  const chat = $("chat-messages");
  if (!chat) return;

  const bubble = document.createElement("div");

  bubble.className = sender === "user"
    ? "message user-message"
    : "message assistant-message";

  bubble.textContent = message;

  chat.appendChild(bubble);
  chat.scrollTop = chat.scrollHeight;
}

function showTyping() {
  const chat = $("chat-messages");
  if (!chat) return;

  removeTyping();

  const typing = document.createElement("div");
  typing.id = "typing-indicator";
  typing.className = "message assistant-message";
  typing.textContent = "Bhoomitra is thinking...";

  chat.appendChild(typing);
  chat.scrollTop = chat.scrollHeight;
}

function removeTyping() {
  $("typing-indicator")?.remove();
}

/* ==========================================
   API RESPONSE
========================================== */

async function getAIResponse(response) {
  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.message ||
      `Server error ${response.status}`
    );
  }

  const answer =
    data.answer ||
    data.reply ||
    data.response ||
    data.message ||
    data.text ||
    data.result;

  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("The AI returned an empty response.");
  }

  return answer.trim();
}

/* ==========================================
   IMAGE TO BASE64
========================================== */

function convertImageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read the selected image."));
      }
    };

    reader.onerror = () => {
      reject(new Error("Image reading failed."));
    };

    reader.readAsDataURL(file);
  });
}

/* ==========================================
   MAIN AI REQUEST
========================================== */

async function sendRequest(message, image = null) {
  if (isBusy) return;

  const cleanMessage = String(message || "").trim();

  if (!cleanMessage && !image) {
    addMessage("Please enter a question or select an image.");
    return;
  }

  if (image && image.size > 7 * 1024 * 1024) {
    addMessage("Please select an image smaller than 7 MB.");
    return;
  }

  isBusy = true;
  showTyping();

  try {
    const endpoint = image ? API.image : API.chat;

    const payload = {
      message: cleanMessage || "Please analyze this crop image.",
      language: getLanguage()
    };

    if (image) {
      payload.image = await convertImageToBase64(image);
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const answer = await getAIResponse(response);

    removeTyping();
    addMessage(answer, "assistant");

  } catch (error) {
    removeTyping();

    console.error("Bhoomitra API error:", error);

    addMessage(
      `Sorry, something went wrong: ${error.message}. Please try again.`
    );

  } finally {
    isBusy = false;
  }
}

/* ==========================================
   EXPLORER OPEN / CLOSE
========================================== */

function openExplorer(section) {
  const data = database[section];

  if (!data) return;

  const explorer = $("explorer");
  const grid = $("explorer-grid");
  const detail = $("detail-panel");

  if (!explorer || !grid || !detail) return;

  $("explorer-title").textContent = data.title;
  $("explorer-description").textContent = data.description;

  detail.hidden = true;
  detail.innerHTML = "";
  grid.innerHTML = "";

  data.items.forEach((item, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "explorer-card";

    const img = document.createElement("img");
    img.src = item.image;
    img.alt = item.name;
    img.loading = "lazy";
    img.onerror = () => setImageFallback(img);

    const info = document.createElement("div");
    info.className = "explorer-card-info";

    const heading = document.createElement("h3");
    heading.textContent = item.name;

    const description = document.createElement("p");
    description.textContent = item.description;

    const action = document.createElement("span");
    action.textContent = "View details →";

    info.append(heading, description, action);
    card.append(img, info);

    card.addEventListener("click", () => {
      showItemDetails(section, item);
    });

    grid.appendChild(card);
  });

  explorer.hidden = false;
  explorer.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function closeExplorer() {
  $("explorer").hidden = true;
}

/* ==========================================
   ITEM DETAILS
========================================== */

function showItemDetails(section, item) {
  const detail = $("detail-panel");
  if (!detail) return;

  detail.innerHTML = "";

  const heading = document.createElement("h3");
  heading.textContent = item.name;

  const description = document.createElement("p");
  description.textContent = item.description;

  const scientific = document.createElement("p");

  if (item.scientific) {
    scientific.textContent = `Scientific group/name: ${item.scientific}`;
  }

  const button = document.createElement("button");
  button.type = "button";
  button.className = "primary-link";
  button.textContent = "Get AI guidance →";

  button.addEventListener("click", () => {
    const prompts = {
      insects: "crop insect",
      diseases: "crop disease",
      care: "crop care topic"
    };

    const prompt = `
I am an Indian farmer. Explain this ${prompts[section]}.

Name: ${item.name}
Description: ${item.description}
${item.scientific ? `Scientific name: ${item.scientific}` : ""}

Respond in ${getLanguage()}.

Please explain:
1. Identification and symptoms.
2. Crops commonly affected or relevant.
3. Possible causes.
4. Prevention and management.
5. When to contact an agricultural expert.

Do not invent pesticide names, doses or prices.
Do not claim a diagnosis is certain without sufficient evidence.
`;

    addMessage(`Tell me about ${item.name}.`, "user");

    $("chat-input").value = "";
    sendRequest(prompt);

    $("assistant").scrollIntoView({
      behavior: "smooth"
    });
  });

  detail.append(heading);

  if (item.scientific) {
    detail.append(scientific);
  }

  detail.append(description, button);
  detail.hidden = false;

  detail.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });
}

/* ==========================================
   IMAGE PREVIEW
========================================== */

function updateImagePreview(file) {
  const preview = $("image-preview");
  const img = $("preview-image");

  if (!preview || !img) return;

  if (currentObjectURL) {
    URL.revokeObjectURL(currentObjectURL);
    currentObjectURL = null;
  }

  if (!file) {
    preview.hidden = true;
    img.removeAttribute("src");
    return;
  }

  currentObjectURL = URL.createObjectURL(file);
  img.src = currentObjectURL;
  preview.hidden = false;
}

function removeSelectedImage() {
  selectedImage = null;

  const input = $("image-input");
  if (input) input.value = "";

  updateImagePreview(null);
}

/* ==========================================
   IMAGE SELECTION
========================================== */

function handleImageSelection(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    addMessage("Please select a valid image.");
    event.target.value = "";
    return;
  }

  if (file.size > 7 * 1024 * 1024) {
    addMessage("Image size must be below 7 MB.");
    event.target.value = "";
    return;
  }

  selectedImage = file;
  updateImagePreview(file);
}

/* ==========================================
   CHAT FORM
========================================== */

async function handleChatSubmit(event) {
  event.preventDefault();

  if (isBusy) return;

  const input = $("chat-input");
  if (!input) return;

  const message = input.value.trim();
  const image = selectedImage;

  if (!message && !image) {
    addMessage("Please enter a question or upload a crop image.");
    return;
  }

  if (message) {
    addMessage(message, "user");
  } else {
    addMessage("Please analyze my selected crop image.", "user");
  }

  input.value = "";

  removeSelectedImage();

  await sendRequest(message, image);
}

/* ==========================================
   CLEAR CHAT
========================================== */

function clearChat() {
  const chat = $("chat-messages");
  if (!chat) return;

  chat.innerHTML = "";

  addMessage(
    "Namaste! How can I help with your farming today?"
  );
}

/* ==========================================
   EVENT CONNECTIONS
========================================== */

function initializeBhoomitra() {
  // Farming tool cards
  document.querySelectorAll("[data-section]").forEach((button) => {
    button.addEventListener("click", () => {
      openExplorer(button.dataset.section);
    });
  });

  // Close explorer
  $("close-explorer")?.addEventListener("click", closeExplorer);

  // Chat form
  $("chat-form")?.addEventListener("submit", handleChatSubmit);

  // Image upload
  $("image-input")?.addEventListener("change", handleImageSelection);

  // Remove image
  $("remove-image")?.addEventListener("click", removeSelectedImage);

  // Keyboard submit
  $("chat-input")?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      $("chat-form")?.requestSubmit();
    }
  });

  // Initial welcome message
  if (!$("chat-messages")?.children.length) {
    clearChat();
  }

  console.log("Bhoomitra is ready.");
}

document.addEventListener("DOMContentLoaded", initializeBhoomitra);
