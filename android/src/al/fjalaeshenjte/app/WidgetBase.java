package al.fjalaeshenjte.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/** Bazë për widget-et e ekranit kryesor. Të dhënat i dërgon aplikacioni (14 ditë përpara), kështu ndryshojnë çdo ditë edhe pa e hapur. */
public abstract class WidgetBase extends AppWidgetProvider {
    static final String PREFS = "fs_widget";

    abstract String layout();
    abstract void fill(Context ctx, RemoteViews v, JSONObject day);

    static int id(Context ctx, String name) { return ctx.getResources().getIdentifier(name, "id", ctx.getPackageName()); }

    static PendingIntent open(Context ctx, String route, int code) {
        Intent i = new Intent(ctx, MainActivity.class).setAction("al.fjalaeshenjte.app.ROUTE_" + code);
        i.putExtra("route", route);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getActivity(ctx, code, i, fl);
    }

    /** Dita e sotme nga lista; nëse mungon, e fundit që kemi. */
    static JSONObject today(Context ctx) {
        try {
            JSONArray a = new JSONArray(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("days", "[]"));
            Calendar c = Calendar.getInstance();
            String key = c.get(Calendar.YEAR) + "-" + (c.get(Calendar.MONTH) + 1) + "-" + c.get(Calendar.DAY_OF_MONTH);
            JSONObject last = null;
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.getJSONObject(k);
                if (key.equals(o.optString("d"))) return o;
                last = o;
            }
            // të dhënat e vjetra (aplikacioni s'është hapur prej kohësh): data e sotme e saktë, jo dita e fundit e ruajtur
            JSONObject o = new JSONObject();
            String[] dt = { "E DIEL", "E HËNË", "E MARTË", "E MËRKURË", "E ENJTE", "E PREMTE", "E SHTUNË" };
            String[] mu = { "JANAR", "SHKURT", "MARS", "PRILL", "MAJ", "QERSHOR", "KORRIK", "GUSHT", "SHTATOR", "TETOR", "NËNTOR", "DHJETOR" };
            o.put("d", key).put("date", dt[c.get(Calendar.DAY_OF_WEEK) - 1] + " · " + c.get(Calendar.DAY_OF_MONTH) + " " + mu[c.get(Calendar.MONTH)]);
            if (last != null && last.has("verse")) { o.put("verse", last.optString("verse")).put("ref", last.optString("ref")).put("link", last.optString("link")); }
            o.put("feast", "Hap aplikacionin për të kremten e sotme");
            return o;
        } catch (Exception e) { return new JSONObject(); }
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        int lay = ctx.getResources().getIdentifier(layout(), "layout", ctx.getPackageName());
        JSONObject day = today(ctx);
        for (int wid : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), lay);
            try { fill(ctx, v, day); } catch (Exception ignored) { }
            mgr.updateAppWidget(wid, v);
        }
    }

    /** Thirret nga aplikacioni pasi dërgon të dhëna të reja. */
    static void refreshAll(Context ctx, String json) {
        if (json != null) ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("days", json).apply();
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        Class<?>[] all = { WidgetVerse.class, WidgetDay.class, WidgetQuick.class, WidgetCandle.class, WidgetIcon.class };
        for (Class<?> cl : all) {
            int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, cl));
            if (ids.length == 0) continue;
            Intent i = new Intent(ctx, cl).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
            ctx.sendBroadcast(i);
        }
    }
}
