const STATE = {
  mode: "shree",
  voiceEnabled: true,
  subtitlesVisible: false,
  activeSkill: "READY // DAD LISTENER",
  dadName: "Aryan Saini",
  momName: "Jaishree",
  dadLocked: true,
  isSpeaking: false,
  speakTimer: null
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

function updateClock() {
  const now = new Date();
  hudClockEl.textContent = now.toLocaleTimeString("en-IN", { hour12: false });
}
setInterval(updateClock, 1000);
updateClock();

function setSubtitlesVisible(visible) {
  STATE.subtitlesVisible = visible;
  speechTextEl.classList.toggle("hidden", !visible);
  subtitlesHintEl.textContent = visible ? "SUBTITLES: ON (TAP)" : "SUBTITLES: OFF (TAP)";
}

replyCardEl.addEventListener("click", () => {
  setSubtitlesVisible(!STATE.subtitlesVisible);
});

function setLipSyncActive(active, durationMs = 2600) {
  clearTimeout(STATE.speakTimer);
  STATE.isSpeaking = active;
  livePhotoWrapperEl.classList.toggle("speaking", active);
  if (active) {
    STATE.speakTimer = setTimeout(() => {
      STATE.isSpeaking = false;
      livePhotoWrapperEl.classList.remove("speaking");
    }, durationMs);
  }
}

function speakResponse(text, skillLabel = null) {
  if (skillLabel) {
    STATE.activeSkill = skillLabel;
    activeSkillTagEl.textContent = `SKILL: ${skillLabel}`;
  }
  speechTextEl.textContent = `"${text}"`;

  const estDuration = Math.min(8000, Math.max(1800, text.length * 65));
  if (STATE.voiceEnabled) {
    setLipSyncActive(true, estDuration);
  }

  if (STATE.voiceEnabled && window.ShreeAndroidBridge && typeof window.ShreeAndroidBridge.speak === "function") {
    window.ShreeAndroidBridge.speak(text);
  } else if (STATE.voiceEnabled && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.pitch = 1.15;
    utter.onend = () => setLipSyncActive(false, 0);
    window.speechSynthesis.speak(utter);
  }
}

function setMode(mode) {
  STATE.mode = mode;
  const isOrb = mode === "orb";
  modeOrbBtn.classList.toggle("active", isOrb);
  modeShreeBtn.classList.toggle("active", !isOrb);
  shreeHologramEl.classList.toggle("orb-hidden", isOrb);
  speakResponse(
    isOrb ? "Core orb mode active." : "Shree live mode active.",
    isOrb ? "CORE ORB" : "SHREE 12Y"
  );
}

modeOrbBtn.addEventListener("click", () => setMode("orb"));
modeShreeBtn.addEventListener("click", () => setMode("shree"));

voiceModeBtn.addEventListener("click", () => {
  STATE.voiceEnabled = !STATE.voiceEnabled;
  voiceModeBtn.textContent = STATE.voiceEnabled ? "VOICE: DAD (ON)" : "VOICE: MUTED";
  if (!STATE.voiceEnabled) {
    setLipSyncActive(false, 0);
  } else {
    speakResponse("Voice output enabled for Dad.", "VOICE ROUTING");
  }
});

document.querySelectorAll(".skill-chips span").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".skill-chips span").forEach((c) => c.classList.remove("active-chip"));
    chip.classList.add("active-chip");
    const skillName = chip.textContent.trim().toUpperCase();
    speakResponse(`${chip.textContent.trim()} skill ready.`, skillName);
  });
});

function triggerAndroidAction(type, target) {
  if (!STATE.dadLocked) {
    speakResponse("Phone control Dad ke liye locked hai.", "SECURITY GATE");
    return;
  }
  if (window.ShreeAndroidBridge && typeof window.ShreeAndroidBridge.executeAction === "function") {
    window.ShreeAndroidBridge.executeAction(JSON.stringify({ type, target }));
  }
}

function handleCommand(rawText) {
  const input = (rawText || "").trim();
  if (!input) return;
  const lower = input.toLowerCase();

  if (lower.includes("subtitle") || lower.includes("text dikhao") || lower.includes("text chhupao")) {
    const show = lower.includes("dikhao") || lower.includes("on") || !STATE.subtitlesVisible;
    setSubtitlesVisible(show);
    speakResponse(show ? "Subtitles on kar diye." : "Subtitles hide kar diye.", "HUD SUBTITLES");
    return;
  }

  if (lower.includes("open ") || lower.startsWith("kholo ")) {
    const appTarget = lower.replace(/^(open|kholo)\s+/i, "").trim();
    const pkgMap = {
      youtube: "com.google.android.youtube",
      whatsapp: "com.whatsapp",
      camera: "com.android.camera",
      chrome: "com.android.chrome"
    };
    const resolved = pkgMap[appTarget] || appTarget;
    speakResponse(`Opening ${appTarget}.`, "PHONE CONTROL");
    triggerAndroidAction("OPEN_APP", resolved);
    return;
  }

  if (lower.includes("call ") || lower.startsWith("milao ")) {
    const num = input.replace(/^(call|milao)\s+/i, "").trim();
    speakResponse(`Calling ${num}.`, "PHONE CONTROL");
    triggerAndroidAction("MAKE_CALL", num);
    return;
  }

  if (lower.includes("jaishree") || lower.includes("mom")) {
    speakResponse(
      `Mom profile ${STATE.momName} ke liye ready hai. Private memory aur Dad controls protected hain.`,
      "FAMILY PROTOCOL"
    );
    return;
  }

  speakResponse(
    `Samajh gayi Dad (${STATE.dadName}). "${input}" par kaam shuru hai.`,
    STATE.activeSkill
  );
}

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

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "hi-IN";
  recognition.interimResults = false;

  recognition.onstart = () => micBtn.classList.add("listening");
  recognition.onend = () => micBtn.classList.remove("listening");
  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    commandInput.value = transcript;
    handleCommand(transcript);
  };
}

micBtn.addEventListener("click", () => {
  if (recognition) {
    try {
      recognition.start();
    } catch (_) {
      recognition.stop();
    }
  } else {
    speakResponse("Mic ready hai. Aap neeche text command bhi de sakte hain.", "VOICE INPUT");
  }
});

const canvas = document.getElementById("hudCanvas");
const ctx = canvas.getContext("2d");
let particles = [];

function resizeCanvas() {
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
