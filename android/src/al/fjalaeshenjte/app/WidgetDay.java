package al.fjalaeshenjte.app;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Widget: Sot në Kishë — e kremtja, Liturgjia, kreshma dhe ditët e emrit. */
public class WidgetDay extends WidgetBase {
    String layout() { return "widget_day"; }
    void fill(Context ctx, RemoteViews v, JSONObject d) {
        v.setTextViewText(id(ctx, "w_date"), d.optString("date", "SOT NË KISHË"));
        v.setTextViewText(id(ctx, "w_feast"), d.optString("feast", "Hap aplikacionin"));
        v.setViewVisibility(id(ctx, "w_cross"), d.optBoolean("lit") ? View.VISIBLE : View.GONE);
        v.setTextColor(id(ctx, "w_cross"), d.optBoolean("great") ? 0xFFE5534B : 0xFFF1CC72);
        String fast = d.optString("fast");
        v.setTextViewText(id(ctx, "w_fast"), fast);
        v.setViewVisibility(id(ctx, "w_fast"), fast.isEmpty() ? View.GONE : View.VISIBLE);
        String names = d.optString("names");
        v.setTextViewText(id(ctx, "w_names"), names.isEmpty() ? "" : "🎉 " + names);
        v.setViewVisibility(id(ctx, "w_names"), names.isEmpty() ? View.GONE : View.VISIBLE);
        v.setOnClickPendingIntent(id(ctx, "w_root"), open(ctx, "/tipikoja/sot", 802));
    }
}
