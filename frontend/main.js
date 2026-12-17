import './style.css';
import { Model } from '../model/model.js';
import { ContainerView } from '../view/containerView.js';

// ===========================
// AUTHENTICATION CHECK
// ===========================
const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';

// Initialize the app
function initializeApp() {
    const shopContent = document.getElementById('shopContent');
    const heroLoginBtn = document.getElementById('heroLoginBtn');
    const exploreBtn = document.getElementById('exploreBtn');
    const headerSearch = document.getElementById('headerSearch');
    const cartButton = document.getElementById('cartButton');

    if (isAuthenticated) {
        if (shopContent) shopContent.style.display = 'block';
        if (heroLoginBtn) heroLoginBtn.style.display = 'none';
        if (exploreBtn) exploreBtn.style.display = 'inline-block';
        if (headerSearch) headerSearch.style.display = 'block';
        if (cartButton) cartButton.style.display = 'flex';

        try {
            const container = new ContainerView(Model);
            container.init();
        } catch (err) {
            console.error("App initialization failed:", err);
        }
    } else {
        if (shopContent) shopContent.style.display = 'none';
        if (heroLoginBtn) heroLoginBtn.style.display = 'inline-block';
        if (exploreBtn) exploreBtn.style.display = 'none';
        if (headerSearch) headerSearch.style.display = 'none';
        if (cartButton) cartButton.style.display = 'none';
    }

    // Handle body opacity for smooth loading
    document.body.style.transition = 'opacity 0.3s ease';
    document.body.style.opacity = '1';
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}

// ===========================
// GROQ FRONTEND CALL
// ===========================
async function getHealthAnalysis(query) {
    const apiKey = "[REDACTED]";

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [
                {
                    role: "system",
                    content: "You are a nutrition expert. You explain ingredients clearly in bullet points."
                },
                {
                    role: "user",
                    content: `In 3-5 bullet points, give a health analysis for this food/ingredient/vegitables: ${query}.
                    Include:
                    - Health Benefits
                    - Risks or Side Effects
                    - Who should avoid it`
                }
            ]
        })
    });

    const data = await response.json();
    console.log("GROQ RAW:", data);   // DEBUG

    return data?.choices?.[0]?.message?.content || "No analysis available.";
}

function formatAIText(raw) {
    const lines = raw.split("\n").filter(l => l.trim() !== "");

    return lines
        .map(line => {
            let text = line.replace(/^-/, "").trim(); // remove "-"

            if (/benefit/i.test(text)) {
                return `<p class="ai-benefit">🟢 <strong>${text}</strong></p>`;
            }
            if (/risk|side effect/i.test(text)) {
                return `<p class="ai-risk">🔴 <strong>${text}</strong></p>`;
            }
            if (/avoid|not recommended|caution/i.test(text)) {
                return `<p class="ai-avoid">🟡 <strong>${text}</strong></p>`;
            }

            // default bullet
            return `<p class="ai-default">• ${text}</p>`;
        })
        .join("");
}

// ===========================
// LIVE SEARCH AI TRIGGER
// ===========================
const searchInput = document.getElementById("searchInput");
const aiBox = document.getElementById("aiSuggestionBox");
const aiOutput = document.getElementById("aiOutput");
const aiLoading = document.getElementById("aiLoading");

let aiTimer;

// ===========================
// AI SEARCH HISTORY (NEW)
// ===========================
let aiSearchHistory = JSON.parse(localStorage.getItem("aiHistory")) || [];

function saveSearchHistory(query) {
    if (!query.trim()) return;

    aiSearchHistory.unshift(query);
    aiSearchHistory = aiSearchHistory.slice(0, 5); // keep only 5 items

    localStorage.setItem("aiHistory", JSON.stringify(aiSearchHistory));
}

function showHistoryDropdown() {
    let dropdown = document.getElementById("historyDropdown");

    if (!dropdown) {
        dropdown = document.createElement("div");
        dropdown.id = "historyDropdown";
        dropdown.style.position = "absolute";
        dropdown.style.top = "50px";
        dropdown.style.left = "0";
        dropdown.style.width = "100%";
        dropdown.style.background = "white";
        dropdown.style.border = "1px solid #ddd";
        dropdown.style.borderRadius = "8px";
        dropdown.style.padding = "10px";
        dropdown.style.zIndex = "1000";
        dropdown.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
        dropdown.style.cursor = "pointer";
        dropdown.style.maxHeight = "200px";
        dropdown.style.overflowY = "auto";

        searchInput.parentNode.appendChild(dropdown);
    }

    dropdown.innerHTML = aiSearchHistory
        .map(item => `<p class="history-item" style="padding:8px;margin:0;border-bottom:1px solid #eee;">${item}</p>`)
        .join("");

    // Click to auto-fill
    document.querySelectorAll(".history-item").forEach(el => {
        el.onclick = () => {
            searchInput.value = el.innerText;
            dropdown.style.display = "none";
            searchInput.dispatchEvent(new Event("input")); // auto-trigger AI
        };
    });

    dropdown.style.display = aiSearchHistory.length ? "block" : "none";
}

searchInput.addEventListener("focus", showHistoryDropdown);

document.addEventListener("click", (event) => {
    const dropdown = document.getElementById("historyDropdown");
    if (dropdown && !searchInput.contains(event.target)) {
        dropdown.style.display = "none";
    }
});

// ===========================
// MAIN AI SEARCH LOGIC
// ===========================
searchInput.addEventListener("input", async (e) => {
    const query = e.target.value.trim();

    if (query.length < 3) {
        aiBox.style.display = "none";
        return;
    }

    // Debounce: Avoid too many API calls
    clearTimeout(aiTimer);

    aiTimer = setTimeout(async () => {
        aiBox.style.display = "block";
        aiLoading.style.display = "block";
        aiOutput.textContent = "";

        try {
            const result = await getHealthAnalysis(query);

            saveSearchHistory(query); // 🔥 NEW — store search

            aiLoading.style.display = "none";
            aiOutput.innerHTML = formatAIText(result);

        } catch (err) {
            aiLoading.style.display = "none";
            aiOutput.textContent = "AI service is busy. Try again.";
        }
    }, 500);
});
