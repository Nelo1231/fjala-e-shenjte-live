package al.fjalaeshenjte.app;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/**
 * Kontrolli në sfond (ikonat e ditës, Kori bizantin, Shkolla, gazetat) përmes JobScheduler-it të sistemit:
 * punon edhe kur aplikacioni nuk hapet për ditë të tëra, vetëm kur ka internet, dhe i mbijeton rindezjes.
 * (Më parë një alarm «jo i saktë» shtyhej nga Android-i deri sa hapej aplikacioni.)
 */
public class IconJob extends JobService {
    static final int JOB_ID = 6110;

    static void schedule(Context ctx) {
        try {
            JobScheduler js = ctx.getSystemService(JobScheduler.class);
            if (js == null) return;
            for (JobInfo j : js.getAllPendingJobs()) if (j.getId() == JOB_ID && j.getIntervalMillis() == 30 * 60_000L) return;   // tashmë i planifikuar
            JobInfo.Builder b = new JobInfo.Builder(JOB_ID, new ComponentName(ctx, IconJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .setPeriodic(30 * 60_000L, 10 * 60_000L);
            js.schedule(b.build());
        } catch (Exception ignored) { }
    }

    @Override
    public boolean onStartJob(final JobParameters params) {
        final Context app = getApplicationContext();
        new Thread(() -> {
            try { IconCheck.check(app); } catch (Throwable ignored) { }
            jobFinished(params, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) { return true; }
}
