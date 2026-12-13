package al.fjalaeshenjte.app;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/** Fjala e Shenjtë: aplikacioni web brenda një WebView, me shpërndarje native. */
public class MainActivity extends Activity {

    static final String HOST = "appassets.androidplatform.net";
    static final String START = "https://" + HOST + "/index.html";
    static final int PICK_IMAGE = 41;

    private WebView web;
    private WebView printWeb;   // WebView jashtë ekranit për Shërbesat A4 (mbahet gjallë gjersa ruhet PDF-ja)
    private View fsView; private WebChromeClient.CustomViewCallback fsCb; private int fsUi;
    private ValueCallback<Uri[]> fileCallback;

    /**
     * Rruga e faqes që hap një njoftim / widget (p.sh. "/sinaksari/12/6", "/kinema/t/x%20y", "/mujoret/ab-12").
     * Lejohen vetëm shkronjat e një adrese të brendshme (#/…); çdo gjë tjetër → null (hapet Kreu).
     */
    static String safeRoute(String r) {
        if (r == null) return null;
        r = r.trim();
        if (r.startsWith("#")) r = r.substring(1);
        if (r.isEmpty() || r.length() > 400 || !r.matches("/[A-Za-z0-9/_.~%?=&:+,\\-]*")) return null;
        return r;
    }

    /** Rruga që mbart intent-i (njoftim, widget, emrat e ditës). */
    static String routeOf(Intent in) {
        if (in == null) return null;
        String r = safeRoute(in.getStringExtra("route"));
        if (r == null && "al.fjalaeshenjte.app.OPEN_NAMES".equals(in.getAction())) r = "/emri";
        return r;
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        clearOldWebCache();
        otaActivate();
        WebView.setWebContentsDebuggingEnabled(true);   // që gabimet të shihen nga kompjuteri me kabllo USB
        // Modaliteti i errët / i ndritshëm sipas telefonit
        boolean night = (getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK)
                == android.content.res.Configuration.UI_MODE_NIGHT_YES;
        applyBars(night);

        web = new WebView(this);
        web.setBackgroundColor(night ? Color.parseColor("#362D25") : Color.parseColor("#F6EFE2"));
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);   // muzika bizantine 24/7
        // procesi i faqes mbahet me përparësi të lartë: lojtësi i reels/videove nis pa pritur
        if (android.os.Build.VERSION.SDK_INT >= 26) { try { web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true); } catch (Exception ignored) { } }
        // faqja vizatohet edhe jashtë ekranit (pllakat gati para se të shfaqen): hapje/mbyllje e lëvizje pa ngecje
        if (android.os.Build.VERSION.SDK_INT >= 23) { try { s.setOffscreenPreRaster(true); } catch (Exception ignored) { } }
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " FjalaEShenjteApp/1.0");

        web.setHapticFeedbackEnabled(false);          // asnjë dridhje nga WebView gjatë lëvizjes / shtypjes së gjatë
        web.addJavascriptInterface(new Bridge(), "FSAndroid");
        IconCheck.schedule(this);                       // ikonat e ditës + YouTube, çdo orë
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new WebChromeClient() {
            /** Ekrani i plotë i lojtësit të videove brenda faqes (YouTube, live i Radio Ngjallja). */
            @Override
            public void onShowCustomView(View view, CustomViewCallback cb) {
                if (fsView != null) exitFs();   // pamja e mbetur nga një video e mëparshme nuk e bllokon më ekranin e plotë
                fsView = view; fsCb = cb; fsUi = getWindow().getDecorView().getSystemUiVisibility();
                view.setBackgroundColor(Color.BLACK);
                ((android.view.ViewGroup) getWindow().getDecorView()).addView(view, new android.widget.FrameLayout.LayoutParams(-1, -1));
                view.bringToFront();
                if (Build.VERSION.SDK_INT >= 28) {
                    android.view.WindowManager.LayoutParams a = getWindow().getAttributes();
                    a.layoutInDisplayCutoutMode = android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                    getWindow().setAttributes(a);
                }
                // sipas formatit të videos (e jep faqja); përndryshe horizontale
                setRequestedOrientation("portrait".equals(fsOri) ? android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
                        : android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
                immersive();
            }
            @Override
            public void onHideCustomView() { exitFs(); }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                // Fjala e Shenjtë: Word/tekst shkon te dokumentet, jo te galeria.
                java.util.Set<String> fsWordAccept = new java.util.HashSet<>();
                String[] fsWebAccept = params == null ? null : params.getAcceptTypes();
                if (fsWebAccept != null) {
                    for (String item : fsWebAccept) {
                        if (item == null) continue;
                        for (String token : item.split(",")) {
                            fsWordAccept.add(token.trim().toLowerCase(java.util.Locale.ROOT));
                        }
                    }
                }
                String fsDocx = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
                boolean fsNeedsDocuments = fsWordAccept.contains(".docx") || fsWordAccept.contains(fsDocx)
                        || fsWordAccept.contains(".txt") || fsWordAccept.contains("text/plain")
                        || fsWordAccept.contains(".md") || fsWordAccept.contains("text/markdown")
                        || fsWordAccept.contains("text/x-markdown")
                        || fsWordAccept.contains(".pdf") || fsWordAccept.contains("application/pdf");
                if (fsNeedsDocuments) {
                    // Dokumentet (Word, PDF, tekst) hapen te «My Files» (Skedarët e mi), jo te Google Photos / Drive.
                    Intent fsFiles = new Intent(Intent.ACTION_GET_CONTENT);
                    fsFiles.addCategory(Intent.CATEGORY_OPENABLE);
                    fsFiles.setType("*/*");
                    fsFiles.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{ fsDocx, "application/msword", "application/pdf", "text/plain", "text/markdown", "application/octet-stream" });
                    fsFiles.putExtra(Intent.EXTRA_LOCAL_ONLY, true);
                    if (fsHas("com.sec.android.app.myfiles")) {
                        fsFiles.setPackage("com.sec.android.app.myfiles");
                        try { MainActivity.this.startActivityForResult(fsFiles, PICK_IMAGE); return true; }
                        catch (android.content.ActivityNotFoundException | SecurityException noMyFiles) { /* zgjedhësi i sistemit më poshtë */ }
                    }
                    Intent fsPicker = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    fsPicker.addCategory(Intent.CATEGORY_OPENABLE);
                    fsPicker.setType("*/*");
                    fsPicker.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                            fsDocx, "application/msword", "application/pdf", "text/plain", "text/markdown", "text/x-markdown",
                            "application/octet-stream"
                    });
                    fsPicker.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try {
                        MainActivity.this.startActivityForResult(fsPicker, PICK_IMAGE);
                        return true;
                    } catch (android.content.ActivityNotFoundException ignored) {
                        // Pajisjet pa zgjedhës standard: përdor të njëjtin filtër, jo image/*.
                        fsPicker.setAction(Intent.ACTION_GET_CONTENT);
                        try {
                            MainActivity.this.startActivityForResult(
                                    Intent.createChooser(fsPicker, "Zgjidh dokumentin"), PICK_IMAGE);
                            return true;
                        } catch (android.content.ActivityNotFoundException | SecurityException fallbackError) {
                            MainActivity.this.fileCallback = null;
                            return false;
                        }
                    } catch (SecurityException blocked) {
                        MainActivity.this.fileCallback = null;
                        return false;
                    }
                }

                // Kopja rezervë (.json) ruan zgjedhësin ekzistues.
                String[] at = params != null ? params.getAcceptTypes() : null;
                boolean json = false;
                if (at != null) for (String t : at) if (t != null && t.contains("json")) json = true;

                if (!json) {
                    // Fotot: Galeria (Samsung Gallery) e para, «My Files» si zgjedhje e dytë; kurrë Google Photos si parazgjedhje.
                    boolean fsMulti = params != null && params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE;
                    Intent fsGal = new Intent(Intent.ACTION_PICK, android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI);
                    fsGal.setType("image/*");
                    if (fsMulti) fsGal.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    if (fsHas("com.sec.android.gallery3d")) fsGal.setPackage("com.sec.android.gallery3d");
                    java.util.List<Intent> fsMore = new java.util.ArrayList<>();
                    if (fsHas("com.sec.android.app.myfiles")) {
                        Intent fsMf = new Intent(Intent.ACTION_GET_CONTENT);
                        fsMf.addCategory(Intent.CATEGORY_OPENABLE);
                        fsMf.setType("image/*");
                        if (fsMulti) fsMf.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                        fsMf.setPackage("com.sec.android.app.myfiles");
                        fsMore.add(fsMf);
                    }
                    try {
                        Intent fsCh = Intent.createChooser(fsGal, "Zgjidh fotot");
                        if (!fsMore.isEmpty()) fsCh.putExtra(Intent.EXTRA_INITIAL_INTENTS, fsMore.toArray(new Intent[0]));
                        startActivityForResult(fsMore.isEmpty() && fsGal.getPackage() != null ? fsGal : fsCh, PICK_IMAGE);
                        return true;
                    } catch (android.content.ActivityNotFoundException | SecurityException noGallery) { /* më poshtë: skedarët lokalë */ }
                    Intent fsPhoto = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    fsPhoto.addCategory(Intent.CATEGORY_OPENABLE);
                    fsPhoto.setType("image/*");
                    fsPhoto.putExtra(Intent.EXTRA_LOCAL_ONLY, true);
                    fsPhoto.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try {
                        startActivityForResult(fsPhoto, PICK_IMAGE);
                        return true;
                    } catch (android.content.ActivityNotFoundException | SecurityException unavailable) {
                        fileCallback = null;
                        return false;
                    }
                }

                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Zgjidh foton"), PICK_IMAGE);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }

            /** Mikrofoni vetëm për faqen e aplikacionit (Frymëmarrja e lutjes) dhe vetëm me lejen e përdoruesit. */
            @Override
            public void onPermissionRequest(final android.webkit.PermissionRequest req) {
                runOnUiThread(() -> {
                    boolean audio = false;
                    for (String r : req.getResources()) if (android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) audio = true;
                    if (!audio || req.getOrigin() == null || !HOST.equals(req.getOrigin().getHost())) { req.deny(); return; }
                    if (checkSelfPermission("android.permission.RECORD_AUDIO") == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                        req.grant(new String[]{android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                    } else {
                        pendingMic = req;
                        requestPermissions(new String[]{"android.permission.RECORD_AUDIO"}, 42);
                    }
                });
            }
        });

        // nga njoftimi / widget-i: hapet pikërisht faqja e tij (por jo kur aplikacioni rihapet nga «Të fundit»)
        Intent in0 = getIntent();
        String route = in0 != null && (in0.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0 ? routeOf(in0) : null;
        String base = safeMode ? START + "?safe=1" : START;
        if (route != null) web.loadUrl(base + "#" + route);
        else web.loadUrl(base);   // pas mbylljes hapet gjithmonë te Kreu (nuk rikthehet faqja e fundit)
        otaWatchdog();
    }

    android.webkit.PermissionRequest pendingMic;

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (code == 42 && pendingMic != null) {
            if (res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) pendingMic.grant(new String[]{android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else pendingMic.deny();
            pendingMic = null;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        // vetëm faqja ku ishe: web.saveState() mund të kalonte 1 MB (TransactionTooLargeException) dhe e mbyllte aplikacionin
        if (lastUrl != null && lastUrl.startsWith(START)) out.putString("fs_url", lastUrl);
    }

    /** adresa e fundit (me #faqen), që aplikacioni të rihapet aty ku ishte */
    String lastUrl;

    private boolean fsHas(String pkg) {
        try { getPackageManager().getPackageInfo(pkg, 0); return true; } catch (Exception e) { return false; }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK_IMAGE && fileCallback != null) {
            Uri[] result = null;
            if (res == RESULT_OK && data != null) {
                // disa foto njëherësh (ikonat, galeria e lajmit) vijnë te ClipData
                android.content.ClipData cd = data.getClipData();
                if (cd != null && cd.getItemCount() > 0) {
                    result = new Uri[cd.getItemCount()];
                    for (int k = 0; k < cd.getItemCount(); k++) result[k] = cd.getItemAt(k).getUri();
                } else if (data.getData() != null) result = new Uri[]{data.getData()};
            }
            fileCallback.onReceiveValue(result);
            fileCallback = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    private void exitFs() {
        if (fsView == null) return;
        try { android.view.ViewParent pr = fsView.getParent(); if (pr instanceof android.view.ViewGroup) ((android.view.ViewGroup) pr).removeView(fsView); } catch (Exception ignored) { }
        fsView = null;
        try { if (fsCb != null) fsCb.onCustomViewHidden(); } catch (Exception ignored) { }
        fsCb = null;
        fsOri = "";
        setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        if (Build.VERSION.SDK_INT >= 28) {
            android.view.WindowManager.LayoutParams a = getWindow().getAttributes();
            a.layoutInDisplayCutoutMode = android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT;
            getWindow().setAttributes(a);
        }
        getWindow().getDecorView().setSystemUiVisibility(fsUi);
    }

    /** Ekran i plotë i vërtetë: pa shirit sipër dhe poshtë; rikthehet edhe pas një njoftimi a dritareje. */
    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    /* Kreu · Reels/Video: ekran i plotë i qëndrueshëm (shiritat e sistemit fshihen; rrëshqitja nga skaji i nxjerr për pak).
       kreuUi = flamujt normalë para ndezjes; ngjyra e shiritave (LIGHT_*) merret gjithmonë nga gjendja aktuale. */
    private boolean kreuImm = false; private int kreuUi = 0;
    private static final int UI_IMM = View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE;
    private static final int UI_LIGHT = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
    private void kreuApply() {
        View d = getWindow().getDecorView();
        d.setSystemUiVisibility(UI_IMM | (d.getSystemUiVisibility() & UI_LIGHT));
    }
    private void kreuImmersive(boolean on) {
        View d = getWindow().getDecorView();
        if (on) {
            if (!kreuImm) kreuUi = (fsView != null ? fsUi : d.getSystemUiVisibility()) & ~UI_IMM;
            kreuImm = true;
            if (fsView == null) kreuApply(); else fsUi = UI_IMM | (fsUi & UI_LIGHT);   // ekrani i plotë i videos e rikthen këtë kur mbyllet
            return;
        }
        if (!kreuImm) return;
        kreuImm = false;
        if (fsView != null) fsUi = (kreuUi & ~UI_LIGHT) | (fsUi & UI_LIGHT);
        else d.setSystemUiVisibility((kreuUi & ~UI_LIGHT) | (d.getSystemUiVisibility() & UI_LIGHT));
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && fsView != null) immersive();
        else if (hasFocus && kreuImm) kreuApply();
    }

    @Override
    public void onBackPressed() {
        // i njëjti veprim për butonin «Mbrapa» dhe për gjestin e anës (sipas mënyrës së navigimit të telefonit)
        if (fsView != null) { exitFs(); return; }
        final WebView w = web;
        if (w == null) { super.onBackPressed(); return; }
        w.evaluateJavascript("(window.FSBack&&window.FSBack())||''", v -> {
            if (isFinishing()) return;
            if (v != null && v.contains("ok")) return;
            if (v != null && v.contains("exit")) { super.onBackPressed(); return; }
            if (w == web && w.canGoBack()) w.goBack(); else super.onBackPressed();
        });
    }

    @Override
    protected void onDestroy() {
        if (fsView != null) { try { exitFs(); } catch (Exception ignored) { } fsView = null; fsCb = null; }
        if (web != null) {
            try { android.view.ViewParent pr = web.getParent(); if (pr instanceof android.view.ViewGroup) ((android.view.ViewGroup) pr).removeView(web); web.stopLoading(); web.destroy(); } catch (Exception ignored) { }
            web = null;
        }
        super.onDestroy();
    }

    /* ---------- Përditësimet automatike ----------
       Nëse assets/www/update-url.txt ka një adresë (p.sh. https://.../fjala/), aplikacioni merr prej andej
       versionin më të ri të faqeve, teksteve dhe imazheve, i ruan në telefon dhe i përdor edhe pa internet. */
    private String remote;
    private final java.util.Set<String> refreshed = java.util.Collections.synchronizedSet(new java.util.HashSet<>());

    private String remoteBase() {
        if (remote == null) {
            remote = "";
            try (InputStream in = getAssets().open("www/update-url.txt")) {
                byte[] b = new byte[512];
                int n = in.read(b);
                if (n > 0) remote = new String(b, 0, n, "UTF-8").trim();
                if (!remote.isEmpty() && !remote.endsWith("/")) remote += "/";
            } catch (Exception ignored) { }
        }
        return remote;
    }

    private boolean online() {
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            android.net.NetworkInfo ni = cm.getActiveNetworkInfo();
            return ni != null && ni.isConnected();
        } catch (Exception e) { return false; }
    }

    /** Në çdo version të ri të APK-së fshihen kopjet e vjetra të faqes të shkarkuara nga interneti. */
    private void clearOldWebCache() {
        try {
            int vc = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
            android.content.SharedPreferences sp = getSharedPreferences("fs_app", MODE_PRIVATE);
            if (sp.getInt("wwwVersion", -1) != vc) {
                deleteTree(new File(getFilesDir(), "www"));
                sp.edit().putInt("wwwVersion", vc).apply();
            }
        } catch (Exception ignored) { }
    }

    private static void deleteTree(File f) {
        if (f == null || !f.exists()) return;
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) deleteTree(k);
        f.delete();
    }

    private boolean inAssets(String path) {
        try (InputStream in = getAssets().open("www" + path)) { return true; } catch (Exception e) { return false; }
    }

    /** Kthen skedarin e përditësuar (nga interneti ose nga ruajtja), ose null. */
    private File updated(String path) {
        String base = remoteBase();
        if (base.isEmpty() || path.contains("..")) return null;
        // Kodi dhe të dhënat vijnë GJITHMONË nga APK-ja (kopjet e vjetra nga interneti prishnin fotot).
        // Nga interneti merren vetëm skedarë që nuk janë fare në APK.
        boolean code = path.endsWith(".html") || path.endsWith(".js") || path.endsWith(".css") || path.endsWith(".json") || path.endsWith(".svg") || path.endsWith(".webmanifest");
        if (code || inAssets(path)) return null;
        File cached = new File(getFilesDir(), "www" + path);
        boolean need = !cached.exists();
        if (need && online()) {
            refreshed.add(path);
            java.net.HttpURLConnection c = null;
            try {
                c = (java.net.HttpURLConnection) new java.net.URL(base + path.substring(1)).openConnection();
                c.setConnectTimeout(3500);
                c.setReadTimeout(8000);
                c.setUseCaches(false);
                String ct = c.getContentType() == null ? "" : c.getContentType().toLowerCase();
                boolean wrongType = !path.endsWith(".html") && ct.startsWith("text/html");
                if (c.getResponseCode() == 200 && !wrongType) {
                    cached.getParentFile().mkdirs();
                    File tmp = new File(cached.getPath() + ".tmp");
                    try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(tmp)) {
                        byte[] buf = new byte[16384];
                        int n;
                        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                    }
                    if (!tmp.renameTo(cached)) { cached.delete(); tmp.renameTo(cached); }
                }
            } catch (Exception ignored) {
            } finally {
                if (c != null) c.disconnect();
            }
        }
        return cached.exists() ? cached : null;
    }

    /* ---------- OTA: kodi dhe dizajni i përditësuar nga GitHub (js/css/index.html/img), pa APK të re ----------
       JS-ja (app.js) shkarkon skedarët e ndryshuar vetëm nga adresa e GitHub Pages dhe i dorëzon këtu me otaPut/otaCommit.
       Java nuk shkarkon asgjë vetë. Skedarët shërbehen nga files/ota/<versioni>/ ; çfarë mungon merret nga assets (APK).
       Aktivizimi bëhet në nisjen e radhës; nëse faqja nuk njofton «gati» për 10 s ose ka gabim JS para gatishmërisë,
       kthehet automatikisht te versioni i mëparshëm / APK-ja dhe versioni i keq nuk provohet më. */
    static String otaTrying = null;   // versioni që po provohet në këtë proces (rikrijimi i aktivitetit nuk e numëron si dështim)

    private android.content.SharedPreferences otaPrefs() { return getSharedPreferences("fs_ota", MODE_PRIVATE); }
    private static boolean otaVerOk(String v) { return v != null && v.matches("[A-Za-z0-9._-]{1,40}"); }
    private static boolean otaPathOk(String p) {
        return p != null && p.length() < 120 && !p.contains("..") &&
            p.matches("(index\\.html|sw\\.js|manifest\\.webmanifest|(js|css)/[A-Za-z0-9._-]+\\.(js|css)|img/[A-Za-z0-9._-]+\\.(svg|png|webp|jpg))");
    }
    private File otaRoot() { return new File(getFilesDir(), "ota"); }

    private void otaActivate() {
        try {
            android.content.SharedPreferences sp = otaPrefs();
            // APK e re (versionCode tjetër): kodi i shkarkuar më parë nuk vlen më, nis me kodin e APK-së
            int vc = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
            if (sp.getInt("apkvc", -1) != vc) {
                sp.edit().putString("cur", "").putString("prev", "").putString("pending", "").putString("trial", "").putInt("apkvc", vc).apply();
                otaTrying = null;
                deleteTree(otaRoot());
                return;
            }
            String cur = sp.getString("cur", ""), prev = sp.getString("prev", ""), trial = sp.getString("trial", ""), pend = sp.getString("pending", "");
            if (!trial.isEmpty() && !trial.equals(otaTrying)) { otaRollbackPrefs(sp, trial); return; }   // nisja e kaluar nuk u konfirmua
            if (!trial.isEmpty()) return;                                                                // rikrijim në të njëjtin proces
            if (pend.isEmpty()) return;
            if (pend.equals("-")) {                                                                       // kthim te kopja e APK-së
                sp.edit().putString("prev", cur).putString("cur", "").putString("pending", "").apply();
                return;
            }
            if (!otaVerOk(pend) || !new File(otaRoot(), pend).isDirectory() || sp.getString("bad", "").contains("," + pend + ",")) {
                sp.edit().putString("pending", "").apply();
                return;
            }
            sp.edit().putString("prev", cur).putString("cur", pend).putString("pending", "").putString("trial", pend).apply();
            otaTrying = pend;
        } catch (Exception ignored) { }
    }

    private void otaRollbackPrefs(android.content.SharedPreferences sp, String bad) {
        String prev = sp.getString("prev", "");
        String badList = sp.getString("bad", ",");
        if (!badList.contains("," + bad + ",")) badList = badList + bad + ",";
        sp.edit().putString("cur", prev).putString("trial", "").putString("bad", badList).apply();
        if (otaVerOk(bad)) deleteTree(new File(otaRoot(), bad));
        otaTrying = null;
    }

    private void otaWatchdog() {
        try {
            if (otaPrefs().getString("trial", "").isEmpty()) return;
            new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> {
                try {
                    android.content.SharedPreferences sp = otaPrefs();
                    String trial = sp.getString("trial", "");
                    if (trial.isEmpty() || web == null) return;
                    otaRollbackPrefs(sp, trial);
                    web.loadUrl(START);
                } catch (Exception ignored) { }
            }, 10000);
        } catch (Exception ignored) { }
    }

    private File otaFile(String path) {
        try {
            String cur = otaPrefs().getString("cur", "");
            if (cur.isEmpty() || !otaVerOk(cur) || !otaPathOk(path.substring(1))) return null;
            File dir = new File(otaRoot(), cur);
            File f = new File(dir, path.substring(1));
            if (!f.isFile() || f.length() == 0) return null;
            if (!f.getCanonicalPath().startsWith(dir.getCanonicalPath() + File.separator)) return null;
            return f;
        } catch (Exception e) { return null; }
    }

    /* ---------- Shërben skedarët e aplikacionit nga assets/www si https:// ---------- */
    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String path = u.getPath();
            if (path == null || path.equals("/")) path = "/index.html";
            if (path.startsWith("/oa-pdf/")) return pdfProxy(u.getEncodedPath().substring(8));
            if (path.startsWith("/noli-pdf/")) return noliProxy(u.getEncodedPath().substring(10));
            try {
                File up = otaFile(path);
                if (up == null) up = updated(path);
                InputStream in = up != null ? new java.io.FileInputStream(up) : getAssets().open("www" + path, AssetManager.ACCESS_STREAMING);
                WebResourceResponse r = new WebResourceResponse(mime(path), mime(path).startsWith("text") || path.endsWith(".js") || path.endsWith(".json") ? "utf-8" : null, in);
                Map<String, String> h = new HashMap<>();
                h.put("Cache-Control", "no-cache");
                h.put("Access-Control-Allow-Origin", "*");
                r.setResponseHeaders(h);
                return r;
            } catch (Exception e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null);
            }
        }

        @Override
        public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
            if (url != null && url.startsWith(START)) lastUrl = url;
        }

        @Override
        public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail detail) {
            if (view != web) return true;
            long now = System.currentTimeMillis();
            if (now - crashAt > 120000) crashes = 0;
            crashAt = now; crashes++;
            if (crashes >= 2) safeMode = true;          // faqja ra sërish: hapet pa efektet e rënda
            if (fsView != null) { try { exitFs(); } catch (Exception ignored) { } }
            try {
                setContentView(new View(MainActivity.this));
                view.destroy();
            } catch (Exception ignored) { }
            web = null;
            if (crashes >= 4) { finish(); return true; }   // asnjë cikël i pafund rinisjesh
            recreate();
            return true;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (HOST.equals(u.getHost())) return false;
            if (!req.isForMainFrame()) return false;
            // lidhjet e jashtme (WhatsApp, kanali i YouTube...) hapen në aplikacionin përkatës
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, u));
            } catch (Exception e) {
                toast("Nuk u hap lidhja");
            }
            return true;
        }
    }

    /* ---------- Biblioteka e Nolit: skanimet e librave merren këtu (pa CORS) dhe ruhen në cache ---------- */
    private WebResourceResponse noliProxy(String rel) {
        if (!rel.matches("[A-Za-z0-9._%-]+\\.pdf")) return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null);
        File old = new File(getCacheDir(), "noli-pdf");   // kopjet e vjetra me vulë fshihen një herë
        if (old.isDirectory()) { File[] l = old.listFiles(); if (l != null) for (File x : l) x.delete(); old.delete(); }
        // kopjet tona të pastruara (pa vulën e faqes pritëse), nga faqja live; cache e re që kopjet e vjetra të mos përdoren më
        return fetchPdf("noli-pdf2", rel, "https://nelo1231.github.io/fjala-e-shenjte-live/pdf/noli/" + rel);
    }

    /* ---------- Librat e Bibliotekës: PDF-ja e KOASh merret këtu (pa CORS) dhe ruhet në cache ---------- */
    private WebResourceResponse pdfProxy(String rel) {
        if (!rel.matches("[0-9]{4}/[0-9]{2}/[^/]+\\.pdf")) return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null);
        return fetchPdf("oa-pdf", rel, "https://orthodoxalbania.org/2026/wp-content/uploads/" + rel);
    }

    private WebResourceResponse fetchPdf(String cache, String rel, String src) {
        try {
            File dir = new File(getCacheDir(), cache);
            dir.mkdirs();
            File f = new File(dir, rel.replaceAll("[^A-Za-z0-9.%-]", "_"));
            if (!f.exists() || f.length() == 0) {
                java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(src).openConnection();
                c.setConnectTimeout(15000);
                c.setReadTimeout(60000);
                c.setRequestProperty("User-Agent", "FjalaEShenjte/Android");
                File tmp = new File(dir, f.getName() + ".part");
                try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(tmp)) {
                    byte[] b = new byte[65536];
                    int n;
                    while ((n = in.read(b)) > 0) out.write(b, 0, n);
                }
                if (!tmp.renameTo(f)) throw new java.io.IOException("rename");
            }
            WebResourceResponse r = new WebResourceResponse("application/pdf", null, new java.io.FileInputStream(f));
            Map<String, String> h = new HashMap<>();
            h.put("Access-Control-Allow-Origin", "*");
            h.put("Content-Length", String.valueOf(f.length()));
            r.setResponseHeaders(h);
            return r;
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "utf-8", 502, "Bad Gateway", null, null);
        }
    }

    static String mime(String p) {
        p = p.toLowerCase();
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".json") || p.endsWith(".webmanifest")) return "application/json";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".gif")) return "image/gif";
        if (p.endsWith(".avif")) return "image/avif";
        if (p.endsWith(".ico")) return "image/x-icon";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".woff")) return "font/woff";
        if (p.endsWith(".ttf")) return "font/ttf";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".ogg")) return "audio/ogg";
        if (p.endsWith(".m4a")) return "audio/mp4";
        if (p.endsWith(".mp4")) return "video/mp4";
        if (p.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    /* ---------- Përditësimi brenda aplikacionit: shkarkim + instalim me PackageInstaller ---------- */
    private static final String ACTION_INSTALL = "al.fjalaeshenjte.app.INSTALL_STATUS";
    private volatile boolean downloading = false;
    private boolean pendingInstall = false;

    private File updateFile() { return new File(getCacheDir(), "perditesimi.apk"); }

    private void updEvent(final String type, final String arg) {
        final String js = "window.FSUpdate&&FSUpdate(" + org.json.JSONObject.quote(type) + "," + org.json.JSONObject.quote(arg == null ? "" : arg) + ")";
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
    }

    // përditësimet: GitHub Pages (update.json) dhe GitHub Releases (APK-ja); Netlify mbetet për versionet e vjetra
    static boolean updateHost(String h) {
        return h != null && ("nelo1231.github.io".equals(h) || "github.com".equals(h) || h.endsWith(".githubusercontent.com") || "deluxe-sunflower-04e1a6.netlify.app".equals(h));
    }

    void downloadUpdate(final String url) {
        if (downloading) return;
        downloading = true;
        new Thread(() -> {
            File out = updateFile(), tmp = new File(out.getPath() + ".part");
            try {
                Uri u = Uri.parse(url);
                if (!"https".equals(u.getScheme()) || !updateHost(u.getHost())) throw new SecurityException("host");
                // rrjeti i telefonit mund të ndërpritet: shkarkimi vazhdon nga aty ku mbeti (Range), deri në 8 herë
                long total = -1;
                int last = -1;
                Exception err = null;
                for (int attempt = 0; attempt < 8; attempt++) {
                    java.net.HttpURLConnection c = null;
                    try {
                        long have = tmp.exists() ? tmp.length() : 0;
                        c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
                        c.setConnectTimeout(20000);
                        c.setReadTimeout(60000);
                        c.setUseCaches(false);
                        c.setInstanceFollowRedirects(true);
                        c.setRequestProperty("User-Agent", "FjalaEShenjte-Android");
                        c.setRequestProperty("Accept-Encoding", "identity");
                        if (have > 0) c.setRequestProperty("Range", "bytes=" + have + "-");
                        int code = c.getResponseCode();
                        boolean append = code == 206 && have > 0;
                        if (code == 416 && total > 0 && have >= total) break;          // ishte shkarkuar e gjitha
                        if (code != 200 && code != 206) throw new java.io.IOException("HTTP " + code);
                        if (!append) have = 0;
                        long len = c.getContentLengthLong();
                        if (len > 0) total = have + len;
                        long got = have;
                        try (InputStream in = c.getInputStream(); FileOutputStream fo = new FileOutputStream(tmp, append)) {
                            byte[] buf = new byte[65536];
                            int n;
                            while ((n = in.read(buf)) > 0) {
                                fo.write(buf, 0, n);
                                got += n;
                                int pct = total > 0 ? (int) (got * 100 / total) : -1;
                                if (pct != last) { last = pct; updEvent("progress", pct + ":" + got); }
                            }
                        }
                        if (total > 0 && got < total) throw new java.io.IOException("short");
                        err = null;
                        break;
                    } catch (SecurityException e) {
                        throw e;
                    } catch (Exception e) {
                        err = e;
                        try { Thread.sleep(Math.min(15000, 1500L * (attempt + 1))); } catch (InterruptedException ignored) { }
                    } finally {
                        if (c != null) c.disconnect();
                    }
                }
                if (err != null) throw err;
                // APK = arkiv ZIP: kontroll i shpejtë që skedari është i plotë
                try (java.util.zip.ZipFile z = new java.util.zip.ZipFile(tmp)) {
                    if (z.getEntry("AndroidManifest.xml") == null) throw new java.io.IOException("zip");
                }
                out.delete();
                if (!tmp.renameTo(out)) throw new java.io.IOException("rename");
                updEvent("ready", "");
                runOnUiThread(this::installUpdate);
            } catch (Exception e) {
                tmp.delete();
                updEvent("error", getCacheDir().getUsableSpace() < 250L * 1024 * 1024
                    ? "Nuk ka hapësirë të mjaftueshme në telefon. Liro pak vend dhe provo përsëri."
                    : "Shkarkimi dështoi. Provo përsëri ose shkarkoje me shfletuesin.");
            } finally {
                downloading = false;
            }
        }).start();
    }

    void installUpdate() {
        File f = updateFile();
        if (!f.exists()) { updEvent("error", "Skedari nuk u gjet."); return; }
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            // një herë të vetme: leje për të instaluar përditësimet e aplikacionit
            pendingInstall = true;
            updEvent("permission", "");
            try {
                startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
            } catch (Exception e) { updEvent("error", "Nuk u hapën cilësimet."); }
            return;
        }
        new Thread(() -> {
            try {
                android.content.pm.PackageInstaller pi = getPackageManager().getPackageInstaller();
                android.content.pm.PackageInstaller.SessionParams sp =
                    new android.content.pm.PackageInstaller.SessionParams(android.content.pm.PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                sp.setAppPackageName(getPackageName());
                sp.setSize(f.length());
                int id = pi.createSession(sp);
                try (android.content.pm.PackageInstaller.Session ses = pi.openSession(id)) {
                    try (InputStream in = new java.io.FileInputStream(f); OutputStream o = ses.openWrite("fjala", 0, f.length())) {
                        byte[] buf = new byte[65536];
                        int n;
                        while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
                        ses.fsync(o);
                    }
                    Intent i = new Intent(this, MainActivity.class).setAction(ACTION_INSTALL);
                    int fl = android.app.PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? android.app.PendingIntent.FLAG_MUTABLE : 0);
                    android.app.PendingIntent pend = android.app.PendingIntent.getActivity(this, 7, i, fl);
                    ses.commit(pend.getIntentSender());
                }
                updEvent("installing", "");
            } catch (Exception e) {
                updEvent("error", "Instalimi nuk nisi.");
            }
        }).start();
    }

    private boolean isNight() {
        return (getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK)
                == android.content.res.Configuration.UI_MODE_NIGHT_YES;
    }

    private void applyBars(boolean night) {
        Window w = getWindow();
        w.setStatusBarColor(night ? Color.parseColor("#362D25") : Color.parseColor("#F6EFE2"));
        w.setNavigationBarColor(night ? Color.parseColor("#362D25") : Color.parseColor("#F6EFE2"));
        if (Build.VERSION.SDK_INT >= 23) {
            int f = w.getDecorView().getSystemUiVisibility();
            f = night ? (f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR) : (f | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
            if (Build.VERSION.SDK_INT >= 26) f = night ? (f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR) : (f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            w.getDecorView().setSystemUiVisibility(f);
        }
    }

    /** Ndërrimi i errët/i ndritshëm pa e rihapur aplikacionin: pa ngecje, muzika vazhdon. */
    @Override
    public void onConfigurationChanged(android.content.res.Configuration cfg) {
        super.onConfigurationChanged(cfg);
        boolean night = isNight();
        applyBars(night);
        if (web != null) {
            web.setBackgroundColor(night ? Color.parseColor("#362D25") : Color.parseColor("#F6EFE2"));
            web.evaluateJavascript("window.FSTheme&&FSTheme(" + night + ")", null);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        // aplikacioni ishte i hapur: njoftimi / widget-i hap faqen e vet brenda tij (FSOpen mbyll lexuesin/panelet;
        // «Kthehu» pastaj të kthen te faqja ku ishe)
        String route = routeOf(intent);
        if (route != null && web != null) {
            if (fsView != null) exitFs();
            String q = org.json.JSONObject.quote(route);
            web.evaluateJavascript("(window.FSOpen?FSOpen(" + q + "):(location.hash='#'+" + q + "))", null);
            return;
        }
        if (intent == null || !ACTION_INSTALL.equals(intent.getAction())) return;
        int st = intent.getIntExtra(android.content.pm.PackageInstaller.EXTRA_STATUS, -999);
        if (st == android.content.pm.PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);   // dritarja e sistemit me butonin "Instalo"
            if (confirm != null) {
                confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { startActivity(confirm); } catch (Exception e) { updEvent("error", "Instalimi nuk nisi."); }
            }
        } else if (st == android.content.pm.PackageInstaller.STATUS_SUCCESS) {
            updEvent("done", "");
        } else if (st == android.content.pm.PackageInstaller.STATUS_FAILURE_ABORTED) {
            updEvent("cancel", "");
        } else {
            String msg = intent.getStringExtra(android.content.pm.PackageInstaller.EXTRA_STATUS_MESSAGE);
            updEvent("error", st == android.content.pm.PackageInstaller.STATUS_FAILURE_CONFLICT || st == android.content.pm.PackageInstaller.STATUS_FAILURE_INCOMPATIBLE
                ? "Ky skedar nuk përputhet me aplikacionin e instaluar." : "Instalimi dështoi" + (msg != null ? ": " + msg : "."));
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        js("window.FSResume&&FSResume()");   // u kthye nga video → muzika rikthehet
        if (pendingInstall && Build.VERSION.SDK_INT >= 26 && getPackageManager().canRequestPackageInstalls()) {
            pendingInstall = false;
            installUpdate();
        }
    }

    void js(final String code) {
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(code, null); });
    }

    /** Kopjon PDF-në e gatshme te Download/Fjala e Shenjte (MediaStore në Android 10+). */
    Uri storePdf(File src, String name) throws Exception {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, "application/pdf");
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Fjala e Shenjte");
            Uri item = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (item == null) return null;
            try (OutputStream out = getContentResolver().openOutputStream(item); InputStream in = new java.io.FileInputStream(src)) {
                byte[] buf = new byte[65536]; int r;
                while ((r = in.read(buf)) > 0) out.write(buf, 0, r);
            }
            return item;
        }
        File dir = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "Fjala e Shenjte");
        dir.mkdirs();
        File dst = new File(dir, name);
        try (OutputStream out = new FileOutputStream(dst); InputStream in = new java.io.FileInputStream(src)) {
            byte[] buf = new byte[65536]; int r;
            while ((r = in.read(buf)) > 0) out.write(buf, 0, r);
        }
        return Uri.fromFile(dst);
    }

    void toast(final String t) {
        runOnUiThread(() -> Toast.makeText(MainActivity.this, t, Toast.LENGTH_SHORT).show());
    }

    private volatile String fsOri = "";
    private static int crashes = 0; private static long crashAt = 0; private static boolean safeMode = false;

    /* ---------- Ura JavaScript ↔ Android ---------- */
    class Bridge {
        /** FLAG_SECURE: ndalon screenshot-in dhe regjistrimin e ekranit sa ndodhet ikona e plotë (js/app.js, secureSync). */
        @JavascriptInterface
        public void setSecure(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (on) getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
                    else getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
                }
            });
        }
        /** OTA: gjendja {cur, pending, bad:[...], apk:versionCode}. */
        @JavascriptInterface
        public String otaInfo() {
            try {
                android.content.SharedPreferences sp = otaPrefs();
                int vc = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
                return "{\"cur\":\"" + sp.getString("cur", "") + "\",\"pending\":\"" + sp.getString("pending", "") + "\",\"trial\":\"" + sp.getString("trial", "")
                    + "\",\"bad\":\"" + sp.getString("bad", ",") + "\",\"apk\":" + vc + "}";
            } catch (Exception e) { return "{}"; }
        }

        /** OTA: nis një përgatitje të re (pastron skedarët e përkohshëm). */
        @JavascriptInterface
        public boolean otaBegin() {
            try {
                File st = new File(otaRoot(), "_stage");
                deleteTree(st);
                return st.mkdirs();
            } catch (Exception e) { return false; }
        }

        /** OTA: shkruan një skedar (base64) në përgatitje; vetëm shtigje të lejuara të aplikacionit. */
        @JavascriptInterface
        public boolean otaPut(String path, String b64) {
            if (!otaPathOk(path) || b64 == null || b64.isEmpty()) return false;
            try {
                File st = new File(otaRoot(), "_stage");
                File f = new File(st, path);
                if (!f.getCanonicalPath().startsWith(st.getCanonicalPath() + File.separator)) return false;
                f.getParentFile().mkdirs();
                byte[] b = Base64.decode(b64, Base64.DEFAULT);
                if (b.length == 0) return false;
                try (FileOutputStream out = new FileOutputStream(f)) { out.write(b); }
                return true;
            } catch (Exception e) { return false; }
        }

        /** OTA: përfundon vetëm nëse të gjithë skedarët e listës (JSON array shtigjesh) janë në përgatitje; aktivizohet në nisjen e radhës. */
        @JavascriptInterface
        public boolean otaCommit(String version, String listJson) {
            try {
                if (!otaVerOk(version)) return false;
                android.content.SharedPreferences sp = otaPrefs();
                if (sp.getString("bad", ",").contains("," + version + ",")) return false;
                org.json.JSONArray arr = new org.json.JSONArray(listJson);
                File st = new File(otaRoot(), "_stage");
                if (arr.length() == 0) return false;
                for (int i = 0; i < arr.length(); i++) {
                    String p = arr.getString(i);
                    File f = new File(st, p);
                    if (!otaPathOk(p) || !f.isFile() || f.length() == 0) return false;
                }
                File dst = new File(otaRoot(), version);
                deleteTree(dst);
                if (!st.renameTo(dst)) return false;
                sp.edit().putString("pending", version).apply();
                return true;
            } catch (Exception e) { return false; }
        }

        /** OTA: kthe aplikacionin te kopja e APK-së në nisjen e radhës (kur GitHub përputhet me APK-në). */
        @JavascriptInterface
        public void otaClear() {
            try { otaPrefs().edit().putString("pending", otaPrefs().getString("cur", "").isEmpty() ? "" : "-").apply(); } catch (Exception ignored) { }
        }

        /** OTA: faqja u ngarkua mirë, versioni i provës mbahet; pastrohen versionet e vjetra. */
        @JavascriptInterface
        public void otaReady() {
            try {
                android.content.SharedPreferences sp = otaPrefs();
                sp.edit().putString("trial", "").apply();
                otaTrying = null;
                File[] l = otaRoot().listFiles();
                String cur = sp.getString("cur", ""), pend = sp.getString("pending", "");
                if (l != null) for (File d : l) if (!d.getName().equals(cur) && !d.getName().equals(pend)) deleteTree(d);
            } catch (Exception ignored) { }
        }

        /** OTA: gabim JS para gatishmërisë; nëse po provohej një version, kthehet menjëherë mbrapa. */
        @JavascriptInterface
        public void otaFail(String why) {
            runOnUiThread(() -> {
                try {
                    android.content.SharedPreferences sp = otaPrefs();
                    String trial = sp.getString("trial", "");
                    if (trial.isEmpty() || web == null) return;
                    otaRollbackPrefs(sp, trial);
                    web.loadUrl(START);
                } catch (Exception ignored) { }
            });
        }

        /** Drejtimi i ekranit të plotë për videon që po hapet: "portrait" ose "landscape". */
        @JavascriptInterface
        public void setFsOrientation(String o) {
            fsOri = o == null ? "" : o;
            runOnUiThread(() -> {
                if (fsView != null && !fsOri.isEmpty()) setRequestedOrientation("portrait".equals(fsOri)
                        ? android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT : android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            });
        }

        /** Kreu · Reels/Video: true = shiritat e sistemit fshihen (immersive-sticky), false = rikthehen si më parë. */
        @JavascriptInterface
        public void setImmersive(final boolean on) {
            runOnUiThread(() -> { try { kreuImmersive(on); } catch (Exception ignored) { } });
        }

        @JavascriptInterface
        public boolean isApp() { return true; }

        @JavascriptInterface
        public boolean isDark() { return isNight(); }

        /** Ngjyra e zgjedhur në aplikacion (Pergamenë / Kafe / Blu): shiritat e sistemit e ndjekin. */
        @JavascriptInterface
        public void setBars(final String hex, final boolean dark) {
            runOnUiThread(() -> {
                try {
                    int c = Color.parseColor(hex);
                    Window w = getWindow();
                    w.setStatusBarColor(c);
                    w.setNavigationBarColor(c);
                    if (Build.VERSION.SDK_INT >= 23) {
                        int f = w.getDecorView().getSystemUiVisibility();
                        f = dark ? (f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR) : (f | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
                        if (Build.VERSION.SDK_INT >= 26) f = dark ? (f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR) : (f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                        w.getDecorView().setSystemUiVisibility(f);
                    }
                    if (web != null) web.setBackgroundColor(c);
                } catch (Exception e) { /* ngjyrë e pavlefshme */ }
            });
        }

        /** Dridhje e fortë: [ndez, fik, ndez…] në ms, amplituda 1–255. */
        @JavascriptInterface
        public void haptic(String json, int amp) {
            try {
                org.json.JSONArray a = new org.json.JSONArray(json);
                android.os.Vibrator v = (android.os.Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator() || a.length() == 0) return;
                long[] t = new long[a.length() + 1];
                int[] am = new int[a.length() + 1];
                for (int i = 0; i < a.length(); i++) {
                    t[i + 1] = Math.max(1, Math.min(2000, a.getLong(i)));
                    am[i + 1] = i % 2 == 0 ? Math.max(1, Math.min(255, amp)) : 0;
                }
                if (Build.VERSION.SDK_INT >= 26 && v.hasAmplitudeControl()) v.vibrate(android.os.VibrationEffect.createWaveform(t, am, -1));
                else if (Build.VERSION.SDK_INT >= 26) v.vibrate(android.os.VibrationEffect.createWaveform(t, -1));
                else v.vibrate(t, -1);
            } catch (Exception ignored) { }
        }

        /** Të dhënat e widget-eve për 14 ditët e ardhshme. */
        @JavascriptInterface
        public void updateWidgets(String json) { WidgetBase.refreshAll(MainActivity.this, json); }

        /** Qirinjtë e ndezur për widget-in e qirinjve. */
        @JavascriptInterface
        public void updateCandles(String json) {
            getSharedPreferences(WidgetBase.PREFS, MODE_PRIVATE).edit().putString("candles", json).apply();
            WidgetBase.refreshAll(MainActivity.this, null);
        }

        /** Cilat njoftime të sfondit janë aktive: {"ikona":true,"kori":false,...} */
        @JavascriptInterface
        public void setNotifPrefs(String json) { IconCheck.setPrefs(MainActivity.this, json); }

        /** Gjendja e lejeve që njoftimet të vijnë edhe kur aplikacioni është i mbyllur. */
        @JavascriptInterface
        public String notifStatus() {
            boolean perm = Build.VERSION.SDK_INT < 33 || checkSelfPermission("android.permission.POST_NOTIFICATIONS") == android.content.pm.PackageManager.PERMISSION_GRANTED;
            boolean enabled = true;
            try { enabled = getSystemService(android.app.NotificationManager.class).areNotificationsEnabled(); } catch (Exception ignored) { }
            boolean exact = true;
            try { if (Build.VERSION.SDK_INT >= 31) exact = getSystemService(android.app.AlarmManager.class).canScheduleExactAlarms(); } catch (Exception ignored) { }
            boolean battery = true;
            try { battery = getSystemService(android.os.PowerManager.class).isIgnoringBatteryOptimizations(getPackageName()); } catch (Exception ignored) { }
            return "{\"perm\":" + (perm && enabled) + ",\"exact\":" + exact + ",\"battery\":" + battery + "}";
        }

        /** Hap dritaren e sistemit për të rregulluar njoftimet: perm | battery | exact | settings */
        @JavascriptInterface
        public void notifFix(final String what) {
            runOnUiThread(() -> {
                try {
                    if ("perm".equals(what) && Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED
                            && !shouldShowRequestPermissionRationale("android.permission.POST_NOTIFICATIONS") && !getSharedPreferences("fs_app", MODE_PRIVATE).getBoolean("asked_notif", false)) {
                        getSharedPreferences("fs_app", MODE_PRIVATE).edit().putBoolean("asked_notif", true).apply();
                        requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 41);
                        return;
                    }
                    Intent i;
                    if ("battery".equals(what)) i = new Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()));
                    else if ("exact".equals(what) && Build.VERSION.SDK_INT >= 31) i = new Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName()));
                    else i = new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName());
                    startActivity(i);
                } catch (Exception e) {
                    try { startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); } catch (Exception ignored) { }
                }
            });
        }

        /** Njoftim prove pas 5 sekondash (vjen edhe po e mbyll aplikacionin). */
        @JavascriptInterface
        public void testNotif(String title, String text) {
            try {
                android.app.AlarmManager am = getSystemService(android.app.AlarmManager.class);
                Intent i = new Intent(MainActivity.this, ReminderReceiver.class).setAction("al.fjalaeshenjte.app.TEST");
                i.putExtra("id", 3999).putExtra("title", title).putExtra("text", text).putExtra("route", "/njoftimet");
                int fl = android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE;
                android.app.PendingIntent pi = android.app.PendingIntent.getBroadcast(MainActivity.this, 3999, i, fl);
                long at = System.currentTimeMillis() + 5000;
                if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, at, pi);
                else am.setAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, at, pi);
            } catch (Exception e) { ReminderReceiver.show(MainActivity.this, 3999, title, text, "/njoftimet"); }
        }

        /** Njoftimet e ditëve të emrit: [{id, at, title, text}] */
        @JavascriptInterface
        public void scheduleReminders(String json) {
            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 41));
            }
            ReminderReceiver.save(MainActivity.this, json);
        }

        /** Shkarkon APK-në e re brenda aplikacionit dhe hap dritaren e instalimit. */
        @JavascriptInterface
        public void downloadUpdate(String url) { MainActivity.this.downloadUpdate(url); }

        @JavascriptInterface
        public void installUpdate() { runOnUiThread(MainActivity.this::installUpdate); }

        /** Printon / ruan si PDF faqen aktuale (Gazeta, në format A2). */
        @JavascriptInterface
        public void printPage(final String name, final boolean a2) {
            runOnUiThread(() -> {
                try {
                    android.print.PrintManager pm = (android.print.PrintManager) getSystemService(PRINT_SERVICE);
                    android.print.PrintAttributes.Builder b = new android.print.PrintAttributes.Builder();
                    if (a2) b.setMediaSize(android.print.PrintAttributes.MediaSize.ISO_A2);
                    String n = name == null || name.isEmpty() ? "Fjala e Shenjte" : name;
                    if (web == null) return;
                    pm.print(n, web.createPrintDocumentAdapter(n), b.build());
                } catch (Exception e) { toast("Printimi nuk u hap"); }
            });
        }

        /**
         * Ruan direkt PDF-në (A2, pa diferenca) te Download/Fjala e Shenjte, pa dialogun e printimit.
         * Thërret window.__pdfDone(ok) kur mbaron. Nëse diçka dështon, hapet dialogu i printimit si rrugë rezervë.
         */
        /** Njësoj si savePdf, por në format A4 (gazeta e ditës). */
        @JavascriptInterface
        public void savePdfA4(final String name) { pdfA4 = true; savePdf(name); }
        private volatile boolean pdfA4 = false;
        /** Gazeta si libër: fletë A2 horizontale (dy faqe A3 krah për krah), një PDF e bashkuar me radhë. */
        @JavascriptInterface
        public void savePdfA2L(final String name) { pdfA2L = true; savePdf(name); }
        private volatile boolean pdfA2L = false;

        @JavascriptInterface
        public void savePdf(final String name) { savePdfFrom(null, name); }

        /**
         * Shërbesat e ditës në A4: HTML-ja e faqosur (me @page, numrat e faqeve dhe kokën) hapet në një WebView
         * jashtë ekranit dhe ruhet si PDF A4 te Download › Fjala e Shenjte. Nëse ruajtja direkte dështon,
         * hapet dialogu i printimit të Android-it («Ruaj si PDF») me po atë faqe.
         */
        @JavascriptInterface
        public void savePdfHtml(final String html, final String name) {
            runOnUiThread(() -> {
                try {
                    dropPrintWeb();
                    final WebView pw = new WebView(MainActivity.this);
                    printWeb = pw;
                    pw.getSettings().setJavaScriptEnabled(false);
                    pw.getSettings().setLoadsImagesAutomatically(true);
                    // WebView-ja e printimit duhet të jetë e lidhur me dritaren dhe e faqosur (përndryshe Chromium
                    // nxjerr PDF bosh ose s'e mbaron shkrimin): vendoset pas faqes kryesore, e padukshme për syrin
                    android.view.ViewGroup root = (android.view.ViewGroup) getWindow().getDecorView();
                    int w = Math.max(root.getWidth(), 720), h = Math.max(root.getHeight(), 1280);
                    pw.setLayoutParams(new android.widget.FrameLayout.LayoutParams(w, h));
                    pw.setBackgroundColor(Color.WHITE);
                    root.addView(pw, 0);
                    pw.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY));
                    pw.layout(0, 0, w, h);
                    pdfPending = true;
                    pw.setWebViewClient(new WebViewClient() {
                        private boolean started = false;
                        @Override public void onPageFinished(WebView v, String url) {
                            if (started) return;
                            started = true;
                            // pak kohë që të ngarkohet shkronja (EB Garamond) para faqosjes së printimit
                            v.postDelayed(() -> { if (printWeb == v) { pdfA4 = true; savePdfFrom(v, name); } }, 1200);
                        }
                    });
                    // roje: nëse ruajtja direkte s'mbaron, PDF-ja vizatohet faqe pas faqeje (pa dialogun e printimit)
                    pw.postDelayed(() -> {
                        if (printWeb == pw && pdfPending) {
                            pdfPending = false;
                            drawPdf(pw, safe((name == null || name.isEmpty() ? "Fjala e Shenjte" : name).replaceAll("[\\\\/:*?\"<>|]", " ").trim()) + ".pdf");
                        }
                    }, 60000);
                    pw.loadDataWithBaseURL("https://fjalaeshenjte.local/", html == null ? "" : html, "text/html", "UTF-8", null);
                } catch (Throwable e) {
                    js("window.__pdfDone&&window.__pdfDone(false)");
                    toast("PDF nuk u ruajt, provo sërish");
                }
            });
        }

        private volatile boolean pdfPending = false;
        private void dropPrintWeb() {
            final WebView old = printWeb;
            printWeb = null;
            if (old == null) return;
            try { android.view.ViewParent par = old.getParent(); if (par instanceof android.view.ViewGroup) ((android.view.ViewGroup) par).removeView(old); } catch (Exception ignored) { }
            try { old.destroy(); } catch (Exception ignored) { }
        }

        /** PDF-ja e gatshme: ruhet te Download › Fjala e Shenjte dhe hapet. */
        private void pdfSaved(final WebView src, final File f, final String n) {
            new Thread(() -> {
                Uri saved = null;
                try { saved = storePdf(f, n); } catch (Exception e) { saved = null; }
                final Uri u = saved;
                runOnUiThread(() -> {
                    if (src != web) { pdfPending = false; if (printWeb == src) dropPrintWeb(); }
                    if (u == null) { toast("PDF nuk u ruajt"); js("window.__pdfDone&&window.__pdfDone(false)"); return; }
                    Toast.makeText(MainActivity.this, "PDF u ruajt te Download › Fjala e Shenjte", Toast.LENGTH_LONG).show();
                    js("window.__pdfDone&&window.__pdfDone(true)");
                    Uri[] tries = { "content".equals(u.getScheme()) ? u : null,
                            Uri.parse("content://al.fjalaeshenjte.app.share/" + Uri.encode(f.getName())) };
                    boolean opened = false;
                    for (Uri t : tries) {
                        if (t == null || opened) continue;
                        try {
                            Intent v = new Intent(Intent.ACTION_VIEW);
                            v.setDataAndType(t, "application/pdf");
                            v.setClipData(android.content.ClipData.newRawUri("PDF", t));
                            v.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(v);
                            opened = true;
                        } catch (Exception ignored) { }
                    }
                    if (!opened) toast("Instalo një lexues PDF për ta hapur (skedari është te Download)");
                });
            }).start();
        }

        /**
         * Rruga e dytë, gjithmonë direkte (pa printer): WebView-ja e faqosur vizatohet faqe pas faqeje
         * në një PdfDocument A4 dhe ruhet te Download › Fjala e Shenjte.
         */
        private void drawPdf(final WebView v, final String n) {
            try {
                final int vw = Math.max(v.getWidth(), 720);
                final int pageH = Math.round(vw * 842f / 595f);
                v.setLayoutParams(new android.widget.FrameLayout.LayoutParams(vw, pageH));
                v.measure(View.MeasureSpec.makeMeasureSpec(vw, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(pageH, View.MeasureSpec.EXACTLY));
                v.layout(0, 0, vw, pageH);
                final float dens = getResources().getDisplayMetrics().density;
                final float sc = 595f / vw;
                final android.graphics.pdf.PdfDocument doc = new android.graphics.pdf.PdfDocument();
                final int[] i = { 0 };
                final Runnable[] step = new Runnable[1];
                step[0] = () -> {
                    try {
                        int total = Math.max(pageH, Math.round(v.getContentHeight() * dens));
                        int pages = Math.min(400, Math.max(1, (int) Math.ceil(total / (double) pageH)));
                        if (i[0] >= pages) {
                            File dir = new File(getCacheDir(), "share");
                            dir.mkdirs();
                            File out = new File(dir, n);
                            try (java.io.FileOutputStream os = new java.io.FileOutputStream(out)) { doc.writeTo(os); }
                            doc.close();
                            pdfSaved(v, out, n);
                            return;
                        }
                        android.graphics.pdf.PdfDocument.Page pg = doc.startPage(new android.graphics.pdf.PdfDocument.PageInfo.Builder(595, 842, i[0] + 1).create());
                        android.graphics.Canvas c = pg.getCanvas();
                        c.drawColor(Color.WHITE);
                        c.scale(sc, sc);
                        c.translate(-v.getScrollX(), -v.getScrollY());
                        v.draw(c);
                        doc.finishPage(pg);
                        i[0]++;
                        v.scrollTo(0, i[0] * pageH);
                        v.postDelayed(step[0], 180);
                    } catch (Throwable e) {
                        try { doc.close(); } catch (Exception ignored) { }
                        if (printWeb == v) dropPrintWeb();
                        js("window.__pdfDone&&window.__pdfDone(false)");
                        toast("PDF nuk u ruajt, provo sërish");
                    }
                };
                v.scrollTo(0, 0);
                v.postDelayed(step[0], 500);
            } catch (Throwable e) {
                if (printWeb == v) dropPrintWeb();
                js("window.__pdfDone&&window.__pdfDone(false)");
                toast("PDF nuk u ruajt, provo sërish");
            }
        }

        private void savePdfFrom(final WebView from, final String name) {
            final boolean a4 = pdfA4, a2l = pdfA2L; pdfA4 = false; pdfA2L = false;
            runOnUiThread(() -> {
                final WebView src = from != null ? from : web;
                final String n = safe((name == null || name.isEmpty() ? "Fjala e Shenjte" : name).replaceAll("[\\\\/:*?\"<>|]", " ").trim()) + ".pdf";
                try {
                    android.print.PrintAttributes attrs = new android.print.PrintAttributes.Builder()
                            .setMediaSize(a2l ? android.print.PrintAttributes.MediaSize.ISO_A2.asLandscape() : a4 ? android.print.PrintAttributes.MediaSize.ISO_A4 : android.print.PrintAttributes.MediaSize.ISO_A2)
                            .setResolution(new android.print.PrintAttributes.Resolution("pdf", "pdf", 300, 300))
                            .setMinMargins(android.print.PrintAttributes.Margins.NO_MARGINS).build();
                    File dir = new File(getCacheDir(), "share");
                    dir.mkdirs();
                    final File tmp = new File(dir, n);
                    if (src == null) return;
                    new android.print.PdfPrint(attrs).print(src.createPrintDocumentAdapter(n), tmp, new android.print.PdfPrint.Done() {
                        @Override public void ok(File f) { pdfSaved(src, f, n); }
                        @Override public void fail(String why) {
                            runOnUiThread(() -> {
                                js("window.__pdfDone&&window.__pdfDone(false)");
                                if (src != web) { if (pdfPending) { pdfPending = false; drawPdf(src, n); } } else toast("PDF nuk u ruajt, provo sërish");
                            });
                        }
                    });
                } catch (Throwable e) {
                    js("window.__pdfDone&&window.__pdfDone(false)");
                    toast("PDF nuk u ruajt, provo sërish");
                }
            });
        }

        /** Hap një episod video (Superlibri) brenda aplikacionit, në dritaren e luajtësit. */
        @JavascriptInterface
        public void openVideo(final String url, final String title) {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(MainActivity.this, VideoActivity.class);
                    i.putExtra("url", url); i.putExtra("title", title);
                    startActivity(i);
                } catch (Exception e) { toast("Nuk u hap videoja"); }
            });
        }

        /** Hap lidhjen jashtë WebView-së (shfletuesi / Download Manager), p.sh. APK-në e re. */
        @JavascriptInterface
        public void openExternal(final String url) {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    i.addCategory(Intent.CATEGORY_BROWSABLE);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Exception e) {
                    toast("Nuk u hap lidhja");
                }
            });
        }

        /** Shpërndan imazhin/videon: Instagram (Post, Story, Reels), WhatsApp, Messenger, Facebook… */
        @JavascriptInterface
        public void shareFile(String base64, String mimeType, String name, String text) {
            try {
                File dir = new File(getCacheDir(), "share");
                dir.mkdirs();
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) f.delete();
                File f = new File(dir, safe(name));
                try (FileOutputStream out = new FileOutputStream(f)) {
                    out.write(Base64.decode(base64, Base64.DEFAULT));
                }
                Uri uri = Uri.parse("content://al.fjalaeshenjte.app.share/" + Uri.encode(f.getName()));
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType(mimeType);
                send.putExtra(Intent.EXTRA_STREAM, uri);
                if (text != null && !text.isEmpty()) send.putExtra(Intent.EXTRA_TEXT, text);
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent chooser = Intent.createChooser(send, "Shpërndaj");
                chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> startActivity(chooser));
            } catch (Exception e) {
                toast("Shpërndarja nuk u krye");
            }
        }

        /** Ruan imazhin/videon në Galeri (Pictures/Movies › Fjala e Shenjtë). */
        @JavascriptInterface
        public void saveFile(String base64, String mimeType, String name) {
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                boolean video = mimeType.startsWith("video");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe(name));
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, (video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES) + "/Fjala e Shenjte");
                    Uri col = video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                    Uri item = getContentResolver().insert(col, v);
                    try (OutputStream out = getContentResolver().openOutputStream(item)) { out.write(bytes); }
                } else {
                    File dir = getExternalFilesDir(video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES);
                    try (FileOutputStream out = new FileOutputStream(new File(dir, safe(name)))) { out.write(bytes); }
                }
                toast("U ruajt në Galeri");
            } catch (Exception e) {
                toast("Nuk u ruajt");
            }
        }

        /** Ruan një skedar teksti (p.sh. numrin e Gazetës, .html) te Download/Fjala e Shenjte/<dosja>. */
        @JavascriptInterface
        public void saveDownload(String text, String name, String mime, String folder) {
            try {
                byte[] bytes = text.getBytes("UTF-8");
                String sub = folder == null || folder.isEmpty() ? "" : "/" + safe(folder);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe(name));
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Fjala e Shenjte" + sub);
                    Uri item = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    try (OutputStream out = getContentResolver().openOutputStream(item)) { out.write(bytes); }
                } else {
                    File dir = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), sub);
                    dir.mkdirs();
                    try (FileOutputStream out = new FileOutputStream(new File(dir, safe(name)))) { out.write(bytes); }
                }
                toast("U ruajt te Download / Fjala e Shenjte" + sub);
            } catch (Exception e) {
                toast("Nuk u ruajt");
            }
        }

        /** Kopja rezervë e të dhënave → Download/Fjala e Shenjte (mbetet edhe po të fshihet aplikacioni). */
        @JavascriptInterface
        public void saveBackup(String text, String name) {
            try {
                byte[] bytes = text.getBytes("UTF-8");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe(name));
                    v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Fjala e Shenjte");
                    Uri item = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    try (OutputStream out = getContentResolver().openOutputStream(item)) { out.write(bytes); }
                } else {
                    File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    try (FileOutputStream out = new FileOutputStream(new File(dir, safe(name)))) { out.write(bytes); }
                }
                toast("Kopja u ruajt te Download / Fjala e Shenjte");
            } catch (Exception e) {
                toast("Kopja nuk u ruajt");
            }
        }

        /** Shkruan skedarin e përkohshëm dhe kthen adresën content:// për ta ndarë. */
        private Uri writeShare(String base64, String name) throws Exception {
            File dir = new File(getCacheDir(), "share");
            dir.mkdirs();
            File[] old = dir.listFiles();
            if (old != null) for (File f : old) f.delete();
            File f = new File(dir, safe(name));
            try (FileOutputStream out = new FileOutputStream(f)) {
                out.write(Base64.decode(base64, Base64.DEFAULT));
            }
            return Uri.parse("content://al.fjalaeshenjte.app.share/" + Uri.encode(f.getName()));
        }

        private boolean installed(String pkg) {
            try { getPackageManager().getPackageInfo(pkg, 0); return true; } catch (Exception e) { return false; }
        }

        /** Ruan imazhin në Galeri (si "Ruaj") dhe kthen adresën e tij — kështu ndahet saktësisht imazhi i ruajtur. */
        private Uri saveToGallery(String base64, String mimeType, String name) {
            try {
                if (Build.VERSION.SDK_INT < 29) return null;
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                boolean video = mimeType.startsWith("video");
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe(name).replace(".", "-" + System.currentTimeMillis() + "."));
                v.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, (video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES) + "/Fjala e Shenjte");
                Uri col = video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                Uri item = getContentResolver().insert(col, v);
                try (OutputStream out = getContentResolver().openOutputStream(item)) { out.write(bytes); }
                return item;
            } catch (Exception e) {
                return null;
            }
        }

        private Intent imageIntent(Uri uri, String mimeType) {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(mimeType);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.setClipData(android.content.ClipData.newRawUri("", uri));   // leja e leximit kalon me ClipData
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            return send;
        }

        /** Imazh direkt te një aplikacion (Instagram, Facebook…): vetëm imazhi, pa tekst, që aplikacioni të mos e zëvendësojë me tekst. */
        @JavascriptInterface
        public void shareFileTo(String base64, String mimeType, String name, String text, String pkg) {
            try {
                Uri uri = saveToGallery(base64, mimeType, name);
                if (uri == null) uri = writeShare(base64, name);
                Intent send = imageIntent(uri, mimeType);
                if (pkg != null && !pkg.isEmpty() && installed(pkg)) {
                    send.setPackage(pkg);
                    runOnUiThread(() -> startActivity(send));
                } else {
                    if (pkg != null && !pkg.isEmpty()) toast("Aplikacioni nuk është i instaluar — zgjidh një tjetër");
                    Intent chooser = Intent.createChooser(send, "Ndaj");
                    chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    runOnUiThread(() -> startActivity(chooser));
                }
            } catch (Exception e) {
                toast("Ndarja nuk u krye");
            }
        }

        /** Story në Instagram: imazhi 9:16 ruhet në Galeri dhe hapet drejt e te "Story" e Instagram-it. */
        @JavascriptInterface
        public void instagramStory(String base64) {
            final String IG = "com.instagram.android";
            try {
                // kopje në Galeri (që imazhi të jetë gjithmonë aty), por Instagram-it i jepet skedari ynë i drejtpërdrejtë
                saveToGallery(base64, "image/jpeg", "story.jpg");
                if (!installed(IG)) { shareFileTo(base64, "image/jpeg", "story.jpg", "", ""); return; }
                final Uri uri = writeShare(base64, "story-" + System.currentTimeMillis() + ".jpg");
                grantUriPermission(IG, uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);

                // Si "Ndaj → Instagram Stories" nga Galeria: imazhi i plotë hapet si Story
                Intent story = imageIntent(uri, "image/jpeg");
                story.setClassName(IG, "com.instagram.share.handleractivity.StoryShareHandlerActivity");
                if (story.resolveActivity(getPackageManager()) == null) {
                    story = imageIntent(uri, "image/jpeg");
                    story.setPackage(IG);          // Instagram pyet: Postim / Story / Mesazh
                }
                final Intent go = story;
                runOnUiThread(() -> {
                    try { startActivity(go); } catch (Exception e) {
                        Intent alt = imageIntent(uri, "image/jpeg");
                        alt.setPackage(IG);
                        try { startActivity(alt); } catch (Exception ignored) { toast("Imazhi u ruajt në Galeri — zgjidhe te Story"); }
                    }
                });
            } catch (Exception e) {
                shareFileTo(base64, "image/jpeg", "story.jpg", "", "com.instagram.android");
            }
        }

        /** Tekst direkt te WhatsApp, Messenger, Telegram…; nëse mungon, zgjedhja e zakonshme. */
        @JavascriptInterface
        public void shareTextTo(String text, String pkg) {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_TEXT, text);
            if (pkg != null && !pkg.isEmpty() && installed(pkg)) {
                send.setPackage(pkg);
                runOnUiThread(() -> startActivity(send));
            } else {
                if (pkg != null && !pkg.isEmpty()) toast("Aplikacioni nuk është i instaluar — zgjidh një tjetër");
                runOnUiThread(() -> startActivity(Intent.createChooser(send, "Ndaj")));
            }
        }

        /** Lexon një faqe lajmesh (vetëm media.ngjallja.org dhe orthodoxalbania.org) dhe ia kthen JS-it: FSFetch(id, ok, tekst). */
        @JavascriptInterface
        public void fetchText(final String id, final String url) {
            new Thread(() -> {
                boolean ok = false;
                String text = "";
                java.net.HttpURLConnection c = null;
                try {
                    Uri u = Uri.parse(url);
                    if (!"https".equals(u.getScheme()) || !("media.ngjallja.org".equals(u.getHost()) || "orthodoxalbania.org".equals(u.getHost()) || updateHost(u.getHost()))) throw new SecurityException("host");
                    c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
                    c.setConnectTimeout(8000);
                    c.setReadTimeout(15000);
                    c.setUseCaches(false);
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) FjalaEShenjteApp/1.3");
                    c.setRequestProperty("Accept-Language", "sq,en;q=0.7");
                    if (c.getResponseCode() == 200) {
                        java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                        try (InputStream in = c.getInputStream()) {
                            byte[] buf = new byte[16384];
                            int n;
                            while ((n = in.read(buf)) > 0 && bo.size() < 3_000_000) bo.write(buf, 0, n);
                        }
                        text = bo.toString("UTF-8");
                        ok = true;
                    }
                } catch (Exception ignored) {
                } finally {
                    if (c != null) c.disconnect();
                }
                final String js = "window.FSFetch&&FSFetch(" + org.json.JSONObject.quote(id) + "," + ok + "," + org.json.JSONObject.quote(text) + ")";
                runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
            }).start();
        }

        @JavascriptInterface
        public void shareText(String text) {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("text/plain");
            send.putExtra(Intent.EXTRA_TEXT, text);
            runOnUiThread(() -> startActivity(Intent.createChooser(send, "Shpërndaj")));
        }
    }

    static String safe(String n) {
        return n.replaceAll("[^A-Za-z0-9._-]", "_");
    }
}
