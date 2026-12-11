
"use strict";

const $ = id => document.getElementById(id);

const API = {
  chat: "/api/chat",
  image: "/api/analyze-image"
};

let selectedImage = null;
let busy = false;

const whiteflyImage =
  "https://commons.wikimedia.org/wiki/Special:FilePath/Bemisia_tabaci_from_USDA_1.jpg";

const insects = [
  {
    name: "Whitefly",
    scientific: "Bemisia tabaci",
    image: whiteflyImage,
    description: "Small white sap-sucking insects usually found beneath leaves.",
    signs: "Yellowing leaves, sticky honeydew and possible virus transmission.",
    solution: "Check the undersides of leaves, remove heavily infested plant parts where appropriate, manage weeds and monitor the crop regularly.",
    prompt: "Explain how to identify and manage whitefly in my crop."
  },
  {
    name: "Aphids",
    scientific: "Aphidoidea",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Aphis_fabae.jpg",
    description: "Small soft-bodied insects that gather on young shoots and leaves.",
    signs: "Curled leaves, sticky honeydew and weak new growth.",
    solution: "Monitor new growth, remove small affected colonies where practical and encourage natural predators.",
    prompt: "Explain aphid identification and management."
  },
  {
    name: "Thrips",
    scientific: "Thysanoptera",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Thrips.jpg",
    description: "Very small slender insects that feed on plant surfaces.",
    signs: "Silvery patches, leaf distortion and damaged flowers.",
    solution: "Monitor flowers and young leaves, remove badly affected plant material and use integrated pest management.",
    prompt: "Explain thrips identification and management."
  },
  {
    name: "Mealybug",
    scientific: "Pseudococcidae",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Mealybugs.jpg",
    description: "Soft-bodied insects covered with a white waxy coating.",
    signs: "White cotton-like clusters, sticky leaves and weakened plants.",
    solution: "Inspect stems and leaf joints, control ant activity and monitor plant colonies.",
    prompt: "Explain mealybug identification and management."
  },
  {
    name: "Leaf Miner",
    scientific: "Agromyzidae",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Leaf_miner_damage.jpg",
    description: "Larvae that feed inside leaf tissue.",
    signs: "Visible winding trails or tunnels in leaves.",
    solution: "Remove badly affected leaves where appropriate and monitor new leaf growth.",
    prompt: "Explain leaf miner identification and management."
  },
  {
    name: "Caterpillar",
    scientific: "Lepidoptera larvae",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Caterpillar.jpg",
    description: "Larval stages of moths and butterflies that may feed on crops.",
    signs: "Chewed leaves, holes and damaged growing points.",
    solution: "Inspect leaves, identify the caterpillar correctly and use crop-specific integrated pest management.",
    prompt: "Explain caterpillar identification and management."
  }
];

const diseases = [
  {
    name: "Leaf Blight",
    scientific: "Various fungal and bacterial pathogens",
    description: "Leaf tissue develops expanding damaged areas.",
    prompt: "Help me identify leaf blight symptoms and possible causes."
  },
  {
    name: "Powdery Mildew",
    scientific: "Various fungi",
    description: "White powder-like growth may appear on leaf surfaces.",
    prompt: "Explain powdery mildew identification and management."
  },
  {
    name: "Leaf Spot",
    scientific: "Various pathogens",
    description: "Spots of different sizes and colours develop on leaves.",
    prompt: "Help me identify leaf spot disease."
  },
  {
    name: "Root Rot",
    scientific: "Various soil-borne pathogens",
    description: "Roots become unhealthy and plant growth may decline.",
    prompt: "Explain root rot symptoms and prevention."
  },
  {
    name: "Rust",
    scientific: "Rust fungi",
    description: "Rust-coloured pustules may develop on plant surfaces.",
    prompt: "Explain crop rust identification and management."
  },
  {
    name: "Anthracnose",
    scientific: "Colletotrichum species",
    description: "Can cause dark lesions on leaves, stems and fruits.",
    prompt: "Explain anthracnose symptoms and management."
  }
];

const cropCare = [
  {
    name: "Soil Health",
    description: "Soil testing, organic matter and nutrient management.",
    prompt: "How can I improve soil health for my crop?"
  },
  {
    name: "Irrigation",
    description: "Water management according to crop and soil.",
    prompt: "Help me plan irrigation for my crop."
  },
  {
    name: "Crop Nutrition",
    description: "Understand crop nutrient requirements.",
    prompt: "Explain nutrient requirements for my crop."
  },
  {
    name: "Weather Protection",
    description: "Prepare for changing weather conditions.",
    prompt: "How can I protect my crop from adverse weather?"
  },
  {
    name: "Crop Planning",
    description: "Plan crop stages and farm activities.",
    prompt: "Help me plan my crop cultivation."
  },
  {
    name: "Harvest Management",
    description: "Understand harvesting and post-harvest handling.",
    prompt: "How should I manage harvesting and storage?"
  }
];

function addMessage(text, type = "assistant") {
  const message = document.createElement("div");
  message.className = `message ${type}-message`;
  message.textContent = text;

  $("chat-messages").appendChild(message);
  $("chat-messages").scrollTop = $("chat-messages").scrollHeight;

  return message;
}

function openExplorer(section) {
  const explorer = $("explorer");
  const grid = $("explorer-grid");
  const detail = $("detail-panel");

  detail.hidden = true;
  detail.innerHTML = "";
  grid.innerHTML = "";

  explorer.hidden = false;

  let items;
  let title;
  let description;

  if (section === "insects") {
    items = insects;
    title = "Insect Library";
    description = "Select an insect to explore its identification and management.";
  } else if (section === "diseases") {
    items = diseases;
    title = "Crop Diseases";
    description = "Explore common crop disease symptoms and causes.";
  } else {
    items = cropCare;
    title = "Crop Care";
    description = "Choose a topic for practical crop guidance.";
  }

  $("explorer-title").textContent = title;
  $("explorer-description").textContent = description;

  items.forEach((item, index) => {
    const card = document.createElement("button");
    card.className = "explorer-card";

    if (section === "insects") {
      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.name;
      img.loading = "lazy";
      img.onerror = () => {
        img.removeAttribute("src");
        img.alt = "Image currently unavailable";
      };
      card.appendChild(img);
    } else {
      const visual = document.createElement("div");
      visual.style.height = "110px";
      visual.style.background = "#e7efdf";
      visual.style.display = "grid";
      visual.style.placeItems = "center";
      visual.style.color = "#285d3c";
      visual.style.fontSize = "30px";
      visual.textContent = section === "diseases" ? "01" : "→";
      card.appendChild(visual);
    }

    const info = document.createElement("div");
    const name = document.createElement("strong");
    const sub = document.createElement("small");

    name.textContent = item.name;
    sub.textContent = item.scientific || item.description;

    info.append(name, sub);
    card.appendChild(info);

    card.addEventListener("click", () => {
      showDetail(item, section);
    });

    grid.appendChild(card);
  });

  explorer.scrollIntoView({ behavior: "smooth", block: "start" });
}

function showDetail(item, section) {
  const detail = $("detail-panel");
  detail.hidden = false;
  detail.innerHTML = "";

  const title = document.createElement("h3");
  title.textContent = item.name;
  detail.appendChild(title);

  function addDetail(label, value) {
    if (!value) return;

    const p = document.createElement("p");
    const strong = document.createElement("strong");

    strong.textContent = label + ": ";
    p.append(strong, document.createTextNode(value));
    detail.appendChild(p);
  }

  addDetail("Scientific name", item.scientific);
  addDetail("About", item.description);
  addDetail("Symptoms", item.signs);
  addDetail("Management", item.solution);

  const askButton = document.createElement("button");
  askButton.textContent = "Ask AI about this";
  askButton.addEventListener("click", () => {
    $("chat-input").value = item.prompt;
    $("assistant").scrollIntoView({ behavior: "smooth" });
    $("chat-input").focus();
  });

  detail.appendChild(askButton);
  detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

document.querySelectorAll("[data-section]").forEach(button => {
  button.addEventListener("click", () => {
    openExplorer(button.dataset.section);
  });
});

$("close-explorer").addEventListener("click", () => {
  $("explorer").hidden = true;
});

$("image-input").addEventListener("change", event => {
  const file = event.target.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Please select an image.");
    event.target.value = "";
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    alert("Image must be smaller than 10 MB.");
    event.target.value = "";
    return;
  }

  selectedImage = file;

  $("preview-image").src = URL.createObjectURL(file);
  $("image-preview").hidden = false;
});

$("remove-image").addEventListener("click", () => {
  selectedImage = null;
  $("image-input").value = "";
  $("preview-image").removeAttribute("src");
  $("image-preview").hidden = true;
});

function getLanguage() {
  return $("language").value;
}

async function readResponse(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || data.message || `Server error: ${response.status}`);
  }

  const answer =
    data.answer ||
    data.reply ||
    data.response ||
    data.message ||
    data.text ||
    data.result;

  if (typeof answer === "string") return answer;

  if (answer && typeof answer === "object") {
    return JSON.stringify(answer);
  }

  return "The AI returned an empty response. Please try again.";
}

async function sendRequest(message, image) {
  if (image) {
    const formData = new FormData();
    formData.append("image", image);
    formData.append("message", message || "Analyze this crop image.");
    formData.append("language", getLanguage());

    const response = await fetch(API.image, {
      method: "POST",
      body: formData
    });

    return readResponse(response);
  }

  const response = await fetch(API.chat, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message,
      language: getLanguage()
    })
  });

  return readResponse(response);
}

$("chat-form").addEventListener("submit", async event => {
  event.preventDefault();

  if (busy) return;

  const input = $("chat-input");
  const message = input.value.trim();

  if (!message && !selectedImage) return;

  busy = true;
  $("send-button").disabled = true;

  if (message) addMessage(message, "user");
  else if (selectedImage) addMessage("Please analyze my crop image.", "user");

  const imageToSend = selectedImage;
  const typing = addMessage(
    imageToSend ? "Analyzing image..." : "Bhoomitra is preparing your answer...",
    "assistant"
  );

  input.value = "";

  try {
    const answer = await sendRequest(message, imageToSend);
    typing.textContent = answer;
  } catch (error) {
    typing.textContent =
      "Unable to get an answer right now. Please try again. (" +
      error.message + ")";
  } finally {
    selectedImage = null;
    $("image-input").value = "";
    $("image-preview").hidden = true;
    $("preview-image").removeAttribute("src");

    busy = false;
    $("send-button").disabled = false;
    input.focus();
  }
});

// Image failure fallback for the main Whitefly card.
document.querySelectorAll(".insect-visual img").forEach(img => {
  img.addEventListener("error", () => {
    img.style.display = "none";
  });
});
