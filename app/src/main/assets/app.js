const SHREE_API_KEY_STORAGE = "Gemini SHREE_API_KEY_STORAGE";
const SHREE_PROVIDER_STORAGE = "SHREE_API_PROVIDER";
const SHREE_EMBEDDED_API_KEY = "AQ.Ab8RN6IzTiOkIH_G8zReKaODLytYAb0vJJF7P9xZxso5IgCUfg";
const SHREE_GEMINI_MODEL = "gemini-2.5-flash";
const SHREE_OPENAI_MODEL = "gpt-4o-mini";
const FOCUS_MODE_STORAGE = "SHREE_FOCUS_AVATAR_ONLY";

const SHREE_SYSTEM_PROMPT =
  "Tum Shree ho. Har baat mein 'Dad' ya kisi ka naam mat lo. Sirf jab zaroorat ho tabhi address karo aur tab bhi sirf 'Dad' bolo. Seedha, short aur kaam ka jawab do.";

const STATE = {
  mode: "shree",
  voiceEnabled: true,
  subtitlesVisible: true,
  focusMode: localStorage.getItem(FOCUS_MODE_STORAGE) === "true",
  activeSkill: "READY // SHREE",
  dadName: "Aryan Saini",
  momName: "Jaishree",
  dadLocked: true,
  isSpeaking: false,
  speakTimer: null,
  lastDadAddressAt: 0
};

const speechTextEl = document.getElementById("speechText");
const replyCardEl = document.getElementById("replyCard");
const subtitlesHintEl = document.getElementById("subtitlesToggleHint");
const activeSkillTagEl = document.getElementById("activeSkillTag");
const shreeHologramEl = document.getElementById("shreeHologram");
const livePhotoWrapperEl = document.getElementById("livePhotoWrapper");
const modeOrbBtn = document.getElementById("modeOrbBtn");
const modeShreeBtn = document.getElementById("modeShreeBtn");
const voiceModeBtn = document.getElementById("voiceModeBtn");
const micBtn = document.getElementById("micBtn");
const sendBtn = document.getElementById("sendBtn");
const commandInput = document.getElementById("commandInput");
const hudClockEl = document.getElementById("hudClock");

function cleanLabelText(text) {
  return (text || "").replace(/\bSHREE\s*12Y?\b/gi, "SHREE");
}

function sanitizeBrandingInDom() {
  if (modeShreeBtn) {
    modeShreeBtn.textContent = cleanLabelText(modeShreeBtn.textContent).trim() || "SHREE";
  }
  if (activeSkillTagEl) {
    activeSkillTagEl.textContent = cleanLabelText(activeSkillTagEl.textContent);
  }
  document.querySelectorAll("button, span, h1, h2, h3, p, div").forEach((el) => {
    if (el.children.length === 0 && /\bSHREE\s*12Y?\b/i.test(el.textContent || "")) {
      el.textContent = cleanLabelText(el.textContent);
    }
  });
}

function detectApiProvider(key) {
  const clean = (key || "").trim();
  if (/^sk-[A-Za-z0-9_-]{10,}/i.test(clean)) {
    return "openai";
  }
  return "gemini";
}

function getShreeApiKey() {
  const key = localStorage.getItem(SHREE_API_KEY_STORAGE);
  if (key && key.trim()) return key.trim();
  if (SHREE_EMBEDDED_API_KEY && SHREE_EMBEDDED_API_KEY.trim()) {
    const fallbackKey = SHREE_EMBEDDED_API_KEY.trim();
    localStorage.setItem(SHREE_API_KEY_STORAGE, fallbackKey);
    localStorage.setItem(SHREE_PROVIDER_STORAGE, detectApiProvider(fallbackKey));
    return fallbackKey;
  }
  return null;
}

function getShreeProvider(apiKey) {
  const saved = localStorage.getItem(SHREE_PROVIDER_STORAGE);
  if (saved === "openai" || saved === "gemini") return saved;
  return detectApiProvider(apiKey);
}

function setShreeApiKey(key) {
  if (!key || !key.trim()) return null;
  const cleanKey = key.trim();
  const provider = detectApiProvider(cleanKey);
  localStorage.setItem(SHREE_API_KEY_STORAGE, cleanKey);
  localStorage.setItem(SHREE_PROVIDER_STORAGE, provider);
  return provider;
}

function updateClock() {
  if (!hudClockEl) return;
  const now = new Date();
  hudClockEl.textContent = now.toLocaleTimeString("en-IN", { hour12: false });
}
setInterval(updateClock, 1000);
updateClock();

function setSubtitlesVisible(visible) {
  STATE.subtitlesVisible = Boolean(visible);
  if (speechTextEl) {
    speechTextEl.classList.toggle("hidden", !STATE.subtitlesVisible);
  }
  if (subtitlesHintEl) {
    subtitlesHintEl.textContent = STATE.subtitlesVisible ? "SUBTITLES: ON (TAP)" : "SUBTITLES: OFF (TAP)";
  }
}

if (replyCardEl) {
  replyCardEl.addEventListener("click", () => {
    setSubtitlesVisible(!STATE.subtitlesVisible);
  });
}

function setFocusMode(enabled) {
  STATE.focusMode = Boolean(enabled);
  localStorage.setItem(FOCUS_MODE_STORAGE, String(STATE.focusMode));
  document.body.classList.toggle("focus-avatar-only", STATE.focusMode);

  if (STATE.focusMode && STATE.mode === "orb") {
    STATE.mode = "shree";
    if (modeOrbBtn) modeOrbBtn.classList.remove("active");
    if (modeShreeBtn) modeShreeBtn.classList.add("active");
    if (shreeHologramEl) shreeHologramEl.classList.remove("orb-hidden");
  }
}

function toggleFocusMode() {
  setFocusMode(!STATE.focusMode);
}

function setLipSyncActive(active, durationMs = 2600) {
  clearTimeout(STATE.speakTimer);
  STATE.isSpeaking = Boolean(active);
  if (livePhotoWrapperEl) {
    livePhotoWrapperEl.classList.toggle("speaking", STATE.isSpeaking);
    livePhotoWrapperEl.classList.toggle("working", STATE.isSpeaking);
  }
  if (STATE.isSpeaking && durationMs > 0) {
    STATE.speakTimer = setTimeout(() => {
      STATE.isSpeaking = false;
      if (livePhotoWrapperEl) {
        livePhotoWrapperEl.classList.remove("speaking");
        livePhotoWrapperEl.classList.remove("working");
      }
    }, durationMs);
  }
}

function formatSpeechWithoutFiller(text, needDadAddress = false) {
  let out = cleanLabelText((text || "").trim());

  // Baar-baar aane wale naam ya "Dad" ka prefix hatao
  out = out.replace(/^(hi|hello|hey|haan|ji|samajh\s+gayi)?\s*(dad|aryan\s*saini|aryan)\s*[,:-]?\s*/i, "");
  out = out.replace(/\s*\(\s*(aryan\s*saini|aryan|dad)\s*\)/gi, "");

  if (needDadAddress) {
    const now = Date.now();
    if (now - STATE.lastDadAddressAt > 60000 && !/\bdad\b/i.test(out)) {
      out = out ? `Dad, ${out}` : "Dad";
      STATE.lastDadAddressAt = now;
    }
  }

  return out.trim();
}

function speakResponse(text, skillLabel = null, options = {}) {
  const cleanSkill = skillLabel ? cleanLabelText(skillLabel).trim().toUpperCase() : null;
  if (cleanSkill) {
    STATE.activeSkill = cleanSkill;
    if (activeSkillTagEl) {
      activeSkillTagEl.textContent = `SKILL: ${cleanSkill}`;
    }
  }

  const finalText = formatSpeechWithoutFiller(text, Boolean(options.needDadAddress));
  if (!finalText) return;

  if (speechTextEl) {
    speechTextEl.textContent = `"${finalText}"`;
  }

  const estDuration = Math.min(8000, Math.max(1800, finalText.length * 65));
  if (STATE.voiceEnabled) {
    setLipSyncActive(true, estDuration);
  }

  if (STATE.voiceEnabled && window.ShreeAndroidBridge && typeof window.ShreeAndroidBridge.speak === "function") {
    window.ShreeAndroidBridge.speak(finalText);
  } else if (STATE.voiceEnabled && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(finalText);
    utter.pitch = 1.15;
    utter.onend = () => setLipSyncActive(false, 0);
    window.speechSynthesis.speak(utter);
  }
}

function setMode(mode) {
  STATE.mode = mode === "orb" ? "orb" : "shree";
  const isOrb = STATE.mode === "orb";
  if (modeOrbBtn) modeOrbBtn.classList.toggle("active", isOrb);
  if (modeShreeBtn) modeShreeBtn.classList.toggle("active", !isOrb);
  if (shreeHologramEl) shreeHologramEl.classList.toggle("orb-hidden", isOrb);

  speakResponse(
    isOrb ? "Core orb mode active." : "Shree live mode active.",
    isOrb ? "CORE ORB" : "SHREE"
  );
}

if (modeOrbBtn) modeOrbBtn.addEventListener("click", () => setMode("orb"));
if (modeShreeBtn) modeShreeBtn.addEventListener("click", () => setMode("shree"));

if (livePhotoWrapperEl) {
  livePhotoWrapperEl.addEventListener("click", () => {
    toggleFocusMode();
    speakResponse(STATE.focusMode ? "Focus avatar mode on." : "Full view on.", "SHREE");
  });
}

if (voiceModeBtn) {
  voiceModeBtn.addEventListener("click", () => {
    STATE.voiceEnabled = !STATE.voiceEnabled;
    voiceModeBtn.textContent = STATE.voiceEnabled ? "VOICE: ON" : "VOICE: MUTED";
    if (!STATE.voiceEnabled) {
      setLipSyncActive(false, 0);
    } else {
      speakResponse("Voice output enabled.", "VOICE ROUTING", { needDadAddress: true });
    }
  });
}

document.querySelectorAll(".skill-chips span").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".skill-chips span").forEach((c) => c.classList.remove("active-chip"));
    chip.classList.add("active-chip");
    const skillName = cleanLabelText(chip.textContent.trim()).toUpperCase();
    speakResponse(`${cleanLabelText(chip.textContent.trim())} skill ready.`, skillName);
  });
});

function triggerAndroidAction(type, target) {
  if (!STATE.dadLocked) {
    speakResponse("Phone control locked hai.", "SECURITY GATE", { needDadAddress: true });
    return false;
  }
  if (window.ShreeAndroidBridge) {
    if (type === "OPEN_APP" && typeof window.ShreeAndroidBridge.openAppByName === "function") {
      return Boolean(window.ShreeAndroidBridge.openAppByName(target));
    }
    if (type === "CLICK_TEXT" && typeof window.ShreeAndroidBridge.clickText === "function") {
      return Boolean(window.ShreeAndroidBridge.clickText(target));
    }
    if (typeof window.ShreeAndroidBridge.executeAction === "function") {
      window.ShreeAndroidBridge.executeAction(JSON.stringify({ type, target }));
      return true;
    }
  }
  return false;
}

async function callGeminiApi(apiKey, promptText) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${SHREE_GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SHREE_SYSTEM_PROMPT }]
      },
      contents: [
        {
          role: "user",
          parts: [{ text: promptText }]
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini HTTP ${response.status}`);
  }

  const data = await response.json();
  return (
    data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || "")
      .join("")
      .trim() || "Ho gaya."
  );
}

async function callOpenAiApi(apiKey, promptText) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: SHREE_OPENAI_MODEL,
      messages: [
        { role: "system", content: SHREE_SYSTEM_PROMPT },
        { role: "user", content: promptText }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI HTTP ${response.status}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content?.trim() || "Ho gaya.";
}

async function askShreeAI(promptText) {
  const apiKey = getShreeApiKey();
  if (!apiKey) {
    speakResponse("API key set nahi hai. 'set api <key>' bolkar ya likh kar set karein.", "API SETUP");
    return null;
  }

  const provider = getShreeProvider(apiKey);
  if (provider === "openai") {
    return await callOpenAiApi(apiKey, promptText);
  }
  return await callGeminiApi(apiKey, promptText);
}

async function handleCommand(rawText) {
  const input = (rawText || "").trim();
  if (!input) return;
  const lower = input.toLowerCase();

  // API key set karne ki command (Gemini, OpenAI ya kisi bhi key ke liye)
  const apiMatch = input.match(/^(?:set\s+api(?:\s+key)?|api\s+key)\s+([^\s]+)$/i);
  if (apiMatch) {
    const provider = setShreeApiKey(apiMatch[1]);
    const label = provider === "openai" ? "OpenAI" : "Gemini";
    speakResponse(`${label} API key save ho gayi hai.`, "API SETUP");
    return;
  }

  // Focus mode toggle command
  if (
    lower.includes("focus mode") ||
    lower.includes("avatar only") ||
    lower.includes("sirf avatar") ||
    lower.includes("ui chhupao") ||
    lower.includes("full ui")
  ) {
    const enableFocus = !(lower.includes("full ui") || lower.includes("wapas") || lower.includes("off"));
    setFocusMode(enableFocus);
    speakResponse(enableFocus ? "Avatar focus mode on." : "Full UI wapas aa gayi.", "FOCUS MODE");
    return;
  }

  if (lower.includes("subtitle") || lower.includes("text dikhao") || lower.includes("text chhupao")) {
    const show = lower.includes("dikhao") || lower.includes("on") || !STATE.subtitlesVisible;
    setSubtitlesVisible(show);
    speakResponse(show ? "Subtitles on kar diye." : "Subtitles hide kar diye.", "HUD SUBTITLES");
    return;
  }

  if (lower.startsWith("open ") || lower.startsWith("kholo ")) {
    const appTarget = input.replace(/^(open|kholo)\s+/i, "").trim();
    const pkgMap = {
      youtube: "com.google.android.youtube",
      whatsapp: "com.whatsapp",
      camera: "com.android.camera",
      chrome: "com.android.chrome"
    };
    const resolved = pkgMap[appTarget.toLowerCase()] || appTarget;
    speakResponse(`${appTarget} khol raha hoon.`, "PHONE CONTROL");
    triggerAndroidAction("OPEN_APP", resolved);
    return;
  }

  if (lower.startsWith("click ") || lower.startsWith("tap ") || lower.startsWith("dabao ")) {
    const targetText = input.replace(/^(click|tap|dabao)\s+/i, "").trim();
    const clicked = triggerAndroidAction("CLICK_TEXT", targetText);
    speakResponse(clicked ? `${targetText} par tap kiya.` : `${targetText} screen par nahi mila.`, "PHONE CONTROL");
    return;
  }

  if (lower.startsWith("call ") || lower.startsWith("milao ")) {
    const num = input.replace(/^(call|milao)\s+/i, "").trim();
    speakResponse(`${num} call kar raha hoon.`, "PHONE CONTROL");
    triggerAndroidAction("MAKE_CALL", num);
    return;
  }

  if (lower.includes("jaishree") || lower.includes("mom")) {
    speakResponse(
      `Mom profile ${STATE.momName} ke liye ready hai. Private memory aur controls protected hain.`,
      "FAMILY PROTOCOL"
    );
    return;
  }

  setLipSyncActive(true, 10000);
  try {
    const reply = await askShreeAI(input);
    if (reply) {
      speakResponse(reply, STATE.activeSkill);
    }
  } catch (err) {
    speakResponse("Response lane mein dikkat aayi. API key ya internet check karein.", STATE.activeSkill);
  } finally {
    setLipSyncActive(false, 0);
  }
}

if (sendBtn && commandInput) {
  sendBtn.addEventListener("click", () => {
    handleCommand(commandInput.value);
    commandInput.value = "";
  });

  commandInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      handleCommand(commandInput.value);
      commandInput.value = "";
    }
  });
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "hi-IN";
  recognition.interimResults = false;

  recognition.onstart = () => micBtn && micBtn.classList.add("listening");
  recognition.onend = () => micBtn && micBtn.classList.remove("listening");
  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    if (commandInput) commandInput.value = transcript;
    handleCommand(transcript);
  };
}

if (micBtn) {
  micBtn.addEventListener("click", () => {
    if (recognition) {
      try {
        recognition.start();
      } catch (_) {
        recognition.stop();
      }
    } else {
      speakResponse("Mic ready hai. Text command bhi de sakte hain.", "VOICE INPUT");
    }
  });
}

const canvas = document.getElementById("hudCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;
let particles = [];

function resizeCanvas() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  particles = Array.from({ length: 34 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.8 + 0.6,
    vx: (Math.random() - 0.5) * 0.35,
    vy: (Math.random() - 0.5) * 0.35
  }));
}

if (canvas && ctx) {
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function drawHudParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = canvas.width;
      if (p.x > canvas.width) p.x = 0;
      if (p.y < 0) p.y = canvas.height;
      if (p.y > canvas.height) p.y = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(drawHudParticles);
  }
  drawHudParticles();
}

sanitizeBrandingInDom();
setFocusMode(STATE.focusMode);
