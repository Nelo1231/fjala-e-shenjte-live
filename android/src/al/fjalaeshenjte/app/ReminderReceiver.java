package al.fjalaeshenjte.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/** Njoftimet e ditëve të emrit: planifikohen nga aplikacioni dhe rikthehen pas rindezjes së telefonit. */
public class ReminderReceiver extends BroadcastReceiver {
    static final String PREFS = "fs_reminders";
    static final String CHANNEL = "dita_emrit";
    static final String CHANNEL_LIT = "liturgjia";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action) || "android.intent.action.MY_PACKAGE_REPLACED".equals(action)) {
            scheduleAll(ctx);
            IconCheck.schedule(ctx);
            return;
        }
        int id = intent.getIntExtra("id", 0);
        show(ctx, id, intent.getStringExtra("title"), intent.getStringExtra("text"), intent.getStringExtra("route"));
    }

    static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Ditët e emrit", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Kujtesë kur feston emri i personave të tu");
            nm.createNotificationChannel(ch);
        }
        if (nm.getNotificationChannel(CHANNEL_LIT) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL_LIT, "Liturgjia dhe Kungimi", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Nesër ka Liturgji (20:00), sot ka Liturgji (07:00), a u kungove (12:00)");
            ch.enableVibration(true);
            ch.setVibrationPattern(new long[]{0, 260, 140, 260, 140, 420});
            ch.enableLights(true);
            ch.setLightColor(0xFFD9B45A);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
    }

    static boolean isLiturgy(int id) { return (id >= 3900 && id < 4000) || (id >= 5000 && id < 6000); }

    /** Kur njoftimi (i planifikuar nga një version i vjetër) s'ka rrugë: faqja sipas llojit të tij. */
    static String fallbackRoute(int id) {
        if (id == 3902) return "/kungata/0/0";          // Shërbesa para Kungimit
        if (id == 3903) return "/kungata/1/0";          // Uratat e falënderimit
        if (isLiturgy(id)) return "/kungimi";
        if (id >= 4000 && id < 4100) return "/lutja";   // qirinjtë
        if (id >= 6000 && id < 6100) return "/psaltiri"; // vargu i ditës
        if (id >= 3600 && id < 3700) return "/plani";   // plani i leximit
        if (id >= 7000) return "/emri";                 // ditët e emrit
        return "/";
    }

    static void show(Context ctx, int id, String title, String text, String route) {
        ensureChannel(ctx);
        // prekja e njoftimit hap faqen e duhur (Kungimi, Shërbesa, Dita e emrit…)
        Intent open = new Intent(ctx, MainActivity.class).setAction("al.fjalaeshenjte.app.OPEN_" + id)
            .putExtra("route", route != null && route.length() > 0 ? route : fallbackRoute(id))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent pi = PendingIntent.getActivity(ctx, id, open, fl);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, isLiturgy(id) ? CHANNEL_LIT : CHANNEL) : new Notification.Builder(ctx);
        b.setSmallIcon(ctx.getApplicationInfo().icon)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(new Notification.BigTextStyle().bigText(text))
            .setAutoCancel(true)
            .setContentIntent(pi)
            .setCategory(Notification.CATEGORY_REMINDER)
            .setColor(0xFF7A1616)
            .setShowWhen(true);
        if (Build.VERSION.SDK_INT < 26) { b.setPriority(Notification.PRIORITY_HIGH); b.setDefaults(Notification.DEFAULT_ALL); }
        try {
            ctx.getSystemService(NotificationManager.class).notify(id, b.build());
        } catch (SecurityException ignored) { /* pa leje njoftimesh */ }
    }

    /** Ruan listën dhe planifikon alarmet. */
    static void save(Context ctx, String json) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        cancelAll(ctx, sp.getString("list", "[]"));
        sp.edit().putString("list", json).apply();
        scheduleAll(ctx);
    }

    private static PendingIntent alarmIntent(Context ctx, int id, String title, String text) { return alarmIntent(ctx, id, title, text, ""); }
    private static PendingIntent alarmIntent(Context ctx, int id, String title, String text, String route) {
        Intent i = new Intent(ctx, ReminderReceiver.class).setAction("al.fjalaeshenjte.app.REMIND");
        i.putExtra("id", id).putExtra("title", title).putExtra("text", text).putExtra("route", route);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(ctx, id, i, fl);
    }

    private static void cancelAll(Context ctx, String json) {
        try {
            AlarmManager am = ctx.getSystemService(AlarmManager.class);
            JSONArray a = new JSONArray(json);
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.getJSONObject(k);
                am.cancel(alarmIntent(ctx, o.getInt("id"), o.optString("title"), o.optString("text")));
            }
        } catch (Exception ignored) { }
    }

    static void scheduleAll(Context ctx) {
        try {
            AlarmManager am = ctx.getSystemService(AlarmManager.class);
            JSONArray a = new JSONArray(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("list", "[]"));
            long now = System.currentTimeMillis();
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.getJSONObject(k);
                long at = o.getLong("at");
                if (at <= now) continue;
                PendingIntent pi = alarmIntent(ctx, o.getInt("id"), o.optString("title"), o.optString("text"), o.optString("route"));
                // në orën e saktë (20:00, 07:00, 12:00) edhe kur telefoni fle
                boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
                if (Build.VERSION.SDK_INT >= 23 && exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                else if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                else am.set(AlarmManager.RTC_WAKEUP, at, pi);
            }
        } catch (Exception ignored) { }
    }
}
