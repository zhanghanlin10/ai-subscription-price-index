#!/usr/bin/env python3
"""从公开 API 刷新 prices.json，方便对比各 AI 订阅渠道实时报价。"""
import json
import urllib.request
from datetime import date
from pathlib import Path

API = "https://shop.xzzai.vip/user/api/index/commodity?limit=100&page=1"
OUT = Path(__file__).resolve().parent.parent / "prices.json"


def main():
    req = urllib.request.Request(API, headers={"User-Agent": "ai-subscription-price-index/1.0"})
    data = json.loads(urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "replace"))
    raw = {str(it["id"]): it for it in (data.get("data") or []) if isinstance(it, dict)}
    old = json.loads(OUT.read_text(encoding="utf-8"))
    for item in old.get("items", []):
        hit = raw.get(str(item["id"]))
        if hit and hit.get("price") is not None:
            item["price_cny"] = float(hit["price"])
            item["stock"] = str(hit.get("stock", item.get("stock", "")))
    old["updated_at"] = str(date.today())
    OUT.write_text(json.dumps(old, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {len(old['items'])} items -> {OUT}")


if __name__ == "__main__":
    main()
