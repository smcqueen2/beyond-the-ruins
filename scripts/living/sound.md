# Sound in the Welsh 3D tours

Guided tours start with folk music enabled at 35% volume. If your browser
blocks autoplay, the music starts when you tap, click or use the keyboard.
Select the speaker to mute or unmute. Muting works even before the music
starts and lasts through stop changes and replays in the same visit.

Adjust the volume under Settings or Controls and credits. Where available,
Ambience is a separate option for courtyard sounds. The speaker restores
your mix when you unmute. Clearing both choices in Settings lets the speaker
start both again. Narration keeps its own Listen control. While the guide
speaks, music and ambience keep playing at 55% of their selected gain. They
fade back up when speech pauses or ends. Muted layers stay muted.

At Ogmore, the river fades in under the music as the camera moves between
narrated stops. It plays even if you leave the courtyard sounds off. The
speaker mutes the whole background, including the river. The next reading
brings the music and courtyard sounds down again.

Opening Explore freely leaves sound off until you choose it or enter the tour.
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
The [acknowledgements](../../README.md#acknowledgements) credit the creators.
The table below lists the original releases and our changes.
Codex assisted with sourcing, audio editing, code and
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
Use `--defaults` to check motion and music under narration at the entrance
to each tour. Repeat with `--defaults --phone` for touch emulation, lighter graphics
and a browser that requires a gesture. Without `--defaults`, the test checks
mixing and reduced motion in four household tours. Add `--all` for all 28,
`--phone` for touch or `--capture` to save the settings view.
Use `npm run dev` to listen locally.

These matched views use Edge with reduced motion. They show the speaker
in the previous Abergavenny layout and the two speaker states at
Llanblethian. In the [full-screen Abergavenny tour](../../docs/review/preview-tours/screens/abergavenny-phone.webp)
the speaker sits next to Settings.

| View | Before | With the speaker on |
| --- | --- | --- |
| Abergavenny, 1280 × 800 | [Desktop](../../docs/review/Abergavenny-sound-desktop-before.webp) | [Desktop](../../docs/review/Abergavenny-sound-desktop-after.webp) |
| Abergavenny, 390 × 844 emulated touch | [Phone](../../docs/review/Abergavenny-sound-phone-before.webp) | [Phone](../../docs/review/Abergavenny-sound-phone-after.webp) |
| Llanblethian, 1280 × 800 | [Desktop](../../docs/review/Speaker-desktop-before.webp) | [Desktop](../../docs/review/Speaker-desktop-after.webp) |
| Llanblethian, 390 × 844 emulated touch | [Phone](../../docs/review/Speaker-phone-before.webp) | [Phone](../../docs/review/Speaker-phone-after.webp) |

- Open `/castles/llanblethian/threejs/Explore.html?tour=1#daily-life`.
  Enable Ambience and check that scene motion is playing. Listen for the three blows
  as the hammer drops. The nearest horse can call after nine seconds of
  nearby motion. The next call waits 48 to 93 seconds.
- Fly away from the courtyard and turn back. Chatter falls away with
  distance. Hammer strikes and horse calls also follow the camera’s
  direction in stereo. Pausing motion stops new strikes and calls.
- Switch to the present-day view or hide the household. The ambience fades
  out. The music continues. Switch tabs to pause both.
- At Ogmore try Listen, Pause and seeking in the rebuilt ward. Listen for
  the same tune and courtyard chatter continuing under the voice. Check
  that the music stays clear above the river between stops. Try a
  device voice in a shared tour as well.
