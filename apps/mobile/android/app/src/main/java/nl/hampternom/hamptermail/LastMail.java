package nl.hampternom.hamptermail;

import java.util.List;

/** The newest mail we know of. Works the same as new-mail.ts in the web app. */
record LastMail(long uid, String date) {
    static final LastMail NONE = new LastMail(0, "");

    static LastMail parse(String stored) {
        if (stored == null) {
            return null;
        }
        String[] parts = stored.split(" ", 2);
        return new LastMail(Long.parseLong(parts[0]), parts[1]);
    }

    // Old mail that someone moves back to the inbox gets a new number too, but keeps its date.
    boolean isBefore(Mail mail) {
        return mail.uid() > uid && mail.date().compareTo(date) >= 0;
    }

    LastMail with(List<Mail> messages) {
        LastMail last = this;
        for (Mail mail : messages) {
            last = new LastMail(Math.max(last.uid, mail.uid()), later(last.date, mail.date()));
        }
        return last;
    }

    private static String later(String one, String other) {
        if (one.compareTo(other) > 0) {
            return one;
        }
        return other;
    }

    @Override
    public String toString() {
        return uid + " " + date;
    }
}
