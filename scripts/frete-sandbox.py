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


def credential(filename, label):
    path = CONFIG / filename
    value = path.read_text().strip() if path.exists() else ""
    if value and value.isascii() and value.isprintable() and not re.search(r"\s", value):
        return value
    value = getpass.getpass(f"Cole o {label} ATUAL do aplicativo Sandbox e pressione Enter (oculto): ").strip()
    if not value or not value.isascii() or not value.isprintable() or re.search(r"\s", value):
        raise ValueError(f"{label} vazio ou inválido. Execute o teste novamente.")
    CONFIG.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=CONFIG, delete=False) as saved:
        saved.write(value + "\n")
    os.replace(saved.name, path)
    return value


def authorize(contact, client_id, secret):
    state = secrets.token_urlsafe(32)
    params = urlencode({
        "client_id": client_id, "redirect_uri": CALLBACK, "response_type": "code",
        "scope": "shipping-calculate", "state": state,
    })
    print(f"Abra este link no navegador e autorize a cotação:\nhttps://{HOST}/oauth/authorize?{params}")
    receipt = json.loads(getpass.getpass("Cole o retorno do Firebase aqui e pressione Enter (ele fica oculto): "))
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
    parser.add_argument("--token-do-painel", action="store_true",
                        help="Solicita um token do Sandbox no terminal para testar somente a cotação.")
    args = parser.parse_args()
    if not sys.stdin.isatty():
        raise ValueError("Execute este teste em uma sessão SSH interativa.")
    print("Sandbox | Uma camisa de 250 g | Maceió (57074-500) → São Paulo (01001-000)")
    contact = input("E-mail de suporte cadastrado no aplicativo: ").strip()
    if not contact.isascii() or not re.fullmatch(r"[^\s@()]+@[^\s@()]+\.[^\s@()]+", contact):
        raise ValueError("Informe um e-mail de suporte válido.")
    value = input("Valor segurado usado na calculadora, em reais (ex.: 99,90): ").strip()
    if not re.fullmatch(r"[0-9]{1,7}([.,][0-9]{1,2})?", value):
        raise ValueError("Informe o valor segurado em reais, sem o símbolo R$.")
    if args.token_do_painel:
        token = getpass.getpass("Cole o token de cotação do painel Sandbox e pressione Enter (oculto): ").strip()
        if not token or not token.isascii() or not token.isprintable() or re.search(r"\s", token):
            raise ValueError("Copie o token completo gerado em Permissões de Acesso do Sandbox.")
    else:
        client_id = credential("client-id", "Client ID")
        secret = credential("client-secret", "Client Secret")
        token = authorize(contact, client_id, secret)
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
