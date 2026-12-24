package nl.hampternom.hamptermail;

import android.app.DownloadManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.MimeTypeMap;
import android.widget.Toast;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** A web view doesn't download anything by itself. */
class Downloads implements DownloadListener {

    private final Context context;
    private final AppSettings settings;

    Downloads(Context context, AppSettings settings) {
        this.context = context;
        this.settings = settings;
    }

    @Override
    public void onDownloadStart(String url, String userAgent, String disposition, String type, long size) {
        String server = settings.server();
        // The cookies are only for your own server.
        if (server == null || !url.startsWith(server + "/")) {
            return;
        }
        String name = FileName.from(disposition);
        DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url))
            .addRequestHeader("Cookie", CookieManager.getInstance().getCookie(server))
            .setTitle(name)
            .setMimeType(typeOf(name, type))
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
        context.getSystemService(DownloadManager.class).enqueue(request);
        Toast.makeText(context, "Downloading " + name, Toast.LENGTH_SHORT).show();
    }

    // Our server hides the type of most attachments, but then the phone doesn't know how to open them.
    private static String typeOf(String name, String fallback) {
        String extension = name.substring(name.lastIndexOf('.') + 1).toLowerCase();
        String type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension);
        if (type == null) {
            return fallback;
        }
        return type;
    }

    static void save(Context context, String name, String type, String content) throws IOException {
        ContentResolver files = context.getContentResolver();
        ContentValues values = new ContentValues();
        values.put(MediaStore.Downloads.DISPLAY_NAME, name);
        values.put(MediaStore.Downloads.MIME_TYPE, type);
        Uri file = files.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
        if (file == null) {
            throw new IOException("No room for a new file");
        }
        try (OutputStream output = files.openOutputStream(file)) {
            output.write(content.getBytes(StandardCharsets.UTF_8));
        }
    }
}
