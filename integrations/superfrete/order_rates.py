"""Espelho privado das tarifas que as regras de pedidos podem aceitar."""
import json
import time
from collections import OrderedDict
from datetime import datetime, timezone
from threading import Lock
from urllib.request import Request, urlopen

from firebase_session import bearer

BASE = "https://firestore.googleapis.com/v1/projects/jopisportshop/databases/(default)/documents"
cache = OrderedDict()
lock = Lock()


def save_rates(cep, quantity, options):
    document = f"{cep}-{quantity}"
    fields = {"options": {"arrayValue": {"values": [
        {"mapValue": {"fields": {
            "name": {"stringValue": option["name"]},
            "cents": {"integerValue": str(option["cents"])},
            "days": {"nullValue": None} if option["days"] is None else {"integerValue": str(option["days"])}
        }}} for option in options
    ]}}, "expires": {"timestampValue": datetime.fromtimestamp(time.time() + 1800, timezone.utc).isoformat()}}
    with lock:
        recent = cache.get(document)
        if recent and recent[0] > time.monotonic() and recent[1] == options:
            return
    request = Request(f"{BASE}/shippingRates/{document}", method="PATCH",
                      data=json.dumps({"fields": fields}).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + bearer()})
    with urlopen(request, timeout=8) as response:
        response.read()
    with lock:
        cache[document] = (time.monotonic() + 300, options)
        cache.move_to_end(document)
        if len(cache) > 512:
            cache.popitem(last=False)
