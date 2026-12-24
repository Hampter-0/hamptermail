package nl.hampternom.hamptermail;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.HashSet;
import java.util.Set;

/** What the app itself remembers. Everything else is on the server. */
class AppSettings {

    private static final String SERVER = "server";
    private static final String NOTIFIES = "notifies";
    private static final String MUTED = "muted";
    private static final String LAST_MAIL = "last-mail ";

    private final SharedPreferences stored;

    AppSettings(Context context) {
        stored = context.getSharedPreferences("hamptermail", Context.MODE_PRIVATE);
    }

    String server() {
        return stored.getString(SERVER, null);
    }

    void setServer(String server) {
        // Written right away, because the app starts again after this.
        stored.edit().clear().putString(SERVER, server).commit();
    }

    void clear() {
        stored.edit().clear().commit();
    }

    boolean notifies() {
        return stored.getBoolean(NOTIFIES, false);
    }

    boolean isMuted(String mailboxId) {
        return stored.getStringSet(MUTED, Set.of()).contains(mailboxId);
    }

    void setNotifications(boolean isOn, Set<String> muted) {
        stored.edit().putBoolean(NOTIFIES, isOn).putStringSet(MUTED, new HashSet<>(muted)).apply();
    }

    // Null when we never looked in this mailbox.
    LastMail lastMail(String mailboxId) {
        return LastMail.parse(stored.getString(LAST_MAIL + mailboxId, null));
    }

    void setLastMail(String mailboxId, LastMail last) {
        stored.edit().putString(LAST_MAIL + mailboxId, last.toString()).apply();
    }
}
