package nl.hampternom.hamptermail;

import android.util.Log;
import androidx.annotation.NonNull;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.io.IOException;
import org.json.JSONException;

/** Gets a sign from the server. It only says in which mailbox to look, we fetch the mail ourselves. */
public class PushMessages extends FirebaseMessagingService {

    @Override
    public void onMessageReceived(@NonNull RemoteMessage message) {
        look(message.getData().get("mailboxId"));
    }

    // There were too many while the phone was off.
    @Override
    public void onDeletedMessages() {
        look(null);
    }

    // Google gave this phone another address.
    @Override
    public void onNewToken(@NonNull String token) {
        if (new AppSettings(this).pushApp() != null) {
            MailWorker.checkNow(this);
        }
    }

    private void look(String mailboxId) {
        try {
            new MailCheck(this).run(mailboxId);
        } catch (IOException | JSONException error) {
            Log.w("Hamptermail", "Could not fetch new mail", error);
            // As soon as the network is back.
            MailWorker.checkNow(this);
        }
    }
}
