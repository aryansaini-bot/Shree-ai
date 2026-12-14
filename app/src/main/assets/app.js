const SHREE_API_KEY_STORAGE = "SHREE_API_KEY";
const SHREE_API_KEY_STORAGE_OLD = "Gemini SHREE_API_KEY_STORAGE";
const SHREE_PROVIDER_STORAGE = "SHREE_API_PROVIDER";
const SHREE_GEMINI_MODEL_STORAGE = "SHREE_GEMINI_MODEL";
const SHREE_OPENAI_MODEL_STORAGE = "SHREE_OPENAI_MODEL";
const SHREE_MEMORY_STORAGE = "SHREE_IRONCLAD_MEMORY_V1";
const SHREE_SKILLS_STORAGE = "SHREE_INGESTED_SKILLS_V1";
const SHREE_TRACKER_STORAGE = "SHREE_SMART_TRACKER_V1";
const FOCUS_MODE_STORAGE = "SHREE_FOCUS_AVATAR_ONLY";

const SHREE_ELEVENLABS_KEY_STORAGE = "SHREE_ELEVENLABS_API_KEY";
const SHREE_ACTIVE_VOICE_STORAGE = "SHREE_ACTIVE_VOICE";
const SHREE_CUSTOM_VOICES_STORAGE = "SHREE_CUSTOM_VOICES";
// Key repo mein nahi rakhna. App mein bolo/likho: "set elevenlabs key <key>"

const SHREE_BUILTIN_VOICES = {
  // Apni banayi hui "Shree" voice (ElevenLabs Voice Design). Free plan pe bhi API se chalti hai.
  shree: { name: "shree", label: "Shree (HI)", id: "lpAA62TYaVBgscbEF74c", lang: "hi", speed: 0.95 },
  // Neeche ki voices ElevenLabs library ki hain: API se sirf paid plan pe chalti hain
  pihu: { name: "pihu", label: "Pihu (HI) - paid plan", id: "ZTRlrFUWS8Uos0xZjRIX", lang: "hi", speed: 0.92 },
  desi: { name: "desi", label: "Kanika (HI) - paid plan", id: "FK0rLKn1gdFjYpbmOFYc", lang: "hi", speed: 0.95 },
  love: { name: "love", label: "Tara (HI) - paid plan", id: "aNnO65TW7CZj1Y6Xu59X", lang: "hi", speed: 0.92 },
  bestie: { name: "bestie", label: "Roopa (HI) - paid plan", id: "KXLIqYnR31PxzZ5CtmT9", lang: "hi", speed: 0.98 },
  english: { name: "english", label: "English (EN)", id: "ecp3DWciuUyW7BYM7II1", lang: "en", speed: 0.96 }
};

// Gemini ki female voices (Gemini API key se free tier mein chalti hain, Hindi bolti hain)
const GEMINI_FEMALE_VOICES = [
  ["zephyr", "Zephyr", "Bright"],
  ["kore", "Kore", "Firm"],
  ["leda", "Leda", "Youthful"],
  ["aoede", "Aoede", "Breezy"],
  ["autonoe", "Autonoe", "Bright"],
  ["callirrhoe", "Callirrhoe", "Easy-going"],
  ["despina", "Despina", "Smooth"],
  ["erinome", "Erinome", "Clear"],
  ["laomedeia", "Laomedeia", "Upbeat"],
  ["pulcherrima", "Pulcherrima", "Forward"],
  ["sulafat", "Sulafat", "Warm"],
  ["vindemiatrix", "Vindemiatrix", "Gentle"],
  ["achernar", "Achernar", "Soft"],
  ["gacrux", "Gacrux", "Mature"]
];
GEMINI_FEMALE_VOICES.forEach(([key, apiName, tone]) => {
  SHREE_BUILTIN_VOICES[key] = {
    name: key,
    label: `${apiName} - ${tone} (Gemini)`,
    id: apiName,
    provider: "gemini",
    geminiVoice: apiName,
    lang: "hi",
    speed: 0.97
  };
});

// App ke andar rakhi halki GLB (80k triangles, ~4 MB). Asli 88 MB wali file GitHub release mein hai, app use nahi karti.
const SHREE_GLB_URL = "./shree.glb";
// Is model ke chehre ke coordinates (model ke apne units mein). Model badlo to ye bhi badlo.
const AVATAR_FACE = {
  mouth: [-0.001, 0.667, 0.153], // hont ki line ka center (x, y, z-front)
  jawDrop: 0.016,                // muh poora khulne par jaw kitna neeche aayega
  headCenterY: 0.69,             // camera kahan dekhega
  viewHalfH: 0.22,               // camera ko kitna upar-neeche dikhana hai
  viewHalfW: 0.19                // camera ko kitna left-right dikhana hai
};
const SHREE_GLB_CACHE_KEY = "SHREE_3D_AVATAR_CACHE_V1";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

const SELF_UPDATE_CONFIG = {
  owner: "aryansaini-bot",
  repo: "Shree-ai",
  branch: "main",
  targetPath: "app/src/main/assets/app.js",
  tokenStorageKey: "SHREE_GITHUB_PAT"
};

const BASE_SYSTEM_PROMPT =
  "Tum Shree ho. Ek 10 saal ki ladki ki tarah smooth, thoda slow aur bilkul clear aawaaz mein bolne wale style mein jawab do. " +
  "Seedha, short aur kaam ka jawab do. Har jawab sirf us sawal ke hisaab se naya likho. " +
  "Jawab ke ant mein koi bhi fixed ya rata-rataya vakya kabhi mat jodo. " +
  "'Dad' ya kisi ka naam har baat mein mat lo; sirf kabhi-kabhi, jab bahut zaroori ho.";

const STATE = {
  mode: "orb",
  visualState: "idle", // idle | listening | thinking | speaking
  voiceEnabled: true,
  voiceRate: 0.88,
  voicePitch: 1.28,
  subtitlesVisible: localStorage.getItem("SHREE_SUBTITLES") !== "false",
  focusMode: localStorage.getItem(FOCUS_MODE_STORAGE) === "true",
  activeSkill: "READY // SHREE",
  dadLocked: true,
  isSpeaking: false,
  speakTimer: null,
  activeAudio: null,
  activeAudioUrl: null
};

let pendingSelfUpdate = null;

// DOM Elements
const speechTextEl = document.getElementById("speechText");
const replyCardEl = document.getElementById("replyCard");
const subtitlesToggleBtn = document.getElementById("subtitlesToggleBtn");
const subtitlesHintEl = document.getElementById("subtitlesToggleHint");
const activeSkillTagEl = document.getElementById("activeSkillTag");
const orbWrapperEl = document.getElementById("orbWrapper");
const shreeHologramEl = document.getElementById("shreeHologram");
const livePhotoWrapperEl = document.getElementById("livePhotoWrapper");
const moodEyesEl = document.getElementById("moodEyes");
const modeOrbBtn = document.getElementById("modeOrbBtn");
const modeShreeBtn = document.getElementById("modeShreeBtn");
const focusAvatarBtn = document.getElementById("focusAvatarBtn");
const avatarOnlyQuickBtn = document.getElementById("avatarOnlyQuickBtn");
const exitFocusBtn = document.getElementById("exitFocusBtn");
const voiceModeBtn = document.getElementById("voiceModeBtn");
const micBtn = document.getElementById("micBtn");
const sendBtn = document.getElementById("sendBtn");
const commandInput = document.getElementById("commandInput");
const hudClockEl = document.getElementById("hudClock");
const batStatEl = document.getElementById("batStat");
const netStatEl = document.getElementById("netStat");
const memStatEl = document.getElementById("memStat");
const mediaPanelEl = document.getElementById("mediaPanel");
const mediaFrameEl = document.getElementById("mediaFrame");
const mediaTitleEl = document.getElementById("mediaTitle");
const closeMediaBtn = document.getElementById("closeMediaBtn");
const skillChipsContainerEl = document.getElementById("skillChipsContainer");
const languageVoiceSelectEl = document.getElementById("languageVoiceSelect");

function setAvatarStatus(label) {
  STATE.activeSkill = (label || "READY // SHREE").toUpperCase();
  if (activeSkillTagEl) activeSkillTagEl.textContent = `SKILL: ${STATE.activeSkill}`;
}

function syncSubtitlesVisibility() {
  if (speechTextEl) {
    speechTextEl.classList.toggle("hidden", !STATE.subtitlesVisible);
  }
  if (subtitlesHintEl) {
    subtitlesHintEl.textContent = STATE.subtitlesVisible ? "SUBTITLES: ON (TAP)" : "SUBTITLES: OFF (TAP)";
  }
  if (subtitlesToggleBtn) {
    subtitlesToggleBtn.textContent = STATE.subtitlesVisible ? "SUBTITLES: ON" : "SUBTITLES: OFF";
  }
}

function toggleSubtitles() {
  STATE.subtitlesVisible = !STATE.subtitlesVisible;
  localStorage.setItem("SHREE_SUBTITLES", String(STATE.subtitlesVisible));
  syncSubtitlesVisibility();
}

function setMode(mode) {
  STATE.mode = mode === "orb" ? "orb" : "shree";
  const isOrb = STATE.mode === "orb";
  if (modeOrbBtn) modeOrbBtn.classList.toggle("active", isOrb);
  if (modeShreeBtn) modeShreeBtn.classList.toggle("active", !isOrb);
  if (orbWrapperEl) orbWrapperEl.classList.toggle("orb-hidden", !isOrb);
  if (shreeHologramEl) shreeHologramEl.classList.toggle("orb-hidden", isOrb);
  if (!isOrb && typeof initShree3DAvatar === "function") {
    initShree3DAvatar();
    setTimeout(() => {
      if (typeof resize3DAvatar === "function") resize3DAvatar();
    }, 60);
  }
}

function setFocusAvatarOnly(enabled) {
  STATE.focusMode = Boolean(enabled);
  localStorage.setItem(FOCUS_MODE_STORAGE, String(STATE.focusMode));
  document.body.classList.toggle("focus-avatar-only", STATE.focusMode);
  if (exitFocusBtn) {
    exitFocusBtn.classList.toggle("hidden", !STATE.focusMode);
  }
  if (STATE.focusMode) {
    setMode("shree");
  }
  setTimeout(() => {
    if (typeof resize3DAvatar === "function") resize3DAvatar();
  }, 60);
}

function submitCommandFromInput() {
  if (!commandInput) return;
  const val = commandInput.value;
  commandInput.value = "";
  handleCommand(val);
}

// Bind all core buttons immediately so errors later in script never block UI controls
if (modeOrbBtn) modeOrbBtn.addEventListener("click", () => setMode("orb"));
if (modeShreeBtn) modeShreeBtn.addEventListener("click", () => setMode("shree"));
if (focusAvatarBtn) focusAvatarBtn.addEventListener("click", () => setFocusAvatarOnly(true));
if (avatarOnlyQuickBtn) avatarOnlyQuickBtn.addEventListener("click", () => setFocusAvatarOnly(true));
if (exitFocusBtn) exitFocusBtn.addEventListener("click", () => setFocusAvatarOnly(false));

if (voiceModeBtn) {
  voiceModeBtn.addEventListener("click", () => {
    STATE.voiceEnabled = !STATE.voiceEnabled;
    if (!STATE.voiceEnabled && typeof stopCurrentAudio === "function") stopCurrentAudio();
    voiceModeBtn.textContent = STATE.voiceEnabled ? "VOICE: ON" : "VOICE: MUTED";
  });
}

if (subtitlesToggleBtn) subtitlesToggleBtn.addEventListener("click", toggleSubtitles);

if (sendBtn) sendBtn.addEventListener("click", submitCommandFromInput);
if (commandInput) {
  commandInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submitCommandFromInput();
    }
  });
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const hasNativeMic = Boolean(window.ShreeAndroidBridge && typeof window.ShreeAndroidBridge.startListening === "function");
let recognition = null;
if (!hasNativeMic && SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "hi-IN";
  recognition.onstart = () => {
    if (typeof setVisualMood === "function") setVisualMood("listening");
    if (micBtn) micBtn.classList.add("listening");
  };
  recognition.onend = () => {
    if (STATE.visualState === "listening" && typeof setVisualMood === "function") setVisualMood("idle");
    if (micBtn) micBtn.classList.remove("listening");
  };
  recognition.onresult = (e) => {
    const transcript = e.results[0][0].transcript;
    if (commandInput) commandInput.value = transcript;
    handleCommand(transcript);
  };
}

// Android native SpeechRecognizer callbacks (MainActivity.kt se call hote hain)
window.onShreeSpeechState = (state) => {
  if (state === "listening") {
    if (typeof setVisualMood === "function") setVisualMood("listening");
    if (micBtn) micBtn.classList.add("listening");
  } else {
    if (STATE.visualState === "listening" && typeof setVisualMood === "function") setVisualMood("idle");
    if (micBtn) micBtn.classList.remove("listening");
  }
};
window.onShreeSpeechResult = (text) => {
  if (!text) return;
  if (commandInput) commandInput.value = text;
  handleCommand(text);
};
window.onShreeSpeechError = (msg) => {
  window.onShreeSpeechState("idle");
  speakResponse(msg || "Awaaz samajh nahi aayi, dobara bolo.", "MIC");
};

if (micBtn) {
  micBtn.addEventListener("click", () => {
    if (hasNativeMic) {
      window.ShreeAndroidBridge.startListening();
      return;
    }
    if (!recognition) {
      speakResponse("Is browser mein speech recognition available nahi hai.", "MIC");
      return;
    }
    try {
      recognition.start();
    } catch (_) {
      try {
        recognition.stop();
      } catch (__) {}
    }
  });
}

if (closeMediaBtn) {
  closeMediaBtn.addEventListener("click", () => {
    if (mediaFrameEl) mediaFrameEl.src = "";
    if (mediaPanelEl) mediaPanelEl.classList.add("hidden");
  });
}

/* ---------------- 0. ELEVENLABS VOICE PACK & SWITCHER ---------------- */
function getCustomVoices() {
  try {
    return JSON.parse(localStorage.getItem(SHREE_CUSTOM_VOICES_STORAGE) || "{}");
  } catch (_) {
    return {};
  }
}

function getAllVoices() {
  return { ...SHREE_BUILTIN_VOICES, ...getCustomVoices() };
}

function getActiveVoice() {
  const all = getAllVoices();
  const savedKey = (localStorage.getItem(SHREE_ACTIVE_VOICE_STORAGE) || "shree").toLowerCase();
  return all[savedKey] || SHREE_BUILTIN_VOICES.shree;
}

function syncHiddenVoiceSelect(showMenu = true) {
  if (!languageVoiceSelectEl) return;
  const all = getAllVoices();
  const active = getActiveVoice();

  languageVoiceSelectEl.innerHTML = "";
  languageVoiceSelectEl.hidden = !showMenu;

  const groupEleven = document.createElement("optgroup");
  groupEleven.label = "ElevenLabs";
  const groupGemini = document.createElement("optgroup");
  groupGemini.label = "Gemini (free, female)";

  Object.entries(all).forEach(([key, voice]) => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = voice.label || `${key} (${(voice.lang || "hi").toUpperCase()})`;
    opt.dataset.voiceId = voice.id;
    opt.dataset.lang = voice.lang || "hi";
    opt.dataset.speed = String(voice.speed || 0.94);
    opt.selected = key === active.name;
    (voice.provider === "gemini" ? groupGemini : groupEleven).appendChild(opt);
  });
  languageVoiceSelectEl.appendChild(groupEleven);
  languageVoiceSelectEl.appendChild(groupGemini);
}

function setActiveVoiceByName(name, voiceId = null, lang = "hi") {
  const cleanName = (name || "").toLowerCase().trim();
  if (!cleanName) return { ok: false, message: "Voice ka naam bataiye." };

  const all = getAllVoices();
  const cleanId = voiceId ? voiceId.trim() : null;

  if (cleanId) {
    const custom = getCustomVoices();
    const existing = all[cleanName] || {};
    custom[cleanName] = {
      name: cleanName,
      label: existing.label || `${cleanName.charAt(0).toUpperCase() + cleanName.slice(1)} (${lang.toUpperCase()})`,
      id: cleanId,
      lang: existing.lang || lang,
      speed: existing.speed || 0.94
    };
    localStorage.setItem(SHREE_CUSTOM_VOICES_STORAGE, JSON.stringify(custom));
  }

  const updated = getAllVoices();
  if (!updated[cleanName]) {
    return {
      ok: false,
      message: `"${cleanName}" voice nahi mili. ID ke saath bolein: shree change your voice to ${cleanName} id <voice_id>.`
    };
  }

  localStorage.setItem(SHREE_ACTIVE_VOICE_STORAGE, cleanName);
  syncHiddenVoiceSelect(true);
  return {
    ok: true,
    voice: updated[cleanName],
    message: `Voice ${cleanName} par set kar di hai.`
  };
}

function parseVoiceCommand(rawText) {
  const text = (rawText || "").trim();
  const match = text.match(
    /shree\s+change\s+(?:your\s+)?voice\s+to\s+([a-z0-9_-]+)(?:\s+(?:id\s+)?([a-zA-Z0-9]{15,}))?/i
  );
  if (!match) return null;
  return {
    name: match[1].toLowerCase().trim(),
    voiceId: match[2] ? match[2].trim() : null
  };
}

function getElevenLabsApiKey() {
  const saved = localStorage.getItem(SHREE_ELEVENLABS_KEY_STORAGE);
  return saved && saved.trim() ? saved.trim() : "";
}

function stopCurrentAudio() {
  if (STATE.activeAudio) {
    try {
      STATE.activeAudio.pause();
      STATE.activeAudio.currentTime = 0;
    } catch (_) {}
    STATE.activeAudio = null;
  }
  if (STATE.activeAudioUrl) {
    try {
      URL.revokeObjectURL(STATE.activeAudioUrl);
    } catch (_) {}
    STATE.activeAudioUrl = null;
  }
}

const ELEVEN_MODELS = ["eleven_v4", "eleven_multilingual_v2", "eleven_flash_v2_5"];
const SHREE_TTS_MODEL_STORAGE = "SHREE_TTS_MODEL";

class ElevenLabsError extends Error {
  constructor(status, code, message, short) {
    super(message);
    this.status = status;
    this.code = code;
    this.short = short;
  }
}

function describeElevenLabsError(status, code, msg) {
  const lowCode = String(code || "").toLowerCase();
  const lowMsg = String(msg || "").toLowerCase();
  if (lowCode.includes("quota") || lowMsg.includes("quota")) {
    return "Is mahine ke ElevenLabs credits khatam ho gaye hain.";
  }
  if (status === 401 && (lowCode.includes("permission") || lowMsg.includes("permission"))) {
    return "Is key mein Text to Speech ki permission nahi hai. ElevenLabs mein nayi key banao jisme saari permissions on hon.";
  }
  if (status === 401) return "ElevenLabs key galat hai. Nayi key paste karein.";
  if (status === 402) {
    return "Free plan pe ye voice API se nahi chalti, kyunki ye ElevenLabs library ki voice hai. Apni Shree voice chuno ya plan upgrade karo.";
  }
  if (status === 404) return "Ye voice tere ElevenLabs account mein nahi mili.";
  if (status === 429) return "ElevenLabs par abhi bahut requests hain, thodi der baad try karo.";
  if (status === 400 || status === 422) return `ElevenLabs ne request nahi mani: ${msg || status}`;
  return `ElevenLabs error ${status}${msg ? ": " + msg : ""}`;
}

async function elevenLabsRequest(text, voiceObj, modelId, apiKey) {
  const body = { text, model_id: modelId };
  if (modelId === "eleven_flash_v2_5") body.language_code = voiceObj.lang || "hi";

  let res;
  try {
    res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceObj.id)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "xi-api-key": apiKey },
      body: JSON.stringify(body)
    });
  } catch (_) {
    throw new ElevenLabsError(0, "network", "ElevenLabs tak request nahi pahunchi. Internet check karo.", "NETWORK");
  }
  if (res.ok) return res.blob();

  let detail = {};
  try {
    const j = await res.json();
    detail = j.detail || j;
  } catch (_) {}
  const code = typeof detail === "object" ? detail.status || detail.code || "" : "";
  const msg = typeof detail === "object" ? detail.message || "" : String(detail || "");
  throw new ElevenLabsError(
    res.status,
    code,
    describeElevenLabsError(res.status, code, msg),
    `${res.status}${code ? " " + String(code).toUpperCase() : ""}`
  );
}

async function speakWithElevenLabs(text, voiceObj) {
  const apiKey = getElevenLabsApiKey();
  if (!apiKey) throw new ElevenLabsError(0, "no_key", "ElevenLabs key set nahi hai. Key paste karein.", "NO KEY");
  if (!voiceObj?.id) throw new ElevenLabsError(0, "no_voice", "Voice set nahi hai.", "NO VOICE");

  const ownShree = SHREE_BUILTIN_VOICES.shree;
  const voicesToTry = voiceObj.id === ownShree.id ? [voiceObj] : [voiceObj, ownShree];
  const savedModel = localStorage.getItem(SHREE_TTS_MODEL_STORAGE);
  const models = [savedModel, ...ELEVEN_MODELS].filter((m, i, arr) => m && arr.indexOf(m) === i);

  let blob = null;
  let usedVoice = voiceObj;
  let lastErr = null;
  for (const voice of voicesToTry) {
    for (const model of models) {
      try {
        blob = await elevenLabsRequest(text, voice, model, apiKey);
        localStorage.setItem(SHREE_TTS_MODEL_STORAGE, model);
        usedVoice = voice;
        break;
      } catch (e) {
        lastErr = e;
        if (e.status === 400 || e.status === 422) continue; // model ki dikkat, agla model try karo
        break;
      }
    }
    if (blob) break;
    // Chuni hui voice paid/nahi mili to apni Shree voice se bolo, baaki errors pe ruk jao
    if (!lastErr || (lastErr.status !== 402 && lastErr.status !== 404)) break;
  }
  if (!blob) throw lastErr;

  if (usedVoice !== voiceObj) {
    setAvatarStatus("VOICE: CHUNI HUI VOICE FREE PLAN PE NAHI CHALTI, SHREE VOICE USE HUI");
  }

  return playAudioBlob(blob, usedVoice.speed || 0.94);
}

async function playAudioBlob(blob, speed) {
  stopCurrentAudio();
  const audioUrl = URL.createObjectURL(blob);
  const audio = new Audio(audioUrl);
  audio.playbackRate = speed || 0.94;

  STATE.activeAudio = audio;
  STATE.activeAudioUrl = audioUrl;

  audio.onplay = () => setLipSyncActive(true, 0);
  audio.onended = () => {
    setLipSyncActive(false, 0);
    detachLipAnalyser();
    stopCurrentAudio();
  };
  audio.onerror = () => {
    setLipSyncActive(false, 0);
    detachLipAnalyser();
    stopCurrentAudio();
  };

  setLipSyncActive(true, 6000);
  await attachLipAnalyser(audio); // awaaz ki loudness se lips sync
  await audio.play();
  return true;
}

/* ---- Gemini TTS (free tier) ---- */
const GEMINI_TTS_MODELS = ["gemini-2.5-flash-preview-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-lite-preview-tts"];
const SHREE_GEMINI_TTS_MODEL_STORAGE = "SHREE_GEMINI_TTS_MODEL";

class GeminiTtsError extends Error {
  constructor(status, code, message, short) {
    super(message);
    this.status = status;
    this.code = code;
    this.short = short;
  }
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// Gemini raw PCM (16-bit, mono) deta hai; browser ke liye WAV header lagana padta hai
function pcm16ToWavBlob(pcm, sampleRate = 24000) {
  const header = new ArrayBuffer(44);
  const v = new DataView(header);
  const put = (offset, str) => {
    for (let i = 0; i < str.length; i++) v.setUint8(offset + i, str.charCodeAt(i));
  };
  put(0, "RIFF");
  v.setUint32(4, 36 + pcm.length, true);
  put(8, "WAVE");
  put(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  put(36, "data");
  v.setUint32(40, pcm.length, true);
  return new Blob([header, pcm], { type: "audio/wav" });
}

function describeGeminiTtsError(status, code, msg) {
  const lowMsg = String(msg || "").toLowerCase();
  if (lowMsg.includes("api key not valid") || lowMsg.includes("api_key_invalid")) {
    return "Gemini key galat hai. Nayi Gemini key paste karein.";
  }
  if (status === 401 || status === 403) return "Gemini key galat hai ya usme ye permission nahi hai.";
  if (status === 429) {
    return "Gemini ki free limit abhi khatam hai (roz lagbhag 50 awaazein, aur 2 per minute). Thodi der baad try karo. Tab tak phone ki awaaz chalegi.";
  }
  if (status === 404) return "Gemini ka ye voice model abhi available nahi hai.";
  return `Gemini voice error ${status}${msg ? ": " + msg : ""}`;
}

async function geminiTtsRequest(text, voiceName, model, apiKey) {
  let res;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [
          { parts: [{ text: `Say in natural, clear spoken Hindi with a warm, friendly young female tone, at a calm pace: ${text}` }] }
        ],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
        }
      })
    });
  } catch (_) {
    throw new GeminiTtsError(0, "network", "Gemini tak request nahi pahunchi. Internet check karo.", "NETWORK");
  }

  if (!res.ok) {
    let err = {};
    try {
      err = (await res.json()).error || {};
    } catch (_) {}
    const code = err.status || "";
    throw new GeminiTtsError(
      res.status,
      code,
      describeGeminiTtsError(res.status, code, err.message),
      `${res.status}${code ? " " + String(code).toUpperCase() : ""}`
    );
  }

  const data = await res.json();
  const part = (data?.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData && p.inlineData.data);
  if (!part) throw new GeminiTtsError(200, "no_audio", "Gemini ne awaaz nahi di. Dobara try karo.", "NO AUDIO");
  const rate = Number((part.inlineData.mimeType || "").match(/rate=(\d+)/)?.[1]) || 24000;
  return pcm16ToWavBlob(base64ToBytes(part.inlineData.data), rate);
}

async function speakWithGemini(text, voiceObj) {
  const apiKey = getShreeApiKey();
  if (!apiKey || classifyApiKey(apiKey) !== "gemini") {
    throw new GeminiTtsError(0, "no_gemini_key", "Gemini voices ke liye Gemini API key chahiye. Gemini key paste karein.", "NO GEMINI KEY");
  }
  const savedModel = localStorage.getItem(SHREE_GEMINI_TTS_MODEL_STORAGE);
  const models = [savedModel, ...GEMINI_TTS_MODELS].filter((m, i, arr) => m && arr.indexOf(m) === i);

  let blob = null;
  let lastErr = null;
  for (const model of models) {
    try {
      blob = await geminiTtsRequest(text, voiceObj.geminiVoice || voiceObj.id, model, apiKey);
      localStorage.setItem(SHREE_GEMINI_TTS_MODEL_STORAGE, model);
      break;
    } catch (e) {
      lastErr = e;
      if (e.status === 404) continue; // model nahi mila, agla try karo
      break;
    }
  }
  if (!blob) throw lastErr;
  return playAudioBlob(blob, voiceObj.speed || 0.97);
}

function speakWithVoice(text, voice) {
  return voice && voice.provider === "gemini" ? speakWithGemini(text, voice) : speakWithElevenLabs(text, voice);
}

if (languageVoiceSelectEl) {
  languageVoiceSelectEl.addEventListener("change", () => {
    const selectedKey = languageVoiceSelectEl.value;
    const res = setActiveVoiceByName(selectedKey);
    if (res.ok) {
      speakResponse(res.message, "VOICE PACK");
    }
  });
}

/* ---------------- 1. IRONCLAD PERSISTENT MEMORY ---------------- */
function getMemories() {
  try {
    return JSON.parse(localStorage.getItem(SHREE_MEMORY_STORAGE) || "[]");
  } catch (_) {
    return [];
  }
}

function saveMemory(fact) {
  const clean = (fact || "").trim();
  if (!clean) return;
  const list = getMemories();
  if (!list.includes(clean)) {
    list.unshift(clean);
    localStorage.setItem(SHREE_MEMORY_STORAGE, JSON.stringify(list.slice(0, 80)));
  }
  updateTelemetry();
}

function clearMemories() {
  localStorage.removeItem(SHREE_MEMORY_STORAGE);
  updateTelemetry();
}

function autoRememberExchange(userText) {
  // Sirf user ki baat yaad rakhte hain. Shree ke apne jawab yaad rakhne se wahi vakya dobara-dobara aane lagte the.
  const cleanUser = (userText || "").trim();
  if (!cleanUser || cleanUser.length < 4) return;
  if (/^(set\s+api|api\s+key|set\s+model|set\s+gh|set\s+github|set\s+eleven|shree\s+change)/i.test(cleanUser)) return;
  if (/^(sk_|sk-|AIza)/.test(cleanUser)) return; // kabhi key yaad nahi rakhni
  saveMemory(cleanUser.slice(0, 200));
}

function cleanMemoryEntry(entry) {
  // Purane format "User: ... | Shree: ..." se sirf user wala hissa lo
  let text = String(entry || "");
  text = text.replace(/^User:\s*/i, "").replace(/\s*\|\s*Shree:.*$/i, "").trim();
  if (!text || /apna kaam karo/i.test(text)) return "";
  return text;
}

function buildSystemPromptWithMemory() {
  const memories = getMemories().map(cleanMemoryEntry).filter(Boolean).slice(0, 12);
  if (!memories.length) return BASE_SYSTEM_PROMPT;
  return (
    `${BASE_SYSTEM_PROMPT}\n\nUser ne pehle ye baatein kahi thin (sirf background ke liye; inhe dohrana mat):\n- ` +
    memories.join("\n- ")
  );
}

/* ---------------- 2. INSTANT SKILL INGESTION (GITHUB) ---------------- */
function getIngestedSkills() {
  try {
    return JSON.parse(localStorage.getItem(SHREE_SKILLS_STORAGE) || "[]");
  } catch (_) {
    return [];
  }
}

function renderSkillChips() {
  if (!skillChipsContainerEl) return;
  const defaults = [
    { name: "System Scan", cmd: "system scan" },
    { name: "Ironclad Memory", cmd: "memory status" },
    { name: "Browser Autopilot", cmd: "browser autopilot" },
    { name: "Smart Tracker", cmd: "tracker status" }
  ];
  const ingested = getIngestedSkills().map((s) => ({
    name: s.name,
    cmd: `run skill ${s.name}`
  }));
  const all = [...defaults, ...ingested];
  skillChipsContainerEl.innerHTML = all
    .map((item) => `<span data-cmd="${item.cmd}">${item.name}</span>`)
    .join("");

  skillChipsContainerEl.querySelectorAll("span").forEach((chip) => {
    chip.addEventListener("click", () => {
      skillChipsContainerEl.querySelectorAll("span").forEach((c) => c.classList.remove("active-chip"));
      chip.classList.add("active-chip");
      handleCommand(chip.getAttribute("data-cmd"));
    });
  });
}

async function ingestGitHubSkill(repoInput) {
  const match =
    repoInput.match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i) || repoInput.match(/^([^/\s]+)\/([^/\s]+)$/);
  if (!match) {
    throw new Error("Valid GitHub repo URL ya owner/repo format dein.");
  }
  const owner = match[1];
  const repo = match[2].replace(/\.git$/i, "");

  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
  if (!res.ok) throw new Error(`GitHub repo fetch failed (${res.status})`);
  const repoInfo = await res.json();

  let readmeSnippet = "";
  try {
    const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`);
    if (readmeRes.ok) {
      const readmeJson = await readmeRes.json();
      readmeSnippet = atob((readmeJson.content || "").replace(/\n/g, "")).slice(0, 1500);
    }
  } catch (_) {}

  const summary = await askShreeAI(
    `Analyze GitHub repo "${owner}/${repo}" (${repoInfo.description || ""}). ` +
      `README snippet: ${readmeSnippet}. ` +
      `Summarize in 1 short Hinglish line what capability this skill adds to Shree.`
  );

  const skills = getIngestedSkills().filter((s) => s.name.toLowerCase() !== repo.toLowerCase());
  skills.unshift({
    name: repo,
    repo: `${owner}/${repo}`,
    description: summary || repoInfo.description || "Ingested GitHub skill",
    addedAt: Date.now()
  });
  localStorage.setItem(SHREE_SKILLS_STORAGE, JSON.stringify(skills.slice(0, 20)));
  renderSkillChips();
  return summary || `${repo} skill add ho gayi hai.`;
}

/* ---------------- 3. SMART TRACKER (LOGS / INVENTORY / LIVESTOCK) ---------------- */
function getTrackerItems() {
  try {
    return JSON.parse(localStorage.getItem(SHREE_TRACKER_STORAGE) || "[]");
  } catch (_) {
    return [];
  }
}

function addTrackerEntry(entry) {
  const list = getTrackerItems();
  list.unshift({ text: entry, at: new Date().toLocaleString("en-IN") });
  localStorage.setItem(SHREE_TRACKER_STORAGE, JSON.stringify(list.slice(0, 100)));
}

/* ---------------- 4. API & MODEL ROUTING ---------------- */
// Key dekh ke pehchano ki kiski hai: ElevenLabs (sk_ ya 32 hex), Claude (sk-ant-), OpenAI (sk-), warna Gemini
function classifyApiKey(key) {
  const k = (key || "").trim();
  if (/^sk_[A-Za-z0-9]{20,}$/.test(k) || /^[a-f0-9]{32}$/i.test(k)) return "elevenlabs";
  if (/^sk-ant-/i.test(k)) return "claude";
  if (/^sk-[A-Za-z0-9_-]{10,}/i.test(k)) return "openai";
  return "gemini";
}

function detectApiProvider(key) {
  return classifyApiKey(key) === "openai" ? "openai" : "gemini";
}

// Koi bhi key do, ye khud sahi jagah save kar dega
function saveAnyApiKey(rawKey) {
  const key = (rawKey || "").trim();
  if (!key) return null;
  const kind = classifyApiKey(key);
  if (kind === "elevenlabs") {
    localStorage.setItem(SHREE_ELEVENLABS_KEY_STORAGE, key);
    return {
      label: "VOICE PACK",
      message: "Ye ElevenLabs ki key hai, isliye ise voice ke liye save kar diya. Jawab ke liye Gemini ya OpenAI ki key alag se set karein."
    };
  }
  if (kind === "claude") {
    return { label: "API SETUP", message: "Claude ki key abhi support nahi hai. Gemini ya OpenAI ki key set karein." };
  }
  const provider = setShreeApiKey(key);
  return { label: "API SETUP", message: `${provider === "openai" ? "OpenAI" : "Gemini"} API key save ho gayi hai.` };
}

// Pehle galti se Gemini wali jagah save hui ElevenLabs key ko sahi jagah le jao
function migrateMisplacedKeys() {
  const key = getShreeApiKey();
  if (key && classifyApiKey(key) === "elevenlabs") {
    if (!localStorage.getItem(SHREE_ELEVENLABS_KEY_STORAGE)) {
      localStorage.setItem(SHREE_ELEVENLABS_KEY_STORAGE, key);
    }
    localStorage.removeItem(SHREE_API_KEY_STORAGE);
    localStorage.removeItem(SHREE_API_KEY_STORAGE_OLD);
    localStorage.removeItem(SHREE_PROVIDER_STORAGE);
  }
}

function getShreeApiKey() {
  const key = localStorage.getItem(SHREE_API_KEY_STORAGE) || localStorage.getItem(SHREE_API_KEY_STORAGE_OLD);
  return key && key.trim() ? key.trim() : null;
}

function setShreeApiKey(key) {
  if (!key || !key.trim()) return null;
  const clean = key.trim();
  const provider = detectApiProvider(clean);
  localStorage.setItem(SHREE_API_KEY_STORAGE, clean);
  localStorage.setItem(SHREE_PROVIDER_STORAGE, provider);
  return provider;
}

function getShreeProvider(apiKey) {
  const saved = localStorage.getItem(SHREE_PROVIDER_STORAGE);
  if (saved === "openai" || saved === "gemini") return saved;
  return detectApiProvider(apiKey);
}

function getActiveModel(provider) {
  if (provider === "openai") {
    return (localStorage.getItem(SHREE_OPENAI_MODEL_STORAGE) || DEFAULT_OPENAI_MODEL).trim();
  }
  return (localStorage.getItem(SHREE_GEMINI_MODEL_STORAGE) || DEFAULT_GEMINI_MODEL).trim();
}

function setActiveModel(modelName) {
  const clean = (modelName || "").trim();
  if (!clean) return null;
  const key = getShreeApiKey();
  const provider = key ? getShreeProvider(key) : /^gpt-|^o[134]-/i.test(clean) ? "openai" : "gemini";
  localStorage.setItem(provider === "openai" ? SHREE_OPENAI_MODEL_STORAGE : SHREE_GEMINI_MODEL_STORAGE, clean);
  return { provider, model: clean };
}

async function callGeminiApi(apiKey, model, promptText) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: buildSystemPromptWithMemory() }] },
      contents: [{ role: "user", parts: [{ text: promptText }] }]
    })
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      if (err?.error?.message) msg += `: ${err.error.message}`;
    } catch (_) {}
    throw new Error(`Gemini ${msg}`);
  }
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim() || "Ho gaya.";
}

async function callOpenAiApi(apiKey, model, promptText) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: buildSystemPromptWithMemory() },
        { role: "user", content: promptText }
      ]
    })
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      if (err?.error?.message) msg += `: ${err.error.message}`;
    } catch (_) {}
    throw new Error(`OpenAI ${msg}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content?.trim() || "Ho gaya.";
}

async function askShreeAI(promptText) {
  const apiKey = getShreeApiKey();
  if (!apiKey) {
    speakResponse("API key set nahi hai. 'set api <key>' bolkar ya likh kar set karein.", "API SETUP");
    return null;
  }
  const provider = getShreeProvider(apiKey);
  const model = getActiveModel(provider);
  return provider === "openai"
    ? await callOpenAiApi(apiKey, model, promptText)
    : await callGeminiApi(apiKey, model, promptText);
}

/* ---------------- 5. PERMISSION-GATED SELF-UPDATE ---------------- */
async function proposeSelfModification(instructionText) {
  const patchPrompt =
    `Modify Shree's JS code (${SELF_UPDATE_CONFIG.targetPath}) for request: "${instructionText}". ` +
    `Return ONLY valid JSON with keys "summary" (short Hinglish summary) and "updatedCode" (complete JS code). No markdown fences.`;

  const rawReply = await askShreeAI(patchPrompt);
  if (!rawReply) return false;

  const cleaned = rawReply.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/i, "").trim();
  const parsed = JSON.parse(cleaned);
  if (!parsed || typeof parsed.updatedCode !== "string" || parsed.updatedCode.length < 100) {
    throw new Error("Invalid code patch generated");
  }

  pendingSelfUpdate = {
    summary: parsed.summary || "Code update taiyar hai.",
    updatedCode: parsed.updatedCode
  };
  speakResponse(`${pendingSelfUpdate.summary} Kya main ise apply kar doon?`, "SELF UPDATE");
  return true;
}

async function applyApprovedSelfUpdate() {
  if (!pendingSelfUpdate) {
    speakResponse("Koi pending update nahi hai.", "SELF UPDATE");
    return false;
  }

  if (window.ShreeAndroidBridge && typeof window.ShreeAndroidBridge.writeAssetFile === "function") {
    const ok = Boolean(
      window.ShreeAndroidBridge.writeAssetFile(SELF_UPDATE_CONFIG.targetPath, pendingSelfUpdate.updatedCode)
    );
    if (ok) {
      pendingSelfUpdate = null;
      speakResponse("Update apply ho gaya hai. Reload kar rahi hoon.", "SELF UPDATE");
      setTimeout(() => window.location.reload(), 900);
      return true;
    }
  }

  const token = (localStorage.getItem(SELF_UPDATE_CONFIG.tokenStorageKey) || "").trim();
  if (!token) {
    speakResponse("GitHub token set nahi hai. 'set gh token <token>' se set karein.", "SELF UPDATE");
    return false;
  }

  const apiUrl = `https://api.github.com/repos/${SELF_UPDATE_CONFIG.owner}/${SELF_UPDATE_CONFIG.repo}/contents/${SELF_UPDATE_CONFIG.targetPath}`;
  const metaRes = await fetch(`${apiUrl}?ref=${SELF_UPDATE_CONFIG.branch}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" }
  });
  if (!metaRes.ok) throw new Error(`GitHub GET failed (${metaRes.status})`);
  const meta = await metaRes.json();

  const utf8Bytes = new TextEncoder().encode(pendingSelfUpdate.updatedCode);
  let binary = "";
  for (let i = 0; i < utf8Bytes.length; i++) binary += String.fromCharCode(utf8Bytes[i]);

  const putRes = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/vnd.github+json"
    },
    body: JSON.stringify({
      message: `Shree self-update: ${pendingSelfUpdate.summary}`,
      content: btoa(binary),
      sha: meta.sha,
      branch: SELF_UPDATE_CONFIG.branch
    })
  });
  if (!putRes.ok) throw new Error(`GitHub PUT failed (${putRes.status})`);

  pendingSelfUpdate = null;
  speakResponse("GitHub par update save ho gaya hai.", "SELF UPDATE");
  return true;
}

/* ---------------- 6. 3D GLB AVATAR, LIP-SYNC & FOCUS MODE ---------------- */
const avatar3D = {
  renderer: null,
  scene: null,
  camera: null,
  model: null,
  mixer: null,
  clock: null,
  morphMeshes: [],
  jawOrHeadNodes: [],
  ready: false,
  loading: false,
  blobUrl: null,
  jawUniforms: null
};

const lip = {
  level: 0,        // 0..1 smooth jaw level
  ctx: null,       // AudioContext (ElevenLabs awaaz ki loudness padhne ke liye)
  analyser: null,
  data: null,
  source: null
};

function frameAvatarCamera() {
  const cam = avatar3D.camera;
  if (!cam) return;
  const host = document.getElementById("shree3dCanvasHost") || livePhotoWrapperEl;
  const w = Math.max(1, host ? host.clientWidth : window.innerWidth);
  const h = Math.max(1, host ? host.clientHeight : window.innerHeight);
  const aspect = w / h;
  const tanHalf = Math.tan((cam.fov * Math.PI) / 360);
  const distV = AVATAR_FACE.viewHalfH / tanHalf;
  const distH = AVATAR_FACE.viewHalfW / (tanHalf * aspect);
  const dist = Math.max(distV, distH);
  cam.position.set(0, AVATAR_FACE.headCenterY, AVATAR_FACE.mouth[2] + dist);
  cam.lookAt(0, AVATAR_FACE.headCenterY, 0);
  cam.near = 0.05;
  cam.far = 20;
}

function resize3DAvatar() {
  if (!avatar3D.renderer || !avatar3D.camera) return;
  const host = document.getElementById("shree3dCanvasHost") || livePhotoWrapperEl;
  const w = Math.max(1, host ? host.clientWidth : window.innerWidth);
  const h = Math.max(1, host ? host.clientHeight : window.innerHeight);
  avatar3D.camera.aspect = w / h;
  frameAvatarCamera();
  avatar3D.camera.updateProjectionMatrix();
  avatar3D.renderer.setSize(w, h, false);
}

function collectAvatarRigParts(root) {
  avatar3D.morphMeshes = [];
  avatar3D.jawOrHeadNodes = [];

  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.frustumCulled = false;
      if (obj.morphTargetInfluences && obj.morphTargetDictionary) {
        const dict = obj.morphTargetDictionary;
        const mouthKeys = Object.keys(dict).filter((k) =>
          /mouth|jaw|lip|aa|oh|ou|viseme|smile|speak|talk/i.test(k)
        );
        if (mouthKeys.length) {
          avatar3D.morphMeshes.push({
            mesh: obj,
            indices: mouthKeys.map((k) => dict[k])
          });
        }
      }
    }
    if (/jaw|head|neck/i.test(obj.name || "")) {
      avatar3D.jawOrHeadNodes.push(obj);
    }
  });
}

// GLB mein jaw/blendshape nahi hai, isliye vertex shader se niche ka chehra (hont + thodi) neeche khiskate hain.
function installJawShader(root) {
  const THREE = window.THREE;
  const [mx, my, mz] = AVATAR_FACE.mouth;
  avatar3D.jawUniforms = {
    uJaw: { value: 0 },
    uMouth: { value: new THREE.Vector3(mx, my, mz) },
    uDrop: { value: AVATAR_FACE.jawDrop }
  };

  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const old = obj.material;
    // Photo texture pehle se lit hai, isliye unlit material (asli rang bante hain)
    const mat = new THREE.MeshBasicMaterial({ map: old.map || null, side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uJaw = avatar3D.jawUniforms.uJaw;
      shader.uniforms.uMouth = avatar3D.jawUniforms.uMouth;
      shader.uniforms.uDrop = avatar3D.jawUniforms.uDrop;
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform float uJaw;\nuniform vec3 uMouth;\nuniform float uDrop;"
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          float wLip  = 1.0 - smoothstep(uMouth.y - 0.010, uMouth.y + 0.003, position.y);
          float wChin = smoothstep(uMouth.y - 0.105, uMouth.y - 0.065, position.y);
          float wSide = 1.0 - smoothstep(0.045, 0.095, abs(position.x - uMouth.x));
          float wFront = smoothstep(uMouth.z - 0.090, uMouth.z - 0.035, position.z);
          float wJaw = wLip * wChin * wSide * wFront;
          transformed.y -= uJaw * uDrop * wJaw;
          transformed.z -= uJaw * uDrop * 0.25 * wJaw;`
        );
    };
    mat.needsUpdate = true;
    obj.material = mat;
    if (old && old.dispose) old.dispose();
  });
}

async function attachLipAnalyser(audio) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!lip.ctx) lip.ctx = new AC();
    if (lip.ctx.state === "suspended") await lip.ctx.resume().catch(() => {});
    // Context chal nahi raha to element ko haath nahi lagate, warna awaaz band ho jayegi
    if (lip.ctx.state !== "running") return false;

    detachLipAnalyser();
    const source = lip.ctx.createMediaElementSource(audio);
    const analyser = lip.ctx.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    analyser.connect(lip.ctx.destination);
    lip.source = source;
    lip.analyser = analyser;
    lip.data = new Uint8Array(analyser.fftSize);
    return true;
  } catch (_) {
    lip.analyser = null;
    return false;
  }
}

function detachLipAnalyser() {
  try {
    if (lip.source) lip.source.disconnect();
    if (lip.analyser) lip.analyser.disconnect();
  } catch (_) {}
  lip.source = null;
  lip.analyser = null;
  lip.data = null;
}

function computeLipTarget(t) {
  if (!STATE.isSpeaking) return 0;
  if (lip.analyser && lip.data) {
    lip.analyser.getByteTimeDomainData(lip.data);
    let sum = 0;
    for (let i = 0; i < lip.data.length; i++) {
      const v = (lip.data[i] - 128) / 128;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / lip.data.length);
    return Math.min(1, Math.max(0, (rms - 0.015) * 7));
  }
  // Phone ki apni awaaz (TTS) ki loudness nahi mil sakti, isliye bolne jaisa natural pattern
  const syllable = Math.abs(Math.sin(t * 9.5));
  const word = 0.55 + 0.45 * Math.sin(t * 2.3 + 1.3);
  const pause = Math.sin(t * 0.9) > -0.85 ? 1 : 0.15;
  return Math.min(1, syllable * word * pause);
}

async function resolveGlbSourceUrl() {
  return SHREE_GLB_URL;
}

function initShree3DAvatar() {
  if (avatar3D.ready || avatar3D.loading) return;
  const THREE = window.THREE;
  const GLTFLoader = window.GLTFLoader || window.THREE?.GLTFLoader;
  const container = document.getElementById("shree3dCanvasHost");
  if (!THREE || !GLTFLoader || !container) {
    setAvatarStatus("3D LOADER MISSING");
    return;
  }

  avatar3D.loading = true;
  setAvatarStatus("3D LOADING...");
  avatar3D.clock = new THREE.Clock();

  const scene = new THREE.Scene();
  const w = Math.max(1, container.clientWidth || 240);
  const h = Math.max(1, container.clientHeight || 240);
  const camera = new THREE.PerspectiveCamera(30, w / h, 0.05, 20);

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  if (THREE.SRGBColorSpace && "outputColorSpace" in renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  // Lights sirf tab kaam aate hain jab rigged (lit) model lagao; unlit photo model unhe ignore karta hai
  scene.add(new THREE.HemisphereLight(0xffffff, 0x38bdf8, 1.4));
  const keyLight = new THREE.DirectionalLight(0xf8fafc, 1.8);
  keyLight.position.set(1.5, 3, 2.5);
  scene.add(keyLight);

  avatar3D.scene = scene;
  avatar3D.camera = camera;
  avatar3D.renderer = renderer;
  frameAvatarCamera();

  resolveGlbSourceUrl().then((srcUrl) => {
    const loader = new GLTFLoader();
    loader.load(
      srcUrl,
      (gltf) => {
        const model = gltf.scene;
        scene.add(model);
        avatar3D.model = model;
        collectAvatarRigParts(model);

        // Rig na ho (sirf static mesh) to shader wala jaw lagao
        if (!avatar3D.morphMeshes.length) installJawShader(model);

        if (gltf.animations && gltf.animations.length) {
          avatar3D.mixer = new THREE.AnimationMixer(model);
          avatar3D.mixer.clipAction(gltf.animations[0]).play();
        }

        if (livePhotoWrapperEl) livePhotoWrapperEl.classList.add("is-3d");
        avatar3D.ready = true;
        avatar3D.loading = false;
        setAvatarStatus("SHREE 3D READY");
        resize3DAvatar();
      },
      undefined,
      (err) => {
        avatar3D.loading = false;
        setAvatarStatus("3D LOAD FAILED");
        if (speechTextEl) speechTextEl.textContent = `"3D model error: ${err?.message || "load failed"}"`;
      }
    );
  });

  window.addEventListener("resize", resize3DAvatar);

  (function render3DLoop(now) {
    requestAnimationFrame(render3DLoop);
    if (!avatar3D.renderer || !avatar3D.scene || !avatar3D.camera) return;

    const delta = avatar3D.clock ? avatar3D.clock.getDelta() : 0.016;
    if (avatar3D.mixer) avatar3D.mixer.update(delta);

    if (avatar3D.model) {
      const t = (now || performance.now()) * 0.001;
      // halka sa head sway
      avatar3D.model.rotation.y = Math.sin(t * 0.7) * 0.06;
      avatar3D.model.rotation.x = Math.sin(t * 0.9 + 0.5) * 0.012;

      // jaw level: upar jaldi khule, neeche thoda dheere band ho (natural lage)
      const target = computeLipTarget(t);
      lip.level += (target - lip.level) * (target > lip.level ? 0.55 : 0.28);
      if (lip.level < 0.01) lip.level = 0;

      if (avatar3D.jawUniforms) {
        avatar3D.jawUniforms.uJaw.value = lip.level;
      }
      for (const item of avatar3D.morphMeshes) {
        for (const idx of item.indices) {
          if (item.mesh.morphTargetInfluences[idx] !== undefined) {
            item.mesh.morphTargetInfluences[idx] = lip.level * 0.85;
          }
        }
      }
      if (!avatar3D.morphMeshes.length && !avatar3D.jawUniforms && avatar3D.jawOrHeadNodes.length) {
        avatar3D.jawOrHeadNodes[0].rotation.x = lip.level * 0.09;
      }
    }

    avatar3D.renderer.render(avatar3D.scene, avatar3D.camera);
  })();
}

function setVisualMood(stateName) {
  STATE.visualState = stateName;
  if (!moodEyesEl) return;
  moodEyesEl.classList.remove("neutral", "happy", "thinking");
  if (stateName === "thinking") moodEyesEl.classList.add("thinking");
  else if (stateName === "speaking") moodEyesEl.classList.add("happy");
  else moodEyesEl.classList.add("neutral");
}

function setLipSyncActive(active, durationMs = 2600) {
  clearTimeout(STATE.speakTimer);
  STATE.isSpeaking = Boolean(active);
  setVisualMood(active ? "speaking" : "idle");
  if (livePhotoWrapperEl) {
    livePhotoWrapperEl.classList.toggle("speaking", STATE.isSpeaking);
  }
  if (STATE.isSpeaking && durationMs > 0) {
    STATE.speakTimer = setTimeout(() => {
      STATE.isSpeaking = false;
      setVisualMood("idle");
      if (livePhotoWrapperEl) livePhotoWrapperEl.classList.remove("speaking");
    }, durationMs);
  }
}

function speakResponse(text, skillLabel = null) {
  if (skillLabel) {
    setAvatarStatus(skillLabel);
  }
  const finalText = (text || "").trim();
  if (!finalText) return;

  if (speechTextEl) speechTextEl.textContent = `"${finalText}"`;
  const estDuration = Math.min(8000, Math.max(1800, finalText.length * 70));

  if (!STATE.voiceEnabled) return;

  const activeVoice = getActiveVoice();
  speakWithVoice(finalText, activeVoice).catch((err) => {
    STATE.lastVoiceError = err;
    if (err && err.code !== "no_key") {
      setAvatarStatus(`VOICE ERROR: ${err.short || String(err.message || err).slice(0, 40)}`);
    }
    setLipSyncActive(true, estDuration);
    if (window.ShreeAndroidBridge && typeof window.ShreeAndroidBridge.speak === "function") {
      window.ShreeAndroidBridge.speak(finalText);
    } else if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(finalText);
      utter.lang = activeVoice?.lang === "en" ? "en-IN" : "hi-IN";
      utter.rate = activeVoice?.speed || STATE.voiceRate;
      utter.pitch = STATE.voicePitch;
      utter.onend = () => setLipSyncActive(false, 0);
      window.speechSynthesis.speak(utter);
    }
  });
}

/* ---------------- 7. ANDROID BRIDGE & SYSTEM TELEMETRY ---------------- */
function triggerAndroidAction(type, target) {
  if (!STATE.dadLocked) {
    speakResponse("Phone control locked hai.", "SECURITY GATE");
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
      return Boolean(window.ShreeAndroidBridge.executeAction(JSON.stringify({ type, target })));
    }
  }
  return false;
}

function getSystemTelemetrySummary() {
  const memCount = getMemories().length;
  const skillCount = getIngestedSkills().length;
  const online = navigator.onLine ? "Online" : "Offline";
  if (window.ShreeAndroidBridge && typeof window.ShreeAndroidBridge.getDeviceTelemetry === "function") {
    return window.ShreeAndroidBridge.getDeviceTelemetry();
  }
  return `Network ${online}, ${memCount} memories saved, aur ${skillCount} custom skills active hain.`;
}

function updateTelemetry() {
  if (hudClockEl) {
    hudClockEl.textContent = new Date().toLocaleTimeString("en-IN", { hour12: false });
  }
  if (netStatEl) netStatEl.textContent = `NET: ${navigator.onLine ? "ONLINE" : "OFFLINE"}`;
  if (memStatEl) memStatEl.textContent = `MEM: ${getMemories().length}`;
  if (navigator.getBattery && batStatEl) {
    navigator
      .getBattery()
      .then((b) => {
        batStatEl.textContent = `BAT: ${Math.round(b.level * 100)}%`;
      })
      .catch(() => {});
  }
}
setInterval(updateTelemetry, 2000);
updateTelemetry();

/* ---------------- 8. IN-HUD MEDIA / YOUTUBE PLAYER ---------------- */
function openInHudMedia(query) {
  if (!mediaPanelEl || !mediaFrameEl) return;
  const clean = query.trim();
  const ytIdMatch = clean.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  const embedUrl = ytIdMatch
    ? `[https://www.youtube.com/embed/$](https://www.youtube.com/embed/$){ytIdMatch[1]}?autoplay=1`
    : `[https://www.youtube.com/embed?listType=search&list=$](https://www.youtube.com/embed?listType=search&list=$){encodeURIComponent(clean)}&autoplay=1`;

  if (mediaTitleEl) mediaTitleEl.textContent = `PLAYING: ${clean.toUpperCase()}`;
  mediaFrameEl.src = embedUrl;
  mediaPanelEl.classList.remove("hidden");
}

/* ---------------- 9. COMMAND ROUTER ---------------- */
async function handleCommand(rawText) {
  const input = (rawText || "").trim();
  if (!input) return;
  const lower = input.toLowerCase();

  if (await shreeLocalSkills(input, lower)) return;

  const voiceCmd = parseVoiceCommand(input);
  if (voiceCmd) {
    const result = setActiveVoiceByName(voiceCmd.name, voiceCmd.voiceId);
    speakResponse(result.message, "VOICE PACK");
    return;
  }

  if (lower === "voice test" || lower === "awaaz test" || lower === "voice check") {
    try {
      const testVoice = getActiveVoice();
      const provider = testVoice.provider === "gemini" ? "Gemini" : "ElevenLabs";
      await speakWithVoice(`Namaste, main Shree hoon. Meri awaaz ab ${provider} se aa rahi hai.`, testVoice);
      setAvatarStatus("VOICE TEST OK");
      if (speechTextEl) speechTextEl.textContent = `"${provider} voice theek chal rahi hai."`;
    } catch (err) {
      speakResponse(`Voice test fail hua. ${err.message}`, "VOICE TEST");
    }
    return;
  }

  const elKeyMatch = input.match(/^(?:set\s+)?(?:eleven\s?labs|11\s?labs)\s+(?:api\s+)?(?:key\s+)?([^\s]+)$/i);
  if (elKeyMatch) {
    localStorage.setItem(SHREE_ELEVENLABS_KEY_STORAGE, elKeyMatch[1].trim());
    speakResponse("ElevenLabs API key save ho gayi hai.", "VOICE PACK");
    return;
  }

  if (
    lower === "avatar only" ||
    lower === "sirf avatar" ||
    lower === "focus mode" ||
    lower === "hide ui"
  ) {
    setFocusAvatarOnly(true);
    speakResponse("Avatar mode on hai.", "AVATAR FOCUS");
    return;
  }

  if (
    lower === "show ui" ||
    lower === "exit focus" ||
    lower === "normal mode" ||
    lower === "ui dikhao"
  ) {
    setFocusAvatarOnly(false);
    speakResponse("Normal interface wapas aa gaya hai.", "AVATAR FOCUS");
    return;
  }

  if (pendingSelfUpdate) {
    if (["haan", "ha", "yes"].includes(lower) || lower.includes("apply") || lower.includes("confirm")) {
      setVisualMood("thinking");
      try {
        await applyApprovedSelfUpdate();
      } catch (err) {
        speakResponse(`Update fail hua: ${err.message}`, "SELF UPDATE");
      }
      return;
    }
    if (lower.includes("cancel") || lower.includes("nahi") || lower.includes("mat karo")) {
      pendingSelfUpdate = null;
      speakResponse("Update cancel kar diya hai.", "SELF UPDATE");
      return;
    }
  }

  const apiMatch = input.match(/^(?:set\s+api(?:\s+key)?|api\s+key)\s+([^\s]+)$/i);
  if (apiMatch) {
    const saved = saveAnyApiKey(apiMatch[1]);
    if (saved) speakResponse(saved.message, saved.label);
    return;
  }

  // Sirf key paste kar do to bhi chalega, app khud pehchan lega ki kiski key hai
  const bareKeyMatch = input.match(/^(sk_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|AIza[A-Za-z0-9_-]{30,})$/);
  if (bareKeyMatch) {
    const saved = saveAnyApiKey(bareKeyMatch[1]);
    if (saved) speakResponse(saved.message, saved.label);
    return;
  }

  const modelMatch = input.match(/^set\s+model\s+([^\s]+)$/i);
  if (modelMatch) {
    const updated = setActiveModel(modelMatch[1]);
    if (updated) speakResponse(`Model ${updated.model} set ho gaya hai.`, "MODEL CONFIG");
    return;
  }

  const ghMatch = input.match(/^set\s+(?:gh|github)\s+token\s+([^\s]+)$/i);
  if (ghMatch) {
    localStorage.setItem(SELF_UPDATE_CONFIG.tokenStorageKey, ghMatch[1].trim());
    speakResponse("GitHub token save ho gaya hai.", "SELF UPDATE");
    return;
  }

  const rateMatch = input.match(/^voice\s+rate\s+([0-9]+(?:\.[0-9]+)?)$/i);
  if (rateMatch) {
    STATE.voiceRate = Math.min(2, Math.max(0.4, parseFloat(rateMatch[1])));
    speakResponse(`Voice rate ${STATE.voiceRate} set ho gaya hai.`, "VOICE TUNING");
    return;
  }

  const pitchMatch = input.match(/^voice\s+pitch\s+([0-9]+(?:\.[0-9]+)?)$/i);
  if (pitchMatch) {
    STATE.voicePitch = Math.min(2, Math.max(0.5, parseFloat(pitchMatch[1])));
    speakResponse(`Voice pitch ${STATE.voicePitch} set ho gaya hai.`, "VOICE TUNING");
    return;
  }

  const selfUpdateMatch = input.match(/^(?:self\s*update|khud\s+me(?:in)?\s+badlav(?:\s+karo)?)\s+(.+)$/i);
  if (selfUpdateMatch) {
    setVisualMood("thinking");
    try {
      await proposeSelfModification(selfUpdateMatch[1].trim());
    } catch (err) {
      speakResponse(`Patch error: ${err.message}`, "SELF UPDATE");
    }
    return;
  }

  const learnSkillMatch = input.match(/^(?:learn\s+skill|ingest\s+skill|skill\s+add)\s+([^\s]+)$/i);
  if (learnSkillMatch) {
    setVisualMood("thinking");
    try {
      const summary = await ingestGitHubSkill(learnSkillMatch[1]);
      speakResponse(summary, "SKILL INGESTION");
    } catch (err) {
      speakResponse(`Skill add nahi ho payi: ${err.message}`, "SKILL INGESTION");
    }
    return;
  }

  const remMatch = input.match(/^(?:remember|yaad\s+rakho)\s+(.+)$/i);
  if (remMatch) {
    saveMemory(remMatch[1]);
    speakResponse("Yaad rakh liya hai.", "IRONCLAD MEMORY");
    return;
  }
  if (lower === "memory status" || lower === "kya yaad hai") {
    const list = getMemories();
    speakResponse(
      list.length ? `Mere paas ${list.length} baatein save hain. Latest: ${list[0]}` : "Abhi memory khaali hai.",
      "IRONCLAD MEMORY"
    );
    return;
  }
  if (lower === "clear memory" || lower === "memory bhool jao") {
    clearMemories();
    speakResponse("Saari saved memory clear kar di hai.", "IRONCLAD MEMORY");
    return;
  }

  const trackMatch = input.match(/^(?:track|log\s+entry)\s+(.+)$/i);
  if (trackMatch) {
    addTrackerEntry(trackMatch[1]);
    speakResponse("Tracker mein entry save ho gayi hai.", "SMART TRACKER");
    return;
  }
  if (lower === "tracker status") {
    const items = getTrackerItems();
    speakResponse(
      items.length ? `Total ${items.length} entries hain. Aakhiri entry: ${items[0].text}` : "Tracker mein koi entry nahi hai.",
      "SMART TRACKER"
    );
    return;
  }

  if (lower.startsWith("play ") || lower.startsWith("chalao ")) {
    const query = input.replace(/^(play|chalao)\s+/i, "").trim();
    openInHudMedia(query);
    speakResponse(`${query} HUD player mein chala rahi hoon.`, "IN-HUD MEDIA");
    return;
  }

  if (lower === "system scan" || lower === "system status") {
    speakResponse(getSystemTelemetrySummary(), "SYSTEM SCAN");
    return;
  }

  if (lower.startsWith("search ") || lower === "browser autopilot") {
    const q = lower === "browser autopilot" ? "latest AI news" : input.replace(/^search\s+/i, "").trim();
    const ok = triggerAndroidAction("BROWSER_SEARCH", q);
    if (!ok) window.open(`[https://www.google.com/search?q=$](https://www.google.com/search?q=$){encodeURIComponent(q)}`, "_blank");
    speakResponse(`${q} ke liye browser search chala rahi hoon.`, "BROWSER AUTOPILOT");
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
    const opened = triggerAndroidAction("OPEN_APP", pkgMap[appTarget.toLowerCase()] || appTarget);
    speakResponse(
      opened ? `${appTarget} khol rahi hoon.` : `${appTarget} open nahi ho paya. Android bridge ya package check karein.`,
      "PHONE CONTROL"
    );
    return;
  }

  if (lower.startsWith("click ") || lower.startsWith("tap ")) {
    const targetText = input.replace(/^(click|tap)\s+/i, "").trim();
    const ok = triggerAndroidAction("CLICK_TEXT", targetText);
    speakResponse(ok ? `${targetText} par tap kiya.` : `${targetText} screen par nahi mila.`, "PHONE CONTROL");
    return;
  }

  if (lower.startsWith("call ")) {
    const num = input.replace(/^call\s+/i, "").trim();
    const ok = triggerAndroidAction("MAKE_CALL", num);
    speakResponse(ok ? `${num} call kar rahi hoon.` : "Call bridge available nahi hai.", "PHONE CONTROL");
    return;
  }

  setVisualMood("thinking");
  try {
    const reply = await askShreeAI(input);
    if (reply) {
      autoRememberExchange(input);
      speakResponse(reply, STATE.activeSkill);
    }
  } catch (err) {
    setVisualMood("idle");
    speakResponse(`Error: ${err.message}`, "API SETUP");
  }
}

/* ---------------- 10. REACTIVE PARTICLE ORB & INIT ---------------- */
const orbCanvas = document.getElementById("orbCanvas");
const orbCtx = orbCanvas ? orbCanvas.getContext("2d") : null;
const orbDots = Array.from({ length: 140 }, (_, i) => ({
  angle: (i / 140) * Math.PI * 2,
  radiusOffset: (i % 7) * 4,
  speed: 0.008 + (i % 5) * 0.002,
  size: (i % 3) + 1.2
}));

function animateOrb(t) {
  if (orbCtx && orbCanvas) {
    const w = orbCanvas.width;
    const h = orbCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    orbCtx.clearRect(0, 0, w, h);

    const pulse =
      STATE.visualState === "speaking"
        ? Math.sin(t * 0.02) * 14
        : STATE.visualState === "thinking"
        ? Math.sin(t * 0.012) * 9
        : Math.sin(t * 0.004) * 4;

    const baseR = 68 + pulse;
    const grad = orbCtx.createRadialGradient(cx, cy, 10, cx, cy, baseR + 24);
    grad.addColorStop(0, "rgba(168, 85, 247, 0.35)");
    grad.addColorStop(0.6, "rgba(56, 189, 248, 0.18)");
    grad.addColorStop(1, "rgba(56, 189, 248, 0)");
    orbCtx.fillStyle = grad;
    orbCtx.beginPath();
    orbCtx.arc(cx, cy, baseR + 24, 0, Math.PI * 2);
    orbCtx.fill();

    orbDots.forEach((d, idx) => {
      d.angle += STATE.visualState === "thinking" ? d.speed * 2.4 : d.speed;
      const wave = Math.sin(d.angle * 4 + t * 0.005) * (STATE.visualState === "speaking" ? 10 : 4);
      const r = baseR + d.radiusOffset * 0.4 + wave;
      const x = cx + Math.cos(d.angle) * r;
      const y = cy + Math.sin(d.angle) * r;

      orbCtx.fillStyle = idx % 2 === 0 ? "rgba(56, 189, 248, 0.85)" : "rgba(192, 132, 252, 0.85)";
      orbCtx.beginPath();
      orbCtx.arc(x, y, d.size, 0, Math.PI * 2);
      orbCtx.fill();
    });
  }
  requestAnimationFrame(animateOrb);
}
requestAnimationFrame(animateOrb);

const bgCanvas = document.getElementById("hudCanvas");
const bgCtx = bgCanvas ? bgCanvas.getContext("2d") : null;
let bgParticles = [];
function resizeBg() {
  if (!bgCanvas) return;
  bgCanvas.width = window.innerWidth;
  bgCanvas.height = window.innerHeight;
  bgParticles = Array.from({ length: 30 }, () => ({
    x: Math.random() * bgCanvas.width,
    y: Math.random() * bgCanvas.height,
    r: Math.random() * 1.6 + 0.5,
    vx: (Math.random() - 0.5) * 0.3,
    vy: (Math.random() - 0.5) * 0.3
  }));
}
if (bgCanvas && bgCtx) {
  window.addEventListener("resize", resizeBg);
  resizeBg();
  (function drawBg() {
    bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    bgCtx.fillStyle = "rgba(56, 189, 248, 0.28)";
    for (const p of bgParticles) {
      p.x = (p.x + p.vx + bgCanvas.width) % bgCanvas.width;
      p.y = (p.y + p.vy + bgCanvas.height) % bgCanvas.height;
      bgCtx.beginPath();
      bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      bgCtx.fill();
    }
    requestAnimationFrame(drawBg);
  })();
}

migrateMisplacedKeys();
syncHiddenVoiceSelect(true);
syncSubtitlesVisibility();
if (STATE.focusMode) {
  setFocusAvatarOnly(true);
}
renderSkillChips();

/* ---------------- 8. SETTINGS MENU (3 dots) ---------------- */
const menuBtnEl = document.getElementById("menuBtn");
const menuPanelEl = document.getElementById("menuPanel");

function setMenuOpen(open) {
  if (!menuPanelEl) return;
  menuPanelEl.classList.toggle("hidden", !open);
  if (menuBtnEl) menuBtnEl.setAttribute("aria-expanded", String(open));
}

if (menuBtnEl && menuPanelEl) {
  menuBtnEl.addEventListener("click", (e) => {
    e.stopPropagation();
    setMenuOpen(menuPanelEl.classList.contains("hidden"));
  });
  // menu ke bahar kahin bhi tap karo to band ho jaye
  document.addEventListener("click", (e) => {
    if (menuPanelEl.classList.contains("hidden")) return;
    if (menuPanelEl.contains(e.target) || menuBtnEl.contains(e.target)) return;
    setMenuOpen(false);
  });
  const voiceTestBtn = document.getElementById("voiceTestBtn");
  if (voiceTestBtn) {
    voiceTestBtn.addEventListener("click", () => {
      setMenuOpen(false);
      handleCommand("voice test");
    });
  }
  [modeOrbBtn, modeShreeBtn, focusAvatarBtn].forEach((btn) => {
    if (btn) btn.addEventListener("click", () => setMenuOpen(false));
  });
  if (skillChipsContainerEl) {
    skillChipsContainerEl.addEventListener("click", (e) => {
      if (e.target.closest("span")) setMenuOpen(false);
    });
  }
}

// Android ko batao ki app.js poori tarah load ho gayi (self-update safety)
try {
  if (window.ShreeAndroidBridge && typeof window.ShreeAndroidBridge.markBootOk === "function") {
    window.ShreeAndroidBridge.markBootOk();
  }
} catch (_) {}


/* ---------------- OPENJARVIS-STYLE LOCAL SKILLS (phone ke andar, bina cloud) ---------------- */
const SHREE_THEME_STORAGE = "SHREE_THEME";
const SHREE_NOTES_STORAGE = "SHREE_NOTES_V1";
const SHREE_REMINDERS_STORAGE = "SHREE_REMINDERS_V1";

function readJsonStore(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch (_) {
    return fallback;
  }
}
function writeJsonStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
}

function applyShreeTheme(theme) {
  const t = theme === "day" ? "day" : "dark";
  document.documentElement.dataset.theme = t;
  const btn = document.getElementById("themeToggleBtn");
  if (btn) btn.textContent = t === "day" ? "THEME: DAY" : "THEME: DARK";
  try { localStorage.setItem(SHREE_THEME_STORAGE, t); } catch (_) {}
}
applyShreeTheme(document.documentElement.dataset.theme);
{
  const themeBtn = document.getElementById("themeToggleBtn");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      applyShreeTheme(document.documentElement.dataset.theme === "day" ? "dark" : "day");
    });
  }
}

function scheduleShreeReminder(rem) {
  const ms = rem.at - Date.now();
  if (ms <= 0) return false;
  setTimeout(() => {
    speakResponse(`Yaad dilana tha: ${rem.text}`, "REMINDER");
    writeJsonStore(SHREE_REMINDERS_STORAGE, readJsonStore(SHREE_REMINDERS_STORAGE, []).filter((x) => x.id !== rem.id));
  }, ms);
  return true;
}
writeJsonStore(
  SHREE_REMINDERS_STORAGE,
  readJsonStore(SHREE_REMINDERS_STORAGE, []).filter(scheduleShreeReminder)
);

async function shreeLocalSkills(input, lower) {
  if (/\b(day|din|light|ujala)\s*mode\b/.test(lower)) {
    applyShreeTheme("day");
    speakResponse("Day mode on kar diya.", "THEME");
    return true;
  }
  if (/\b(dark|raat|night)\s*mode\b/.test(lower)) {
    applyShreeTheme("dark");
    speakResponse("Dark mode on kar diya.", "THEME");
    return true;
  }

  const t = lower.match(/(\d+)\s*(second|sec|minute|min|mint|ghante|ghanta|hour)/);
  if (t && /yaad|remind/.test(lower)) {
    const n = Number(t[1]);
    const unit = t[2];
    const ms = n * (/^(sec|second)/.test(unit) ? 1000 : /^(ghant|hour)/.test(unit) ? 3600000 : 60000);
    const what =
      lower
        .replace(t[0], "")
        .replace(/\b(mein|me|baad|ke|yaad dilao|yaad dila do|yaad dila|remind me|reminder|set|karo|kar do|mujhe)\b/g, "")
        .replace(/\s+/g, " ")
        .trim() || "kaam";
    const rem = { id: Date.now(), text: what, at: Date.now() + ms };
    writeJsonStore(SHREE_REMINDERS_STORAGE, [...readJsonStore(SHREE_REMINDERS_STORAGE, []), rem]);
    scheduleShreeReminder(rem);
    speakResponse(`Theek hai, ${t[0]} baad yaad dilaungi: ${what}. App khula rakhna.`, "REMINDER");
    return true;
  }

  const noteMatch = input.match(/^note\s*(?:karo|kar|likho|:)?\s+(.+)$/i);
  if (noteMatch) {
    const notes = readJsonStore(SHREE_NOTES_STORAGE, []);
    notes.push({ text: noteMatch[1].trim(), ts: Date.now() });
    writeJsonStore(SHREE_NOTES_STORAGE, notes.slice(-100));
    speakResponse(`Note save kar liya: ${noteMatch[1].trim()}`, "NOTES");
    return true;
  }
  if (/^(mere notes|notes dikhao|notes padho|show notes)$/.test(lower)) {
    const notes = readJsonStore(SHREE_NOTES_STORAGE, []).slice(-5);
    speakResponse(
      notes.length ? `Aakhri notes: ${notes.map((n) => n.text).join(". ")}` : "Abhi koi note nahi hai.",
      "NOTES"
    );
    return true;
  }

  if (/^(digest|subah ka digest|morning digest|aaj ka digest)$/.test(lower)) {
    const now = new Date();
    const h = now.getHours();
    const greet = h < 12 ? "Suprabhat" : h < 17 ? "Namaste" : "Shubh sandhya";
    const date = now.toLocaleDateString("hi-IN", { weekday: "long", day: "numeric", month: "long" });
    const time = now.toLocaleTimeString("hi-IN", { hour: "2-digit", minute: "2-digit" });
    const rems = readJsonStore(SHREE_REMINDERS_STORAGE, []).length;
    const notes = readJsonStore(SHREE_NOTES_STORAGE, []).length;
    speakResponse(`${greet}! Abhi ${time} baje hain, ${date}. ${rems} reminder baaki hain aur ${notes} note saved hain.`, "DIGEST");
    return true;
  }
  return false;
}
