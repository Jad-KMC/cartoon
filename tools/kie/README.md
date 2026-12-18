# kie.ai World-Kit Image Client (`tools/kie/kie.py`)

Minimal Python 3 (`requests`, with automatic stdlib `urllib` fallback if `requests` is absent) client for generating world-kit artwork via [kie.ai](https://kie.ai) when built-in image generation hits daily quota.

## Authentication

Reads `KIE_API_KEY` from the environment (`Authorization: Bearer $KIE_API_KEY`). The key is **never** printed, logged, or written to sidecars or `ledger.jsonl`.

## Spending Guards & Rules

- **Ask Todd before any paid generation** in a session, quoting model, size, count, and estimated credits.
- **Per-call cap:** `--max-credits` defaults to `20` (refuses any job whose estimated cost exceeds it).
- **Session budget:** `--budget-usd` defaults to `$1.00` over the last 24 hours, tracked in `tools/kie/ledger.jsonl` (1 credit ≈ `$0.005`).
- **Defaults:** `--model nano-banana-2`, `--size 2K`, 1 try only (never retries automatically; failed tasks are free). Reserve `4K` for reusable master plates and zoom inserts.
- **Immediate download:** kie.ai output URLs expire after ~14 days, so `kie.py` downloads immediately to `--out <path>` and writes a `<out>.json` sidecar with model, prompt, refs, and credits.
- **Blocked models:** talking-head models (`OmniHuman`, `Kling Avatar`, `InfiniteTalk`, etc.) are rejected for the show and blocked in code.

## Model Options & Estimated Credits (1 credit ≈ $0.005)

| Model | 1K | 2K (default) | 4K | Best use |
| --- | --- | --- | --- | --- |
| `nano-banana-2` *(default)* | 8 (~$0.04) | 12 (~$0.06) | 18 (~$0.09) | General plates, props, multi-ref edits (up to 10 refs) |
| `nano-banana-pro` | 18 (~$0.09) | 18 (~$0.09) | 24 (~$0.12) | Hero master plates & complex character turnarounds (higher consistency; pass `--max-credits 24` for 4K) |
| `nano-banana-2-1` | 4 (~$0.02) | 6 (~$0.03) | 9 (~$0.045) | Fast/low-cost prop cut-outs and quick layout iterations |

## Examples

Check remaining credit balance (free, read-only):

```bash
python3 tools/kie/kie.py balance
```

Dry-run a 1K generation (prints sanitized payload & cap checks, spends 0 credits):

```bash
python3 tools/kie/kie.py image \
  --model nano-banana-2 \
  --size 1K \
  --aspect 16:9 \
  --prompt "Empty curved gum-tree hollow interior, warm watercolor storybook style" \
  --ref world-kit/plates/ep01/hollow_int/concept_v2.png \
  --out world-kit/plates/ep01/hollow_int/layers/stage_raw.png \
  --dry-run
```

Run a real 2K generation (after Todd approves the quote):

```bash
python3 tools/kie/kie.py image \
  --model nano-banana-2 \
  --size 2K \
  --aspect 16:9 \
  --prompt "Empty curved gum-tree hollow interior, warm watercolor storybook style" \
  --ref world-kit/plates/ep01/hollow_int/concept_v2.png \
  --out world-kit/plates/ep01/hollow_int/layers/stage_raw.png
```

Check status of an existing task (free, read-only):

```bash
python3 tools/kie/kie.py status <taskId>
```
