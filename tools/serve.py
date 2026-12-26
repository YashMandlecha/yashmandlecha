"""Local preview at http://127.0.0.1:8765. Like GitHub Pages, it serves blog.html at /blog."""
import http.server, os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = super().translate_path(path)
        return p + '.html' if not os.path.exists(p) and os.path.isfile(p + '.html') else p

http.server.ThreadingHTTPServer(('127.0.0.1', 8765), Handler).serve_forever()
