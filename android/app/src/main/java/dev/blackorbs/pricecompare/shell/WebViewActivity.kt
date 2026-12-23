// The live demo in an Android WebView, set up as an ordinary app would: JavaScript and DOM storage on, links kept in
// the view, the page's console sent to logcat. The SDK reads a WebView's user agent (`; wv)`) and offers the AI Wallet
// page instead of Use TensorPass (README of AI Connect, "Which browsers does AI Wallet support?"); this activity shows
// what a visitor actually gets. A debug build lets chrome://inspect open the page's DevTools.

package dev.blackorbs.pricecompare.shell

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.util.Log
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding

class WebViewActivity : ComponentActivity() {
    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            webViewClient = WebViewClient()
            webChromeClient = object : WebChromeClient() {
                override fun onConsoleMessage(message: ConsoleMessage): Boolean {
                    Log.i(LOG_TAG, "WebView console ${message.messageLevel()}: ${message.message()}")
                    return true
                }
            }
        }
        // A WebView draws its page under its own padding, so the bars' insets go on a frame around it instead: padded
        // directly, the page's header sat under the status bar.
        val frame = FrameLayout(this).apply { addView(webView) }
        ViewCompat.setOnApplyWindowInsetsListener(frame) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime())
            view.updatePadding(left = bars.left, top = bars.top, right = bars.right, bottom = bars.bottom)
            WindowInsetsCompat.CONSUMED
        }
        setContentView(frame)
        Log.i(LOG_TAG, "WebView user agent: ${webView.settings.userAgentString}")
        if (savedInstanceState == null) {
            webView.loadUrl(intent.getStringExtra(EXTRA_URL) ?: BuildConfig.DEMO_URL)
        } else {
            webView.restoreState(savedInstanceState)
        }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }

    companion object {
        private const val EXTRA_URL = "url"

        fun open(context: Context, url: String) {
            Log.i(LOG_TAG, "WebView: $url")
            context.startActivity(Intent(context, WebViewActivity::class.java).putExtra(EXTRA_URL, url))
        }
    }
}
