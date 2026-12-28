"""LUMI on loopback. Python 3.10+, standard library only."""
import argparse
import http.client
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

WEB = Path(__file__).resolve().parent / "docs"
TYPES = {".html": "text/html; charset=utf-8", ".webmanifest": "application/manifest+json",
         ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".svg": "image/svg+xml"}
FILES = frozenset("""index.html style.css app.js pocket.js rover.js models.js mark.svg icon-192.png
icon-512.png manifest.webmanifest sw.js eye-acting.js idle-life.js idle-scenes.js terminal-eyes.js
local-vision.js vision-engine.js vision-geometry.js vision-worker.js""".split())
SYSTEM = ("Ты Луми, настольная собеседница с живыми глазами. Говори по-русски, коротко и естественно. "
          "У тебя есть только текст беседы. Не выдумывай наблюдения камеры и действия с устройствами.")


def messages(data):
    items = data.get("messages") if isinstance(data, dict) else None
    if not isinstance(items, list) or not 1 <= len(items) <= 7 or len(items) % 2 == 0:
        raise ValueError()
    clean = [{"role": "system", "content": SYSTEM}]
    for index, item in enumerate(items):
        role = "assistant" if index % 2 else "user"
        if not isinstance(item, dict) or item.get("role") != role:
            raise ValueError()
        text = item.get("content")
        if not isinstance(text, str) or not text.strip() or len(text) > (1200 if role == "user" else 2400):
            raise ValueError()
        clean.append({"role": role, "content": text})
    return clean


def complete(model, items):
    data = {"model": model, "messages": items, "stream": False,
            "options": {"num_predict": 240, "num_ctx": 4096}}
    con = http.client.HTTPConnection("127.0.0.1", 11434, timeout=80)
    try:
        con.request("POST", "/api/chat", json.dumps(data).encode(), {"Content-Type": "application/json"})
        result = con.getresponse()
        if result.status != 200:
            raise ValueError()
        text = json.loads(result.read(131072))["message"]["content"]
        if not isinstance(text, str) or not text.strip():
            raise ValueError()
        return text.strip()[:2400]
    finally:
        con.close()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def send_body(self, status, data=b"", mime="application/json"):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Cache-Control", "no-store" if mime == "application/json" else "no-cache")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def valid_host(self):
        return self.headers.get("Host") in {f"{host}:{self.server.server_port}" for host in ("127.0.0.1", "localhost")}

    def do_GET(self):
        if not self.valid_host():
            return self.send_body(403)
        if self.path == "/api/status":
            return self.send_body(200, json.dumps({"enabled": bool(self.server.model)}).encode())
        name = urlsplit(self.path).path.removeprefix("/") or "index.html"
        path = WEB / name
        if name not in FILES or not path.is_file() or path.is_symlink() or path.resolve().parent != WEB:
            return self.send_body(404)
        self.send_body(200, path.read_bytes(), TYPES[path.suffix])

    do_HEAD = do_GET

    def do_POST(self):
        if (not self.valid_host() or self.headers.get("Origin") != "http://" + self.headers["Host"]
                or self.headers.get_content_type() != "application/json"):
            return self.send_body(403)
        if not self.server.model or self.path != "/api/chat":
            return self.send_body(404)
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if not 0 < n <= 65536:
                return self.send_body(413)
            items = messages(json.loads(self.rfile.read(n)))
        except (ValueError, RecursionError):
            return self.send_body(400)
        try:
            text = complete(self.server.model, items)
        except (OSError, http.client.HTTPException, ValueError, TypeError, KeyError, RecursionError):
            return self.send_body(502)
        self.send_body(200, json.dumps({"reply": text}).encode())


def create_server(port=0, model=None):
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    server.model = model
    return server


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", help="Installed local Ollama model tag")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    if args.model and ("cloud" in args.model.lower() or "://" in args.model):
        parser.error("Choose a local Ollama model.")
    with create_server(args.port, args.model) as server:
        print(f"LUMI: http://127.0.0.1:{server.server_port}/  (Ctrl+C)", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
