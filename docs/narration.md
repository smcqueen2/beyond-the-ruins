# The Storyteller

Choose **Listen** in a castle tour to hear the current stop. The hosted viewers load recordings on demand. You can still read the guide without audio. The tours use an installed voice or their existing silent reading controls when a recording is unavailable.

## What you hear

Beyond the Ruins contributors wrote the [castle guides](learn.md#find-the-source-for-an-existing-guide). Codex generated the English readings locally with the Uncle Fu preset in [Qwen3-TTS CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice), using the [MLX conversion](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-bf16). Storyteller is the name of this project's treatment of that preset. No person supplied a reference recording. The site serves MP3s and does not run the model.

The voice direction calls for a low, measured documentary reading. Questions invite the listener to look for clues. A warmer tone suits a meal in a busy hall, while siege accounts carry more tension. Accounts of imprisonment, killing and displacement call for restraint. The optional household visits retain the spoken label “Imagined scene”.

The production text expands dates and royal numerals and sometimes spells a name by sound. These pronunciation cues stay out of the written guide. The takes were adjusted for pitch, pace, pauses and loudness, then encoded as mono MP3s at 24 kHz. Local speech recognition helps flag possible omissions. A person should listen for pronunciation, emphasis, missing words and joins, particularly around Welsh names and changes of tone.

The [content licence](../LICENSE-CONTENT.md) covers the script and contributor-held rights in the adaptation under CC BY-SA 4.0. Credit the named contributors and identify changes. The model carries the [Apache 2.0 licence](https://www.apache.org/licenses/LICENSE-2.0) and stays outside the distribution. Other media have separate [credits and terms](rights.json).

## Maintaining recordings

Run these commands from the root with Node.js 24. The first exports the recording scripts in tour order. The second checks a complete set for release.

```sh
node scripts/narration/catalogue.mjs --scripts
node scripts/narration/catalogue.mjs --strict
```

- For the shared Welsh tours, record the heading and paragraphs from the [chapter source](../scripts/wards/readings.mjs). The gate walk has its own `inside` recording. Extra free-exploration views can use an installed voice.
- For the [community tours](../scripts/heritage/tour/readings.mjs), keep the introduction and the numbered stops separate. Each household visit has a `-visit` suffix and includes the stop title, activity, label and text in that order.
- For [Coity and Newcastle](../scripts/narration/chapters-build.mjs), include the heading in the first paragraph. In Newcastle the last two paragraphs are for the expanded reading. Record cumulative paragraph ends in seconds in `ends`, leaving a pause at the switch.
- [Ogmore](../castles/ogmore/threejs/README.md#recording-a-personal-narration) keeps its separate audio folder, spoken paragraphs, MP3 hashes and timings. Follow its personal recording instructions for a replacement.

Other recordings live in `assets/narration/<site>/<stop>.mp3`. The [register](narration.json) pairs each reading with the SHA-256 of its text and each MP3 outside Ogmore with its audio SHA-256. The text hash uses UTF-8 and keeps paragraph boundaries. Trim each exported part, collapse runs of whitespace within it to one space and join the parts with a single line feed. See [the implementation](../scripts/narration.mjs). A text change suppresses the old recording at build time. Update a hash only after matching the new take to its transcript. Check permissions before adding a new voice.

Run `npm run check` and `npm run build`. The current offline files for Ogmore, Coity and Newcastle are in `_build/viewers/` after the build. For a shared Welsh tour, follow the [offline instructions](../scripts/wards/README.md) to include its recordings.

With Chrome installed, run `node scripts/narration/browser.mjs` to check on-demand playback from each catalogue link. Add `--mobile` for touch and reduced motion in phone emulation. Try moving stops during playback, failure with an unavailable recording and playback on a phone. Verify each affected introduction, stop and household visit before publishing.
