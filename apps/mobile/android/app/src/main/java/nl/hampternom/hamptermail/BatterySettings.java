package nl.hampternom.hamptermail;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.PowerManager;
import android.provider.Settings;

class BatterySettings {

    private BatterySettings() {}

    /** Asks to leave the app alone while the phone sleeps, or mail would wait until you pick it up. */
    // Meant for apps like this one, that can't use push messages of Google.
    @SuppressLint("BatteryLife")
    static void askOnce(Activity activity, AppSettings settings) {
        PowerManager power = activity.getSystemService(PowerManager.class);
        if (settings.askedAboutBattery() || power.isIgnoringBatteryOptimizations(activity.getPackageName())) {
            return;
        }
        settings.setAskedAboutBattery();
        Uri app = Uri.fromParts("package", activity.getPackageName(), null);
        try {
            activity.startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, app));
        } catch (ActivityNotFoundException error) {
            // Not every phone has this question.
        }
    }
}
