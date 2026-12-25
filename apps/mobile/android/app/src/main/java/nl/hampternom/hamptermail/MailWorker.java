package nl.hampternom.hamptermail;

import android.content.Context;
import android.util.Log;
import androidx.annotation.NonNull;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import java.io.IOException;
import java.util.concurrent.TimeUnit;
import org.json.JSONException;

public class MailWorker extends Worker {

    private static final String REGULARLY = "mail-regularly";
    private static final String NOW = "mail-now";
    // Android doesn't go any faster than this.
    private static final int MINUTES = 15;

    public MailWorker(@NonNull Context context, @NonNull WorkerParameters parameters) {
        super(context, parameters);
    }

    static void start(Context context) {
        Constraints online = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
        WorkManager.getInstance(context).enqueueUniquePeriodicWork(
            REGULARLY,
            ExistingPeriodicWorkPolicy.KEEP,
            new PeriodicWorkRequest.Builder(MailWorker.class, MINUTES, TimeUnit.MINUTES).setConstraints(online).build()
        );
    }

    static void checkNow(Context context) {
        // After the one that's busy, because that one may have looked already.
        WorkManager.getInstance(context).enqueueUniqueWork(
            NOW,
            ExistingWorkPolicy.APPEND_OR_REPLACE,
            new OneTimeWorkRequest.Builder(MailWorker.class).build()
        );
    }

    static void stop(Context context) {
        WorkManager.getInstance(context).cancelUniqueWork(REGULARLY);
        WorkManager.getInstance(context).cancelUniqueWork(NOW);
    }

    @NonNull
    @Override
    public Result doWork() {
        // Signs up again when Google or the server forgot us, and some phones stop everything that
        // runs for long.
        Listening.update(getApplicationContext());
        try {
            new MailCheck(getApplicationContext()).run(null);
        } catch (IOException | JSONException error) {
            // The next round tries again.
            Log.w("Hamptermail", "Could not look for new mail", error);
        }
        return Result.success();
    }
}
