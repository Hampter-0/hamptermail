package nl.hampternom.hamptermail;

import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Message;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebChromeClient;
import java.util.Set;

/** Links in mail ask for a new tab. The app has none, so those open in your browser. */
class LinkOpener extends BridgeWebChromeClient {

    private static final Set<String> SAFE = Set.of("https", "http", "mailto", "tel");

    LinkOpener(Bridge bridge) {
        super(bridge);
    }

    @Override
    public boolean onCreateWindow(WebView page, boolean isDialog, boolean isUserGesture, Message result) {
        if (!isUserGesture) {
            return false;
        }
        // Android only tells the address to the new window, so this one is there to catch it.
        WebView window = new WebView(page.getContext());
        window.setWebViewClient(
            new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    open(page.getContext(), request.getUrl());
                    view.post(view::destroy);
                    return true;
                }
            }
        );
        ((WebView.WebViewTransport) result.obj).setWebView(window);
        result.sendToTarget();
        return true;
    }

    private static void open(Context context, Uri address) {
        if (!SAFE.contains(String.valueOf(address.getScheme()))) {
            return;
        }
        try {
            context.startActivity(new Intent(Intent.ACTION_VIEW, address));
        } catch (ActivityNotFoundException error) {
            // No app for this kind of link.
        }
    }
}
