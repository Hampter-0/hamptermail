package nl.hampternom.hamptermail;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class PushAppTest {

    @Test
    public void remembersTheProjectOfTheServer() throws Exception {
        PushApp app = new PushApp("my-mail", "1:123:android:abc", "app-key", "123");
        assertEquals(app, PushApp.parse(app.toJson()));
        assertNull(PushApp.parse(null));
        assertNull(PushApp.parse("{\"projectId\":\"my-mail\"}"));
    }
}
