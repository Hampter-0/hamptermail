package nl.hampternom.hamptermail;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import org.json.JSONException;
import org.json.JSONObject;

/** Reads the events the server sends: lines with a name and data, and an empty line in between. */
class EventReader implements AutoCloseable {

    private static final String DATA = "data:";

    private final BufferedReader lines;

    EventReader(InputStream stream) {
        lines = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8));
    }

    /** Waits for the next change, and says in which mailbox. Null when the server hung up. */
    String nextMailbox() throws IOException, JSONException {
        String line = lines.readLine();
        while (line != null) {
            // Everything else is a sign of life.
            if (line.startsWith(DATA)) {
                return new JSONObject(line.substring(DATA.length())).getString("mailboxId");
            }
            line = lines.readLine();
        }
        return null;
    }

    @Override
    public void close() throws IOException {
        lines.close();
    }
}
