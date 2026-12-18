#!/usr/bin/env python3
"""Episode 1 tracker: one file per item and one file per log entry.

Why split: when every agent edited one big tracker.json (and the generated
STATUS.md), almost every branch conflicted with every other branch. Now two
branches only collide if they change the same field of the same item.

Layout (docs/episodes/ep01_tracker/):
  meta.json          episode, statuses, tracks, scenes (rarely changes)
  items/<ID>.json    one item per file
  log/<name>.json    one handoff entry per file (never edit old ones)
  tracker.json       GENERATED, git-ignored (for the dashboard upload)
  STATUS.md          GENERATED, git-ignored (readable summary)

Usage:
  python3 scripts/ep01_tracker.py check            # validate the split files
  python3 scripts/ep01_tracker.py status           # validate, then write STATUS.md + tracker.json
  python3 scripts/ep01_tracker.py log --who "Astra · section 10" --did "..." --next "..."
  python3 scripts/ep01_tracker.py absorb OLD.json [--base GIT_REV]
      Bring changes from an old single-file tracker.json (e.g. a branch made
      before the split) into the split files. With --base, only items and log
      entries that OLD.json changed since GIT_REV's tracker.json are taken.
"""
import argparse
import json
import re
import subprocess
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
ROOT = REPO / "docs" / "episodes" / "ep01_tracker"
META = ROOT / "meta.json"
ITEMS = ROOT / "items"
LOGS = ROOT / "log"
OUT_JSON = ROOT / "tracker.json"
STATUS = ROOT / "STATUS.md"
LEGACY_PATH = "docs/episodes/ep01_tracker/tracker.json"

READY = {"done", "built"}
WHO = {"Dozlo", "Dippa", "Both", "—"}
FIELDS = ["id", "track", "title", "who", "priority", "status", "scenes",
          "where", "next", "notes", "owner", "updated"]
# Optional: "lead" (who the agreed plan gives the work to), "depends" (ids of
# items this one waits on) and "order" (sort position inside its track).
LEADS = {"Claude", "Astra", "Claude + Astra", "Astra + Claude", "Gemini", "Todd", "—"}
META_KEYS = ["episode", "source", "statuses", "tracks", "scenes"]


def dump(obj):
    return json.dumps(obj, indent=2, ensure_ascii=False) + "\n"


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def safe_name(text):
    return re.sub(r"[^A-Za-z0-9._-]+", "-", text).strip("-")[:60] or "entry"


def item_path(item_id):
    return ITEMS / f"{safe_name(item_id)}.json"


def load():
    meta = read_json(META)
    items = []
    for p in sorted(ITEMS.glob("*.json")):
        item = read_json(p)
        item["_file"] = p.name
        items.append(item)
    track_pos = {k: n for n, k in enumerate(meta["tracks"])}
    items.sort(key=lambda i: (track_pos.get(i.get("track"), 999), i.get("order", 10**6), i.get("id", "")))
    log = [read_json(p) for p in sorted(LOGS.glob("*.json"))]
    dates = [i.get("updated", "") for i in items] + [e.get("date", "") for e in log]
    t = {k: meta[k] for k in META_KEYS if k in meta}
    t["updated"] = max(d for d in dates if d) if any(dates) else ""
    t["items"] = items
    t["log"] = log
    return t


def check(t):
    errors = []
    scene_ids = {s["n"] for s in t["scenes"]}
    seen = set()
    for i, item in enumerate(t["items"]):
        tag = item.get("id", item.get("_file", f"item #{i}"))
        missing = [f for f in FIELDS if f not in item]
        if missing:
            errors.append(f"{tag}: missing {', '.join(missing)}")
            continue
        if item["_file"] != item_path(item["id"]).name:
            errors.append(f"{tag}: file should be named {item_path(item['id']).name}, not {item['_file']}")
        if item["id"] in seen:
            errors.append(f"{tag}: duplicate id")
        seen.add(item["id"])
        if item["status"] not in t["statuses"]:
            errors.append(f"{tag}: unknown status {item['status']!r}")
        if item["track"] not in t["tracks"]:
            errors.append(f"{tag}: unknown track {item['track']!r}")
        if item["who"] not in WHO:
            errors.append(f"{tag}: who must be one of {sorted(WHO)}")
        bad = [s for s in item["scenes"] if s not in scene_ids]
        if bad:
            errors.append(f"{tag}: unknown scenes {bad}")
        if item["status"] == "in_progress" and not item["owner"]:
            errors.append(f"{tag}: in_progress needs an owner")
        if item.get("lead", "—") not in LEADS:
            errors.append(f"{tag}: lead must be one of {sorted(LEADS)}")
    for item in t["items"]:
        unknown = [d for d in item.get("depends", []) if d not in seen]
        if unknown:
            errors.append(f"{item.get('id')}: depends on unknown ids {unknown}")
        if item.get("id") in item.get("depends", []):
            errors.append(f"{item['id']}: depends on itself")
    for s in t["scenes"]:
        if s["background"] not in seen:
            errors.append(f"scene {s['n']}: background {s['background']!r} is not an item id")
    if not t.get("log"):
        errors.append("log is empty")
    for e in t["log"]:
        if not all(k in e for k in ("date", "who", "did", "next")):
            errors.append(f"log entry {e.get('date')} {e.get('who')}: needs date, who, did, next")
    return errors


def status_md(t):
    items = t["items"]
    by_id = {i["id"]: i for i in items}
    c = Counter(i["status"] for i in items)
    ready = sum(c[s] for s in READY)
    out = [f"# {t['episode']} — production status", "",
           "Generated by `python3 scripts/ep01_tracker.py status` from `items/`, `log/` and `meta.json`. "
           "Git-ignored; do not commit or edit by hand.", "",
           f"**{ready} of {len(items)} items ready** · " + " · ".join(f"{k}: {c[k]}" for k in t["statuses"] if c[k]), "",
           "## By area", "", "| Area | Ready | Total |", "| --- | --- | --- |"]
    for key, name in t["tracks"].items():
        group = [i for i in items if i["track"] == key]
        out.append(f"| {name} | {sum(i['status'] in READY for i in group)} | {len(group)} |")
    out += ["", "## By scene", "", "| # | Scene | Background | Ready | Needed | Still to do |", "| --- | --- | --- | --- | --- | --- |"]
    for s in t["scenes"]:
        group = [i for i in items if s["n"] in i["scenes"] and i["track"] != "prep"]
        todo = [i["id"] for i in group if i["status"] not in READY]
        bg = by_id[s["background"]]
        out.append(f"| {s['n']} | {s['title']} ({s['start']}) | {s['background']} ({bg['status']}) | "
                   f"{len(group) - len(todo)} | {len(group)} | {', '.join(todo) or '—'} |")
    out += ["", "## Open items", ""]
    for key, name in t["tracks"].items():
        group = [i for i in items if i["track"] == key and i["status"] not in READY]
        if not group:
            continue
        out += [f"### {name}", "", "| ID | Item | Who | Status | Lead | Owner | Waits on | Next step |",
                "| --- | --- | --- | --- | --- | --- | --- | --- |"]
        for i in group:
            waits = [d for d in i.get("depends", []) if by_id[d]["status"] not in READY]
            out.append(f"| {i['id']} | {i['title']} | {i['who']} | {i['status']} | {i.get('lead') or '—'} | "
                       f"{i['owner'] or '—'} | {', '.join(waits) or '—'} | {i['next']} |")
        out.append("")
    out += ["## Last handoffs", ""]
    for e in t["log"][-3:][::-1]:
        out += [f"**{e['date']} · {e['who']}**", "", f"- Did: {e['did']}", f"- Next: {e['next']}", ""]
    return "\n".join(out)


def combined(t):
    out = {k: v for k, v in t.items() if k != "items"}
    out["items"] = [{k: v for k, v in i.items() if not k.startswith("_")} for i in t["items"]]
    out = {k: out[k] for k in ["episode", "source", "updated", "statuses", "tracks", "scenes", "items", "log"] if k in out}
    return out


def write_log(entry, stamp=None):
    LOGS.mkdir(exist_ok=True)
    stamp = stamp or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H%M%S")
    path = LOGS / f"{stamp}-{safe_name(entry['who'])}.json"
    n = 2
    while path.exists():
        path = LOGS / f"{stamp}-{safe_name(entry['who'])}-{n}.json"
        n += 1
    path.write_text(dump(entry), encoding="utf-8")
    return path


def strip(item):
    return {k: v for k, v in item.items() if not k.startswith("_")}


def absorb(old_path, base_rev):
    old = read_json(old_path)
    base = None
    if base_rev:
        try:
            raw = subprocess.run(["git", "show", f"{base_rev}:{LEGACY_PATH}"], cwd=REPO, check=True,
                                 capture_output=True, text=True).stdout
            base = json.loads(raw)
        except subprocess.CalledProcessError:
            sys.exit(f"{base_rev} has no {LEGACY_PATH}")
    base_items = {i["id"]: i for i in (base or {}).get("items", [])}
    changed = 0
    if base is None or any(old.get(k) != base.get(k) for k in META_KEYS):
        meta = read_json(META) if META.exists() else {}
        for k in META_KEYS:
            if k in old and (base is None or old.get(k) != base.get(k)):
                meta[k] = old[k]
        META.write_text(dump(meta), encoding="utf-8")
    ITEMS.mkdir(exist_ok=True)
    for n, item in enumerate(old["items"]):
        if base is not None and base_items.get(item["id"]) == item:
            continue
        path = item_path(item["id"])
        current = read_json(path) if path.exists() else {}
        new = dict(item)
        if "order" in current:
            new["order"] = current["order"]
        elif base is None:
            new["order"] = (n + 1) * 10
        if base is not None and item["id"] in base_items:
            # three-way per field: keep main's value where this branch didn't change it
            new = dict(current) if current else dict(item)
            for k in set(item) | set(base_items[item["id"]]):
                if item.get(k) != base_items[item["id"]].get(k):
                    if k in item:
                        new[k] = item[k]
                    else:
                        new.pop(k, None)
        if new != current:
            path.write_text(dump(new), encoding="utf-8")
            changed += 1
            print(f"item {item['id']}: {'updated' if current else 'added'}")
    removed = [i for i in base_items if i not in {x['id'] for x in old['items']}]
    for rid in removed:
        if item_path(rid).exists():
            item_path(rid).unlink()
            print(f"item {rid}: removed")
    existing = [read_json(p) for p in LOGS.glob("*.json")] if LOGS.exists() else []
    base_log = (base or {}).get("log", [])
    added = 0
    for n, e in enumerate(old.get("log", [])):
        if e in existing or e in base_log:
            continue
        if base is None:
            stamp = f"{e.get('date', 'undated')}-{n:03d}"
        else:
            stamp = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H%M%S") + f"-{added:02d}"
        write_log(e, stamp)
        added += 1
    print(f"absorbed {old_path}: {changed} item files written, {len(removed)} removed, {added} log entries added")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd")
    sub.add_parser("check")
    sub.add_parser("status")
    lg = sub.add_parser("log")
    lg.add_argument("--who", required=True)
    lg.add_argument("--did", required=True)
    lg.add_argument("--next", required=True)
    lg.add_argument("--date", default=datetime.now(timezone.utc).strftime("%Y-%m-%d"))
    ab = sub.add_parser("absorb")
    ab.add_argument("old")
    ab.add_argument("--base")
    args = ap.parse_args()
    cmd = args.cmd or "check"

    if cmd == "log":
        p = write_log({"date": args.date, "who": args.who, "did": args.did, "next": args.next})
        print(f"wrote {p.relative_to(REPO)}")
        return
    if cmd == "absorb":
        absorb(args.old, args.base)
        cmd = "check"

    t = load()
    errors = check(t)
    if errors:
        print("\n".join(errors))
        sys.exit(1)
    if cmd == "status":
        STATUS.write_text(status_md(t), encoding="utf-8")
        OUT_JSON.write_text(dump(combined(t)), encoding="utf-8")
        print(f"wrote {STATUS.relative_to(REPO)} and {OUT_JSON.relative_to(REPO)} (both git-ignored)")
    print(f"ok: {len(t['items'])} items, {len(t['scenes'])} scenes, {len(t['log'])} log entries")


if __name__ == "__main__":
    main()
