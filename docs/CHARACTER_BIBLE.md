# Character Bible — Milo & Pip

> **Status:** v1.1 character reference, see current production direction (Dec 14, 2026). Approved direction: keep the species (koala + duckling) and make them unique through **real-biology specificity**, the way Puffin Rock built Mossy the pygmy shrew.
> **Legacy names:** **Milo** (Koala, he) & **Pip** (Baby Duck, she). **World:** Wattle Creek. **Show title:** TBD.
> **Rigs:** Koala v4.11 HD and Baby Duck v3.5 HD (see `PROJECT_HANDOFF_AND_EPISODE_PLAN.md`). Nothing in this bible requires a redesign.

---

## Current production direction

Use **Dozlo** (DOZE-lo, he) and **Dippa** (DIP-uh, she) in scripts and scratch recordings. Milo and Pip remain the legacy character references below and in production branch names pending name review. Keep koala and duck asset IDs. Dozlo is a protective older buddy who sometimes misses his quiet. Dippa never has reason to doubt she belongs. She can solve problems he cannot. Let each help the other, include one quiet act of affection and carry one object, place or joke into later stories.

[Final pilot beats](episodes/ep01_beat_sheet.md) · [Timed screenplay](episodes/ep01_screenplay.md)

## 1. Show Premise (One Line)

**A duckling hatched, and the first face she ever saw was a sleepy koala's. She has followed him everywhere ever since.**

Ducklings really do *imprint*: they follow the first moving thing they see after hatching. That real fact is the emotional engine of the show. Pip believes Milo is her family, and Milo, slowly, gently, decides she is.

**Core theme:** Belonging. *You don't have to be the same to be family.*

**Tone:** Calm, warm, unhurried, quietly funny. Never loud, never frantic. Big feelings are small-scale and gently resolved.

---

## 2. The World: Wattle Creek

Inspired by Puffin Rock's grounding on a real Irish island, our show lives in one specific, real-feeling place.

- **Setting:** *Wattle Creek*, a gentle Australian bush valley. A slow creek and pond, eucalyptus (gum) trees, golden wattle blossom, mossy logs, a cozy hollow-log home, and a small garden.
- **Why Australian bush:** It's the koala's true home, the plants and animals are underused in preschool TV, and they become the learning content (gum leaves, wattle, kookaburras, frogs, rain on the creek).
- **Visual map to our existing plates:**
  - Woodland Trail & Mossy Log → *the Creek Trail*
  - Cozy Playroom → *Milo's Hollow* (inside the big old gum tree)
  - Pond & Stream Bank → *the Billabong* (Pip's favorite place)
  - Garden, Kitchen, Bathroom/Window Nook → parts of Milo's Hollow and its garden
- **Daily rhythm:** Morning dew → slow exploring → snack → afternoon rest (Milo naps, Pip "guards" him) → golden hour → bedtime. This rhythm doubles as a predictable episode structure toddlers find soothing.

---

## 3. Milo the Koala

### At a Glance
| | |
|---|---|
| **Species** | Koala (mammal, forward-bending knees) |
| **Age feel** | A gentle 5-year-old "big buddy" |
| **Rig** | Koala v4.11 HD — 3/4 right view; cardigan / raincoat + boots / star pajamas |
| **Signature look** | Teal Nordic knit cardigan |
| **Energy** | Slow, steady, thoughtful, cozy |

### Real Biology → Personality (the "Mossy" method)
| Real koala fact | How it shows up in Milo |
|---|---|
| Sleeps 18–20 hours a day | Loves naps; yawns mid-sentence; drowsy, comfy charm. His nap is a daily story beat. |
| Moves slowly to save energy | Never rushes. Models patience: *"Let's go slow… and look."* |
| Picky eater (only certain gum leaves) | Sniffs every leaf before eating. Fuels the "trying new foods" episodes. |
| Hugs cool tree trunks to stay cool | Hugs trees when hot or worried. His calming strategy, and his "big feelings" tool. |
| Fingerprints almost like a human's, two thumbs | A careful "noticer": great at holding small things, spotting tiny details, counting. |
| Mostly quiet, but has a surprisingly deep rumbly call | Rare, funny moment: when Milo is very happy, he lets out one big low rumble that surprises everyone, including himself. |

### Personality
- **Core traits:** Patient, kind, observant, a little sleepy, quietly wise.
- **Flaw (gentle):** He can be *too* slow or cautious and sometimes misses fun by waiting. Pip helps him try things.
- **Wants:** Peace, a good nap, the perfect leaf, and for Pip to be safe and happy.
- **Fears:** Loud sudden noises, being rushed.
- **How he solves problems:** Stops, breathes, looks closely, thinks out loud.

### Voice & Speech
- Warm, low, slow, with small pauses. Never shouts.
- Short sentences. Often counts or describes what he sees.
- **Catchphrases:**
  - *"Slow and see."* (his gentle reminder to stop and notice)
  - *"Hmm… let me think."* (with a slow blink)
  - *"That's a cozy idea."*

### Signature Animation Beats (use the existing rig)
- **Slow blink** before answering (`emotionState` eyes, timed).
- **Yawn** mid-line (`mouthPhoneme 5` = blow/yawn + `emotionState 3` sleepy).
- **Tree hug** to calm down (`reach_grab` crouch / arms forward, repurposed).
- **Gentle wave** hello/goodbye (`wave_happy`).

---

## 4. Pip the Baby Duck

### At a Glance
| | |
|---|---|
| **Species** | Duckling (digitigrade bird, backward-bending heel) |
| **Age feel** | An eager 3-year-old little buddy |
| **Rig** | Baby Duck v3.5 HD — 3/4 left view; bare yellow fluff, red knit bandana, tan satchel |
| **Signature look** | Rust-red bandana + explorer satchel full of "treasures" |
| **Energy** | Curious, bouncy, brave, a little impatient |

### Real Biology → Personality
| Real duckling fact | How it shows up in Pip |
|---|---|
| **Imprinting:** follows the first thing she sees | Follows Milo everywhere, a few steps behind. Copies what he does (sometimes wrongly, which is funny). Core relationship. |
| Dabbles: tips bottom-up in water to search | Dabbles in every puddle, bowl, and pond. Her signature move and a recurring visual gag. |
| Waterproof feathers (preening oil) | Loves the rain! Water rolls off her. Contrast with Milo, who dislikes being wet. Natural for rainy episodes. |
| Ducklings walk and swim within hours | Bold and eager: always wants to try *now*. |
| Ducklings "peep" to stay in contact with family | When she can't see Milo, she gives a little worried *peep-peep*. Milo always answers with a soft hum. Their call and answer is a comfort ritual. |
| Can't fly yet: flutters and hops | Practices "flying" with hops and flutters (`hop_longjump`, `flutter_happy`). A long-running goal across the series. |

### Personality
- **Core traits:** Curious, enthusiastic, loyal, brave, big-hearted.
- **Flaw (gentle):** Impatient. Rushes in, interrupts, wants things *right now*. Milo helps her slow down.
- **Wants:** To explore, collect treasures for Milo, and one day really fly.
- **Fears:** Being left behind or losing sight of Milo.
- **How she solves problems:** Tries immediately, gets it a bit wrong, then tries Milo's way and succeeds together.

### The Satchel
Pip collects small "treasures" (a blue feather, a smooth pebble, a gum nut, a red berry) and gives most of them to Milo. The satchel is:
- **A learning device:** colors, shapes, counting, sorting (what's in the satchel today?).
- **An emotional device:** gifts show love without words.
- **An episode opener:** *"What did Pip find today?"*

### Voice & Speech
- Bright, quick, slightly squeaky (soft, not shrill). Lots of excited questions.
- **Catchphrases:**
  - *"Wait for me!"* (her running line, said while trotting after Milo)
  - *"Ooh! A treasure!"*
  - *"Peep-peep?"* → Milo answers *"Hmm-hmm."* (call and answer)
  - *"Pip can do it!"*

### Signature Animation Beats (use the existing rig)
- **Trailing behind Milo** in a little line (`waddle_walk`, offset behind Koala).
- **Excited flutter** (`flutter_happy`).
- **Hop to keep up** (`hop_longjump`).
- **Treasure grab** from the ground (`wing_grab`).
- **Giggle** (`emotionState 1`, eyes giggle).

---

## 5. The Relationship (Heart of the Show)

| Milo | Pip |
|---|---|
| Slow | Fast |
| Cautious | Brave |
| Sleepy | Wide awake |
| Dislikes getting wet | Loves the rain |
| Notices tiny details | Notices *everything* at once |
| Teaches patience | Teaches courage |

- **Dynamic:** Big-buddy / little-buddy, a found family. Never parent/child explicitly. Milo just quietly *chose* to look after her.
- **Running visual:** Pip trotting a few steps behind Milo. Over the series, moments where she walks **beside** him mark emotional growth.
- **Each episode, both characters help each other.** Milo is never just the teacher, and Pip is never just the learner.
- **Origin story (special episode, later):** *"The Egg in the Gum Tree"*: Milo finds an egg near his tree, keeps it cozy, and falls asleep. He wakes to a tiny duckling staring at him: *"…Hello?"* *"Peep!"*

---

## 6. Running Gags & Rituals

1. **"Wait for me!"** Pip hurrying after Milo (every episode).
2. **Peep / Hum call and answer:** a reassurance ritual whenever they're apart.
3. **Milo's nap:** Pip "guards" him importantly and fails to stay quiet. Gentle comedy.
4. **The Rumble:** once in a while, Milo's surprising deep happy rumble.
5. **Dabbling:** Pip tips bottom-up in anything with water, including a teacup.
6. **Closet Mayhem** (from `EPISODE_PRODUCTION_IDEAS.md`): outfit changes happen behind a rattling closet door. Nobody ever comments.
7. **Treasure of the Day** can return in later stories. The soup spoon waits for its day.

---

## 7. Episode structure (8–10 minutes)

1. Dippa and the viewer knock three times. Vary Dozlo’s response.
2. Repeat the knocks into a 15-second sung theme.
3. Give one friend a concrete wish. Let the other complicate or help it. Let children try a discovery before a character names it.
4. Use the four-note Treasure Satchel ritual. Shake twice, chant, show three items, let the viewer choose and make the choice matter. Save the absurd item for a callback.
5. Resolve the feeling as well as the practical problem. Keep pauses after questions, allow movement as an answer and vary who leads.
6. Whisper goodbye to the visiting friend and close with peep and hum. Vary the final action.

The knock, satchel and whispered goodbye recur. Rotate naps, closet chaos and rumble. From Episode 2 onward hang the leaf, blue stone and yellow tummy portrait above the cushion.

## 8. Show Rules (Do & Don't)

**Do**
- Ground every quirk in real animal behavior.
- Keep pacing slow: hold shots, use soft camera moves, leave pauses after questions.
- Repeat the learning idea at least twice.
- Resolve every feeling gently and kindly.

**Don't**
- No villains, no shouting, no scary peril, no fast cuts or flashing.
- Don't make Milo a know-it-all or Pip a nuisance.
- Don't anthropomorphize past the cozy line (no phones or cars). Treasures, nature, home routines only.
- Don't have characters mention the Closet Mayhem.

---

## 9. Supporting Cast (Optional, Future)

Light, occasional, real Wattle Creek species (each with one biology-based quirk):
- **Kookaburra (Auntie Kooka):** laughs at everything; a morning "alarm clock".
- **Wombat (Mr. Dig):** digs square… everything; slow, kind, earthy.
- **Echidna (Prickle):** shy, rolls into a ball when nervous.
- **Frogs (the Creek Chorus):** sing when it rains; a natural song device.

*Not rigged. Introduce only once the two leads are established.*

---

## 10. Decisions Log

- [x] Legacy rig names: **Milo** (Koala) & **Pip** (Baby Duck).
- [x] World name locked: **Wattle Creek**.
- [x] Pronouns locked: Milo = he, Pip = she.
- [ ] Working title **Dozlo & Dippa** pending name, handle and domain checks.
- [ ] Next task: re-map the 15-episode list to Wattle Creek names and themes.
