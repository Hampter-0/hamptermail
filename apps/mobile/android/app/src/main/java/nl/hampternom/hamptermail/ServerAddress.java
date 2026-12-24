package nl.hampternom.hamptermail;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

class ServerAddress {

    private ServerAddress() {}

    /** Turns what someone typed into an origin, such as https://mail.example.com. Null when it can't. */
    static String clean(String typed, boolean allowsHttp) {
        String address = typed.trim();
        if (!address.contains("://")) {
            address = "https://" + address;
        }
        try {
            URI uri = new URI(address);
            if (uri.getHost() == null || uri.getUserInfo() != null) {
                return null;
            }
            String scheme = uri.getScheme().toLowerCase(Locale.ROOT);
            if (!scheme.equals("https") && !(allowsHttp && scheme.equals("http"))) {
                return null;
            }
            String origin = scheme + "://" + uri.getHost().toLowerCase(Locale.ROOT);
            if (uri.getPort() == -1) {
                return origin;
            }
            return origin + ":" + uri.getPort();
        } catch (URISyntaxException error) {
            return null;
        }
    }
}
