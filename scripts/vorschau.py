"""Zeigt die Seite lokal unter http://localhost:8350. Kann anders als "python -m http.server"
auch Teile einer Datei senden, sonst lässt sich im Musikvideo nicht vorspulen."""
import os
import re
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Seite(SimpleHTTPRequestHandler):
    rest = None  # noch zu sendende Bytes bei einer Teilanfrage

    def send_head(self):
        self.rest = None
        pfad = self.translate_path(self.path)
        bereich = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        if not bereich or not os.path.isfile(pfad):
            return super().send_head()
        groesse = os.path.getsize(pfad)
        start = int(bereich[1])
        ende = min(int(bereich[2] or groesse - 1), groesse - 1)
        if start > ende:
            self.send_error(416)
            return None
        datei = open(pfad, "rb")
        datei.seek(start)
        self.rest = ende - start + 1
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(pfad))
        self.send_header("Content-Range", f"bytes {start}-{ende}/{groesse}")
        self.send_header("Content-Length", str(self.rest))
        self.end_headers()
        return datei

    def copyfile(self, quelle, ziel):
        try:
            if self.rest is None:
                super().copyfile(quelle, ziel)
                return
            while self.rest > 0 and (stueck := quelle.read(min(65536, self.rest))):
                ziel.write(stueck)
                self.rest -= len(stueck)
        except ConnectionError:
            pass  # Browser brechen beim Vorspulen alte Anfragen ab

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8350
    wurzel = Path(__file__).resolve().parent.parent
    print(f"http://localhost:{port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), partial(Seite, directory=str(wurzel))).serve_forever()
