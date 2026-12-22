// Opens the live demo in Android's two browser containers: a Custom Tab, and a Trusted Web Activity, which is a
// Custom Tab without the browser's address bar once the browser verified the site's Digital Asset Links
// (/.well-known/assetlinks.json names this app's package and signing certificate). A Trusted Web Activity whose
// verification fails opens as a plain Custom Tab, with the address bar showing, which is itself a result to record.

package dev.blackorbs.pricecompare.shell

import android.content.ComponentName
import android.content.Context
import android.net.Uri
import android.util.Log
import androidx.browser.customtabs.CustomTabsClient
import androidx.browser.customtabs.CustomTabsIntent
import androidx.browser.customtabs.CustomTabsServiceConnection
import androidx.browser.trusted.TrustedWebActivityIntentBuilder

const val LOG_TAG = "PriceCompareShell"

/** The browser that serves Custom Tabs on this phone: the default browser when it does, or null when none does. */
fun customTabsBrowser(context: Context): String? = CustomTabsClient.getPackageName(context, null)

fun openCustomTab(context: Context, url: String) {
    val browser = customTabsBrowser(context)
    Log.i(LOG_TAG, "Custom Tab: $url in $browser")
    val intent = CustomTabsIntent.Builder().build()
    browser?.let { intent.intent.setPackage(it) }
    intent.launchUrl(context, Uri.parse(url))
}

// The browser's Custom Tabs service, bound once on the first Trusted Web Activity and kept for the life of the app,
// so the sessions it gives stay valid while their activities run.
private var tabsClient: CustomTabsClient? = null

/**
 * Launches the Trusted Web Activity on a new session of the browser's Custom Tabs service, binding the service first
 * when it is not bound yet. Returns false when no browser serves Custom Tabs or the binding was refused.
 */
fun openTrustedWebActivity(context: Context, url: String): Boolean {
    tabsClient?.let {
        launchTrusted(context, it, url)
        return true
    }
    val browser = customTabsBrowser(context) ?: return false
    Log.i(LOG_TAG, "Trusted Web Activity: binding $browser")
    val connection = object : CustomTabsServiceConnection() {
        override fun onCustomTabsServiceConnected(name: ComponentName, client: CustomTabsClient) {
            tabsClient = client
            client.warmup(0)
            launchTrusted(context, client, url)
        }

        override fun onServiceDisconnected(name: ComponentName) {
            tabsClient = null
            Log.i(LOG_TAG, "Trusted Web Activity: the browser's Custom Tabs service disconnected")
        }
    }
    return CustomTabsClient.bindCustomTabsService(context.applicationContext, browser, connection)
}

private fun launchTrusted(context: Context, client: CustomTabsClient, url: String) {
    val session = client.newSession(null)
    if (session == null) {
        Log.w(LOG_TAG, "Trusted Web Activity: the browser gave no session")
        return
    }
    Log.i(LOG_TAG, "Trusted Web Activity: $url")
    TrustedWebActivityIntentBuilder(Uri.parse(url)).build(session).launchTrustedWebActivity(context)
}
