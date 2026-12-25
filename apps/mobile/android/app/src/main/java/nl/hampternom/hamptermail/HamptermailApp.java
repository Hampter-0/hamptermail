package nl.hampternom.hamptermail;

import android.app.Application;

public class HamptermailApp extends Application {

    @Override
    public void onCreate() {
        super.onCreate();
        // Before anything else, because a push message can be what starts the app.
        Push.prepare(this, new AppSettings(this).pushApp());
    }
}
