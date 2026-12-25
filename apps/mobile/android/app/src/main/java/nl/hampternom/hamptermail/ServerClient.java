package nl.hampternom.hamptermail;

import android.webkit.CookieManager;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

/** Asks the server for things while the page isn't open, with the cookies of the page. */
class ServerClient {

    private static final int TIMEOUT_MS = 20_000;

    private final String server;

    ServerClient(String server) {
        this.server = server;
    }

    private HttpURLConnection connect(String path, int silenceMs) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(server + path).openConnection();
        connection.setConnectTimeout(TIMEOUT_MS);
        connection.setReadTimeout(silenceMs);
        // A redirect would take the cookies to another address.
        connection.setInstanceFollowRedirects(false);
        String cookies = CookieManager.getInstance().getCookie(server);
        if (cookies != null) {
            connection.setRequestProperty("Cookie", cookies);
        }
        return connection;
    }

    /** For an answer that never ends. Hang up yourself. */
    HttpURLConnection openStream(String path, int silenceMs) throws IOException {
        HttpURLConnection connection = connect(path, silenceMs);
        connection.setRequestProperty("Accept", "text/event-stream");
        // A proxy that compresses would hold everything back.
        connection.setRequestProperty("Accept-Encoding", "identity");
        if (connection.getResponseCode() != HttpURLConnection.HTTP_OK) {
            connection.disconnect();
            throw new IOException("Answered with " + connection.getResponseCode());
        }
        return connection;
    }

    String get(String path) throws IOException {
        HttpURLConnection connection = connect(path, TIMEOUT_MS);
        try {
            if (connection.getResponseCode() != HttpURLConnection.HTTP_OK) {
                throw new IOException("Answered with " + connection.getResponseCode());
            }
            keepCookies(connection.getHeaderFields());
            try (InputStream body = connection.getInputStream()) {
                return new String(body.readAllBytes(), StandardCharsets.UTF_8);
            }
        } finally {
            connection.disconnect();
        }
    }

    // The server renews your sign-in now and then.
    private void keepCookies(Map<String, List<String>> headers) {
        for (Map.Entry<String, List<String>> header : headers.entrySet()) {
            if ("set-cookie".equalsIgnoreCase(header.getKey())) {
                header.getValue().forEach((cookie) -> CookieManager.getInstance().setCookie(server, cookie));
                CookieManager.getInstance().flush();
            }
        }
    }
}
