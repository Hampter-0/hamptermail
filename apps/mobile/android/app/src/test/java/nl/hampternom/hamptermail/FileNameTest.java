package nl.hampternom.hamptermail;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class FileNameTest {

    @Test
    public void readsTheNameOfAnAttachment() {
        assertEquals("één + twee.pdf", FileName.from("attachment; filename*=UTF-8''%C3%A9%C3%A9n%20+%20twee.pdf"));
    }

    @Test
    public void neverGivesAPath() {
        assertEquals("_.._evil.apk", FileName.from("attachment; filename*=UTF-8''..%2F..%2Fevil.apk"));
        assertEquals("attachment", FileName.from("attachment; filename*=UTF-8''..."));
        assertEquals("attachment", FileName.from(null));
    }
}
