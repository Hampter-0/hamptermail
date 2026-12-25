package nl.hampternom.hamptermail;

import android.content.Context;
import android.util.Log;
import com.google.android.gms.tasks.Tasks;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.FirebaseMessaging;
import java.io.IOException;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Signs this phone up for a sign from the server when there is new mail. */
class Push {

    private static final int TIMEOUT_SECONDS = 30;

    private Push() {}

    static void prepare(Context context, PushApp app) {
        if (app == null) {
            return;
        }
        FirebaseOptions options = new FirebaseOptions.Builder()
            .setProjectId(app.projectId())
            .setApplicationId(app.appId())
            .setApiKey(app.apiKey())
            .setGcmSenderId(app.senderId())
            .build();
        for (FirebaseApp current : FirebaseApp.getApps(context)) {
            if (current.getOptions().equals(options)) {
                return;
            }
            // You went to another server.
            current.delete();
        }
        FirebaseApp.initializeApp(context, options);
    }

    /** True when the server will tell this phone about new mail. False when it can't do that. */
    static boolean signUp(Context context, AppSettings settings, ServerClient client) throws IOException, JSONException {
        PushApp app = askServer(client);
        if (app == null) {
            settings.setPushApp(null);
            return false;
        }
        prepare(context, app);
        try {
            String token = Tasks.await(FirebaseMessaging.getInstance().getToken(), TIMEOUT_SECONDS, TimeUnit.SECONDS);
            JSONObject device = new JSONObject().put("token", token).put("muted", new JSONArray(settings.muted()));
            client.send("PUT", "/api/push/device", device);
        } catch (ExecutionException | TimeoutException | InterruptedException error) {
            // Not every phone has the services of Google.
            Log.w("Hamptermail", "No push messages on this phone", error);
            settings.setPushApp(null);
            return false;
        }
        settings.setPushApp(app);
        return true;
    }

    private static PushApp askServer(ServerClient client) throws IOException, JSONException {
        try {
            JSONObject answer = new JSONObject(client.get("/api/push"));
            if (answer.isNull("app")) {
                return null;
            }
            return PushApp.from(answer.getJSONObject("app"));
        } catch (ServerClient.NotFound error) {
            // An older server.
            return null;
        }
    }

    /** Google forgets this phone, and then the server does too when it tries to reach it. */
    static void signOut(AppSettings settings) {
        if (settings.pushApp() == null) {
            return;
        }
        settings.setPushApp(null);
        FirebaseMessaging.getInstance().deleteToken();
    }
}
