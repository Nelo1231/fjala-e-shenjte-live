package android.print;

import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;

import java.io.File;

/**
 * Shkruan direkt në një skedar PDF përmbajtjen e WebView-së (pa dialogun e printimit).
 * Klasa është në paketën android.print sepse konstruktorët e LayoutResultCallback / WriteResultCallback
 * janë të dukshëm vetëm brenda kësaj pakete.
 */
public class PdfPrint {

    public interface Done { void ok(File f); void fail(String why); }

    private final PrintAttributes attrs;

    public PdfPrint(PrintAttributes attrs) { this.attrs = attrs; }

    public void print(final PrintDocumentAdapter adapter, final File out, final Done cb) {
        adapter.onStart();
        adapter.onLayout(null, attrs, new CancellationSignal(), new PrintDocumentAdapter.LayoutResultCallback() {
            @Override
            public void onLayoutFinished(PrintDocumentInfo info, boolean changed) {
                try {
                    final ParcelFileDescriptor fd = ParcelFileDescriptor.open(out,
                            ParcelFileDescriptor.MODE_CREATE | ParcelFileDescriptor.MODE_TRUNCATE | ParcelFileDescriptor.MODE_READ_WRITE);
                    adapter.onWrite(new PageRange[]{PageRange.ALL_PAGES}, fd, new CancellationSignal(), new PrintDocumentAdapter.WriteResultCallback() {
                        @Override
                        public void onWriteFinished(PageRange[] pages) {
                            try { fd.close(); } catch (Exception ignored) { }
                            adapter.onFinish();
                            if (out.length() > 0) cb.ok(out); else cb.fail("bosh");
                        }

                        @Override
                        public void onWriteFailed(CharSequence error) {
                            try { fd.close(); } catch (Exception ignored) { }
                            adapter.onFinish();
                            cb.fail(String.valueOf(error));
                        }

                        @Override
                        public void onWriteCancelled() {
                            try { fd.close(); } catch (Exception ignored) { }
                            adapter.onFinish();
                            cb.fail("anuluar");
                        }
                    });
                } catch (Exception e) {
                    adapter.onFinish();
                    cb.fail(String.valueOf(e));
                }
            }

            @Override
            public void onLayoutFailed(CharSequence error) { adapter.onFinish(); cb.fail(String.valueOf(error)); }

            @Override
            public void onLayoutCancelled() { adapter.onFinish(); cb.fail("anuluar"); }
        }, null);
    }
}
