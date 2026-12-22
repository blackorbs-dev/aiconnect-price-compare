// The shell's one screen: the live demo's address, and a button for each container Android offers a web page, so the
// Android test sheet can run in each: a WebView inside this app, a Custom Tab, and a Trusted Web Activity.

package dev.blackorbs.pricecompare.shell

import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MaterialTheme {
                ShellScreen()
            }
        }
    }
}

@Composable
private fun ShellScreen() {
    val context = LocalContext.current
    var url by rememberSaveable { mutableStateOf(BuildConfig.DEMO_URL) }
    val browser = remember { customTabsBrowser(context) }
    Scaffold { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Text("Price Compare shell", style = MaterialTheme.typography.headlineSmall)
            Text(
                "Opens the live AI Connect demo in each container Android offers a web page, to run the Android " +
                    "test sheet in each. Logcat tag: $LOG_TAG.",
                style = MaterialTheme.typography.bodyMedium,
            )
            OutlinedTextField(
                value = url,
                onValueChange = { url = it.trim() },
                label = { Text("Demo address") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
                modifier = Modifier.fillMaxWidth(),
            )
            Button(onClick = { WebViewActivity.open(context, url) }, modifier = Modifier.fillMaxWidth()) {
                Text("Open in a WebView")
            }
            OutlinedButton(
                onClick = { openCustomTab(context, url) },
                enabled = browser != null,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Open in a Custom Tab")
            }
            OutlinedButton(
                onClick = {
                    if (!openTrustedWebActivity(context, url)) {
                        Toast.makeText(context, "No browser could start a Trusted Web Activity", Toast.LENGTH_LONG)
                            .show()
                    }
                },
                enabled = browser != null,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Open in a Trusted Web Activity")
            }
            Text(
                "Custom Tabs browser: ${browser ?: "none found"}. A Trusted Web Activity that shows an address bar " +
                    "did not verify the site's /.well-known/assetlinks.json and fell back to a Custom Tab.",
                style = MaterialTheme.typography.bodySmall,
            )
        }
    }
}
