package com.shree.ai

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.BatteryManager
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.webkit.JavascriptInterface
import android.webkit.MimeTypeMap
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.io.File
import java.io.FileInputStream
import java.io.IOException
import java.util.Locale

class MainActivity : AppCompatActivity(), TextToSpeech.OnInitListener {

    companion object {
        private const val HOST = "appassets.androidplatform.net"
        private const val START_URL = "https://$HOST/assets/Index.html"
        private const val REQ_PERMS = 101
        private const val MAX_OVERRIDE_BYTES = 2_000_000

        // Sirf ye files self-update se badal sakti hain
        private val OVERRIDABLE = setOf("app.js")

        private val KNOWN_APPS = mapOf(
            "youtube" to "com.google.android.youtube",
            "whatsapp" to "com.whatsapp",
            "instagram" to "com.instagram.android",
            "facebook" to "com.facebook.katana",
            "chrome" to "com.android.chrome",
            "gmail" to "com.google.android.gm",
            "maps" to "com.google.android.apps.maps",
            "google maps" to "com.google.android.apps.maps",
            "telegram" to "org.telegram.messenger",
            "spotify" to "com.spotify.music",
            "snapchat" to "com.snapchat.android",
            "play store" to "com.android.vending",
            "photos" to "com.google.android.apps.photos",
            "canva" to "com.canva.editor"
        )
    }

    private lateinit var webView: WebView
    private var tts: TextToSpeech? = null
    private var isTtsReady = false
    private var recognizer: SpeechRecognizer? = null

    private val overrideDir by lazy { File(filesDir, "override") }
    private val prefs by lazy { getSharedPreferences("shree_prefs", Context.MODE_PRIVATE) }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        tts = TextToSpeech(this, this)
        cleanupOverrides()

        val needed = arrayOf(Manifest.permission.RECORD_AUDIO, Manifest.permission.CALL_PHONE)
            .filter { ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED }
        if (needed.isNotEmpty()) {
            ActivityCompat.requestPermissions(this, needed.toTypedArray(), REQ_PERMS)
        }

        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain(HOST)
            .addPathHandler("/assets/", AssetsOrOverrideHandler())
            .build()

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = false
            settings.allowContentAccess = false

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView?,
                    request: WebResourceRequest?
                ): WebResourceResponse? = request?.url?.let { assetLoader.shouldInterceptRequest(it) }

                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val req = request ?: return false
                    // App ke bahar ka koi bhi page main window mein nahi, browser mein khulega
                    if (req.isForMainFrame && req.url.host != HOST) {
                        try {
                            startActivity(Intent(Intent.ACTION_VIEW, req.url))
                        } catch (_: Exception) {
                        }
                        return true
                    }
                    return false
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onPermissionRequest(request: PermissionRequest?) {
                    val req = request ?: return
                    // Sirf apne page ko sirf mic ki permission
                    val audio = req.resources.filter { it == PermissionRequest.RESOURCE_AUDIO_CAPTURE }
                    if (req.origin.host == HOST && audio.isNotEmpty()) {
                        req.grant(audio.toTypedArray())
                    } else {
                        req.deny()
                    }
                }
            }

            addJavascriptInterface(ShreeBridge(), "ShreeAndroidBridge")
            loadUrl(START_URL)
        }

        setContentView(webView)
    }

    /* ---------- self-update override handling ---------- */

    private fun cleanupOverrides() {
        // Naya APK install hua to purane override hata do
        @Suppress("DEPRECATION")
        val installedAt = packageManager.getPackageInfo(packageName, 0).lastUpdateTime
        if (prefs.getLong("installed_at", -1L) != installedAt) {
            overrideDir.deleteRecursively()
            prefs.edit().putLong("installed_at", installedAt).putBoolean("pending_boot", false).apply()
            return
        }
        // Pichli baar override ke saath app theek se start nahi hui to override hata do
        if (overrideDir.exists()) {
            if (prefs.getBoolean("pending_boot", false)) {
                overrideDir.deleteRecursively()
                prefs.edit().putBoolean("pending_boot", false).apply()
            } else {
                prefs.edit().putBoolean("pending_boot", true).apply()
            }
        }
    }

    private inner class AssetsOrOverrideHandler : WebViewAssetLoader.PathHandler {
        override fun handle(path: String): WebResourceResponse? {
            val clean = path.trimStart('/')
            if (clean.isEmpty() || clean.contains("..")) return null
            return try {
                val override = File(overrideDir, clean)
                val stream = if (clean in OVERRIDABLE && override.isFile) {
                    FileInputStream(override)
                } else {
                    assets.open(clean)
                }
                val mime = mimeFor(clean)
                val textual = mime.startsWith("text/") || mime == "application/javascript"
                WebResourceResponse(mime, if (textual) "UTF-8" else null, stream)
            } catch (_: IOException) {
                null
            }
        }
    }

    private fun mimeFor(name: String): String {
        return when (name.substringAfterLast('.', "").lowercase(Locale.ROOT)) {
            "js", "mjs" -> "application/javascript"
            "html" -> "text/html"
            "css" -> "text/css"
            "json" -> "application/json"
            "glb" -> "model/gltf-binary"
            else -> MimeTypeMap.getSingleton()
                .getMimeTypeFromExtension(name.substringAfterLast('.', "")) ?: "application/octet-stream"
        }
    }

    /* ---------- TTS ---------- */

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            val hiResult = tts?.setLanguage(Locale("hi", "IN"))
            if (hiResult == TextToSpeech.LANG_MISSING_DATA || hiResult == TextToSpeech.LANG_NOT_SUPPORTED) {
                tts?.language = Locale.US
            }
            tts?.setPitch(1.0f)
            tts?.setSpeechRate(0.95f)
            isTtsReady = true
        }
    }

    /* ---------- native speech recognition ---------- */

    private fun callJs(script: String) {
        webView.post { webView.evaluateJavascript(script, null) }
    }

    private fun startNativeListening() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.RECORD_AUDIO), REQ_PERMS)
            callJs("window.onShreeSpeechError('Mic ki permission do, phir mic dobara dabao.')")
            return
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            callJs("window.onShreeSpeechError('Is phone mein speech recognition available nahi hai.')")
            return
        }

        recognizer?.destroy()
        recognizer = SpeechRecognizer.createSpeechRecognizer(this).apply {
            setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    callJs("window.onShreeSpeechState('listening')")
                }

                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}
                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}

                override fun onError(error: Int) {
                    val msg = when (error) {
                        SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT ->
                            "Kuch sunai nahi diya, dobara bolo."
                        SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT ->
                            "Network ki dikkat hai."
                        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ->
                            "Mic ki permission nahi hai."
                        else -> "Awaaz samajh nahi aayi, dobara bolo."
                    }
                    callJs("window.onShreeSpeechError(${JSONObject.quote(msg)})")
                }

                override fun onResults(results: Bundle?) {
                    callJs("window.onShreeSpeechState('idle')")
                    val text = results
                        ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        ?.firstOrNull()
                        .orEmpty()
                    if (text.isNotBlank()) {
                        callJs("window.onShreeSpeechResult(${JSONObject.quote(text)})")
                    }
                }
            })
        }

        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "hi-IN")
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false)
        }
        recognizer?.startListening(intent)
    }

    /* ---------- app launching ---------- */

    private fun resolveLaunchIntent(nameRaw: String): Intent? {
        val name = nameRaw.trim()
        if (name.isEmpty()) return null

        // 1. seedha package name
        packageManager.getLaunchIntentForPackage(name)?.let { return it }

        val key = name.lowercase(Locale.ROOT)

        // 2. jaane-pehchaane naam
        KNOWN_APPS[key]?.let { pkg ->
            packageManager.getLaunchIntentForPackage(pkg)?.let { return it }
        }

        // 3. installed apps ke naam se match
        val main = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val apps = packageManager.queryIntentActivities(main, 0)
        val labelOf = { info: android.content.pm.ResolveInfo ->
            info.loadLabel(packageManager).toString().lowercase(Locale.ROOT)
        }
        val match = apps.firstOrNull { labelOf(it) == key }
            ?: apps.firstOrNull { labelOf(it).contains(key) }
        return match?.let { packageManager.getLaunchIntentForPackage(it.activityInfo.packageName) }
    }

    /* ---------- JS bridge ---------- */

    inner class ShreeBridge {

        @JavascriptInterface
        fun speak(text: String) {
            if (isTtsReady && text.isNotBlank()) {
                tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "shree_utt")
            }
        }

        @JavascriptInterface
        fun startListening() {
            runOnUiThread { startNativeListening() }
        }

        @JavascriptInterface
        fun openAppByName(name: String): Boolean {
            val intent = resolveLaunchIntent(name) ?: return false
            runOnUiThread {
                try {
                    startActivity(intent)
                } catch (_: Exception) {
                }
            }
            return true
        }

        @JavascriptInterface
        fun getDeviceTelemetry(): String {
            return try {
                val bm = getSystemService(Context.BATTERY_SERVICE) as BatteryManager
                val pct = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
                val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
                val caps = cm.getNetworkCapabilities(cm.activeNetwork)
                val online = caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true
                "Battery $pct percent hai aur network ${if (online) "online" else "offline"} hai."
            } catch (_: Exception) {
                "Device ki details abhi nahi mil paa rahi."
            }
        }

        // Self-update: sirf app.js, sirf app ke private folder mein
        @JavascriptInterface
        fun writeAssetFile(path: String, content: String): Boolean {
            return try {
                val name = path.substringAfterLast('/')
                if (name !in OVERRIDABLE || content.isBlank()) return false
                if (content.toByteArray(Charsets.UTF_8).size > MAX_OVERRIDE_BYTES) return false
                overrideDir.mkdirs()
                val tmp = File(overrideDir, "$name.tmp")
                tmp.writeText(content, Charsets.UTF_8)
                val dest = File(overrideDir, name)
                if (dest.exists()) dest.delete()
                if (!tmp.renameTo(dest)) return false
                prefs.edit().putBoolean("pending_boot", false).apply()
                true
            } catch (_: Exception) {
                false
            }
        }

        // app.js poori tarah load ho jaye to JS isse bulata hai
        @JavascriptInterface
        fun markBootOk() {
            prefs.edit().putBoolean("pending_boot", false).apply()
        }

        @JavascriptInterface
        fun stopSpeaking() {
            tts?.stop()
        }

        @JavascriptInterface
        fun executeAction(payloadJson: String): Boolean {
            return try {
                val obj = JSONObject(payloadJson)
                val type = obj.optString("type")
                val target = obj.optString("target").trim()

                when (type) {
                    "OPEN_APP" -> {
                        if (openAppByName(target)) {
                            true
                        } else {
                            val search = Intent(
                                Intent.ACTION_VIEW,
                                Uri.parse("https://www.google.com/search?q=${Uri.encode(target)}")
                            )
                            runOnUiThread {
                                try {
                                    startActivity(search)
                                } catch (_: Exception) {
                                }
                            }
                            true
                        }
                    }

                    "MAKE_CALL" -> {
                        val cleanNum = target.replace(Regex("[^0-9+]"), "")
                        if (cleanNum.isEmpty()) {
                            false
                        } else {
                            runOnUiThread {
                                val granted = ContextCompat.checkSelfPermission(
                                    this@MainActivity, Manifest.permission.CALL_PHONE
                                ) == PackageManager.PERMISSION_GRANTED
                                val action = if (granted) Intent.ACTION_CALL else Intent.ACTION_DIAL
                                try {
                                    startActivity(Intent(action, Uri.parse("tel:$cleanNum")))
                                } catch (_: Exception) {
                                }
                            }
                            true
                        }
                    }

                    else -> false
                }
            } catch (_: Exception) {
                false
            }
        }
    }

    override fun onDestroy() {
        recognizer?.destroy()
        tts?.stop()
        tts?.shutdown()
        super.onDestroy()
    }
}
