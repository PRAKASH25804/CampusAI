package com.prakash.campusai

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.animation.DecelerateInterpolator
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ProgressBar
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.WindowInsetsControllerCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var progressBar: ProgressBar
    private lateinit var splashOverlay: View
    private lateinit var splashBrandGroup: View

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var isPageLoaded = false
    private var splashDismissed = false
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
        installSplashScreen()
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }

        rootContainer = findViewById(R.id.rootContainer)
        webView = findViewById(R.id.webView)
        swipeRefresh = findViewById(R.id.swipeRefresh)
        progressBar = findViewById(R.id.progressBar)
        splashOverlay = findViewById(R.id.splashOverlay)
        splashBrandGroup = findViewById(R.id.splashBrandGroup)

        animateSplashEntry()
        splashOverlay.postDelayed({ dismissSplashOverlay() }, 3500L)
        configureWebView()
        configureSwipeRefresh()
        configureBackNavigation()
        applyNativeThemeChrome(getSavedTheme())

        val targetUrl = intent?.dataString?.takeIf {
            it.startsWith("https://campus-ai-one.vercel.app")
        } ?: BuildConfig.APP_URL

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
            isPageLoaded = true
            dismissSplashOverlay()
        } else {
            webView.loadUrl(targetUrl)
        }
    }

    private fun animateSplashEntry() {
        splashBrandGroup.alpha = 0f
        splashBrandGroup.scaleX = 0.88f
        splashBrandGroup.scaleY = 0.88f
        splashBrandGroup.animate()
            .alpha(1f)
            .scaleX(1f)
            .scaleY(1f)
            .setDuration(420L)
            .setInterpolator(DecelerateInterpolator())
            .start()
    }

    private fun dismissSplashOverlay() {
        if (splashDismissed) return
        splashDismissed = true
        splashOverlay.postDelayed({
            splashOverlay.animate()
                .alpha(0f)
                .scaleX(1.04f)
                .scaleY(1.04f)
                .setDuration(320L)
                .setListener(object : AnimatorListenerAdapter() {
                    override fun onAnimationEnd(animation: Animator) {
                        splashOverlay.visibility = View.GONE
                    }
                })
                .start()
        }, 280L)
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
                if (host == "campus-ai-one.vercel.app") {
                    return false
                }

                // Open Portfolio, GitHub, LinkedIn, YouTube, etc. in external browser
                return try {
                    performNativeHaptic("light")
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
                dismissSplashOverlay()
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
                    dismissSplashOverlay()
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
        val activeTheme = getSavedTheme()
        val script = """
            (function() {
              document.documentElement.setAttribute('data-apk-theme', '$activeTheme');
              if (window.__campusApkInjected) return;
              window.__campusApkInjected = true;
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

    private fun getSavedTheme(): String {
        val prefs = getSharedPreferences("campusai_prefs", Context.MODE_PRIVATE)
        return prefs.getString("apk_theme", "glass") ?: "glass"
    }

    private fun isHapticsEnabledPref(): Boolean {
        val prefs = getSharedPreferences("campusai_prefs", Context.MODE_PRIVATE)
        return prefs.getBoolean("apk_haptics_enabled", true)
    }

    private fun saveHapticsEnabledPref(enabled: Boolean) {
        getSharedPreferences("campusai_prefs", Context.MODE_PRIVATE)
            .edit()
            .putBoolean("apk_haptics_enabled", enabled)
            .apply()
    }

    private fun saveTheme(themeId: String) {
        getSharedPreferences("campusai_prefs", Context.MODE_PRIVATE)
            .edit()
            .putString("apk_theme", themeId)
            .apply()
    }

    @Suppress("DEPRECATION")
    private fun applyNativeThemeChrome(themeId: String) {
        val (bgHex, accentHex, secondaryHex) = when (themeId) {
            "spiderman" -> Triple("#0B0710", "#EF4444", "#3B82F6")
            "doomsday" -> Triple("#040907", "#10B981", "#94A3B8")
            "gta6" -> Triple("#0C0514", "#EC4899", "#06B6D4")
            "violet" -> Triple("#09090B", "#7C3AED", "#6366F1")
            else -> Triple("#070A10", "#60A5FA", "#E2E8F0")
        }

        val bgColor = Color.parseColor(bgHex)
        val accentColor = Color.parseColor(accentHex)
        val secondaryColor = Color.parseColor(secondaryHex)

        window.statusBarColor = bgColor
        window.navigationBarColor = bgColor
        rootContainer.setBackgroundColor(bgColor)
        webView.setBackgroundColor(bgColor)
        splashOverlay.setBackgroundColor(bgColor)
        progressBar.progressTintList = ColorStateList.valueOf(accentColor)
        swipeRefresh.setColorSchemeColors(accentColor, secondaryColor)
    }

    private fun performNativeHaptic(style: String) {
        if (!isHapticsEnabledPref()) return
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

        @JavascriptInterface
        fun getTheme(): String {
            return getSavedTheme()
        }

        @JavascriptInterface
        fun setTheme(themeId: String?) {
            val valid = when (themeId) {
                "glass", "spiderman", "doomsday", "gta6", "violet" -> themeId
                else -> "glass"
            }
            saveTheme(valid)
            runOnUiThread {
                applyNativeThemeChrome(valid)
            }
        }

        @JavascriptInterface
        fun isHapticsEnabled(): Boolean {
            return isHapticsEnabledPref()
        }

        @JavascriptInterface
        fun setHapticsEnabled(enabled: Boolean) {
            saveHapticsEnabledPref(enabled)
            if (enabled) {
                runOnUiThread {
                    performNativeHaptic("success")
                }
            }
        }
    }
}
