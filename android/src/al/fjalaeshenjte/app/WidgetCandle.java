package al.fjalaeshenjte.app;

import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget: qirinjtë e ndezur dhe sa kohë u ka mbetur (llogaritet çdo herë nga koha e ndezjes). */
public class WidgetCandle extends WidgetBase {
    static final long DAY = 24L * 3600 * 1000;
    String layout() { return "widget_candle"; }
    void fill(Context ctx, RemoteViews v, JSONObject d) {
        StringBuilder sb = new StringBuilder();
        int n = 0;
        try {
            JSONArray a = new JSONArray(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("candles", "[]"));
            long now = System.currentTimeMillis();
            for (int k = 0; k < a.length(); k++) {
                JSONObject c = a.getJSONObject(k);
                long left = c.getLong("at") + DAY - now;
                if (left <= 0) continue;
                n++;
                if (n > 4) continue;
                long h = left / 3600000, m = (left % 3600000) / 60000;
                String who = c.optString("for", "");
                if (who.isEmpty()) who = "fjetur".equals(c.optString("kind")) ? "Për të fjeturit" : "Për të gjithë";
                if (sb.length() > 0) sb.append('\n');
                sb.append("fjetur".equals(c.optString("kind")) ? "✝ " : "• ").append(who).append(" · ").append(h > 0 ? h + " orë" : m + " min");
            }
        } catch (Exception ignored) { }
        v.setTextViewText(id(ctx, "w_title"), n == 0 ? "QIRINJTË" : n == 1 ? "1 QIRI I NDEZUR" : n + " QIRINJ TË NDEZUR");
        v.setTextViewText(id(ctx, "w_list"), n == 0 ? "Prek për të ndezur një qiri" : sb.toString());
        v.setOnClickPendingIntent(id(ctx, "w_root"), open(ctx, "/lutja", 803));
    }
}
