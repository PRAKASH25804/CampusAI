package com.prakash.campusai

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.HapticFeedbackConstants
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.ProgressBar
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.WindowInsetsControllerCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var progressBar: ProgressBar

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var isPageLoaded = false
    private var lastFailedUrl: String = BuildConfig.APP_URL
    private var lastHapticTimeMs: Long = 0L

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val results = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        filePathCallback?.onReceiveValue(results)
        filePathCallback = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        val splashScreen = installSplashScreen()
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }

        // Keep splash visible briefly until initial document starts rendering
        splashScreen.setKeepOnScreenCondition { !isPageLoaded }

        webView = findViewById(R.id.webView)
        swipeRefresh = findViewById(R.id.swipeRefresh)
        progressBar = findViewById(R.id.progressBar)

        configureWebView()
        configureSwipeRefresh()
        configureBackNavigation()

        val targetUrl = intent?.dataString?.takeIf {
            it.startsWith("https://campus-ai-one.vercel.app")
        } ?: BuildConfig.APP_URL

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
            isPageLoaded = true
        } else {
            webView.loadUrl(targetUrl)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            useWideViewPort = true
            loadWithOverviewMode = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            cacheMode = WebSettings.LOAD_DEFAULT
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            userAgentString = "$userAgentString CampusAIAndroidApp/1.0"
        }

        webView.isHapticFeedbackEnabled = true
        webView.addJavascriptInterface(CampusJsBridge(), "CampusBridge")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url?.toString() ?: return false
                val host = request.url.host ?: ""

                // Keep main CampusAI pages inside the native app WebView
                if (host == "campus-ai-one.vercel.app" || host.endsWith(".vercel.app")) {
                    return false
                }

                // Open external links (e.g. GitHub, YouTube demo, LinkedIn) in system browser
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                    true
                } catch (_: Exception) {
                    false
                }
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                if (url != null && !url.startsWith("file:///")) {
                    lastFailedUrl = url
                }
                progressBar.visibility = View.VISIBLE
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                isPageLoaded = true
                swipeRefresh.isRefreshing = false
                progressBar.visibility = View.GONE
                CookieManager.getInstance().flush()
                injectAppViewPolish(view)
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    isPageLoaded = true
                    swipeRefresh.isRefreshing = false
                    progressBar.visibility = View.GONE
                    performNativeHaptic("error")
                    view?.loadUrl("file:///android_asset/offline.html")
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                progressBar.progress = newProgress
                if (newProgress >= 100) {
                    progressBar.visibility = View.GONE
                }
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                performNativeHaptic("light")
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback

                return try {
                    val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "application/pdf"
                    }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    this@MainActivity.filePathCallback = null
                    false
                }
            }
        }
    }

    private fun injectAppViewPolish(view: WebView?) {
        val script = """
            (function() {
              if (window.__campusApkInjected) return;
              window.__campusApkInjected = true;
              var style = document.createElement('style');
              style.textContent =
                'html, body { -webkit-tap-highlight-color: transparent; overscroll-behavior-y: contain; }' +
                'button, a, nav, [role="button"] { -webkit-user-select: none; user-select: none; }';
              document.head.appendChild(style);
              document.addEventListener('click', function(e) {
                var target = e.target && e.target.closest ? e.target.closest('button, a, [role="button"], input[type="submit"], label') : null;
                if (target && window.CampusBridge && window.CampusBridge.haptic) {
                  window.CampusBridge.haptic('light');
                }
              }, { passive: true });
            })();
        """.trimIndent()
        view?.evaluateJavascript(script, null)
    }

    private fun configureSwipeRefresh() {
        swipeRefresh.setColorSchemeColors(
            getColor(R.color.violet_primary),
            getColor(R.color.indigo_accent)
        )
        swipeRefresh.setProgressBackgroundColorSchemeColor(getColor(R.color.surface_dark))
        swipeRefresh.setOnRefreshListener {
            performNativeHaptic("light")
            if (webView.url?.startsWith("file:///") == true) {
                webView.loadUrl(lastFailedUrl)
            } else {
                webView.reload()
            }
        }
        // Only enable pull-to-refresh when WebView is scrolled all the way to the top
        swipeRefresh.setOnChildScrollUpCallback { _, _ ->
            webView.canScrollVertically(-1)
        }
    }

    private fun configureBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    performNativeHaptic("light")
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })
    }

    private fun performNativeHaptic(style: String) {
        val now = SystemClock.elapsedRealtime()
        if (now - lastHapticTimeMs < 55L) return
        lastHapticTimeMs = now

        val vibrator = getVibrator()

        when (style) {
            "success" -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    webView.performHapticFeedback(HapticFeedbackConstants.CONFIRM)
                }
                vibrateWaveform(vibrator, longArrayOf(0, 12, 45, 22), intArrayOf(0, 90, 0, 160))
            }
            "error" -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    webView.performHapticFeedback(HapticFeedbackConstants.REJECT)
                }
                vibrateWaveform(vibrator, longArrayOf(0, 24, 50, 24), intArrayOf(0, 180, 0, 180))
            }
            "medium" -> {
                webView.performHapticFeedback(HapticFeedbackConstants.CONTEXT_CLICK)
                vibrateOneShot(vibrator, 18L, 140)
            }
            else -> {
                webView.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
                vibrateOneShot(vibrator, 10L, 70)
            }
        }
    }

    @Suppress("DEPRECATION")
    private fun getVibrator(): Vibrator? {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val manager = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            manager?.defaultVibrator
        } else {
            getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
    }

    @Suppress("DEPRECATION")
    private fun vibrateOneShot(vibrator: Vibrator?, durationMs: Long, amplitude: Int) {
        if (vibrator == null || !vibrator.hasVibrator()) return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(VibrationEffect.createOneShot(durationMs, amplitude))
        } else {
            vibrator.vibrate(durationMs)
        }
    }

    @Suppress("DEPRECATION")
    private fun vibrateWaveform(vibrator: Vibrator?, timings: LongArray, amplitudes: IntArray) {
        if (vibrator == null || !vibrator.hasVibrator()) return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(VibrationEffect.createWaveform(timings, amplitudes, -1))
        } else {
            vibrator.vibrate(timings, -1)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    inner class CampusJsBridge {
        @JavascriptInterface
        fun retry() {
            runOnUiThread {
                webView.loadUrl(lastFailedUrl)
            }
        }

        @JavascriptInterface
        fun haptic(style: String?) {
            runOnUiThread {
                performNativeHaptic(style ?: "light")
            }
        }
    }
}
