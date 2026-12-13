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
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.os.SystemClock;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Calendar;
import java.util.HashSet;
import java.util.Set;

/**
 * Ikonat e ditës: çdo orë (pa e hapur aplikacionin) shikon te faqja e aplikacionit (GitHub Pages)
 * skedarin e muajit data/imazhet_MM.json. Kur dalin ikonat e sotme → njoftim «Ikonat e ditës erdhën»
 * dhe widget-i «Ikona e ditës» merr ikonën e re.
 */
public class IconCheck extends BroadcastReceiver {
    static final String BASE = "https://nelo1231.github.io/fjala-e-shenjte-live/";
    static final String PREFS = "fs_icons";
    static final String CHANNEL = "ikonat_dites";
    static final String ACTION = "al.fjalaeshenjte.app.ICON_CHECK";
    static final int NOTIF_ID = 6100;

    /** Planifikon kontrollin çdo orë (i lirë për baterinë: alarm jo i saktë, i grupuar nga sistemi). */
    static void schedule(Context ctx) {
        IconJob.schedule(ctx);                          // kontrolli kryesor në sfond (JobScheduler, me internet)
        try {
            // rezervë: alarm i lirë çdo 3 orë (kur sistemi e lejon), që kontrolli të mos ngecë kurrë
            AlarmManager am = ctx.getSystemService(AlarmManager.class);
            am.setInexactRepeating(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + 15 * 60_000L, 3 * AlarmManager.INTERVAL_HOUR, pending(ctx));
        } catch (Exception ignored) { }
    }

    /* Çdo lloj njoftimi mund të çaktivizohet nga aplikacioni (Njoftimet): ikona, kori, shkolla, gazeta, javore */
    static final String NF = "fs_notif";
    static boolean on(Context ctx, String k) { return ctx.getSharedPreferences(NF, Context.MODE_PRIVATE).getBoolean(k, true); }
    static void setPrefs(Context ctx, String json) {
        try {
            JSONObject o = new JSONObject(json);
            SharedPreferences.Editor e = ctx.getSharedPreferences(NF, Context.MODE_PRIVATE).edit();
            java.util.Iterator<String> it = o.keys();
            while (it.hasNext()) { String k = it.next(); e.putBoolean(k, o.optBoolean(k, true)); }
            e.apply();
        } catch (Exception ignored) { }
    }

    static PendingIntent pending(Context ctx) {
        Intent i = new Intent(ctx, IconCheck.class).setAction(ACTION);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(ctx, 6101, i, fl);
    }

    /** Kontroll i menjëhershëm (p.sh. kur shtohet widget-i). */
    static void now(Context ctx) { ctx.sendBroadcast(new Intent(ctx, IconCheck.class).setAction(ACTION)); }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction()) || "android.intent.action.MY_PACKAGE_REPLACED".equals(intent.getAction())) {
            schedule(ctx);
        }
        final PendingResult pr = goAsync();
        final Context app = ctx.getApplicationContext();
        new Thread(() -> {
            try { check(app); } catch (Throwable ignored) { } finally { pr.finish(); }
        }).start();
    }

    static String today() {
        Calendar c = Calendar.getInstance();
        return String.format(java.util.Locale.ROOT, "%02d-%02d", c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    static byte[] get(String url, int max) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(20000);
        c.setUseCaches(false);
        c.setRequestProperty("Cache-Control", "no-cache");
        c.setRequestProperty("User-Agent", "FjalaEShenjteApp/1.0");
        try (InputStream in = c.getInputStream()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[16384]; int n, tot = 0;
            while ((n = in.read(b)) > 0) { out.write(b, 0, n); tot += n; if (tot > max) break; }
            return out.toByteArray();
        } finally { c.disconnect(); }
    }

    static void check(Context ctx) throws Exception {
        WidgetBase.refreshAll(ctx, null);             // dita e re → widget-et lexojnë menjëherë të dhënat e sotme
        try { checkYouTube(ctx); } catch (Throwable ignored) { }
        try { checkGazeta(ctx); } catch (Throwable ignored) { }
        try { checkShkolla(ctx); } catch (Throwable ignored) { }
        try { checkUpdate(ctx); } catch (Throwable ignored) { }
        String day = today();
        String mm = day.substring(0, 2);
        JSONObject j = new JSONObject(new String(get(BASE + "data/imazhet_" + mm + ".json?t=" + System.currentTimeMillis(), 8_000_000), "UTF-8"));
        JSONArray a = j.optJSONArray("images");
        if (a == null) return;
        Set<String> files = new HashSet<>();
        String first = null, name = "";
        for (int k = 0; k < a.length(); k++) {
            JSONObject o = a.getJSONObject(k);
            if (!day.equals(o.optString("date"))) continue;
            files.add(o.optString("file"));
            if (first == null) { first = o.optString("file"); name = o.optString("shenjtori", o.optString("title", "")); }
        }
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        Set<String> known = sp.getBoolean("init", false) ? new HashSet<>(sp.getStringSet("seen_" + day, new HashSet<>())) : null;
        SharedPreferences.Editor ed = sp.edit();
        // ditët e vjetra pastrohen
        for (String key : sp.getAll().keySet()) if (key.startsWith("seen_") && !key.equals("seen_" + day)) ed.remove(key);
        ed.putStringSet("seen_" + day, files).putBoolean("init", true);

        if (first != null && !(day.equals(sp.getString("w_day", "")) && first.equals(sp.getString("w_file", "")))) {
            if (saveWidgetIcon(ctx, BASE + first)) ed.putString("w_day", day).putString("w_file", first).putString("w_name", name);
        }
        ed.apply();
        WidgetIcon.refresh(ctx);

        // njoftimi: vetëm për ikona të reja (në instalimin e parë nuk njofton ato që ishin tashmë)
        if (known == null || files.isEmpty()) return;
        int fresh = 0;
        for (String f : files) if (!known.contains(f)) fresh++;
        if (fresh == 0 || !on(ctx, "ikona")) return;
        String title = "Ikonat e ditës erdhën ☦";
        String text = (known.isEmpty() ? (files.size() == 1 ? "1 ikonë" : files.size() + " ikona") : (fresh == 1 ? "1 ikonë e re" : fresh + " ikona të reja"))
            + (name.isEmpty() ? " për sot" : " · " + name);
        File pic = new File(ctx.getFilesDir(), "widget_icon.jpg");
        boolean picToday = day.equals(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("w_day", ""));
        notifyRoute(ctx, NOTIF_ID, title, text, "/ikona", picToday && pic.exists() ? pic : null);
    }

    /** Kori bizantin «Shën Joan Kukuzeli» (Shkolla e Muzikës Bizantine): njoftim për çdo pjesë të re në YouTube. */
    static final String YT_RSS = "https://www.youtube.com/feeds/videos.xml?channel_id=UC57U8o2eBLgiDdWq40vKcsQ";
    /* Përditësim i ri: sapo update.json në faqe ka një version më të ri se ai i instaluar (një herë për çdo version) */
    static final String UPD_URL = "https://nelo1231.github.io/fjala-e-shenjte-live/update.json";
    static void checkUpdate(Context ctx) throws Exception {
        if (!on(ctx, "update")) return;
        JSONObject j = new JSONObject(new String(get(UPD_URL + "?t=" + System.currentTimeMillis(), 200_000), "UTF-8"));
        String v = j.optString("version", "");
        if (v.isEmpty() || j.optString("apk", "").isEmpty()) return;
        String mine = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0).versionName;
        if (!newerVer(v, mine)) return;
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (v.equals(sp.getString("upd_notified", ""))) return;
        sp.edit().putString("upd_notified", v).apply();
        String notes = j.optString("notes", "");
        notifyRoute(ctx, NOTIF_ID + 6, "⬆ Përditësim i ri · v" + v, notes.isEmpty() ? "Prek për ta shkarkuar dhe instaluar versionin e ri" : notes, "/perditesimi", null);
    }
    static boolean newerVer(String a, String b) {
        String[] x = a.split("\\."), y = (b == null ? "0" : b).split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int p = 0, q = 0;
            try { p = i < x.length ? Integer.parseInt(x[i].replaceAll("\\D", "")) : 0; } catch (Exception ignored) { }
            try { q = i < y.length ? Integer.parseInt(y[i].replaceAll("\\D", "")) : 0; } catch (Exception ignored) { }
            if (p != q) return p > q;
        }
        return false;
    }

    static void checkYouTube(Context ctx) throws Exception {
        String x = new String(get(YT_RSS, 2_000_000), "UTF-8");
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("<entry>.*?<yt:videoId>([^<]+)</yt:videoId>.*?<title>([^<]*)</title>", java.util.regex.Pattern.DOTALL).matcher(x);
        java.util.List<String[]> vids = new java.util.ArrayList<>();
        while (m.find()) vids.add(new String[]{ m.group(1), android.text.Html.fromHtml(m.group(2)).toString() });
        if (vids.isEmpty()) return;
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        Set<String> seen = sp.getStringSet("yt_seen", null);
        Set<String> now = new HashSet<>();
        for (String[] v : vids) now.add(v[0]);
        if (seen != null) {
            java.util.List<String[]> fresh = new java.util.ArrayList<>();
            for (String[] v : vids) if (!seen.contains(v[0])) fresh.add(v);
            if (!fresh.isEmpty() && on(ctx, "kori")) {
                String text = fresh.size() == 1 ? fresh.get(0)[1] : fresh.size() + " pjesë të reja · " + fresh.get(0)[1];
                notifyRoute(ctx, NOTIF_ID + 1, "▶ Pjesë e re nga Kori bizantin", text, "/shkolla", null);
            }
            now.addAll(seen);
        }
        sp.edit().putStringSet("yt_seen", now).apply();
    }

    /** Shkolla e Muzikës Bizantine: njoftim për çdo postim të ri (data/shkolla.json te faqja e aplikacionit). */
    static void checkShkolla(Context ctx) throws Exception {
        JSONObject j = new JSONObject(new String(get(BASE + "data/shkolla.json?t=" + System.currentTimeMillis(), 4_000_000), "UTF-8"));
        JSONArray a = j.optJSONArray("posts");
        if (a == null || a.length() == 0) return;
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        Set<String> seen = sp.getStringSet("sh_seen", null);
        Set<String> now = new HashSet<>();
        String firstTitle = null; int fresh = 0;
        for (int k = 0; k < a.length(); k++) {
            JSONObject o = a.getJSONObject(k);
            String id = o.optString("link", o.optString("date"));
            now.add(id);
            if (seen != null && !seen.contains(id)) { fresh++; if (firstTitle == null) firstTitle = o.optString("title", ""); }
        }
        if (seen != null && fresh > 0 && on(ctx, "shkolla")) {
            String text = (fresh == 1 ? "Postim i ri" : fresh + " postime të reja") + (firstTitle == null || firstTitle.isEmpty() ? "" : " · " + firstTitle);
            notifyRoute(ctx, NOTIF_ID + 4, "Shkolla e Muzikës Bizantine", text, "/kreu/lajmet", null);
        }
        if (seen != null) now.addAll(seen);
        sp.edit().putStringSet("sh_seen", now).apply();
    }

    /** Gazeta: kur numri i sotëm del te faqja (data/gazeta/index.json), njoftim një herë në ditë. */
    static void checkGazeta(Context ctx) throws Exception {
        Calendar c = Calendar.getInstance();
        checkWeekly(ctx, c);
        if (c.get(Calendar.HOUR_OF_DAY) < 20) return;                     // numri i ditës del në orën 20:00
        String day = String.format(java.util.Locale.ROOT, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (day.equals(sp.getString("gz_notified", "")) || !on(ctx, "gazeta")) return;
        sp.edit().putString("gz_notified", day).apply();
        String[] mu = { "janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor" };
        notifyRoute(ctx, NOTIF_ID + 2, "🗞 Gazeta e ditës gati", "«Fjala e Shenjtë» · " + c.get(Calendar.DAY_OF_MONTH) + " " + mu[c.get(Calendar.MONTH)]
            + " · lajmet e sotme nga Kisha e Shqipërisë dhe bota orthodhokse", "/gazeta", null);
    }

    // të dielën pas orës 20: gazetat javore të Mitropolive dhe e Fanarit
    static void checkWeekly(Context ctx, Calendar c) {
        if (c.get(Calendar.DAY_OF_WEEK) != Calendar.SUNDAY || c.get(Calendar.HOUR_OF_DAY) < 20) return;
        String day = String.format(java.util.Locale.ROOT, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (day.equals(sp.getString("mt_notified", "")) || !on(ctx, "javore")) return;
        sp.edit().putString("mt_notified", day).apply();
        notifyRoute(ctx, NOTIF_ID + 3, "⛪ Gazetat e javës dolën", "Mitropolitë, Fanari dhe Vatikani · lajmet e kësaj jave", "/gazetat", null);
    }

    static boolean saveWidgetIcon(Context ctx, String url) {
        try {
            byte[] b = get(url, 6_000_000);
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(b, 0, b.length, o);
            int s = 1;
            while (Math.max(o.outWidth, o.outHeight) / (s * 2) >= 560) s *= 2;
            o = new BitmapFactory.Options(); o.inSampleSize = s;
            Bitmap bm = BitmapFactory.decodeByteArray(b, 0, b.length, o);
            if (bm == null) return false;
            // widget-et kanë kufi memorieje: maksimumi ~560 px
            float sc = Math.min(1f, 560f / Math.max(bm.getWidth(), bm.getHeight()));
            if (sc < 1f) { Bitmap r = Bitmap.createScaledBitmap(bm, Math.round(bm.getWidth() * sc), Math.round(bm.getHeight() * sc), true); bm.recycle(); bm = r; }
            File f = new File(ctx.getFilesDir(), "widget_icon.jpg");
            try (FileOutputStream out = new FileOutputStream(f)) { bm.compress(Bitmap.CompressFormat.JPEG, 88, out); }
            bm.recycle();
            return true;
        } catch (Exception e) { return false; }
    }

    static final String CH_MUZ = "muzika_bizantine", CH_GZ = "gazetat", CH_UPD = "perditesimet";
    static void ensureChannels(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        NotificationChannel a = new NotificationChannel(CHANNEL, "Ikona e ditës", NotificationManager.IMPORTANCE_DEFAULT);
        a.setDescription("Kur ngarkohen ikonat e ditës");
        NotificationChannel m = new NotificationChannel(CH_MUZ, "Kori dhe Shkolla e Muzikës Bizantine", NotificationManager.IMPORTANCE_DEFAULT);
        m.setDescription("Pjesë të reja nga Kori bizantin, postime dhe gazeta e Shkollës");
        NotificationChannel g = new NotificationChannel(CH_GZ, "Gazetat", NotificationManager.IMPORTANCE_DEFAULT);
        g.setDescription("Gazeta e ditës (20:00) dhe gazetat e javës (e diel)");
        NotificationChannel u = new NotificationChannel(CH_UPD, "Përditësimet e aplikacionit", NotificationManager.IMPORTANCE_HIGH);
        u.setDescription("Kur del një version i ri i «Fjala e Shenjtë»");
        nm.createNotificationChannel(a); nm.createNotificationChannel(m); nm.createNotificationChannel(g); nm.createNotificationChannel(u);
    }

    static void notify(Context ctx, String title, String text) {
        File f = new File(ctx.getFilesDir(), "widget_icon.jpg");
        notifyRoute(ctx, NOTIF_ID, title, text, "/ikona", f.exists() ? f : null);
    }

    static void notifyRoute(Context ctx, int nid, String title, String text, String route, File pic) {
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        String chId = nid == NOTIF_ID ? CHANNEL : nid == NOTIF_ID + 6 ? CH_UPD : (nid == NOTIF_ID + 1 || nid == NOTIF_ID + 4 || nid == NOTIF_ID + 5) ? CH_MUZ : CH_GZ;
        ensureChannels(ctx);
        Intent open = new Intent(ctx, MainActivity.class).setAction("al.fjalaeshenjte.app.OPEN_" + nid).putExtra("route", route)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, chId) : new Notification.Builder(ctx);
        b.setSmallIcon(ctx.getApplicationInfo().icon).setContentTitle(title).setContentText(text)
            .setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(ctx, nid, open, fl)).setColor(0xFF7A1616).setShowWhen(true);
        if (pic != null) {
            Bitmap bm = BitmapFactory.decodeFile(pic.getPath());
            if (bm != null) { b.setLargeIcon(bm); b.setStyle(new Notification.BigPictureStyle().bigPicture(bm).setSummaryText(text)); }
        }
        try { nm.notify(nid, b.build()); } catch (SecurityException ignored) { }
    }
}
