package al.fjalaeshenjte.app;

import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Widget: shkurtesa — Fjala për ty, Ndiz qiri, Lexo, Kisha. */
public class WidgetQuick extends WidgetBase {
    String layout() { return "widget_quick"; }
    void fill(Context ctx, RemoteViews v, JSONObject d) {
        v.setOnClickPendingIntent(id(ctx, "w_q1"), open(ctx, "/fjala", 811));
        v.setOnClickPendingIntent(id(ctx, "w_q2"), open(ctx, "/lutja", 812));
        v.setOnClickPendingIntent(id(ctx, "w_q3"), open(ctx, "/lexo", 813));
        v.setOnClickPendingIntent(id(ctx, "w_q4"), open(ctx, "/kisha", 814));
    }
}
