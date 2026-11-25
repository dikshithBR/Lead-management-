package com.leadflow.crm

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {

    private lateinit var webView: WebView
    private lateinit var progressBar: ProgressBar
    private lateinit var offlineLayout: LinearLayout

    companion object {
        private const val APP_URL = "https://dikshithbr.github.io/Lead-management-/"
        private const val WA_BUSINESS_PACKAGE = "com.whatsapp.w4b"
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        window.statusBarColor = Color.parseColor("#090f1d")
        window.navigationBarColor = Color.parseColor("#090f1d")

        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#090f1d"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#090f1d"))
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        }

        progressBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            isIndeterminate = false
            max = 100
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                10
            ).apply {
                gravity = Gravity.TOP
            }
            visibility = View.GONE
        }

        offlineLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#090f1d"))
            setPadding(64, 64, 64, 64)
            visibility = View.GONE
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )

            val title = TextView(this@MainActivity).apply {
                text = "Unable to load LeadFlow CRM"
                textSize = 18f
                setTextColor(Color.WHITE)
                gravity = Gravity.CENTER
            }
            val subtitle = TextView(this@MainActivity).apply {
                text = "Please check your internet connection and try again."
                textSize = 13f
                setTextColor(Color.parseColor("#94a3b8"))
                gravity = Gravity.CENTER
                setPadding(0, 16, 0, 36)
            }
            val retryBtn = Button(this@MainActivity).apply {
                text = "Retry"
                setTextColor(Color.WHITE)
                setBackgroundColor(Color.parseColor("#2563eb"))
                setPadding(48, 20, 48, 20)
                setOnClickListener {
                    offlineLayout.visibility = View.GONE
                    webView.visibility = View.VISIBLE
                    webView.loadUrl(APP_URL)
                }
            }
            addView(title)
            addView(subtitle)
            addView(retryBtn)
        }

        root.addView(webView)
        root.addView(progressBar)
        root.addView(offlineLayout)
        setContentView(root)

        configureWebView()

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(APP_URL)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.loadWithOverviewMode = true
        settings.useWideViewPort = true
        settings.setSupportZoom(false)
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        settings.mediaPlaybackRequiresUserGesture = false

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                if (newProgress < 100) {
                    progressBar.visibility = View.VISIBLE
                    progressBar.progress = newProgress
                } else {
                    progressBar.visibility = View.GONE
                }
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                offlineLayout.visibility = View.GONE
                webView.visibility = View.VISIBLE
                progressBar.visibility = View.VISIBLE
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                progressBar.visibility = View.GONE
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                if (request?.isForMainFrame == true) {
                    progressBar.visibility = View.GONE
                    webView.visibility = View.GONE
                    offlineLayout.visibility = View.VISIBLE
                }
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val urlStr = uri.toString()
                return handleCustomUrl(urlStr, uri)
            }
        }
    }

    private fun handleCustomUrl(urlStr: String, uri: Uri): Boolean {
        val scheme = uri.scheme?.lowercase() ?: ""
        val host = uri.host?.lowercase() ?: ""

        // 1. Direct phone dialer
        if (scheme == "tel") {
            try {
                startActivity(Intent(Intent.ACTION_DIAL, uri))
            } catch (_: Exception) {
                Toast.makeText(this, "No dialer app found", Toast.LENGTH_SHORT).show()
            }
            return true
        }

        // 2. WhatsApp Business explicit package launch (NEVER opens Personal WhatsApp)
        val isWhatsAppLink =
            scheme == "whatsapp" ||
                scheme == "whatsapp-smb" ||
                (scheme == "intent" && urlStr.contains("whatsapp", ignoreCase = true)) ||
                host.contains("whatsapp.com") ||
                host == "wa.me"

        if (isWhatsAppLink) {
            val phone = extractPhoneDigits(urlStr, uri)
            openWhatsAppBusiness(phone)
            return true
        }

        // 3. Keep LeadFlow CRM URLs inside the WebView
        if (host == "dikshithbr.github.io" || host.endsWith(".firebaseapp.com")) {
            return false
        }

        // 4. Open other external links in default browser
        if (scheme == "http" || scheme == "https") {
            try {
                startActivity(Intent(Intent.ACTION_VIEW, uri))
            } catch (_: Exception) {
                // Ignore if no browser
            }
            return true
        }

        return false
    }

    private fun extractPhoneDigits(urlStr: String, uri: Uri): String {
        // Check standard query parameter ?phone=...
        val queryMatch = Regex("[?&]phone=([0-9+%]+)").find(urlStr)
        if (queryMatch != null) {
            return queryMatch.groupValues[1].replace(Regex("[^0-9]"), "")
        }

        // Check wa.me/<digits>
        if (uri.host?.equals("wa.me", ignoreCase = true) == true) {
            val pathDigits = uri.path?.replace(Regex("[^0-9]"), "") ?: ""
            if (pathDigits.isNotEmpty()) return pathDigits
        }

        return ""
    }

    private fun openWhatsAppBusiness(phoneDigits: String) {
        val targetUri = if (phoneDigits.isNotEmpty()) {
            Uri.parse("whatsapp://send?phone=$phoneDigits")
        } else {
            Uri.parse("whatsapp://send")
        }

        val waBusinessIntent = Intent(Intent.ACTION_VIEW, targetUri).apply {
            setPackage(WA_BUSINESS_PACKAGE)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }

        try {
            startActivity(waBusinessIntent)
        } catch (_: ActivityNotFoundException) {
            // Fallback using https api.whatsapp.com strictly locked to com.whatsapp.w4b
            try {
                val httpsUri = if (phoneDigits.isNotEmpty()) {
                    Uri.parse("https://api.whatsapp.com/send?phone=$phoneDigits")
                } else {
                    Uri.parse("https://api.whatsapp.com/send")
                }
                val fallbackBusinessIntent = Intent(Intent.ACTION_VIEW, httpsUri).apply {
                    setPackage(WA_BUSINESS_PACKAGE)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                startActivity(fallbackBusinessIntent)
            } catch (_: ActivityNotFoundException) {
                Toast.makeText(
                    this,
                    "WhatsApp Business is not installed. Opening Play Store...",
                    Toast.LENGTH_LONG
                ).show()
                try {
                    startActivity(
                        Intent(
                            Intent.ACTION_VIEW,
                            Uri.parse("market://details?id=$WA_BUSINESS_PACKAGE")
                        )
                    )
                } catch (_: Exception) {
                    startActivity(
                        Intent(
                            Intent.ACTION_VIEW,
                            Uri.parse("https://play.google.com/store/apps/details?id=$WA_BUSINESS_PACKAGE")
                        )
                    )
                }
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (this::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }
}
