package nl.hampternom.hamptermail;

import android.content.Context;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Looks in every inbox for mail we didn't know about yet. */
class MailCheck {

    // Two checks at once would tell about the same mail twice.
    private static final Object ONE_AT_A_TIME = new Object();

    private final AppSettings settings;
    private final MailNotifications notifications;

    MailCheck(Context context) {
        settings = new AppSettings(context);
        notifications = new MailNotifications(context);
    }

    /** Without an id it looks in every mailbox. */
    void run(String mailboxId) throws IOException, JSONException {
        synchronized (ONE_AT_A_TIME) {
            String server = settings.server();
            if (server == null || !settings.notifies()) {
                return;
            }
            ServerClient client = new ServerClient(server);
            // Better Auth answers with null when you're signed out.
            if (client.get("/api/auth/get-session").trim().equals("null")) {
                return;
            }
            JSONArray mailboxes = new JSONArray(client.get("/api/my-mailboxes"));
            for (int index = 0; index < mailboxes.length(); index++) {
                JSONObject mailbox = mailboxes.getJSONObject(index);
                if (mailboxId == null || mailboxId.equals(mailbox.getString("id"))) {
                    lookIn(client, mailbox);
                }
            }
        }
    }

    private void lookIn(ServerClient client, JSONObject mailbox) throws JSONException {
        String id = mailbox.getString("id");
        List<Mail> messages;
        try {
            messages = readInbox(client, id);
        } catch (IOException error) {
            // One broken mailbox shouldn't stop the others.
            return;
        }

        LastMail last = settings.lastMail(id);
        if (last == null) {
            // The first time everything is new to us.
            settings.setLastMail(id, LastMail.NONE.with(messages));
            return;
        }
        settings.setLastMail(id, last.with(messages));
        if (MainActivity.isVisible() || settings.isMuted(id)) {
            return;
        }
        List<Mail> fresh = messages.stream().filter((mail) -> !mail.seen() && last.isBefore(mail)).toList();
        notifications.show(id, mailbox.getString("displayName"), fresh);
    }

    private List<Mail> readInbox(ServerClient client, String mailboxId) throws IOException, JSONException {
        String page = client.get("/api/my-mailboxes/" + mailboxId + "/messages?folder=INBOX");
        JSONArray messages = new JSONObject(page).getJSONArray("messages");
        List<Mail> mails = new ArrayList<>();
        for (int index = 0; index < messages.length(); index++) {
            mails.add(Mail.from(messages.getJSONObject(index)));
        }
        return mails;
    }
}
