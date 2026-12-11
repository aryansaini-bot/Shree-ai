package com.shree.ai

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.util.Locale

class MainActivity : AppCompatActivity(), TextToSpeech.OnInitListener {

    private lateinit var webView: WebView
    private var tts: TextToSpeech? = null
    private var isTtsReady = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        tts = TextToSpeech(this, this)

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.RECORD_AUDIO), 101)
        }

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = true
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW

            webViewClient = WebViewClient()
            webChromeClient = object : WebChromeClient() {
                override fun onPermissionRequest(request: PermissionRequest?) {
                    request?.grant(request.resources)
                }
            }

            addJavascriptInterface(ShreeBridge(), "ShreeAndroidBridge")
            loadUrl("file:///android_asset/Index.html")
        }

        setContentView(webView)
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            val hiResult = tts?.setLanguage(Locale("hi", "IN"))
            if (hiResult == TextToSpeech.LANG_MISSING_DATA || hiResult == TextToSpeech.LANG_NOT_SUPPORTED) {
                tts?.language = Locale.US
            }
            tts?.setPitch(1.15f)
            tts?.setSpeechRate(1.0f)
            isTtsReady = true
        }
    }

    inner class ShreeBridge {
        @JavascriptInterface
        fun speak(text: String) {
            if (isTtsReady && text.isNotBlank()) {
                tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "shree_utt")
            }
        }

        @JavascriptInterface
        fun executeAction(payloadJson: String) {
            runOnUiThread {
                try {
                    val obj = JSONObject(payloadJson)
                    val type = obj.optString("type")
                    val target = obj.optString("target").trim()

                    when (type) {
                        "OPEN_APP" -> {
                            val launchIntent = packageManager.getLaunchIntentForPackage(target)
                            if (launchIntent != null) {
                                startActivity(launchIntent)
                            } else {
                                val searchIntent = Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/search?q=${Uri.encode(target)}"))
                                startActivity(searchIntent)
                            }
                        }
                        "MAKE_CALL" -> {
                            val cleanNum = target.replace(Regex("[^0-9+]"), "")
                            if (cleanNum.isNotEmpty()) {
                                val callIntent = Intent(Intent.ACTION_CALL, Uri.parse("tel:$cleanNum"))
                                if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.CALL_PHONE)
                                    == PackageManager.PERMISSION_GRANTED
                                ) {
                                    startActivity(callIntent)
                                } else {
                                    startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:$cleanNum")))
                                }
                            }
                        }
                    }
                } catch (_: Exception) {
                    // ignore malformed action payload
                }
            }
        }
    }

    override fun onDestroy() {
        tts?.stop()
        tts?.shutdown()
        super.onDestroy()
    }
}
