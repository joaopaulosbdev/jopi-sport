import json
import re
from decimal import Decimal, InvalidOperation
from functools import lru_cache
from urllib.request import Request, urlopen


def fetch_json(url, payload=None, token=None):
    headers = {"Accept": "application/json", "User-Agent": "JopiSport/1.0 (jopisportshop@gmail.com)"}
    body = None
    if payload is not None:
        headers.update({"Authorization": "Bearer " + token, "Content-Type": "application/json"})
        body = json.dumps(payload).encode()
    with urlopen(Request(url, data=body, headers=headers), timeout=15) as response:
        return json.load(response)


@lru_cache(maxsize=512)
def is_local(cep):
    address = fetch_json(f"https://viacep.com.br/ws/{cep}/json/")
    if address.get("erro"):
        raise ValueError("CEP não encontrado. Confira o endereço.")
    if not address.get("ibge"):
        raise RuntimeError("Consulta de município indisponível")
    return address["ibge"] == "2704302"


def quote(cep, quantity, token, *, production=False):
    if not isinstance(cep, str) or not re.fullmatch(r"[0-9]{8}", cep):
        raise ValueError("Informe os oito dígitos do CEP.")
    if type(quantity) is not int or not 1 <= quantity <= 594:
        raise ValueError("Quantidade inválida.")
    if quantity >= 4:
        return [{"name": "Frete grátis", "cents": 0, "days": None}]
    if is_local(cep):
        return [{"name": "Entrega local em Maceió", "cents": 0, "days": None}]
    host = "api.superfrete.com" if production else "sandbox.superfrete.com"
    rows = fetch_json(f"https://{host}/api/v0/calculator", {
        "from": {"postal_code": "57074500"}, "to": {"postal_code": cep},
        "services": "1,2", "package": {"width": 30, "length": 30,
                                       "height": quantity, "weight": quantity * 0.25}
    }, token)
    options = []
    for row in rows:
        name = {"1": "PAC", "2": "SEDEX"}.get(str(row.get("id")))
        if not name or row.get("has_error") or row.get("error"):
            continue
        try:
            price = Decimal(str(row["price"]))
            days = int(row["delivery_time"])
            if price.is_finite() and price > 0 and days >= 0:
                options.append({"name": name, "cents": int(round(price * 100)), "days": days})
        except (KeyError, ValueError, TypeError, InvalidOperation):
            continue
    return sorted(options, key=lambda option: option["cents"])
