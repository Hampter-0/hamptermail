package nl.hampternom.hamptermail;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class ServerAddressTest {

    @Test
    public void makesAnOriginOfWhatSomeoneTypes() {
        assertEquals("https://mail.example.com", ServerAddress.clean(" Mail.Example.com ", false));
        assertEquals("https://mail.example.com", ServerAddress.clean("https://mail.example.com/login?a=b", false));
        assertEquals("https://mail.example.com:8443", ServerAddress.clean("mail.example.com:8443", false));
    }

    @Test
    public void onlyAllowsHttpWhileDeveloping() {
        assertNull(ServerAddress.clean("http://mail.example.com", false));
        assertEquals("http://localhost:3190", ServerAddress.clean("http://localhost:3190", true));
    }

    @Test
    public void refusesEverythingElse() {
        assertNull(ServerAddress.clean("", false));
        assertNull(ServerAddress.clean("my mail", false));
        assertNull(ServerAddress.clean("javascript://example.com", true));
        assertNull(ServerAddress.clean("https://mail.example.com@evil.example", false));
    }
}
