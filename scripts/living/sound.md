# Sound in the Welsh 3D tours

Select the speaker beside Settings to start the music and ambience together.
Select it again to mute them. In Settings you can enable each layer separately
and adjust its volume. The speaker restores that mix when you unmute. Clearing
both choices in Settings lets the speaker start both again. Narration keeps
its own Listen control.

The first time you play music from the toolbar, a brief credit names RandomMind.
The permanent link in Settings opens the full track and sound credits.
Each visit starts silent. Nothing is requested until you enable sound.
The audio comes from the same site as the tour. No player library,
account or subscription is needed. The standalone HTML downloads and reading
guides keep their existing behaviour.

These sounds are an artistic interpretation. The tunes are modern compositions.
The chatter, smith and horses follow the imagined groups in [the cast](cast.mjs).
Their locations, acoustics and timing are speculative. See [the evidence and
limits of the trade scenes](trade.md#evidence-and-limits). No dialogue, testimony
or historical performance is represented. Ogmore’s guide and river audio have
[separate records](../../docs/rights.json).

## Source review, 28 December 2026

The following items were individually listed under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).
The links identify the specific releases used. The original recordings retain
their own terms. [Visitor credits](../../credits.html#castle-audio) list the
creators and changes. Codex assisted with sourcing, audio editing, code and
tests. No new recordings were generated. Human review remains necessary.

| File in [assets/audio](../../assets/audio) | Creator and recording | Edits |
| --- | --- | --- |
| folk.mp3 | RandomMind, [Medieval: The Old Tower Inn](https://opengameart.org/content/medieval-the-old-tower-inn), full The_Old_Tower_Inn.mp3, and [Medieval: Exploration](https://opengameart.org/content/medieval-exploration), Exploration_0.mp3 | Both OpenGameArt posts describe the author’s own music and explicitly offer it under CC0. Used these releases only. Reduced the first piece by 4.6 dB, followed each by two seconds of silence and joined them in order. 112 kb/s stereo. |
| court.mp3 | brunoboselli, [Pirate Tavern](https://freesound.org/people/brunoboselli/sounds/695295/), [high-quality preview](https://cdn.freesound.org/previews/695/695295_300738-hq.mp3). The artist performed the layered voices and credits glass effects by EpicWizard. | Excerpt from 2 to 24 seconds. Filtered at 160 and 1200 Hz, crossfaded the ends over two seconds, mixed with a copy offset by eight seconds and raised the level by 18 dB. 64 kb/s mono. |
| anvil.mp3 | Pablo Bergel, [Anvil #1](https://bigsoundbank.com/anvil-1-s3589.html), 3589.wav | One blow at 10.493 seconds, 1.08 seconds long. Filtered at 130 and 4000 Hz with a short fade out. 80 kb/s mono. |
| horse.mp3 | Joseph Sardin, [Neighing Horse #2](https://bigsoundbank.com/neighing-horse-2-s0859.html), 0859.wav | Second call at 3.16 seconds, 2.15 seconds long. Filtered at 180 and 4400 Hz and faded at both ends. 80 kb/s mono. |

The performer mentions the tavern project in a comment on EpicWizard’s
[Drinking Glasses contact (Clink)](https://freesound.org/people/EpicWizard/sounds/325195/).
Both this and [Wine Glasses on contact (Clink)](https://freesound.org/people/EpicWizard/sounds/325194/)
are CC0. The performer does not identify an exact take. We used only the released
mix. [BigSoundBank’s terms](https://bigsoundbank.com/licenses.html) also confirm
adaptation and redistribution. All four exports omit original metadata.

### SHA-256 of the exports

```text
67082f1fe296e3a4db3ea07b12a8bcdefff7c3f1f9d5eef96ae611f77a50c204  folk.mp3
d975c58927efa667d5901b23cca5b7dbc2a5fef25d9dac7e7d13b7e21aacdb85  court.mp3
8ec77ab831471b5473f85d256272ff801967806ae3cdc7cc924969f78aa45cb6  anvil.mp3
bb206370e92c628992c99da4c065b4831487481f22d0c34e17575425fcfd7bdf  horse.mp3
```

## Listening check

Run `npm run build`, then `node scripts/living/sound-browser-test.mjs`.
Repeat with `--phone` for touch emulation and lighter graphics. Add
`--capture` to save the settings view and `--all` to exercise every site.
Use `npm run dev` to listen locally.

The Llanblethian examples use the same camera in Edge with reduced motion.
The second image in each pair shows the speaker enabled and the music credit.

| View | Before | With the speaker on |
| --- | --- | --- |
| Keyboard, 1280 × 800 | [Desktop](../../docs/review/Speaker-desktop-before.webp) | [Desktop](../../docs/review/Speaker-desktop-after.webp) |
| Emulated touch, 390 × 844 | [Phone](../../docs/review/Speaker-phone-before.webp) | [Phone](../../docs/review/Speaker-phone-after.webp) |

- Open `/castles/llanblethian/threejs/Explore.html?tour=1#daily-life`.
  Use the speaker and play scene motion. Listen for the three blows
  as the hammer drops. The nearest horse can call after nine seconds of
  nearby motion. The next call waits 48 to 93 seconds.
- Fly away from the courtyard and turn back. Chatter falls away with
  distance. Hammer strikes and horse calls also follow the camera’s
  direction in stereo. Pausing motion stops new strikes and calls.
- Switch to the present-day view or hide the household. The ambience fades
  out. The music continues. Switch tabs to pause both.
- At Ogmore try Listen, Pause and seeking. Music and ambience drop to one
  fifth of the chosen gain while the guide plays. The existing guide retains
  its own controls. Check a device voice in a shared tour as well.
