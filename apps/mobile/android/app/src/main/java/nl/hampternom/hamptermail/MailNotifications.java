package nl.hampternom.hamptermail;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import androidx.core.app.NotificationCompat;
import java.util.Collections;
import java.util.ArrayList;
import java.util.List;

class MailNotifications {

    private static final String CHANNEL = "mail";
    private static final int MAX_AT_ONCE = 3;

    private final Context context;
    private final NotificationManager manager;

    MailNotifications(Context context) {
        this.context = context;
        manager = context.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(
            new NotificationChannel(CHANNEL, context.getString(R.string.new_mail), NotificationManager.IMPORTANCE_HIGH)
        );
    }

    void show(String mailboxId, String mailboxName, List<Mail> messages) {
        String inbox = "/mail/" + Uri.encode(mailboxId) + "?folder=INBOX";
        if (messages.size() > MAX_AT_ONCE) {
            show(mailboxId, mailboxName, messages.size() + " new messages", mailboxName, inbox);
            return;
        }
        // The newest last, so it ends up on top.
        List<Mail> oldestFirst = new ArrayList<>(messages);
        Collections.reverse(oldestFirst);
        for (Mail mail : oldestFirst) {
            String tag = mailboxId + " " + mail.uid();
            show(tag, mail.sender(), mail.subject(), mailboxName, inbox + "&message=" + mail.uid());
        }
    }

    // A newer one with the same tag takes its place.
    private void show(String tag, String title, String text, String mailboxName, String path) {
        Intent intent = new Intent(context, MainActivity.class)
            // Only to keep the intents of different notifications apart.
            .setData(Uri.fromParts("hamptermail", tag, null))
            .putExtra(MainActivity.EXTRA_PATH, path);
        PendingIntent open = PendingIntent.getActivity(
            context,
            0,
            intent,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT
        );
        manager.notify(
            tag,
            0,
            new NotificationCompat.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_mail)
                .setColor(context.getColor(R.color.accent))
                .setContentTitle(title)
                .setContentText(text)
                .setSubText(mailboxName)
                .setCategory(NotificationCompat.CATEGORY_EMAIL)
                .setContentIntent(open)
                .setAutoCancel(true)
                .build()
        );
    }

    void clear() {
        manager.cancelAll();
    }
}
