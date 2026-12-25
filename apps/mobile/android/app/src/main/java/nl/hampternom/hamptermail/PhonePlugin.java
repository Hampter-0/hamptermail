package nl.hampternom.hamptermail;

import android.Manifest;
import android.os.Build;
import android.webkit.CookieManager;
import android.widget.Toast;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.IOException;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONException;
import org.json.JSONObject;

/** What the web app can ask the phone. The other side is lib/phone.ts. */
@CapacitorPlugin(
    name = "Phone",
    permissions = @Permission(alias = PhonePlugin.NOTIFICATIONS, strings = { Manifest.permission.POST_NOTIFICATIONS })
)
public class PhonePlugin extends Plugin {

    static final String NOTIFICATIONS = "notifications";

    private AppSettings settings;

    @Override
    public void load() {
        settings = new AppSettings(getContext());
    }

    @PluginMethod
    public void getServer(PluginCall call) {
        call.resolve(new JSObject().put("server", settings.server()));
    }

    @PluginMethod
    public void setServer(PluginCall call) {
        String server = ServerAddress.clean(call.getString("address", ""), BuildConfig.DEBUG);
        if (server == null) {
            call.reject("That's not an https address.");
            return;
        }
        try {
            new JSONObject(new ServerClient(server).get("/health")).getString("database");
        } catch (JSONException error) {
            call.reject("There's no Hamptermail at this address.");
            return;
        } catch (IOException error) {
            call.reject("This server doesn't answer. Check the address and your connection.");
            return;
        }
        settings.setServer(server);
        call.resolve();
        startAgain();
    }

    @PluginMethod
    public void forgetServer(PluginCall call) {
        MailWorker.stop(getContext());
        ConnectionService.stop(getContext());
        new MailNotifications(getContext()).clear();
        settings.clear();
        CookieManager.getInstance().removeAllCookies(null);
        CookieManager.getInstance().flush();
        call.resolve();
        startAgain();
    }

    // Which address is trusted is decided when the app starts.
    private void startAgain() {
        getActivity().runOnUiThread(() -> getActivity().recreate());
    }

    @PluginMethod
    public void allowNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || canNotify()) {
            answerAllowed(call);
            return;
        }
        requestPermissionForAlias(NOTIFICATIONS, call, "answerAllowed");
    }

    @PermissionCallback
    private void answerAllowed(PluginCall call) {
        call.resolve(new JSObject().put("isAllowed", canNotify()));
    }

    private boolean canNotify() {
        return NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
    }

    @PluginMethod
    public void setNotifications(PluginCall call) throws JSONException {
        Set<String> muted = new HashSet<>(call.getArray("muted").toList());
        boolean isOn = call.getBoolean("isOn", false);
        // Older servers don't say anything about this.
        boolean staysConnected = call.getBoolean("staysConnected", true);
        settings.setNotifications(isOn, staysConnected, muted);
        if (!isOn || !staysConnected) {
            ConnectionService.stop(getContext());
        }
        if (!isOn) {
            MailWorker.stop(getContext());
            call.resolve();
            return;
        }
        MailWorker.start(getContext());
        MailWorker.checkNow(getContext());
        if (staysConnected) {
            ConnectionService.start(getContext());
            getActivity().runOnUiThread(() -> BatterySettings.askOnce(getActivity(), settings));
        }
        call.resolve();
    }

    @PluginMethod
    public void checkMail(PluginCall call) {
        MailWorker.checkNow(getContext());
        call.resolve();
    }

    @PluginMethod
    public void saveFile(PluginCall call) {
        String name = call.getString("name", "file.txt");
        try {
            Downloads.save(getContext(), name, call.getString("type", "text/plain"), call.getString("content", ""));
        } catch (IOException error) {
            call.reject("Couldn't save the file.");
            return;
        }
        getActivity().runOnUiThread(() ->
            Toast.makeText(getContext(), "Saved " + name + " in Downloads", Toast.LENGTH_SHORT).show()
        );
        call.resolve();
    }
}
