"""Valida e instala o token de produção no servidor da loja."""
import json
import os
import tempfile
from decimal import Decimal, InvalidOperation
from getpass import getpass
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def validate(token):
    package = {"width": 30, "length": 30, "height": 1, "weight": 0.25}
    payload = {"from": {"postal_code": "57074500"}, "to": {"postal_code": "01001000"},
               "services": "1,2", "package": package}
    request = Request("https://api.superfrete.com/api/v0/calculator",
                      data=json.dumps(payload).encode(), headers={
                          "Authorization": "Bearer " + token, "Accept": "application/json",
                          "Content-Type": "application/json",
                          "User-Agent": "JopiSport/1.0 (jopisportshop@gmail.com)"})
    try:
        with urlopen(request, timeout=20) as response:
            options = json.load(response)
    except HTTPError as error:
        raise SystemExit(f"SuperFrete respondeu HTTP {error.code}. Token não salvo.")
    except (TimeoutError, URLError, ValueError):
        raise SystemExit("Falha na consulta à SuperFrete. Token não salvo.")
    services = []
    for row in options if isinstance(options, list) else []:
        if not isinstance(row, dict) or row.get("has_error") or row.get("error"):
            continue
        name = {"1": "PAC", "2": "SEDEX"}.get(str(row.get("id")))
        try:
            price = Decimal(str(row["price"]))
            days = int(row["delivery_time"])
            if name and price.is_finite() and price > 0 and days >= 0:
                services.append(f"{name} — R$ {price:.2f}, {days} dia(s) útil(eis)")
        except (KeyError, InvalidOperation, ValueError, TypeError):
            continue
    if not services:
        raise SystemExit("A consulta não retornou PAC ou SEDEX. Token não salvo.")
    return services


def main():
    os.umask(0o077)
    token = getpass("Cole o token de PRODUÇÃO da SuperFrete (oculto): ").strip()
    if not token or not token.isascii() or any(char.isspace() for char in token):
        raise SystemExit("Confira o token copiado.")
    services = validate(token)
    directory = Path.home() / ".config" / "jopi-sport" / "superfrete"
    directory.mkdir(parents=True, exist_ok=True, mode=0o700)
    directory.chmod(0o700)
    with tempfile.NamedTemporaryFile(mode="w", dir=directory, delete=False) as temporary:
        temporary.write(token + "\n")
    os.replace(temporary.name, directory / "production-token")
    print(*services, sep="\n")
    print("Cotação de produção confirmada. Token salvo na Oracle.")


if __name__ == "__main__":
    main()
