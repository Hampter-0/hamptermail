package nl.hampternom.hamptermail;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import org.junit.Test;

public class EventReaderTest {

    @Test
    public void skipsSignsOfLife() throws Exception {
        String stream = "retry: 3000\n\n:\n\nevent: mail\ndata: {\"mailboxId\":\"one\"}\n\n:\n\nevent: mail\ndata: {\"mailboxId\":\"two\"}\n\n";
        try (EventReader events = new EventReader(new ByteArrayInputStream(stream.getBytes(StandardCharsets.UTF_8)))) {
            assertEquals("one", events.nextMailbox());
            assertEquals("two", events.nextMailbox());
            assertNull(events.nextMailbox());
        }
    }
}
