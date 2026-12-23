#!/usr/bin/env python3
"""Public Purse data builder.

Reads Find a Tender (the UK's official public procurement notices, Open
Government Licence) and writes small JSON files for the page:

  data/today.json      every signed contract revealed today (UK time)
  data/yesterday.json  the same for the previous day
  data/league.json     category league tables for the financial year so far
  data/league_store.json  running totals behind the league (not loaded by the page)

Run with no arguments (the GitHub Action does this every 15 minutes), or
  python3 build_data.py backfill 2026-04-01 2026-12-22
to rebuild the league from a date range.  Standard library only.
"""
import re, json, os, sys, time, socket, urllib.request, urllib.error, datetime as dt
socket.setdefaulttimeout(60)
from zoneinfo import ZoneInfo

API = "https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages"
UK = ZoneInfo("Europe/London")
DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
BIG = 1_000_000          # contracts at or above this drop into the basket
FY_START = "2026-04-01"  # financial year the league covers

# CPV division (first two digits) -> category key
CATS = {
    "45": "build", "43": "build", "44": "build",
    "79": "advice", "66": "advice", "75": "advice",
    "72": "it", "48": "it", "30": "it", "32": "it", "64": "it",
    "71": "design",
    "85": "health", "33": "health",
    "80": "school",
    "50": "repair", "51": "repair", "42": "repair", "31": "repair",
    "90": "waste",
    "09": "energy", "65": "energy", "41": "energy", "76": "energy",
    "34": "transport", "60": "transport", "63": "transport", "16": "transport",
    "73": "science", "38": "science",
    "15": "food", "55": "food", "03": "food",
    "35": "security",
    "70": "property", "77": "property",
    "92": "leisure", "37": "leisure",
}
CAT_LABEL = {
    "build": "Building work", "advice": "Advice & admin", "it": "IT & software",
    "design": "Engineering & design", "health": "Health & care", "school": "Education & training",
    "repair": "Repairs & machinery", "waste": "Waste & cleaning", "energy": "Energy & water",
    "transport": "Transport", "science": "Science & research", "food": "Food & catering",
    "security": "Defence & security", "property": "Property & grounds", "leisure": "Leisure & culture",
    "other": "Everything else",
}

PLAIN_METHOD = {
    "Open procedure": "Open competition: any supplier could bid.",
    "Below threshold - open competition": "Small contract, open competition: any supplier could bid.",
    "Competitive flexible procedure": "Competition run to a process the buyer designed.",
    "Award under framework": "Picked from a pre-approved list of suppliers (a framework).",
    "Below threshold - award under framework": "Small contract picked from a pre-approved list of suppliers (a framework).",
    "Direct award": "Awarded directly, with no competition. The buyer had to publish its legal reason first.",
    "Below threshold - without competition": "Small contract awarded without competition, which the rules allow below the value thresholds.",
    "Below threshold - limited competition": "Small contract: a few invited suppliers competed.",
    "Below threshold - unknown": "Small contract; how the supplier was chosen isn't stated.",
}
PLAIN_REASON = {
    "singleSuppliersTechnicalReasons": "only one supplier can do it, for technical reasons",
    "singleSuppliersIntellectualPropertyExclusiveRights": "only one supplier holds the rights needed",
    "singleSuppliersUniqueWorkArtPerformance": "it is a unique work of art or performance",
    "additionalRepeatExtensionPartialReplacement": "it extends or adds to what the current supplier already provides",
    "additionalRepeatFurtherFollowingCompetitiveProcedure": "it repeats work first won in a competition",
    "urgency": "extreme urgency",
    "switchingDirectAward": "an earlier competition failed, so the buyer switched to a direct award",
    "defenceSecurityOperational": "a defence or security operational need",
    "prototypesDevelopment": "it is prototype or development work",
    "userChoice": "the person using the service chose the provider",
    "protectLife": "to protect life or public health",
    "commodities": "it is a commodity bought on a market",
    "advantageousTerms": "unusually good terms, such as from a supplier being wound up",
    "zeroValueContracts": "it costs the public nothing",
    "defenceAndSecurityCertainServices": "certain defence and security services",
}


# ---------------------------------------------------------------- fetching
def get_json(url, tries=6):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "PublicPurse/1.0 (github.com/padtrk/PublicPurse)"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            wait = 5 * (i + 1) if e.code == 429 else 3 * (i + 1)
        except Exception:
            wait = 3 * (i + 1)
        time.sleep(wait)
    raise RuntimeError("could not fetch " + url)


def fetch_window(frm, to, each, _seen=None):
    """Call each(release) once for every release updated between two UK-aware datetimes.

    The API's page cursor sometimes repeats the same page forever, so windows are
    split in half whenever a cursor gets stuck."""
    seen = set() if _seen is None else _seen
    f = frm.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")
    t = to.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")
    url = f"{API}?updatedFrom={f}&updatedTo={t}&limit=100"
    n = 0
    while url:
        d = get_json(url) or {}
        rel = d.get("releases", [])
        fresh = [r for r in rel if r["id"] not in seen]
        for r in fresh:
            seen.add(r["id"]); each(r); n += 1
        url = (d.get("links") or {}).get("next")
        time.sleep(0.25)
        if url and rel and not fresh:          # stuck cursor
            if to - frm > dt.timedelta(minutes=2):
                mid = frm + (to - frm) / 2
                return n + fetch_window(frm, mid, each, seen) + fetch_window(mid, to, each, seen)
            print(f"warning: stuck cursor at {frm}", file=sys.stderr)
            break
    return n


# ---------------------------------------------------------------- reading a notice
def notice_type(r):
    for group in (r.get("contracts") or [], r.get("awards") or [], [r.get("tender") or {}]):
        for o in group:
            for d in o.get("documents") or []:
                if d.get("id") == r["id"] and d.get("noticeType"):
                    return d["noticeType"]
    return None


def is_signed_contract(r):
    if r.get("tag") != ["award", "contract"]:
        return False
    basis = ((r.get("tender") or {}).get("legalBasis") or {}).get("id")
    if basis == "2023/54":
        return notice_type(r) == "UK7"
    return True   # older rules: contract award notices are published after signing


def is_framework(r):
    return bool(((r.get("tender") or {}).get("techniques") or {}).get("hasFrameworkAgreement"))


def values(r):
    vs = [c["value"] for c in r.get("contracts") or [] if (c.get("value") or {}).get("amount")]
    return vs or [a["value"] for a in r.get("awards") or [] if (a.get("value") or {}).get("amount")]


def foreign(r):
    """'KZT 107,689,655' when the price isn't in pounds, else None."""
    other = [v for v in values(r) if (v.get("currency") or "GBP") != "GBP"]
    return f"{other[0]['currency']} {sum(v['amount'] for v in other):,.0f}" if other else None


def amount(r):
    """Agreed price in pounds. None if there isn't one, or if it is in another currency."""
    v = sum(x["amount"] for x in values(r))
    return round(v, 2) if v and not foreign(r) else None


# ---------------------------------------------------------------- prices to check
# Notices someone has read and found to be right go here, e.g. "123456-2026".
PRICE_OK = set()


def price_check(i):
    """Why a price should be checked by a person before it is added to a total, or None.

    This never says a price is wrong. It says the notice gives a reason to look."""
    v, title = i.get("v") or 0, i.get("title") or ""
    if i["id"] in PRICE_OK:
        return None
    if (i.get("method") or "").startswith("Below threshold") and v > (5.4e6 if i["cat"] in ("build", "repair") else 1e6):
        return "The notice describes this as a small, below-threshold contract, but the price is far too big for one. One of the two may be wrong."
    care = i["cat"] == "health" and re.search(r"\bnhs\b|\bicb\b|health|integrated care", i["buyer"], re.I)
    if v >= 1e9 and not care:
        return "Prices of £1bn or more are held back until someone has read the notice. It could be a typing error, or a ceiling for a whole programme rather than the sum agreed."
    if v >= 2e7 and len(i["sup"]) >= 3 and re.search(
            r"framework|dynamic purchasing|\bdps\b|dynamic market|(select|standing) list|approved contractor", title, re.I):
        return "The title reads like a shared list of suppliers, so the price may be a ceiling for all of them together, not a sum agreed."
    return None


def first_cpv(r):
    for a in r.get("awards") or []:
        for it in a.get("items") or []:
            for c in (it.get("additionalClassifications") or []) + ([it["classification"]] if it.get("classification") else []):
                if c.get("scheme") == "CPV":
                    return c["id"], c.get("description") or ""
    c = (r.get("tender") or {}).get("classification") or {}
    if c.get("scheme") == "CPV":
        return c["id"], c.get("description") or ""
    return None, ""


def suppliers(r):
    ids = []
    for a in r.get("awards") or []:
        for s in a.get("suppliers") or []:
            if s.get("id") not in [x["id"] for x in ids]:
                ids.append({"id": s.get("id"), "n": (s.get("name") or "").strip()})
    out = []
    for s in ids:
        ch = None
        sid = s["id"] or ""
        if sid.startswith("GB-COH-"):
            ch = sid[7:]
        else:
            for p in r.get("parties") or []:
                if p.get("id") == sid:
                    for ad in p.get("additionalIdentifiers") or []:
                        if ad.get("scheme") == "GB-COH":
                            ch = ad.get("id")
        out.append({"n": s["n"], "ch": ch, "key": ("CH" + ch) if ch else s["n"].upper()})
    return out


def iso_day(s):
    try:
        return dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
    except Exception:
        return None


def slim(r):
    """The small record the page needs for one signed contract."""
    t = r.get("tender") or {}
    old = (t.get("legalBasis") or {}).get("id") != "2023/54"
    method = t.get("procurementMethodDetails") or ""
    above = any(c.get("aboveThreshold") for c in (r.get("contracts") or []) + (r.get("awards") or []))
    signed = None
    for c in r.get("contracts") or []:
        if c.get("dateSigned"):
            signed = c["dateSigned"]
    if not signed:
        for a in r.get("awards") or []:
            if a.get("date"):
                signed = a["date"]
    pub = iso_day(r["date"])
    sd = iso_day(signed) if signed else None
    cpv, cpvdesc = first_cpv(r)
    sup = suppliers(r)
    if method == "Direct award" or (old and t.get("procurementMethod") == "direct"):
        flag = "nocontest"
    elif method == "Below threshold - without competition":
        flag = "small"
    else:
        flag = None
    if old and not method:
        method = {"open": "Open procedure", "selective": "Restricted competition",
                  "limited": "Negotiated with chosen suppliers", "direct": "Direct award"}.get(t.get("procurementMethod"), "")
    desc = " ".join((t.get("description") or "").split())
    return {
        "id": r["id"], "ocid": r.get("ocid"),
        "url": f"https://www.find-tender.service.gov.uk/Notice/{r['id']}",
        "t": pub.astimezone(UK).isoformat(timespec="minutes") if pub else r["date"],
        "signed": sd.date().isoformat() if sd else None,
        "lag": (pub.date() - sd.date()).days if (pub and sd) else None,
        "buyer": ((r.get("buyer") or {}).get("name") or "").strip(),
        "sup": [{"n": s["n"], "ch": s["ch"]} for s in sup],
        "title": (t.get("title") or "").strip(),
        "desc": desc[:300] + ("…" if len(desc) > 300 else ""),
        "v": amount(r), "cur": foreign(r),
        "cat": CATS.get((cpv or "")[:2], "other"),
        "what": cpvdesc,
        "method": method,
        "plain": PLAIN_METHOD.get(method, "How the supplier was chosen isn't stated." if not method else method + "."),
        "flag": flag,
        "above": above,
        "old": old,
        "withheld": any("WITHHELD" in s["n"].upper() for s in sup),
        "bids": None, "reason": None, "enriched": False,
    }


def enrich(item):
    """Look up the whole procurement to find bid counts and any direct-award reason."""
    rec = get_json(f"{API}/{item['ocid']}") if item.get("ocid") else None
    item["enriched"] = True
    if not rec:
        return
    bids, reasons = [], []
    for r in rec.get("releases", []):
        for s in (r.get("bids") or {}).get("statistics") or []:
            if s.get("measure") == "bids" and isinstance(s.get("value"), (int, float)):
                bids.append(int(s["value"]))
        for c in (r.get("tender") or {}).get("procurementMethodRationaleClassifications") or []:
            if c.get("id") in PLAIN_REASON and PLAIN_REASON[c["id"]] not in reasons:
                reasons.append(PLAIN_REASON[c["id"]])
    if bids:
        item["bids"] = min(bids)
    if reasons:
        item["reason"] = "; ".join(reasons)


# ---------------------------------------------------------------- league
def load(path, default):
    try:
        with open(path) as f:
            return json.load(f)
    except Exception:
        return default


def save(path, obj, pretty=False):
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1 if pretty else None, separators=None if pretty else (",", ":"))
    os.replace(tmp, path)


def fold(store, r):
    """Add one signed contract (raw release) to the running league totals."""
    if r["id"] in store["ids"] or is_framework(r):
        return
    store["ids"][r["id"]] = 1
    v = amount(r) or 0
    cpv, _ = first_cpv(r)
    cat = CATS.get((cpv or "")[:2], "other")
    sup = suppliers(r)
    if not sup:
        return
    share = v / len(sup)
    for s in sup:
        if "WITHHELD" in s["n"].upper():
            continue
        row = store["cats"].setdefault(cat, {}).setdefault(s["key"], [s["n"], 0, 0, s["ch"]])
        row[1] = round(row[1] + share, 2)
        row[2] += 1


def render_league(store):
    out = {"from": FY_START, "through": store.get("through"), "cats": {}}
    for cat, sups in store["cats"].items():
        rows = [{"n": v[0], "v": v[1], "c": v[2], "ch": v[3]} for v in sups.values()]
        out["cats"][cat] = {
            "label": CAT_LABEL.get(cat, cat),
            "total": round(sum(x["v"] for x in rows)),
            "contracts": sum(x["c"] for x in rows),
            "byValue": sorted(rows, key=lambda x: -x["v"])[:5],
            "byCount": sorted(rows, key=lambda x: (-x["c"], -x["v"]))[:5],
        }
    return out


def new_store():
    return {"through": None, "ids": {}, "cats": {}}


def fill_league(store, upto_day, max_days=None):
    """Fold every signed contract revealed up to and including upto_day (a date)."""
    start = dt.date.fromisoformat(store["through"]) + dt.timedelta(days=1) if store.get("through") else dt.date.fromisoformat(FY_START)
    days = 0
    d = start
    while d <= upto_day:
        if max_days is not None and days >= max_days:
            break
        frm = dt.datetime.combine(d, dt.time(0), UK)
        to = frm + dt.timedelta(days=1)
        n = fetch_window(frm, to, lambda r: fold(store, r) if is_signed_contract(r) else None)
        store["through"] = d.isoformat()
        print(f"league: {d} ({n} releases)", file=sys.stderr)
        days += 1
        d += dt.timedelta(days=1)


# ---------------------------------------------------------------- the 15-minute run
def run():
    os.makedirs(DATA, exist_ok=True)
    now = dt.datetime.now(UK)
    today = now.date()
    tpath, ypath = os.path.join(DATA, "today.json"), os.path.join(DATA, "yesterday.json")
    cur = load(tpath, None)
    if cur and cur.get("date") != today.isoformat():
        for i in cur["items"]:
            i["check"] = price_check(i)
        save(ypath, cur)
        cur = None
    if not cur:
        cur = {"date": today.isoformat(), "items": [], "frameworks": [], "fetchedTo": None}
    start = dt.datetime.combine(today, dt.time(0), UK)
    frm = start
    if cur.get("fetchedTo"):
        frm = max(start, dt.datetime.fromisoformat(cur["fetchedTo"]) - dt.timedelta(minutes=10))
    known = {i["id"] for i in cur["items"]} | {f["id"] for f in cur["frameworks"]}
    fresh = []

    def take(r):
        if r["id"] in known or not is_signed_contract(r):
            return
        known.add(r["id"])
        if is_framework(r):
            cur["frameworks"].append({"id": r["id"], "url": f"https://www.find-tender.service.gov.uk/Notice/{r['id']}",
                                      "buyer": ((r.get("buyer") or {}).get("name") or "").strip(),
                                      "title": ((r.get("tender") or {}).get("title") or "").strip(), "v": amount(r)})
        else:
            fresh.append(slim(r))

    fetch_window(frm, now, take)
    cur["items"].extend(fresh)
    # look up bid counts / reasons for the competitive and no-contest contracts, a few per run
    todo = [i for i in cur["items"] if not i["enriched"] and (i["flag"] == "nocontest" or i["method"] in
            ("Open procedure", "Competitive flexible procedure", "Below threshold - open competition"))]
    for i in todo[:60]:
        try:
            enrich(i)
        except Exception as e:
            print("enrich failed", i["id"], e, file=sys.stderr)
        time.sleep(0.3)
    for i in cur["items"]:
        if not i["enriched"] and i not in todo:
            i["enriched"] = True     # nothing to look up
    cur["items"].sort(key=lambda i: i["t"])
    for i in cur["items"]:
        i["check"] = price_check(i)
    cur["fetchedTo"] = now.isoformat(timespec="seconds")
    cur["generated"] = now.isoformat(timespec="seconds")
    save(tpath, cur)

    spath, lpath = os.path.join(DATA, "league_store.json"), os.path.join(DATA, "league.json")
    store = load(spath, None) or new_store()
    yday = today - dt.timedelta(days=1)
    if store.get("through") != yday.isoformat() and not os.environ.get("SKIP_LEAGUE"):
        # one day at a time, saved as it goes: if the source stops answering, today's contracts still get published
        for _ in range(7):
            if store.get("through") == yday.isoformat():
                break
            try:
                fill_league(store, yday, max_days=1)
            except Exception as e:
                print("league paused:", e, file=sys.stderr)
                store = load(spath, None) or new_store()   # drop the half-finished day
                break
            save(spath, store)
            save(lpath, render_league(store))
    print(f"{len(fresh)} new contracts; {len(cur['items'])} today; league through {store.get('through')}")


def backfill(frm, to):
    os.makedirs(DATA, exist_ok=True)
    spath, lpath = os.path.join(DATA, "league_store.json"), os.path.join(DATA, "league.json")
    store = load(spath, None) or new_store()
    if not store.get("through"):
        store["through"] = (dt.date.fromisoformat(frm) - dt.timedelta(days=1)).isoformat()
    end = dt.date.fromisoformat(to)
    while dt.date.fromisoformat(store["through"]) < end:
        fill_league(store, end, max_days=7)
        save(spath, store)
        save(lpath, render_league(store))


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "backfill":
        backfill(sys.argv[2], sys.argv[3])
    else:
        run()
