# Returning to the collection

Choose **Finish** or **Finish tour** at the final stop. The gold **Back to homepage** link opens **Explore the collection**. You can still replay the tour, explore the model or follow the sources.

Newport already used this layout after [#34](https://github.com/smcqueen2/beyond-the-ruins/pull/34). [#35](https://github.com/smcqueen2/beyond-the-ruins/pull/35) shared it with 21 other tours. The remaining 28 now share [one set of closing actions](../../../scripts/tour-actions.js).

## Matched views

These are screenshots of the local builds in Edge 159 with reduced motion. The baseline is `a5d0af1`. Phone views use emulated touch at 390 × 844. Desktop views use the keyboard at 1440 × 900. Each pair shows the result of finishing from the same stop.

| Final stop in the local preview | Phone | Desktop |
| --- | --- | --- |
| `/castles/ogmore/threejs/Ogmore.html#tour-stones` | [Before](ogmore-390-before.webp) · [After](ogmore-390-after.webp) | [Before](ogmore-1440-before.webp) · [After](ogmore-1440-after.webp) |
| `/castles/coity/threejs/Coity.html#tour-portal` | [Before](coity-390-before.webp) · [After](coity-390-after.webp) | [Before](coity-1440-before.webp) · [After](coity-1440-after.webp) |
| `/castles/newcastle/threejs/Newcastle.html#tour-foundations` | [Before](newcastle-390-before.webp) · [After](newcastle-390-after.webp) | [Before](newcastle-1440-before.webp) · [After](newcastle-1440-after.webp) |
| `/castles/harlech/threejs/Explore.html?tour=1#plan` | [Before](harlech-390-before.webp) · [After](harlech-390-after.webp) | [Before](harlech-1440-before.webp) · [After](harlech-1440-after.webp) |

At Ogmore, try finishing from **Sources** as well. At Coity, **Explore the wards** opens the viewpoints. At Newcastle, closing the panel leaves the castle overview in place. Harlech is one of 25 tours using the shared Welsh viewer.

## Browser check

After `npm run setup` and `npm run build`, run `node scripts/tour-actions-test.mjs` for all tours. Add `--lite` for lighter graphics or supply site IDs to narrow the run. The test opens the final stop, taps Finish, checks that the primary link appears above replay and follows it to the collection. It uses Microsoft Edge by default. Set `CHANNEL=chrome` for Google Chrome.
