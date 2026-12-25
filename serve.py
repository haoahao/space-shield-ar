# 本機測試用：啟動網頁並打開瀏覽器。只開放這台電腦連線。
import functools, http.server, os, sys, threading, webbrowser

class Handler(http.server.SimpleHTTPRequestHandler):
    # Windows 的登錄檔有時把 .js 當成純文字，會讓網頁一片空白，所以在這裡固定
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8',
                      '.mind': 'application/octet-stream'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass

root = os.path.dirname(os.path.abspath(__file__))
for port in range(8000, 8010):
    try:
        server = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Handler, directory=root)); break
    except OSError: continue
else: sys.exit('8000 到 8009 的連接埠都被占用了，請關掉其他程式再試。')
url = f'http://localhost:{port}/'
print(f'已啟動：{url}\n關掉這個視窗就會停止。', flush=True)
if '--no-browser' not in sys.argv: threading.Timer(0.6, webbrowser.open, [url]).start()
try: server.serve_forever()
except KeyboardInterrupt: pass
