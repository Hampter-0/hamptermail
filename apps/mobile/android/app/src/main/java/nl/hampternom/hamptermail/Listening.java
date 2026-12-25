package nl.hampternom.hamptermail;

import android.content.Context;
import android.util.Log;
import java.io.IOException;
import org.json.JSONException;

/** Picks how this phone hears about new mail: a sign from the server, or a connection of its own. */
class Listening {

    enum Way {
        PUSH,
        CONNECTION,
        NOW_AND_THEN,
        OFF,
    }

    private Listening() {}

    /** Uses the network, so not on the main thread. */
    static synchronized Way update(Context context) {
        AppSettings settings = new AppSettings(context);
        if (settings.server() == null) {
            return Way.OFF;
        }
        if (!settings.notifies()) {
            stop(context, settings);
            return Way.OFF;
        }
        MailWorker.start(context);
        if (hasPush(context, settings, new ServerClient(settings.server()))) {
            ConnectionService.stop(context);
            ConnectionService.forgetNotification(context);
            return Way.PUSH;
        }
        if (!settings.staysConnected()) {
            ConnectionService.stop(context);
            return Way.NOW_AND_THEN;
        }
        ConnectionService.start(context);
        return Way.CONNECTION;
    }

    private static boolean hasPush(Context context, AppSettings settings, ServerClient client) {
        try {
            return Push.signUp(context, settings, client);
        } catch (IOException | JSONException error) {
            Log.i("Hamptermail", "Could not ask about push messages: " + error.getMessage());
            // No network says nothing about the server, so it stays the way it was.
            return settings.pushApp() != null;
        }
    }

    static void stop(Context context, AppSettings settings) {
        MailWorker.stop(context);
        ConnectionService.stop(context);
        Push.signOut(settings);
    }
}
