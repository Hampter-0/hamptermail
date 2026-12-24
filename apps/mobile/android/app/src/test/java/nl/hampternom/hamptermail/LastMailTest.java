package nl.hampternom.hamptermail;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.util.List;
import org.junit.Test;

public class LastMailTest {

    private static final LastMail LAST = new LastMail(5, "2026-12-02T10:00:00.000Z");

    private static Mail mail(long uid, String date) {
        return new Mail(uid, date, false, "Ada Vos", "Hello");
    }

    @Test
    public void knowsWhatIsNew() {
        assertTrue(LAST.isBefore(mail(6, "2026-12-03T10:00:00.000Z")));
        assertFalse(LAST.isBefore(mail(5, "2026-12-02T10:00:00.000Z")));
        // Moved back to the inbox by a colleague.
        assertFalse(LAST.isBefore(mail(7, "2026-11-01T10:00:00.000Z")));
    }

    @Test
    public void remembersTheNewest() {
        List<Mail> messages = List.of(mail(7, "2026-11-01T10:00:00.000Z"), mail(6, "2026-12-03T10:00:00.000Z"));
        LastMail last = LAST.with(messages);
        assertEquals(new LastMail(7, "2026-12-03T10:00:00.000Z"), last);
        assertEquals(last, LastMail.parse(last.toString()));
        assertNull(LastMail.parse(null));
        // An empty inbox has no date.
        assertEquals(LastMail.NONE, LastMail.parse(LastMail.NONE.toString()));
    }
}
