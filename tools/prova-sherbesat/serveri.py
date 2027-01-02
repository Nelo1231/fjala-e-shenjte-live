# Shërbyes lokal i provës: py srv_sh.py <dosja> <porta> [sw]  — vetëm 127.0.0.1, pa cache; pa service worker përveç me «sw»
import http.server, os, sys, gzip
ROOT, PORT, SW = sys.argv[1], int(sys.argv[2]), "sw" in sys.argv[3:]
NOSW = b"self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',(e)=>e.waitUntil(self.registration.unregister()));"
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def end_headers(s):
        s.send_header("Cache-Control", "no-store"); super().end_headers()
    def do_GET(s):
        if not SW and s.path.split("?")[0] == "/sw.js":
            s.send_response(200); s.send_header("Content-Type", "text/javascript"); s.send_header("Content-Length", str(len(NOSW))); s.end_headers(); s.wfile.write(NOSW); return
        super().do_GET()
    def log_message(s, *a): pass
class S(http.server.ThreadingHTTPServer):
    daemon_threads = True; request_queue_size = 128
S(("127.0.0.1", PORT), H).serve_forever()
