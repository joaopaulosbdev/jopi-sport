"""Cotação para a sacola. O Nginx termina o HTTPS e limita as consultas."""
import json
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import BoundedSemaphore

from shipping_rates import quote
from order_rates import save_rates

ORIGINS = {"https://jopisportshop.web.app", "https://jopisportshop.firebaseapp.com"}
available = BoundedSemaphore(4)


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        origin = self.headers.get("Origin")
        if origin in ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Vary", "Origin")
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get("Origin") not in ORIGINS:
            return self.reply(403, {})
        match = re.fullmatch(r"/frete/([0-9]{8})/([0-9]{1,3})", self.path)
        if not match:
            return self.reply(400, {"error": "Confira o CEP e a quantidade."})
        if not available.acquire(blocking=False):
            return self.reply(429, {"error": "Aguarde um instante e tente novamente."})
        try:
            options = quote(match[1], int(match[2]), self.server.token, production=True)
            if options:
                save_rates(match[1], int(match[2]), options)
        except ValueError:
            return self.reply(422, {"error": "Confira o CEP e a quantidade."})
        except Exception:
            return self.reply(503, {"error": "Frete indisponível. Tente novamente."})
        finally:
            available.release()
        self.reply(200, {"options": options})

    def log_message(self, *_):
        pass


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8766), Handler) as server:
        server.token = (Path.home() / ".config/jopi-sport/superfrete/production-token").read_text().strip()
        if not server.token:
            raise SystemExit("Token de produção ausente.")
        server.serve_forever()
