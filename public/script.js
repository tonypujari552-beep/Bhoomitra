
"use strict";

/* =====================================
   BHOOMITRA - MAIN JAVASCRIPT
===================================== */

const $ = (id) => document.getElementById(id);

const API = {
  chat: "/api/chat",
  image: "/api/analyze-image"
};

let selectedImage = null;
let isBusy = false;


/* =====================================
   INSECT DATABASE
===================================== */

const insects = [
  {
    name: "Aphids",
    emoji: "🐜",
    image: "https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?w=500",
    crop: "Vegetables, cotton and many other crops",
    prompt: "Explain aphid identification, symptoms, prevention and integrated pest management."
  },
  {
    name: "Whitefly",
    emoji: "🦟",
    image: "https://images.unsplash.com/photo-1574170593380-1f5d0e7c1b9d?w=500",
    crop: "Tomato, cotton and vegetables",
    prompt: "Explain whitefly identification, symptoms and integrated pest management."
  },
  {
    name: "Fall Armyworm",
    emoji: "🐛",
    image: "https://images.unsplash.com/photo-1504545102780-26774c1bb073?w=500",
    crop: "Mainly maize",
    prompt: "Explain fall armyworm identification, crop damage and safe management."
  },
  {
    name: "Stem Borer",
    emoji: "🐛",
    image: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=500",
    crop: "Rice and other cereal crops",
    prompt: "Explain stem borer symptoms and integrated management."
  },
  {
    name: "Thrips",
    emoji: "🦗",
    image: "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?w=500",
    crop: "Chilli, onion and vegetables",
    prompt: "Explain thrips identification, symptoms and prevention."
  },
  {
    name: "Fruit Fly",
    emoji: "🪰",
    image: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=500",
    crop: "Fruit crops",
    prompt: "Explain fruit fly identification and integrated management."
  }
];


/* =====================================
   DISEASE DATABASE
===================================== */

const diseases = [
  {
    name: "Early Blight",
    emoji: "🍂",
    image: "https://images.unsplash.com/photo-1592841200221-a6898f307baa?w=500",
    crop: "Tomato and potato",
    prompt: "Explain early blight symptoms, identification and management."
  },
  {
    name: "Late Blight",
    emoji: "🍃",
    image: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=500",
    crop: "Potato and tomato",
    prompt: "Explain late blight symptoms, identification and management."
  },
  {
    name: "Powdery Mildew",
    emoji: "🌿",
    image: "https://images.unsplash.com/photo-1497250681960-ef046c08a56e?w=500",
    crop: "Many vegetable and fruit crops",
    prompt: "Explain powdery mildew symptoms and prevention."
  },
  {
    name: "Leaf Rust",
    emoji: "🍁",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=500",
    crop: "Wheat and other cereals",
    prompt: "Explain leaf rust symptoms and integrated management."
  },
  {
    name: "Bacterial Wilt",
    emoji: "🥀",
    image: "https://images.unsplash.com/photo-1592841200221-a6898f307baa?w=500",
    crop: "Tomato and other crops",
    prompt: "Explain bacterial wilt symptoms and management."
  },
  {
    name: "Leaf Spot",
    emoji: "🍃",
    image: "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?w=500",
    crop: "Various crops",
    prompt: "Explain leaf spot symptoms and management."
  }
];


/* =====================================
   SAFE HTML FORMATTING
===================================== */

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function formatAIText(text) {
  let safe = escapeHTML(text);

  safe = safe.replace(
    /\*\*(.*?)\*\*/gs,
    "<strong>$1</strong>"
  );

  safe = safe.replace(
    /^\s*#{1,6}\s+(.+)$/gm,
    "<strong>$1</strong>"
  );

  safe = safe.replace(
    /\n/g,
    "<br>"
  );

  return safe;
}


/* =====================================
   API REQUEST HANDLER
===================================== */

async function callAPI(endpoint, data) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(data)
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.error || "AI request failed."
    );
  }

  return result;
}


/* =====================================
   RESULT DISPLAY
===================================== */

function showResult(elementId, content) {
  const element = $(elementId);

  if (!element) return;

  element.innerHTML = content;
  element.classList.remove("hidden");
}

function showLoading(elementId, message = "Bhoomitra AI is thinking...") {
  showResult(
    elementId,
    `<div class="loading">
      <span class="spinner"></span>
      <span>${escapeHTML(message)}</span>
    </div>`
  );
}

function showError(elementId, message) {
  showResult(
    elementId,
    `<p style="color:#d94343;font-weight:700">
      ${escapeHTML(message)}
    </p>`
  );
}


/* =====================================
   INSECT RENDERING
===================================== */

function renderInsects(search = "") {
  const container = $("insectList");

  if (!container) return;

  const filtered = insects.filter(insect =>
    insect.name.toLowerCase().includes(search.toLowerCase())
  );

  container.innerHTML = "";

  if (!filtered.length) {
    container.textContent = "No insects found.";
    return;
  }

  filtered.forEach((insect, index) => {
    const card = document.createElement("article");

    card.className = "card";

    card.innerHTML = `
      <img
        src="${escapeHTML(insect.image)}"
        alt="${escapeHTML(insect.name)}"
        loading="lazy"
        style="width:100%;height:160px;object-fit:cover;border-radius:12px"
      >
      <div class="card-icon mt-20">${insect.emoji}</div>
      <h3>${escapeHTML(insect.name)}</h3>
      <p>${escapeHTML(insect.crop)}</p>
      <button class="btn btn-primary mt-20" type="button">
        View Details
      </button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      analyzeSelectedItem(
        insect,
        "insectResult",
        $("cropLanguage").value
      );
    });

    container.appendChild(card);
  });
}


/* =====================================
   DISEASE RENDERING
===================================== */

function renderDiseases(search = "") {
  const container = $("diseaseList");

  if (!container) return;

  const filtered = diseases.filter(disease =>
    disease.name.toLowerCase().includes(search.toLowerCase())
  );

  container.innerHTML = "";

  if (!filtered.length) {
    container.textContent = "No diseases found.";
    return;
  }

  filtered.forEach(disease => {
    const card = document.createElement("article");

    card.className = "card";

    card.innerHTML = `
      <img
        src="${escapeHTML(disease.image)}"
        alt="${escapeHTML(disease.name)}"
        loading="lazy"
        style="width:100%;height:160px;object-fit:cover;border-radius:12px"
      >
      <div class="card-icon mt-20">${disease.emoji}</div>
      <h3>${escapeHTML(disease.name)}</h3>
      <p>${escapeHTML(disease.crop)}</p>
      <button class="btn btn-primary mt-20" type="button">
        View Solution
      </button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      analyzeSelectedItem(
        disease,
        "diseaseResult",
        $("cropLanguage").value
      );
    });

    container.appendChild(card);
  });
}


/* =====================================
   INSECT AND DISEASE AI ANALYSIS
===================================== */

async function analyzeSelectedItem(item, resultId, language) {
  if (isBusy) return;

  isBusy = true;

  showLoading(resultId, "Analyzing agricultural information...");

  try {
    const result = await callAPI(API.chat, {
      message: `
        ${item.prompt}

        Crop: ${item.crop}

        Please explain:
        1. Identification.
        2. Visible symptoms.
        3. Crop damage.
        4. Prevention.
        5. Integrated pest or disease management.
        6. Safe treatment options.
        7. Relevant pesticide or fungicide active ingredients,
           if appropriate, with label and local registration caveats.
        8. Indicative price information only if verified data exists.

        Do not invent prices or dosage.
        Explain when expert confirmation is necessary.
      `,
      language
    });

    showResult(
      resultId,
      `
        <h3>${escapeHTML(item.name)} - Bhoomitra AI</h3>
        <div>${formatAIText(result.answer)}</div>
      `
    );

  } catch (error) {
    showError(resultId, error.message);
  } finally {
    isBusy = false;
  }
}


/* =====================================
   CROP CARE
===================================== */

async function getCropCare() {
  if (isBusy) return;

  const crop = $("cropSelect").value;
  const language = $("cropLanguage").value;

  if (!crop) {
    showError("cropCareResult", "Please select a crop.");
    return;
  }

  isBusy = true;

  showLoading("cropCareResult");

  try {
    const result = await callAPI(API.chat, {
      language,
      message: `
        Give comprehensive farming guidance for ${crop}.

        Include:
        1. Climate and soil suitability.
        2. Land preparation.
        3. Sowing and planting.
        4. Irrigation.
        5. Nutrient management.
        6. Common insects.
        7. Common diseases.
        8. Weed management.
        9. Harvesting.
        10. Storage.

        Mention that fertilizer recommendations depend
        on soil testing and local conditions.
      `
    });

    showResult(
      "cropCareResult",
      `<h3>${escapeHTML(crop)} Crop Care</h3>
       ${formatAIText(result.answer)}`
    );

  } catch (error) {
    showError("cropCareResult", error.message);
  } finally {
    isBusy = false;
  }
}


/* =====================================
   IMAGE UPLOAD AND PREVIEW
===================================== */

function handleImageUpload(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    showError("imageResult", "Please upload a JPG, PNG or WEBP image.");
    event.target.value = "";
    return;
  }

  if (file.size > 7 * 1024 * 1024) {
    showError("imageResult", "Image must be smaller than 7 MB.");
    event.target.value = "";
    return;
  }

  selectedImage = file;

  const preview = $("imagePreview");

  preview.src = URL.createObjectURL(file);
  preview.classList.remove("hidden");

  showResult(
    "imageResult",
    "<p>Image selected successfully. Ready for analysis.</p>"
  );
}


/* =====================================
   IMAGE TO BASE64
===================================== */

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result);

      resolve(result.split(",")[1]);
    };

    reader.onerror = () => {
      reject(new Error("Unable to read image."));
    };

    reader.readAsDataURL(file);
  });
}


/* =====================================
   AI IMAGE ANALYSIS
===================================== */

async function analyzeImage() {
  if (isBusy) return;

  if (!selectedImage) {
    showError("imageResult", "Please select an image first.");
    return;
  }

  isBusy = true;

  showLoading("imageResult", "AI is analyzing your crop image...");

  try {
    const base64 = await fileToBase64(selectedImage);

    const result = await callAPI(API.image, {
      image: base64,
      mimeType: selectedImage.type,
      language: $("analysisLanguage").value,
      question: $("imageQuestion").value ||
        "Identify the visible crop issue."
    });

    showResult(
      "imageResult",
      `<h3>Image Analysis Result</h3>
       ${formatAIText(result.answer)}`
    );

  } catch (error) {
    showError("imageResult", error.message);
  } finally {
    isBusy = false;
  }
}


/* =====================================
   AI CHAT
===================================== */

function addChatMessage(message, type) {
  const container = $("chatMessages");

  const element = document.createElement("div");

  element.className = `chat-message ${type}`;

  if (type === "ai") {
    element.innerHTML = formatAIText(message);
  } else {
    element.textContent = message;
  }

  container.appendChild(element);

  container.scrollTop = container.scrollHeight;

  return element;
}


async function sendMessage() {
  if (isBusy) return;

  const input = $("chatInput");

  const message = input.value.trim();

  if (!message) return;

  const language = $("chatLanguage").value;

  input.value = "";

  addChatMessage(message, "user");

  const loading = addChatMessage(
    "Bhoomitra is preparing your answer...",
    "ai"
  );

  isBusy = true;

  try {
    const result = await callAPI(API.chat, {
      message,
      language
    });

    loading.innerHTML = formatAIText(result.answer);

  } catch (error) {
    loading.textContent = error.message;
  } finally {
    isBusy = false;
  }
}


/* =====================================
   VOICE INPUT
===================================== */

function startVoiceInput() {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    $("voiceStatus").textContent =
      "Voice recognition is not supported in this browser.";

    return;
  }

  const recognition = new SpeechRecognition();

  const languageMap = {
    English: "en-IN",
    Hindi: "hi-IN",
    Kannada: "kn-IN",
    Telugu: "te-IN",
    Tamil: "ta-IN",
    Marathi: "mr-IN"
  };

  recognition.lang = languageMap[$("chatLanguage").value] || "en-IN";
  recognition.interimResults = false;

  $("voiceStatus").textContent = "Listening...";

  recognition.onresult = (event) => {
    $("chatInput").value =
      event.results[0][0].transcript;

    $("voiceStatus").textContent = "Voice captured.";
  };

  recognition.onerror = () => {
    $("voiceStatus").textContent =
      "Voice recognition failed. Please try again.";
  };

  recognition.onend = () => {
    if ($("voiceStatus").textContent === "Listening...") {
      $("voiceStatus").textContent = "";
    }
  };

  recognition.start();
}


/* =====================================
   AI TEXT TO SPEECH
===================================== */

function speakText(text) {
  if (!("speechSynthesis" in window)) {
    return;
  }

  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  const languageMap = {
    English: "en-IN",
    Hindi: "hi-IN",
    Kannada: "kn-IN",
    Telugu: "te-IN",
    Tamil: "ta-IN",
    Marathi: "mr-IN"
  };

  utterance.lang =
    languageMap[$("chatLanguage").value] || "en-IN";

  speechSynthesis.speak(utterance);
}


/* =====================================
   SEARCH EVENTS
===================================== */

$("insectSearch")?.addEventListener("input", event => {
  renderInsects(event.target.value);
});

$("diseaseSearch")?.addEventListener("input", event => {
  renderDiseases(event.target.value);
});


/* =====================================
   BUTTON EVENTS
===================================== */

$("cropCareBtn")?.addEventListener("click", getCropCare);

$("cropImage")?.addEventListener("change", handleImageUpload);

$("analyzeImageBtn")?.addEventListener("click", analyzeImage);

$("sendBtn")?.addEventListener("click", sendMessage);

$("voiceBtn")?.addEventListener("click", startVoiceInput);

$("chatInput")?.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    sendMessage();
  }
});


/* =====================================
   INITIALIZATION
===================================== */

renderInsects();
renderDiseases();

console.log("Bhoomitra frontend initialized successfully.");
