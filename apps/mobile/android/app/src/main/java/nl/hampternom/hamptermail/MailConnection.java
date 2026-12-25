package nl.hampternom.hamptermail;

import android.content.Context;
import android.os.PowerManager;
import android.util.Log;
import java.io.IOException;
import java.net.HttpURLConnection;
import org.json.JSONException;

/** Listens to the server and looks for new mail as soon as something happens. Runs until stopped. */
class MailConnection implements Runnable {

    private static final String TAG = "Hamptermail";
    // The server says something every 45 seconds. When it doesn't, the connection is dead.
    private static final int SILENCE_MS = 120_000;
    private static final int FIRST_WAIT_MS = 5_000;
    private static final int LONGEST_WAIT_MS = 5 * 60_000;
    private static final int WORK_MS = 60_000;

    private final Context context;
    private final AppSettings settings;
    private final PowerManager.WakeLock wakeLock;
    private volatile boolean isStopped = false;
    private volatile HttpURLConnection current;
    private int waitMs = FIRST_WAIT_MS;

    MailConnection(Context context) {
        this.context = context;
        settings = new AppSettings(context);
        wakeLock = context.getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "hamptermail:mail");
        wakeLock.setReferenceCounted(false);
    }

    @Override
    public void run() {
        while (!isStopped && settings.server() != null) {
            try {
                listen(new ServerClient(settings.server()));
            } catch (IOException | JSONException error) {
                Log.i(TAG, "Lost the connection for new mail: " + error.getMessage());
            } finally {
                hangUp();
            }
            waitBeforeRetry();
        }
    }

    private void listen(ServerClient client) throws IOException, JSONException {
        HttpURLConnection connection = client.openStream("/api/events", SILENCE_MS);
        current = connection;
        try (EventReader events = new EventReader(connection.getInputStream())) {
            waitMs = FIRST_WAIT_MS;
            // Finds what came in while we were away, and renews the sign-in. Not before connecting,
            // or something could slip in between.
            checkMail(null);
            String mailboxId = events.nextMailbox();
            while (mailboxId != null && !isStopped) {
                checkMail(mailboxId);
                mailboxId = events.nextMailbox();
            }
        }
    }

    // The phone may fall asleep again right after the server woke it up.
    private void checkMail(String mailboxId) throws IOException, JSONException {
        wakeLock.acquire(WORK_MS);
        try {
            new MailCheck(context).run(mailboxId);
        } finally {
            wakeLock.release();
        }
    }

    private synchronized void waitBeforeRetry() {
        if (isStopped) {
            return;
        }
        try {
            wait(waitMs);
        } catch (InterruptedException error) {
            isStopped = true;
        }
        waitMs = Math.min(waitMs * 2, LONGEST_WAIT_MS);
    }

    // For when the phone went from wifi to mobile. The old connection would hang for minutes.
    synchronized void startOver() {
        waitMs = FIRST_WAIT_MS;
        hangUp();
        notifyAll();
    }

    synchronized void stop() {
        isStopped = true;
        hangUp();
        notifyAll();
    }

    private void hangUp() {
        HttpURLConnection connection = current;
        current = null;
        if (connection != null) {
            connection.disconnect();
        }
    }
}
