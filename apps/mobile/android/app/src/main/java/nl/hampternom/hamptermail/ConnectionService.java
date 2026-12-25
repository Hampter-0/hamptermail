package nl.hampternom.hamptermail;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Network;
import android.os.IBinder;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

/** Keeps the app awake for new mail. Android wants a visible notification for that. */
public class ConnectionService extends Service {

    private static final String CHANNEL = "connection";
    private static final int NOTIFICATION = 1;

    private MailConnection connection;
    private ConnectivityManager.NetworkCallback networkCallback;

    static void start(Context context) {
        AppSettings settings = new AppSettings(context);
        boolean isWanted = settings.notifies() && settings.staysConnected() && settings.pushApp() == null;
        if (settings.server() == null || !isWanted) {
            return;
        }
        try {
            ContextCompat.startForegroundService(context, new Intent(context, ConnectionService.class));
        } catch (IllegalStateException error) {
            // Not allowed while the app is closed and saves battery. The regular check goes on.
            Log.i("Hamptermail", "Could not start listening for mail: " + error.getMessage());
        }
    }

    static void stop(Context context) {
        context.stopService(new Intent(context, ConnectionService.class));
    }

    /** Also takes it out of the settings of the phone, because it never shows again. */
    static void forgetNotification(Context context) {
        context.getSystemService(NotificationManager.class).deleteNotificationChannel(CHANNEL);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        startForeground(NOTIFICATION, createNotification());
        if (connection == null) {
            connection = new MailConnection(this);
            new Thread(connection, "mail-connection").start();
            followNetwork();
        }
        return START_STICKY;
    }

    private Notification createNotification() {
        NotificationManager manager = getSystemService(NotificationManager.class);
        // The lowest kind: no sound, and not in the status bar.
        manager.createNotificationChannel(
            new NotificationChannel(CHANNEL, getString(R.string.connection), NotificationManager.IMPORTANCE_MIN)
        );
        PendingIntent open = PendingIntent.getActivity(
            this,
            0,
            new Intent(this, MainActivity.class),
            PendingIntent.FLAG_IMMUTABLE
        );
        return new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_mail)
            .setColor(getColor(R.color.accent))
            .setContentTitle(getString(R.string.waiting_for_mail))
            .setContentIntent(open)
            .setOngoing(true)
            .setShowWhen(false)
            .build();
    }

    private void followNetwork() {
        networkCallback = new ConnectivityManager.NetworkCallback() {
            private Network last;

            @Override
            public void onAvailable(Network network) {
                // Android calls this right away for the network we already use.
                if (last != null && !last.equals(network)) {
                    connection.startOver();
                }
                last = network;
            }
        };
        getSystemService(ConnectivityManager.class).registerDefaultNetworkCallback(networkCallback);
    }

    @Override
    public void onDestroy() {
        if (connection != null) {
            getSystemService(ConnectivityManager.class).unregisterNetworkCallback(networkCallback);
            // Closing a connection counts as using the network, which isn't allowed here.
            new Thread(connection::stop).start();
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
