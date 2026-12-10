"""Cotação de teste executada pelo lojista em uma sessão SSH na Oracle."""

import argparse
import getpass
import http.client
import json
import os
import re
import secrets
import sys
import tempfile
from decimal import Decimal
from pathlib import Path
from urllib.parse import urlencode


HOST = "sandbox.melhorenvio.com.br"
CALLBACK = "https://jopisportshop.web.app/integracoes/melhor-envio/retorno/"
CONFIG = Path.home() / ".config/jopi-sport/melhor-envio-sandbox"
SERVICES = {"1": "PAC", "2": "SEDEX"}


def post(path, payload, contact, token=None):
    headers = {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "User-Agent": f"Jopi Sport Frete ({contact})",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    conn = http.client.HTTPSConnection(HOST, timeout=30)
    try:
        conn.request("POST", path, json.dumps(payload), headers)
        response = conn.getresponse()
        if not 200 <= response.status < 300:
            raise ValueError(f"O Sandbox retornou HTTP {response.status} em {path}.")
        return json.load(response)
    finally:
        conn.close()


def read_credential(label):
    value = getpass.getpass(f"Cole o {label} ATUAL do aplicativo Sandbox e pressione Enter (oculto): ").strip()
    if not value or not value.isascii() or not value.isprintable() or re.search(r"\s", value):
        raise ValueError(f"{label} vazio ou inválido. Execute o teste novamente.")
    return value


def credentials(register):
    path = CONFIG / "aplicativo.json"
    client_id = None
    if not register:
        if path.exists():
            pair = json.loads(path.read_text())
            client_id = pair["client_id"]
            if client_id and pair.get("client_secret"):
                return client_id, pair["client_secret"]
        else:
            files = [CONFIG / "client-id", CONFIG / "client-secret"]
            if all(f.exists() for f in files):
                values = [f.read_text().strip() for f in files]
                if all(values):
                    return values
    client_id = client_id or read_credential("Client ID")
    secret = read_credential(f"Client Secret do ID {client_id}")
    CONFIG.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=CONFIG, delete=False) as saved:
        json.dump({"client_id": client_id, "client_secret": secret}, saved)
    os.replace(saved.name, path)
    return client_id, secret


def authorize(contact, client_id, secret):
    state = secrets.token_urlsafe(32)
    params = urlencode({
        "client_id": client_id, "redirect_uri": CALLBACK, "response_type": "code",
        "scope": "shipping-calculate", "state": state,
    })
    print(f"Abra este link no navegador e autorize a cotação:\nhttps://{HOST}/oauth/authorize?{params}")
    reply = getpass.getpass("Ao ver a página da Jopi Sport, copie o retorno e cole aqui. Se o Sandbox der erro, pressione Enter para encerrar: ")
    if not reply.strip():
        raise ValueError("Autorização encerrada antes da troca de credenciais.")
    receipt = json.loads(reply)
    if not isinstance(receipt, dict) or receipt.get("state") != state:
        raise ValueError("Este retorno não corresponde à sessão atual. Inicie o teste novamente.")
    code = receipt.get("code")
    if not isinstance(code, str) or not code:
        raise ValueError("O retorno não contém o código de autorização.")
    result = post("/oauth/token", {
        "grant_type": "authorization_code", "client_id": client_id,
        "client_secret": secret, "redirect_uri": CALLBACK, "code": code,
    }, contact)
    if not isinstance(result, dict) or not result.get("access_token"):
        raise ValueError("O Sandbox não confirmou a autorização.")
    return result["access_token"]


def quote(contact, token, value):
    return post("/api/v2/me/shipment/calculate", {
        "from": {"postal_code": "57074500"}, "to": {"postal_code": "01001000"},
        "services": ",".join(SERVICES),
        "products": [{
            "id": "camisa-teste", "quantity": 1, "width": 30, "length": 30,
            "height": 1, "weight": 0.250, "insurance_value": float(value),
        }],
    }, contact, token)


def show_rates(rates):
    if not isinstance(rates, list):
        raise ValueError("O Sandbox devolveu uma cotação em formato inesperado.")
    by_id = {str(rate.get("id")): rate for rate in rates if isinstance(rate, dict)}
    available = 0
    for service_id, name in SERVICES.items():
        rate = by_id.get(service_id, {})
        price = rate.get("custom_price") or rate.get("price")
        if rate.get("error") or price is None:
            print(f"{name}: indisponível para este pacote ou trecho.")
            continue
        interval = rate.get("custom_delivery_range") or rate.get("delivery_range") or {}
        days = rate.get("custom_delivery_time") or rate.get("delivery_time")
        if interval.get("min") is not None and interval.get("max") is not None:
            delivery = f'{interval["min"]} a {interval["max"]} dias úteis'
        elif days is not None:
            delivery = f"{days} dias úteis"
        else:
            delivery = "prazo não informado"
        amount = format(Decimal(str(price)), ".2f").replace(".", ",")
        print(f"{name}: R$ {amount} | {delivery}")
        available += 1
    return available


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--recadastrar", action="store_true",
                        help="Salva o Client ID e o Client Secret informados nesta sessão.")
    args = parser.parse_args()
    if not sys.stdin.isatty():
        raise ValueError("Execute este teste em uma sessão SSH interativa.")
    print("Sandbox | Uma camisa de 250 g | Maceió (57074-500) → São Paulo (01001-000)")
    client_id, secret = credentials(args.recadastrar)
    contact = input("E-mail de suporte [jopisportshop@gmail.com]: ").strip() or "jopisportshop@gmail.com"
    if not contact.isascii() or not re.fullmatch(r"[^\s@()]+@[^\s@()]+\.[^\s@()]+", contact):
        raise ValueError("Informe um e-mail de suporte válido.")
    token = authorize(contact, client_id, secret)
    value = input("Valor segurado usado na calculadora, em reais (ex.: 99,90): ").strip()
    if not re.fullmatch(r"[0-9]{1,7}([.,][0-9]{1,2})?", value):
        raise ValueError("Informe o valor segurado em reais, sem o símbolo R$.")
    rates = quote(contact, token, Decimal(value.replace(",", ".")))
    if not show_rates(rates):
        raise ValueError("Nenhuma modalidade disponível. Confira os serviços habilitados no Sandbox.")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        sys.exit("Teste interrompido.")
    except json.JSONDecodeError:
        sys.exit("Resposta inválida. Confira se copiou o retorno completo ou tente novamente.")
    except (OSError, ValueError, http.client.HTTPException, ArithmeticError) as error:
        sys.exit(str(error))
