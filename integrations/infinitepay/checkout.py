"""Checkout da loja. Somente a Oracle lê a credencial da InfinitePay."""
import json
import re
import sqlite3
import logging
import time
from collections import Counter
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock, Thread
from urllib.error import HTTPError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

from firebase_session import bearer

SITE = "https://jopisportshop.web.app"
BASE = "https://firestore.googleapis.com/v1/projects/jopisportshop/databases/(default)/documents"
API = "https://api.checkout.infinitepay.io"
KEY = (Path.home()/".config/jopi-sport/infinitepay/api-key").read_text().strip()
DATABASE = "/var/lib/jopi-pagamento/checkout.sqlite"
lock = Lock()


def request(url, headers, data=None, method=None):
    body = None if data is None else json.dumps(data).encode()
    req = Request(url, body, {**headers, "Content-Type": "application/json", "User-Agent":"JopiSport/1.0"}, method=method)
    with urlopen(req, timeout=12) as response:
        return json.load(response)


def unpack(value):
    kind, data = next(iter(value.items()))
    if kind == "mapValue":
        return {k:unpack(v) for k,v in data["fields"].items()}
    return int(data) if kind == "integerValue" else data


def read_order(path, auth):
    fields = request(BASE+"/orders/"+path, {"Authorization":auth})["fields"]
    return {k:unpack(v) for k,v in fields.items()}


def expire_order(document, auth):
    fields = document["fields"]
    name = document["name"]
    order_id = name.rsplit("/", 1)[1]
    quantities = Counter()
    first_line, last_line = {}, {}
    preorder = str(fields.get("shippingPolicy", {}).get("integerValue")) == "4"
    for i in range(0 if preorder else int(fields["lineCount"]["integerValue"])):
        line = read_order(f"{order_id}/items/{i}", auth)
        quantities[line["productId"]] += line["quantity"]
        first_line.setdefault(line["productId"], str(i))
        last_line[line["productId"]] = str(i)
    writes = [{
        "update": {"name": name, "fields": {
            "status": {"stringValue": "Cancelado"},
            "paymentState": {"stringValue": "Prazo encerrado"},
        }},
        "updateMask": {"fieldPaths": ["status", "paymentState"]},
        "currentDocument": {"updateTime": document["updateTime"]},
    }]
    root = name.rsplit("/orders/", 1)[0]
    if "campaign" in fields:
        campaign = fields["campaign"]["stringValue"]
        uid = fields["customerUid"]["stringValue"]
        writes.append({
            "update": {"name": f"{root}/couponUsage/{campaign}", "fields": {
                "orderId": {"stringValue": order_id}, "delta": {"integerValue": "-1"},
            }},
            "updateMask": {"fieldPaths": ["orderId", "delta"]},
            "updateTransforms": [{"fieldPath": path, "increment": {"integerValue": "-1"}}
                                 for path in ("total", f"clients.`{uid}`")],
            "currentDocument": {"exists": True},
        })
    for product, quantity in quantities.items():
        writes.append({
            "update": {"name": f"{root}/inventory/{product}", "fields": {
                "orderId": {"stringValue": order_id},
                "firstLine": {"stringValue": first_line[product]},
                "lastLine": {"stringValue": last_line[product]},
            }},
            "updateMask": {"fieldPaths": ["orderId", "firstLine", "lastLine"]},
            "updateTransforms": [{"fieldPath": "quantity", "increment": {"integerValue": str(quantity)}}],
            "currentDocument": {"exists": True},
        })
    request(BASE + ":commit", {"Authorization": auth}, {"writes": writes})


def expire_pending():
    auth = "Bearer " + bearer()
    query = {
        "from": [{"collectionId": "orders"}],
        "select": {"fields": [{"fieldPath": field} for field in ("status", "createdAt", "lineCount", "campaign", "customerUid", "shippingPolicy")]},
        "where": {"fieldFilter": {
            "field": {"fieldPath": "paymentState"}, "op": "EQUAL",
            "value": {"stringValue": "Aguardando pagamento"},
        }},
    }
    rows = request(BASE + ":runQuery", {"Authorization": auth}, {"structuredQuery": query})
    deadline = datetime.now(timezone.utc) - timedelta(hours=1)
    for row in rows:
        document = row.get("document")
        if not document:
            continue
        fields = document["fields"]
        if fields["status"]["stringValue"] not in ("Processando", "Recebido"):
            continue
        created = datetime.fromisoformat(fields["createdAt"]["timestampValue"].replace("Z", "+00:00"))
        if created <= deadline:
            try:
                expire_order(document, auth)
            except Exception as error:
                # Payment or admin edits can invalidate this snapshot. Retry on the next sweep.
                logging.warning("Reposição pendente: %s (%s)", document["name"].split("/")[-1], type(error).__name__)


def monitor_reservations():
    while True:
        try:
            expire_pending()
        except Exception as error:
            logging.error("Falha na consulta de reservas: %s", type(error).__name__)
        time.sleep(60)


def checkout_total(order, subtotal):
    extra = order["shipping"]["cents"]
    if order.get("shippingPolicy") == 4:
        extra = 4990 if order["units"] < 3 else 0
        if order["shipping"] != {"name": "Sob encomenda", "cents": 0, "days": None, "importFeeCents": extra}:
            raise ValueError("Revise a taxa de importação da encomenda.")
    # O percentual foi validado pelo Firestore na reserva, antes de qualquer alteração do cupom.
    code = order["coupon"]
    percent = order.get("couponPercent", 10 if code == "JOPI10" else 0)
    if type(percent) is not int or not 0 <= percent <= 99 or bool(code) != bool(percent):
        raise ValueError("Desconto inválido.")
    pix = 5 if order["payment"] == "Pix" else 0
    if order.get("discountPolicy") == 2:
        subtotal -= (subtotal * pix + 50) // 100
        return subtotal - (subtotal * percent + 50) // 100 + extra
    # Pedidos antigos mantêm a regra vigente quando foram criados.
    percent = min(99, percent + pix) if order.get("campaign") else max(percent, pix)
    return subtotal - (subtotal * percent + 50) // 100 + extra


def checkout(order_id, auth):
    if not auth.startswith("Bearer "):
        raise ValueError("Entre na conta para pagar.")
    order = read_order(order_id,auth)
    if order.get("paymentState") != "Aguardando pagamento" or order["status"] == "Cancelado":
        raise ValueError("Este pedido não está disponível para pagamento.")
    expiry = datetime.fromisoformat(order["createdAt"].replace("Z","+00:00")) + timedelta(hours=1)
    if datetime.now(timezone.utc) >= expiry:
        raise ValueError("Prazo de pagamento encerrado. Consulte a loja.")
    with lock, sqlite3.connect(DATABASE) as db:
        row = db.execute("select url from payments where id=?", (order_id,)).fetchone()
        if row and row[0]:
            return {"url":row[0]}
        lines = [read_order(order_id+"/items/"+str(i),auth) for i in range(order["lineCount"])]
        if order.get("shippingPolicy") == 4 and sum(line["quantity"] for line in lines) != order["units"]:
            raise ValueError("Quantidade de camisas divergente.")
        subtotal = sum(l["quantity"] * l["unitCents"] for l in lines)
        pix = order["payment"] == "Pix"
        total = checkout_total(order, subtotal)
        method = "pix" if pix else "credit_card"
        db.execute("insert or ignore into payments(id,cents,method) values(?,?,?)",(order_id,total,method))
        db.commit()
        payload = {"handle":"jopisportshop","order_nsu":order_id,
                   "items":[{"quantity":1,"price":total,"description":"Pedido "+order_id+" com entrega"}],
                   "redirect_url":SITE+"/conta/","webhook_url":"https://163.176.5.170/pagamento/confirmar",
                   "options":{"single_payment":True,"valid_until":expiry.isoformat(timespec="seconds"),
                              "assured_installments":3,"require_delivery_address":False,"payment_methods_enabled":[method]}}
        link = request(API+"/links",{"X-Api-Key":KEY},payload)["url"]
        parsed = urlparse(link)
        if parsed.scheme != "https" or parsed.hostname not in {"checkout.infinitepay.io","pay.infinitepay.io","link.infinitepay.io"}:
            raise ValueError("Endereço de pagamento inesperado.")
        db.execute("update payments set url=? where id=?",(link,order_id))
        return {"url":link}


def confirm(order_id, data):
    with sqlite3.connect(DATABASE) as db:
        row = db.execute("select cents, method from payments where id=?", (order_id,)).fetchone()
    if not row:
        raise ValueError("Pedido desconhecido.")
    lookup = {"handle":"jopisportshop","order_nsu":order_id,"slug":data["invoice_slug"],"transaction_nsu":data["transaction_nsu"]}
    result = request(API+"/payment_check",{"X-Api-Key":KEY},lookup)
    if result.get("success") is not True or result.get("paid") is not True or result.get("amount") != row[0] or result.get("paid_amount",0) < row[0] or result.get("capture_method") != row[1]:
        raise ValueError("Pagamento sem confirmação.")
    headers = {"Authorization":"Bearer "+bearer()}
    paid = {"stringValue":"Pago"}
    name = BASE.split("/v1/", 1)[1]+"/orders/"+order_id
    # O primeiro commit grava a confirmação e o horário do Firestore juntos.
    # Para pedidos já encaminhados, preserve o andamento. Repetições só podem
    # reafirmar um pagamento existente, sem regravar a data.
    for set_status, timestamp in [(True, True), (False, True), (False, False)]:
        fields = {"paymentState": paid}
        if set_status:
            fields["status"] = paid
        write = {"update": {"name": name, "fields": fields},
                 "updateMask": {"fieldPaths": list(fields)},
                 "currentDocument": {"exists": True}}
        if timestamp:
            write["updateTransforms"] = [{"fieldPath": "paidAt", "setToServerValue": "REQUEST_TIME"}]
        try:
            request(BASE+":commit", headers, {"writes": [write]})
            return {"success": True}
        except HTTPError as error:
            if error.code != 403 or not timestamp:
                raise


class Handler(BaseHTTPRequestHandler):
    def reply(self,status,data):
        self.send_response(status)
        if self.headers.get("Origin") in {SITE,"https://jopisportshop.firebaseapp.com"}:
            self.send_header("Access-Control-Allow-Origin",self.headers["Origin"])
        self.send_header("Access-Control-Allow-Headers","Authorization, Content-Type")
        self.send_header("Access-Control-Allow-Methods","POST, OPTIONS")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Type","application/json")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def do_OPTIONS(self):
        self.reply(200,{})

    def do_POST(self):
        try:
            size = int(self.headers.get("Content-Length",0))
            if not 0 < size <= 16384:
                raise ValueError()
            data = json.loads(self.rfile.read(size))
            oid = data["order_nsu"]
            if not re.fullmatch(r"JOP-[0-9]{4}-[0-9]{4}-[0-9]{4}",oid):
                raise ValueError()
            if self.path == "/pagamento/checkout":
                result = checkout(oid,self.headers.get("Authorization",""))
            elif self.path == "/pagamento/confirmar":
                result = confirm(oid,data)
            else:
                return self.reply(404,{})
            self.reply(200,result)
        except (TypeError, ValueError, KeyError):
            self.reply(400,{"error":"Confira o pedido e o prazo de pagamento."})
        except HTTPError as err:
            self.reply(403 if err.code in (401,403) else 503,{"error":"Não foi possível concluir a solicitação."})
        except Exception:
            self.reply(503,{"error":"Serviço temporariamente indisponível."})

    def log_message(self,*args):
        pass


if __name__ == "__main__":
    with sqlite3.connect(DATABASE) as db:
        db.execute("create table if not exists payments(id text primary key,cents integer not null,method text not null,url text)")
    Thread(target=monitor_reservations, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1",8767), Handler).serve_forever()
