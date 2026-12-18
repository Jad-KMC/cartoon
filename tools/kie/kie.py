#!/usr/bin/env python3
"""Small kie.ai image-generation client for the Koala & Baby Duck world kit.

Python 3 + requests only. Reads KIE_API_KEY from the environment and never prints,
logs, or commits it. Enforces per-call credit caps, a session USD budget via
tools/kie/ledger.jsonl, and refuses rejected talking-head models.
"""
import argparse
import datetime as dt
import json
import mimetypes
import os
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

try:
    import requests as _requests
except ImportError:
    _requests = None


def _ssl_context() -> ssl.SSLContext:
    for candidate in ("/etc/ssl/cert.pem", "/private/etc/ssl/cert.pem"):
        if os.path.exists(candidate):
            return ssl.create_default_context(cafile=candidate)
    try:
        import certifi  # type: ignore
        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context()

API_BASE = "https://api.kie.ai/api/v1"
UPLOAD_URL = "https://kieai.redpandaai.co/api/file-stream-upload"
CREDIT_USD = 0.005

HERE = Path(__file__).resolve().parent
LEDGER_PATH = HERE / "ledger.jsonl"

# Estimated credits per image (1 credit ~= $0.005). Used for pre-flight cap checks.
MODEL_CREDITS = {
    "nano-banana-2": {"1K": 8, "2K": 12, "4K": 18},
    "nano-banana-pro": {"1K": 18, "2K": 18, "4K": 24},
    "nano-banana-2-1": {"1K": 4, "2K": 6, "4K": 9},
    "nano-banana-edit": {"1K": 4, "2K": 6, "4K": 9},
}

# Talking-head models are rejected for the show and blocked unconditionally.
BLOCKED_MODEL_TOKENS = (
    "omnihuman",
    "kling-avatar",
    "kling_avatar",
    "infinitetalk",
    "infinite-talk",
    "heygen",
    "hedra",
    "liveportrait",
    "sadtalker",
)

VALID_SIZES = ("1K", "2K", "4K")
VALID_FORMATS = ("png", "jpg")


def utc_now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def get_api_key() -> str:
    key = os.environ.get("KIE_API_KEY", "").strip()
    if not key:
        sys.exit("ERROR: KIE_API_KEY environment variable is not set.")
    return key


def auth_headers(api_key: str) -> dict:
    return {"Authorization": f"Bearer {api_key}"}


def check_model_allowed(model: str) -> None:
    low = model.lower()
    for tok in BLOCKED_MODEL_TOKENS:
        if tok in low:
            sys.exit(f"ERROR: model '{model}' is blocked (talking-head models are rejected for the show).")


def estimate_credits(model: str, size: str) -> int:
    table = MODEL_CREDITS.get(model)
    if table and size in table:
        return table[size]
    # Conservative fallback for unknown models
    return {"1K": 12, "2K": 18, "4K": 24}.get(size, 20)


def read_session_spent_usd(ledger_path: Path, session_hours: float) -> float:
    if not ledger_path.exists():
        return 0.0
    cutoff = dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=session_hours)
    total = 0.0
    for raw in ledger_path.read_text(encoding="utf-8").splitlines():
        s = raw.strip()
        if not s:
            continue
        try:
            row = json.loads(s)
        except json.JSONDecodeError:
            continue
        t_str = row.get("time", "")
        try:
            t = dt.datetime.fromisoformat(t_str.replace("Z", "+00:00"))
        except ValueError:
            continue
        if t >= cutoff:
            total += float(row.get("costUsd", 0.0))
    return total


def append_ledger(row: dict) -> None:
    LEDGER_PATH.parent.mkdir(parents=True, exist_ok=True)
    with LEDGER_PATH.open("a", encoding="utf-8") as f:
        f.write(json.dumps(row, ensure_ascii=False) + "\n")


def _http_get_json(url: str, headers: dict, params: dict | None = None, timeout: int = 30):
    if _requests is not None:
        resp = _requests.get(url, headers=headers, params=params, timeout=timeout)
        resp.raise_for_status()
        return resp.json()
    if params:
        url = f"{url}?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers=headers, method="GET")
    with urllib.request.urlopen(req, timeout=timeout, context=_ssl_context()) as r:
        return json.loads(r.read().decode("utf-8"))


def _http_post_json(url: str, headers: dict, body: dict, timeout: int = 60):
    if _requests is not None:
        resp = _requests.post(url, headers={**headers, "Content-Type": "application/json"}, json=body, timeout=timeout)
        resp.raise_for_status()
        return resp.json()
    raw = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(url, data=raw, headers={**headers, "Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=timeout, context=_ssl_context()) as r:
        return json.loads(r.read().decode("utf-8"))


def _http_get_bytes(url: str, timeout: int = 120) -> bytes:
    if _requests is not None:
        resp = _requests.get(url, timeout=timeout)
        resp.raise_for_status()
        return resp.content
    req = urllib.request.Request(url, method="GET")
    with urllib.request.urlopen(req, timeout=timeout, context=_ssl_context()) as r:
        return r.read()


def _http_post_multipart(url: str, headers: dict, fields: dict, file_field: str, file_path: Path, mime: str, timeout: int = 60):
    if _requests is not None:
        with file_path.open("rb") as fh:
            files = {file_field: (file_path.name, fh, mime)}
            resp = _requests.post(url, headers=headers, files=files, data=fields, timeout=timeout)
        resp.raise_for_status()
        return resp.json()
    boundary = f"----kie{uuid.uuid4().hex}"
    chunks: list[bytes] = []
    for k, v in fields.items():
        chunks.append(
            f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode("utf-8")
        )
    chunks.append(
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"{file_field}\"; filename=\"{file_path.name}\"\r\n"
        f"Content-Type: {mime}\r\n\r\n".encode("utf-8")
    )
    chunks.append(file_path.read_bytes())
    chunks.append(f"\r\n--{boundary}--\r\n".encode("utf-8"))
    payload = b"".join(chunks)
    req = urllib.request.Request(
        url,
        data=payload,
        headers={**headers, "Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout, context=_ssl_context()) as r:
        return json.loads(r.read().decode("utf-8"))


def fetch_balance(api_key: str) -> float:
    payload = _http_get_json(f"{API_BASE}/chat/credit", headers=auth_headers(api_key), timeout=30)
    # kie.ai returns {"code": 200, "msg": "success", "data": <credits>}
    if isinstance(payload, dict) and payload.get("code") not in (None, 200, 0):
        sys.exit(f"ERROR: balance check failed: {payload.get('msg') or payload}")
    data = payload.get("data") if isinstance(payload, dict) else payload
    if isinstance(data, dict):
        for k in ("credit", "credits", "balance", "remaining"):
            if k in data:
                return float(data[k])
    if isinstance(data, (int, float)):
        return float(data)
    sys.exit(f"ERROR: unexpected balance response format: {payload}")


def upload_reference(api_key: str, ref_path: Path) -> str:
    if not ref_path.exists():
        sys.exit(f"ERROR: reference image not found: {ref_path}")
    mime, _ = mimetypes.guess_type(str(ref_path))
    mime = mime or "application/octet-stream"
    payload = _http_post_multipart(
        UPLOAD_URL,
        headers=auth_headers(api_key),
        fields={"uploadPath": "world-kit/refs", "fileName": ref_path.name},
        file_field="file",
        file_path=ref_path,
        mime=mime,
        timeout=60,
    )
    if isinstance(payload, dict) and payload.get("code") not in (None, 200, 0) and not payload.get("success"):
        sys.exit(f"ERROR: upload failed for {ref_path.name}: {payload.get('msg') or payload}")
    d = payload.get("data", payload) if isinstance(payload, dict) else {}
    url = d.get("downloadUrl") or d.get("fileUrl") or d.get("url")
    if not url:
        sys.exit(f"ERROR: upload succeeded but no URL returned for {ref_path.name}: {payload}")
    return str(url)


def fetch_status(api_key: str, task_id: str) -> dict:
    payload = _http_get_json(
        f"{API_BASE}/jobs/recordInfo",
        headers=auth_headers(api_key),
        params={"taskId": task_id},
        timeout=30,
    )
    if isinstance(payload, dict) and payload.get("code") not in (None, 200, 0):
        sys.exit(f"ERROR: recordInfo failed: {payload.get('msg') or payload}")
    return payload.get("data", payload) if isinstance(payload, dict) else {"raw": payload}


def extract_result_urls(record: dict) -> list[str]:
    urls: list[str] = []
    rj = record.get("resultJson")
    if isinstance(rj, str) and rj.strip():
        try:
            rj = json.loads(rj)
        except json.JSONDecodeError:
            rj = {}
    if isinstance(rj, dict):
        for k in ("resultUrls", "urls", "images"):
            val = rj.get(k)
            if isinstance(val, list):
                for item in val:
                    if isinstance(item, str):
                        urls.append(item)
                    elif isinstance(item, dict) and item.get("url"):
                        urls.append(str(item["url"]))
        if rj.get("url") and isinstance(rj["url"], str):
            urls.append(rj["url"])
    for k in ("resultUrls", "resultUrl", "outputUrl"):
        val = record.get(k)
        if isinstance(val, list):
            urls.extend(str(u) for u in val)
        elif isinstance(val, str) and val.startswith("http"):
            urls.append(val)
    return urls


def cmd_balance(_args) -> int:
    api_key = get_api_key()
    credits = fetch_balance(api_key)
    print(f"Balance: {credits:.2f} credits (~${credits * CREDIT_USD:.2f} USD)")
    return 0


def cmd_status(args) -> int:
    api_key = get_api_key()
    rec = fetch_status(api_key, args.task_id)
    print(json.dumps(rec, indent=2, ensure_ascii=False))
    return 0


def cmd_image(args) -> int:
    check_model_allowed(args.model)
    size = args.size.upper()
    if size not in VALID_SIZES:
        sys.exit(f"ERROR: --size must be one of {VALID_SIZES}, got '{args.size}'")

    out_path = Path(args.out)
    refs = [Path(r) for r in (args.ref or [])]
    for rp in refs:
        if not rp.exists():
            sys.exit(f"ERROR: reference image not found: {rp}")

    est_credits = estimate_credits(args.model, size)
    est_usd = est_credits * CREDIT_USD

    # Hard cap checks (before any network call or spending)
    if est_credits > args.max_credits:
        sys.exit(
            f"REFUSED: estimated {est_credits} credits (~${est_usd:.2f}) exceeds "
            f"--max-credits {args.max_credits} for {args.model} @ {size}."
        )

    session_spent_usd = read_session_spent_usd(LEDGER_PATH, args.session_hours)
    if session_spent_usd + est_usd > args.budget_usd + 1e-9:
        sys.exit(
            f"REFUSED: session spend (${session_spent_usd:.2f}) + estimated (${est_usd:.2f}) "
            f"exceeds --budget-usd ${args.budget_usd:.2f} (last {args.session_hours:g}h ledger)."
        )

    input_obj: dict = {
        "prompt": args.prompt,
        "resolution": size,
        "output_format": args.format,
    }
    if args.aspect:
        input_obj["aspect_ratio"] = args.aspect
    if refs:
        input_obj["image_input"] = [f"<upload:{p}>" for p in refs]

    body = {"model": args.model, "input": input_obj}

    if args.dry_run:
        print("DRY RUN (no upload, no API call, 0 credits spent):")
        print(f"  Endpoint:   POST {API_BASE}/jobs/createTask")
        print(f"  Auth:       Authorization: Bearer $KIE_API_KEY (redacted)")
        print(f"  Estimate:   {est_credits} credits (~${est_usd:.3f} USD)")
        print(f"  Caps:       max-credits={args.max_credits}, session-spent=${session_spent_usd:.3f} / budget=${args.budget_usd:.2f}")
        print(f"  Output:     {out_path} (+ sidecar {out_path}.json)")
        print("  Payload:")
        print(json.dumps(body, indent=2, ensure_ascii=False))
        return 0

    api_key = get_api_key()
    credits_before = fetch_balance(api_key)
    if credits_before < est_credits:
        sys.exit(
            f"REFUSED: balance ({credits_before:.2f} credits) is below estimated cost ({est_credits} credits)."
        )

    # Upload any reference images right before task creation
    uploaded_urls = []
    for rp in refs:
        print(f"Uploading reference {rp.name}...", file=sys.stderr)
        uploaded_urls.append(upload_reference(api_key, rp))
    if uploaded_urls:
        body["input"]["image_input"] = uploaded_urls

    # Submit once (never retry automatically)
    create_payload = _http_post_json(
        f"{API_BASE}/jobs/createTask",
        headers=auth_headers(api_key),
        body=body,
        timeout=60,
    )
    if isinstance(create_payload, dict) and create_payload.get("code") not in (None, 200, 0):
        sys.exit(f"ERROR: createTask failed: {create_payload.get('msg') or create_payload}")
    data = create_payload.get("data", create_payload) if isinstance(create_payload, dict) else {}
    task_id = data.get("taskId") or data.get("id")
    if not task_id:
        sys.exit(f"ERROR: createTask returned no taskId: {create_payload}")
    print(f"Task submitted: {task_id} (polling...)", file=sys.stderr)

    # Poll with backoff until success or fail
    delay = 2.0
    deadline = time.monotonic() + args.timeout
    final_rec = None
    while time.monotonic() < deadline:
        time.sleep(delay)
        rec = fetch_status(api_key, task_id)
        state = str(rec.get("state") or rec.get("status") or "").lower()
        if state in ("success", "succeeded", "completed", "done"):
            final_rec = rec
            break
        if state in ("fail", "failed", "error", "canceled", "cancelled"):
            credits_after = fetch_balance(api_key)
            append_ledger(
                {
                    "time": utc_now_iso(),
                    "model": args.model,
                    "size": size,
                    "creditsBefore": round(credits_before, 4),
                    "creditsAfter": round(credits_after, 4),
                    "creditsSpent": round(max(0.0, credits_before - credits_after), 4),
                    "costUsd": round(max(0.0, credits_before - credits_after) * CREDIT_USD, 4),
                    "prompt": args.prompt,
                    "out": str(out_path),
                    "taskId": task_id,
                    "status": "failed",
                    "failMsg": rec.get("failMsg") or rec.get("message") or state,
                }
            )
            sys.exit(f"ERROR: task {task_id} failed (not retrying): {rec.get('failMsg') or rec}")
        delay = min(10.0, delay * 1.4)

    if final_rec is None:
        sys.exit(f"ERROR: timed out waiting for task {task_id} after {args.timeout}s. Check with: status {task_id}")

    urls = extract_result_urls(final_rec)
    if not urls:
        sys.exit(f"ERROR: task {task_id} succeeded but no result URLs found: {final_rec}")

    # Download immediately (results expire after ~14 days)
    img_bytes = _http_get_bytes(urls[0], timeout=120)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(img_bytes)

    credits_after = fetch_balance(api_key)
    spent = max(0.0, credits_before - credits_after)
    cost_usd = spent * CREDIT_USD

    sidecar_path = Path(f"{out_path}.json")
    sidecar = {
        "model": args.model,
        "size": size,
        "aspect_ratio": args.aspect,
        "output_format": args.format,
        "prompt": args.prompt,
        "refs": [str(p) for p in refs],
        "taskId": task_id,
        "creditsBefore": round(credits_before, 4),
        "creditsAfter": round(credits_after, 4),
        "creditsSpent": round(spent, 4),
        "costUsd": round(cost_usd, 4),
        "createdAt": utc_now_iso(),
    }
    sidecar_path.write_text(json.dumps(sidecar, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    append_ledger(
        {
            "time": sidecar["createdAt"],
            "model": args.model,
            "size": size,
            "creditsBefore": sidecar["creditsBefore"],
            "creditsAfter": sidecar["creditsAfter"],
            "creditsSpent": sidecar["creditsSpent"],
            "costUsd": sidecar["costUsd"],
            "prompt": args.prompt,
            "out": str(out_path),
            "taskId": task_id,
            "status": "success",
        }
    )

    print(
        f"Saved {out_path} ({len(img_bytes)} B) + {sidecar_path.name} | "
        f"spent {spent:.2f} credits (~${cost_usd:.3f} USD) | remaining {credits_after:.2f} credits"
    )
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="kie.ai world-kit image client (Python 3 + requests)")
    sub = p.add_subparsers(dest="cmd", required=True)

    sub.add_parser("balance", help="Print current kie.ai credit balance (read-only, free)")

    ps = sub.add_parser("status", help="Inspect an existing kie.ai taskId (read-only, free)")
    ps.add_argument("task_id", help="kie.ai taskId")

    pi = sub.add_parser("image", help="Generate one image (1 try, hard spending caps, immediate download)")
    pi.add_argument("--model", default="nano-banana-2", help="kie.ai model id (default: nano-banana-2)")
    pi.add_argument("--prompt", required=True, help="Generation prompt")
    pi.add_argument("--ref", action="append", default=[], help="Local reference image path (repeatable)")
    pi.add_argument("--size", default="2K", choices=VALID_SIZES, help="Resolution tier: 1K, 2K (default), or 4K")
    pi.add_argument("--aspect", default="16:9", help="Aspect ratio (e.g. 16:9, 1:1, 3:4, auto)")
    pi.add_argument("--format", default="png", choices=VALID_FORMATS, help="Output format: png (default) or jpg")
    pi.add_argument("--out", required=True, help="Output image path (typically inside world-kit/)")
    pi.add_argument("--max-credits", type=float, default=20.0, help="Hard per-call credit cap (default: 20)")
    pi.add_argument("--budget-usd", type=float, default=1.00, help="Rolling session USD budget cap (default: 1.00)")
    pi.add_argument("--session-hours", type=float, default=24.0, help="Ledger window in hours for --budget-usd (default: 24)")
    pi.add_argument("--timeout", type=int, default=300, help="Max poll wait in seconds (default: 300)")
    pi.add_argument("--dry-run", action="store_true", help="Print sanitized request and caps without spending")
    return p


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    if args.cmd == "balance":
        return cmd_balance(args)
    if args.cmd == "status":
        return cmd_status(args)
    if args.cmd == "image":
        return cmd_image(args)
    return 1


if __name__ == "__main__":
    sys.exit(main())
