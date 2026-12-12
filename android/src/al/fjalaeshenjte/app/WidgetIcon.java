package al.fjalaeshenjte.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.view.View;
import android.widget.RemoteViews;

import java.io.File;
import java.util.Calendar;

/** Widget: Ikona e ditës — ikona e sotme e Sinaksarit (merret nga IconCheck, çdo orë). */
public class WidgetIcon extends AppWidgetProvider {
    static final String[] MUAJ = { "JANAR", "SHKURT", "MARS", "PRILL", "MAJ", "QERSHOR", "KORRIK", "GUSHT", "SHTATOR", "TETOR", "NËNTOR", "DHJETOR" };

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, views(ctx));
        SharedPreferences sp = ctx.getSharedPreferences(IconCheck.PREFS, Context.MODE_PRIVATE);
        if (!IconCheck.today().equals(sp.getString("w_day", ""))) IconCheck.now(ctx);   // dita ndryshoi → merr ikonën e re
    }

    @Override
    public void onEnabled(Context ctx) { IconCheck.schedule(ctx); IconCheck.now(ctx); }

    static RemoteViews views(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), ctx.getResources().getIdentifier("widget_icon", "layout", ctx.getPackageName()));
        Calendar c = Calendar.getInstance();
        v.setTextViewText(WidgetBase.id(ctx, "w_date"), "IKONA E DITËS · " + c.get(Calendar.DAY_OF_MONTH) + " " + MUAJ[c.get(Calendar.MONTH)]);
        SharedPreferences sp = ctx.getSharedPreferences(IconCheck.PREFS, Context.MODE_PRIVATE);
        File f = new File(ctx.getFilesDir(), "widget_icon.jpg");
        boolean fresh = IconCheck.today().equals(sp.getString("w_day", "")) && f.exists();
        Bitmap bm = fresh ? BitmapFactory.decodeFile(f.getPath()) : null;
        if (bm != null) {
            v.setImageViewBitmap(WidgetBase.id(ctx, "w_img"), bm);
            v.setViewVisibility(WidgetBase.id(ctx, "w_img"), View.VISIBLE);
            v.setTextViewText(WidgetBase.id(ctx, "w_name"), sp.getString("w_name", ""));
        } else {
            v.setViewVisibility(WidgetBase.id(ctx, "w_img"), View.GONE);
            v.setTextViewText(WidgetBase.id(ctx, "w_name"), "Ikonat e sotme vijnë së shpejti ☦");
        }
        v.setOnClickPendingIntent(WidgetBase.id(ctx, "w_root"), WidgetBase.open(ctx, "/ikona", 806));
        return v;
    }

    static void refresh(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, WidgetIcon.class));
        if (ids.length == 0) return;
        RemoteViews v = views(ctx);
        for (int id : ids) mgr.updateAppWidget(id, v);
    }
}
