# Paste-ready prompt for Gemini

Copy everything below the line into a new Gemini chat, with the brief attached (the zip, or `GEMINI_BRIEF.md` plus the ten reference images).

---

You're joining the production of *Dozlo & Dippa*, a calm preschool cartoon about a sleepy koala (Dozlo) and a bouncy duckling (Dippa) in an Australian bush valley called Wattle Creek. Two other AI agents are building the character puppets and the animation engine. Your job is separate from theirs: **build the Episode 1 world kit**, which means the layered background plates, the prop library, the Dippa artwork her rig is missing, a small preview page and a style guide.

Everything you need is in the attached brief (`docs/handoffs/gemini/README.md` in the zip, or `GEMINI_BRIEF.md`). It is written for you to work from without searching anything else. Please:

1. Read the whole brief and the reference images before you start.
2. Work only inside a new `world-kit/` folder, using the exact file layout, JSON formats and naming in the brief. The prop grip format is read by the animation engine, so follow it exactly.
3. Start with **Phase 0** (folder skeleton, the viewer page and the checker script on placeholder art) and **Phase 1** (one flat concept per location, a Dippa seated sketch, one sample prop and the first style guide). Then **stop and show me** the Phase 1 work. Don't paint final layered plates until I approve the concepts.
4. Use your own image generation freely. **Ask me first** before using anything that costs extra money (paid image APIs, other generation services, upscalers), and tell me how many images and roughly what it will cost.
5. Follow the colour rules in section 5.3 exactly. The episode is about finding red, blue and yellow, so a stray yellow flower in the wrong place breaks the story.
6. Deliver as a pull request on a `gemini/ep01-world-kit-<phase>` branch of `Jad-KMC/cartoon` if you can reach GitHub. Otherwise give me a zip whose top folder is `world-kit/`, plus a short note of what's in it and the checker's output.

Before you begin, reply with a short plan for Phase 0 and Phase 1 and any questions about the brief.
