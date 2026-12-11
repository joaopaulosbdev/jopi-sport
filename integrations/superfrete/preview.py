"""Servidor de cotação de testes, acessível por túnel SSH."""
import json
import re
from shipping_rates import quote
from getpass import getpass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "http://localhost:3080")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get("Origin") != "http://localhost:3080":
            return self.reply(403, {})
        match = re.fullmatch(r"/frete/([0-9]{8})/([0-9]{1,3})", self.path)
        if not match:
            return self.reply(400, {"error": "Confira o CEP e a quantidade."})
        try:
            options = quote(match[1], int(match[2]), self.server.token)
        except ValueError as error:
            return self.reply(422, {"error": str(error)})
        except Exception:
            return self.reply(503, {"error": "Consulta indisponível. Tente novamente."})
        self.reply(200, {"options": options})

    def log_message(self, *_):
        pass


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8765), Handler) as server:
        server.token = getpass("Token de testes da SuperFrete (oculto): ").strip()
        if not server.token:
            raise SystemExit("Token obrigatório.")
        print("Cotação pronta. Mantenha esta janela aberta.", flush=True)
        server.serve_forever()

