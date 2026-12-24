package nl.hampternom.hamptermail;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

class FileName {

    private static final Pattern ENCODED = Pattern.compile("filename\\*=UTF-8''([^;]+)", Pattern.CASE_INSENSITIVE);

    private FileName() {}

    /** Reads the header our server sends. The name comes from a stranger, so it can't be a path. */
    static String from(String disposition) {
        Matcher matcher = ENCODED.matcher(String.valueOf(disposition));
        if (!matcher.find()) {
            return "attachment";
        }
        // A plus is just a plus here.
        String encoded = matcher.group(1).replace("+", "%2B");
        String name = URLDecoder.decode(encoded, StandardCharsets.UTF_8)
            .replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_")
            .replaceFirst("^[.\\s]+", "");
        if (name.isBlank()) {
            return "attachment";
        }
        return name;
    }
}
