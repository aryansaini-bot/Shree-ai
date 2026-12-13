# Shree-ai

Android voice assistant "Shree" (WebView + Kotlin bridge).

## Setup
- App chalane ke baad command do: `set api <Gemini ya OpenAI key>`
- Voice ke liye: `set elevenlabs key <key>` (key kabhi code/repo mein mat rakho)
- APK GitHub Actions se banta hai: Actions tab -> Build Shree AI APK -> Artifacts

## Structure
- `app/src/main/java/com/shree/ai/MainActivity.kt` - WebView + Android bridge
- `app/src/main/assets/` - UI (Index.html, app.js, style.css, lib/three)

## Avatar (shree.glb)
- `app/src/main/assets/shree.glb` halki copy hai (80k triangles, ~4 MB). Asli 88 MB wali file release `v1.0` mein hai, app use nahi karti.
- GLB mein jaw/blendshape nahi hai, isliye lip-sync vertex shader se hota hai (`installJawShader` in app.js).
- ElevenLabs awaaz ki loudness se jaw khulta hai; phone ki TTS awaaz mein natural pattern chalta hai.
- Chehre ke coordinates `AVATAR_FACE` mein hain. Naya/rigged model lagao to wahan badlo (ya blendshapes ho to shader apne aap band ho jata hai).
