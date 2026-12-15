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
    if is_local(cep):
        return [{"name": "Entrega local em Maceió", "cents": 0, "days": None}]
    host = "api.superfrete.com" if production else "sandbox.superfrete.com"
    services = {"1": "PAC", "2": "SEDEX", "3": "Jadlog"}
    rows = fetch_json(f"https://{host}/api/v0/calculator", {
        "from": {"postal_code": "57074500"}, "to": {"postal_code": cep},
        "services": ",".join(services), "package": {"width": 30, "length": 30,
                                       "height": quantity, "weight": quantity * 0.25}
    }, token)
    options = {}
    for row in rows:
        name = services.get(str(row.get("id")))
        if not name or row.get("has_error") or row.get("error"):
            continue
        try:
            price = Decimal(str(row["price"]))
            days = int(row["delivery_time"])
            if not price.is_finite() or price <= 0 or days < 0:
                continue
            cents = int(round(price * 100))
            if cents and (name not in options or (cents, days) < options[name]):
                options[name] = (cents, days)
        except (KeyError, ValueError, TypeError, InvalidOperation, OverflowError):
            continue
    # Compare os custos antes de zerar a tarifa do cliente. Desempate pelo prazo.
    ranked = sorted(options, key=options.get)
    if quantity >= 3:
        ranked = ranked[:1]
    return [{"name": name, "cents": 0 if quantity >= 3 else options[name][0],
             "days": options[name][1]} for name in ranked]
