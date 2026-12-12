package al.fjalaeshenjte.app;

import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Widget: Vargu i ditës. */
public class WidgetVerse extends WidgetBase {
    String layout() { return "widget_verse"; }
    void fill(Context ctx, RemoteViews v, JSONObject d) {
        if (d.has("verse")) {
            v.setTextViewText(id(ctx, "w_text"), "“" + d.optString("verse") + "”");
            v.setTextViewText(id(ctx, "w_ref"), d.optString("ref"));
        }
        v.setOnClickPendingIntent(id(ctx, "w_root"), open(ctx, d.optString("link", "/lexo"), 801));
    }
}
