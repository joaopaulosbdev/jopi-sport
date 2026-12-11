"""Sessão Firebase limitada pelas regras à confirmação de pagamentos."""
import json
import os
import tempfile
import time
from pathlib import Path
from threading import Lock
from urllib.parse import urlencode
from urllib.request import Request, urlopen

SESSION = Path("/var/lib/jopi-pagamento/firebase-session.json")
UID = "infinitepay-oracle-v1"
lock = Lock()
access_token = ""
renew_at = 0


def store_session(api_key, refresh_token):
    with tempfile.NamedTemporaryFile(mode="w", dir=SESSION.parent, delete=False) as temp:
        json.dump({"apiKey": api_key, "refreshToken": refresh_token}, temp)
    os.replace(temp.name, SESSION)


def bearer():
    global access_token, renew_at
    with lock:
        if time.monotonic() < renew_at:
            return access_token
        current = json.loads(SESSION.read_text())
        body = urlencode({"grant_type": "refresh_token", "refresh_token": current["refreshToken"]}).encode()
        request = Request("https://securetoken.googleapis.com/v1/token?key=" + current["apiKey"], data=body)
        with urlopen(request, timeout=10) as response:
            session = json.load(response)
        if session["user_id"] != UID:
            raise RuntimeError("Identidade inesperada.")
        if session["refresh_token"] != current["refreshToken"]:
            store_session(current["apiKey"], session["refresh_token"])
        access_token = session["id_token"]
        renew_at = time.monotonic() + int(session["expires_in"]) - 120
        return access_token


