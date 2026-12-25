package nl.hampternom.hamptermail;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Goes on listening after the phone restarted or the app was updated. */
public class RestartReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        ConnectionService.start(context);
    }
}
