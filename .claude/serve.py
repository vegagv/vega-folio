"""Local preview server for the portfolio.

Same as `python3 -m http.server`, but tells the browser never to cache, so a refresh
always loads the latest HTML, CSS and JS while you're editing.
Usage: python3 .claude/serve.py [port]   (run from the project folder)
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8411
    root = Path(__file__).resolve().parent.parent  # the project folder
    handler = partial(NoCacheHandler, directory=str(root))
    print(f"Serving {root} at http://localhost:{port} (no caching)")
    ThreadingHTTPServer(("", port), handler).serve_forever()
