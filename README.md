# Shree-ai

Android voice assistant "Shree" (WebView + Kotlin bridge).

## Setup
- App chalane ke baad command do: `set api <Gemini ya OpenAI key>`
- Voice ke liye: `set elevenlabs key <key>` (key kabhi code/repo mein mat rakho)
- APK GitHub Actions se banta hai: Actions tab -> Build Shree AI APK -> Artifacts

## Structure
- `app/src/main/java/com/shree/ai/MainActivity.kt` - WebView + Android bridge
- `app/src/main/assets/` - UI (Index.html, app.js, style.css, lib/three)
