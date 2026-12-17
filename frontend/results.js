// results.js — modern chat UI + OCR copy/paste + common ingredient chips

// Example common DB — extend as you like
const COMMON_INGREDIENTS = [
  "Palm oil",
  "Sugar",
  "Salt",
  "Artificial flavor",
  "Artificial colors",
  "Preservatives",
  "Monosodium glutamate",
  "Trans fat",
  "High fructose corn syrup"
];

function $(id) { return document.getElementById(id) }

// --- UI elements
const ocrBox = $("ocrBox");
const copyBtn = $("copyBtn");
const pasteToChatBtn = $("pasteToChatBtn");
const downloadBtn = $("downloadBtn");
const copyMsg = $("copyMsg");
const commonList = $("commonList");

const messagesEl = $("messages");
const chatInput = $("chatInput");
const sendBtn = $("sendBtn");

// populate common chips
COMMON_INGREDIENTS.forEach(i => {
  const chip = document.createElement("div");
  chip.className = "chip-premium";
  chip.textContent = i;
  chip.addEventListener("click", () => {
    chatInput.value = i;
    // auto-send small delay
    sendChat(i);
  });
  commonList.appendChild(chip);
});

// load OCR text previously saved to localStorage by scan page
const saved = localStorage.getItem("analysisResult");
let ocrText = "";
if (saved) {
  try {
    const obj = JSON.parse(saved);
    // support both legacy keys and new ones
    ocrText = obj.rawText || obj.ocrText || "";
  } catch (e) {
    ocrText = saved;
  }
}

if (!ocrText) {
  ocrBox.textContent = "No OCR text found. Please scan an image first or paste text here.";
} else {
  ocrBox.textContent = ocrText;
}

// COPY button
copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(ocrBox.textContent || "");
    copyMsg.style.display = "inline-block";
    setTimeout(() => copyMsg.style.display = "none", 1600);
  } catch (e) {
    alert("Copy failed: " + (e.message || e));
  }
});

// DOWNLOAD .txt
downloadBtn.addEventListener("click", () => {
  const blob = new Blob([ocrBox.textContent || ""], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "ocr-text.txt"; document.body.appendChild(a);
  a.click(); a.remove(); URL.revokeObjectURL(url);
});

// Paste OCR to chat input
pasteToChatBtn.addEventListener("click", () => {
  chatInput.value = ocrBox.textContent || "";
  chatInput.focus();
});

// chat helpers
function pushMessage(text, who = "bot") {
  const div = document.createElement("div");
  div.className = "message " + (who === "user" ? "user" : "bot");
  div.textContent = text;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// simple local "typing" UI
function showTyping() {
  const el = document.createElement("div");
  el.className = "message bot";
  el.id = "__typing";
  el.textContent = "AI is analyzing ingredients...";
  messagesEl.appendChild(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}
function hideTyping() {
  const el = document.getElementById("__typing");
  if (el) el.remove();
}

// send chat to backend /groq-chat
async function sendChat(text) {
  if (!text || !text.trim()) return;
  const userText = text.trim();
  pushMessage(userText, "user");
  chatInput.value = "";
  showTyping();

  try {
    const resp = await fetch("http://localhost:5000/groq-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: userText })
    });

    const bodyText = await resp.text();
    // some servers may return HTML on error — detect and show helpful message
    if (resp.headers.get("content-type")?.includes("text/html") || bodyText.trim().startsWith("<!DOCTYPE")) {
      hideTyping();
      pushMessage("Server returned HTML error. Check backend console.", "bot");
      console.error("Raw HTML from /groq-chat:", bodyText);
      return;
    }

    let data;
    try { data = JSON.parse(bodyText); } catch (e) {
      hideTyping();
      pushMessage("Invalid JSON from server.", "bot");
      console.error("Invalid JSON:", bodyText);
      return;
    }

    hideTyping();
    if (!resp.ok) {
      pushMessage(data.error || "Analysis failed", "bot");
      return;
    }

    // data.reply is expected string
    const reply = data.reply || data.analysis || data.result || "No reply";
    pushMessage(reply, "bot");

  } catch (err) {
    hideTyping();
    pushMessage("Network error: " + (err.message || err), "bot");
    console.error(err);
  }
}

// send when user clicks analyze
sendBtn.addEventListener("click", () => sendChat(chatInput.value));

// allow Enter key to send
chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendChat(chatInput.value);
  }
});

// if OCR text exists — show a quick sample suggestion in chat
if (ocrText) {
  const preview = (ocrText.length > 500) ? ocrText.slice(0, 500) + "..." : ocrText;
  pushMessage("I've successfully extracted the ingredients from your image. You can see them in the left panel or read the preview below:\n\n" + preview, "bot");
  pushMessage("How can I help you analyze these ingredients today?", "bot");
}
