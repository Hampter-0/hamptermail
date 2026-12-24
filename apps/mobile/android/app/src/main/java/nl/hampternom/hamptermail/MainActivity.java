package nl.hampternom.hamptermail;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.CapConfig;
import org.json.JSONException;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    static final String EXTRA_PATH = "path";
    private static volatile boolean isVisible = false;

    private AppSettings settings;

    // No need to tell you about mail you're looking at.
    static boolean isVisible() {
        return isVisible;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        settings = new AppSettings(this);
        config = createConfig(settings.server());
        registerPlugin(PhonePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        WebView webView = getBridge().getWebView();
        webView.setDownloadListener(new Downloads(this, settings));
        webView.getSettings().setSupportMultipleWindows(true);
        webView.setWebChromeClient(new LinkOpener(getBridge()));
        goBackInsidePage(webView);
        if (savedInstanceState == null) {
            openPath(getIntent());
        }
    }

    // Only the server you chose may use the plugin. Every other address opens in the browser.
    private CapConfig createConfig(String server) {
        CapConfig.Builder builder = new CapConfig.Builder(this)
            .setHostname("app.localhost")
            .setErrorPath("index.html")
            .setBackgroundColor("#1c1c1c")
            .setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
            .setLoggingEnabled(BuildConfig.DEBUG);
        try {
            // Dark means light icons on a dark page.
            builder.setPluginsConfiguration(new JSONObject("{\"SystemBars\":{\"style\":\"DARK\"}}"));
        } catch (JSONException error) {
            throw new IllegalStateException(error);
        }
        if (server != null) {
            builder.setServerUrl(server);
        }
        return builder.create();
    }

    private void goBackInsidePage(WebView webView) {
        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    if (webView.canGoBack()) {
                        webView.goBack();
                        return;
                    }
                    moveTaskToBack(true);
                }
            }
        );
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openPath(intent);
    }

    // Someone tapped a notification.
    private void openPath(Intent intent) {
        String path = intent.getStringExtra(EXTRA_PATH);
        String server = settings.server();
        if (path == null || server == null || !path.startsWith("/mail/")) {
            return;
        }
        getBridge().getWebView().loadUrl(server + path);
    }

    @Override
    public void onResume() {
        super.onResume();
        isVisible = true;
    }

    @Override
    public void onPause() {
        isVisible = false;
        super.onPause();
    }
}
