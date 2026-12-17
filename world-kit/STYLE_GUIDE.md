# Dozlo & Dippa — World Kit Style Guide (v1)

A concise visual and technical guide for painting backgrounds, props, and character cut-outs for *Dozlo & Dippa* (Wattle Creek, preschool ages 2–5).

---

## 1. Visual Look & Medium
- **Medium:** Tactile storybook painting — soft watercolour and gouache washes on warm textured cold-press paper, finished with delicate coloured-pencil detail. Calm, sunlit, low-contrast, unhurried (reference: *Puffin Rock*, *Elinor Wonders Why* painted backgrounds).
- **Texture:** Visible warm paper grain and subtle dry-brush edges at consistent scale across every layer, prop, and character part.
- **Shapes:** Rounded, chunky, friendly silhouettes. No sharp spikes, no dark scary corners, no deep turbulent water. Individual leaves read cleanly in the foreground and mass softly in the mid/far layers.

## 2. Line Rules
- **Characters & Props:** Thin, soft, slightly broken coloured-pencil outline (~2–3 px at 1×) in a **darker shade of the local fill colour**, never pure black:
  - Dozlo fur line: `#3c3631` · Cardigan line: `#385b5b`
  - Dippa fluff line: `#a37843`
  - Props (e.g. `blue_pebble`): darker shade of fill (`#3b648a`), never black.
- **Backgrounds:** Almost no outlines. Define forms through soft colour, value shifts, and aerial perspective. The `stage` layer (where feet stand) is sharpest; `mid`, `far`, and `sky` grow progressively softer and paler.

## 3. Palette Anchors
Keep large background areas **less saturated than the characters** so Dozlo and Dippa always read immediately.

![Palette Swatches](style_guide_palette.png)

| Role | Hex | Rule |
|---|---|---|
| Dippa yellow | `#f7db86` (shade `#e2aa58`) | **Reserved for Dippa** (see Colour Rules below) |
| Bill & feet orange | `#ee8d39` | Dippa only |
| Bandana rust-red | `#b95a45` | Dippa only |
| Satchel tan | `#b8875d` | Dippa's satchel |
| Dozlo grey | `#bbb9b5` | Dozlo |
| Cardigan teal | `#81a6a2` | Dozlo |
| World base | Sage `#8fa996`, eucalyptus mist `#b7c9be`, warm bark `#9d7e64`, honey wood `#c99f6b`, pale sky `#d7e8f0` | Low-saturation backdrop |

## 4. Lighting & Layer Stack
- **Light direction:** Warm morning sun from the **upper left** in every exterior and through the round window in the hollow interior. Soft shadows fall **down-right**.
- **Canvas & Camera:** Final plates are `2880 × 1620` RGBA (`1920 × 1080` default `wide` window centred at `[480, 270]`), low child-height camera (horizon 40–48% down), flat readable staging band across the lower third.
- **Clean Cut-outs:** Transparent RGBA PNG, straight (unpremultiplied) alpha, zero white/black edge fringe, **no cast shadows baked into props** (the engine composites contact shadows).

![Lighting & Layer Stack](style_guide_lighting.png)

| Layer | z | Parallax | Purpose |
|---|---:|---:|---|
| `sky` | -40 | 0.1 | Opaque sky & distant hills |
| `far` | -30 | 0.3 | Distant gum ridges, far creek bank |
| `mid` | -20 | 0.6 | Mid-ground trees, bushes, overhead branches |
| `stage` | -10 | 1.0 | Ground / floor staging band where characters stand |
| `set_*` | -9..-1 / +1..+9 | 1.0 | Interactive or depth-sorting set pieces (doors, table, cushion, log, wattle) |
| *(characters & props)* | 0 | 1.0 | Composited by Remotion engine |
| `front` | +10 | 1.3 | Foreground grass/leaves at outer edges only (never cover marks) |
| `light` | +20 | 1.0 | Optional `screen`-blended sunbeams / dappled light |

## 5. Australian Bush Flora (Wattle Creek)
- **Use:** River red gums and smooth pale-trunked eucalyptus trees with peeling bark strips, sickle-shaped blue-green gum leaves (selectively turning red only where allowed), golden wattle (fluffy round yellow pompom clusters on feathery green foliage, **only where allowed**), tree ferns and soft ferns, mat-rush, tussock grass, smooth flat brown/grey river stones, fallen bark curls.
- **Glade Accents (vibrant native bush highlights — `glade` plate):**
  - **Purple coral pea (*Hardenbergia violacea*):** rich purple-violet trailing pea-flower vines twining up stumps and gum-tree bases.
  - **Purple fan-flower (*Scaevola*):** small clumps of lavender-purple fan-shaped blossoms tucked into foreground grass.
  - **Soft-pink flowering tea-tree (*Leptospermum*):** delicate pastel-pink blossoms behind the log.
  - **Spring greens:** fresh spring-green grass/moss and bright lime-green new growth on select gum tips (always keeping the `canopy` crop strictly free of yellow, `< 0.1%`).
  - *No extra red, blue, or yellow flowers beyond the existing far-right golden wattle corner.*
- **Avoid:** Pine, birch, oak, maple, autumn-orange European woods, and stray yellow flowers anywhere near character marks.

## 6. Episode 1 Story Colour Rules (Hard Rules)
- **`hollow_int`:** Round window view must clearly show **red** gum leaves, **blue** sky, and **yellow** golden wattle.
- **`trail`:** Plate leaves stay strictly green and brown near the stage (the single red gum leaf is a prop).
- **`creek_bend`:** No bright blue except the soft sky reflection on water; creek stones strictly brown and grey (the blue pebble is a prop).
- **`glade`:** Golden wattle isolated strictly to the right-side `wattle` corner (`set_wattle`). The left-side `canopy` corner has **zero yellow** (`< 0.2%` strongly yellow pixels).
- **`puddle_bend`:** **Zero yellow** anywhere in the entire plate (`< 0.2%` strongly yellow pixels).

## 7. Reusable Prompt Templates (Phase 1)

### Background Plate Concept (16:9, empty set)
```text
16:9 widescreen background concept illustration for a calm Australian preschool cartoon ("Dozlo & Dippa", set in Wattle Creek).
SCENE: [location description, staging band, key set pieces, authentic Australian flora: river red gums, smooth pale peeling-bark eucalyptus, sickle blue-green leaves, tree ferns, tussock grass; NO pine/birch/oak/maple].
COLOUR RULE: [insert exact section 5.3 rule for this plate].
STYLE & LIGHTING: Tactile storybook painting: soft watercolour and gouache on warm textured paper with subtle coloured-pencil detail (similar to Puffin Rock / Elinor Wonders Why). Warm morning sun from UPPER LEFT, soft shadows down-right. Low child-height camera (horizon ~44% down), flat readable staging band in lower foreground. Almost no outlines in backgrounds; soft aerial perspective; low contrast.
STRICTLY EMPTY SET: NO characters, NO koala, NO duck, NO animals, NO text, NO signs, NO watermarks.
```

### Isolated Prop Sprite (cut-out ready)
```text
Single isolated 2D cartoon prop illustration centered on a pure flat solid white (#FFFFFF) background.
PROP: [object shape, aspect ratio, soft watercolour/gouache shading, warm upper-left light, thin soft coloured-pencil outline in a darker shade of the fill colour — NEVER black].
CUT-OUT RULES: Pure flat solid white (#FFFFFF) background ONLY. ZERO drop shadow, ZERO cast shadow, ZERO ground line. Single centered object with generous white margin. NO text or other objects.
```
