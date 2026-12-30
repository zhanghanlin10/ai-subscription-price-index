#!/usr/bin/env python3
"""从店铺商品详情页 HTML 同步最新价格与库存到 prices.json。"""
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import json
from pathlib import Path
import re
import urllib.request

OUT = Path(__file__).resolve().parent.parent / "prices.json"
PRICE_RE = re.compile(r'green-price-band"?[\s\S]{0,400}?[￥¥]\s*([\d.]+)')
VAR_ITEM_RE = re.compile(r'setVar\("_var_item",\s*(\{.*?\})\s*\);', re.S)


def fetch_item(item):
    url = f"https://shop.xzzai.vip/item/{item['id']}"
    req = urllib.request.Request(url, headers={"User-Agent": "ai-subscription-price-index/2.0"})
    try:
        html = urllib.request.urlopen(req, timeout=25).read().decode("utf-8", "ignore")
    except Exception:
        return item
    if "该商品暂未上架" in html:
        item["stock"] = "已下架"
        return item
    m = PRICE_RE.search(html)
    if m:
        item["price_cny"] = float(m.group(1))
    vm = VAR_ITEM_RE.search(html)
    if vm:
        try:
            vi = json.loads(vm.group(1))
            if "is_stock" in vi:
                item["stock"] = "有货" if vi["is_stock"] else "已售罄"
        except json.JSONDecodeError:
            pass
    return item


def main():
    old = json.loads(OUT.read_text(encoding="utf-8"))
    with ThreadPoolExecutor(max_workers=6) as pool:
        updated = list(pool.map(fetch_item, old.get("items", [])))
    old["items"] = updated
    old["updated_at"] = str(date.today())
    OUT.write_text(json.dumps(old, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {len(updated)} items -> {OUT}")


if __name__ == "__main__":
    main()
