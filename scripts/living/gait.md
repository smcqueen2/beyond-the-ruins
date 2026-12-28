# Walking a circuit

The rider routes in [errands.mjs](errands.mjs) stop at the rail and start the next lap from rest. [gait.mjs](gait.mjs) builds a short list of landing points for each hoof when [stud.js](stud.js) creates a mounted patrol. Other horses keep their existing stance and the carts keep their axle travel.

The horse and rider use a 1.23 m stride at walking speed. During the first and last steps, a quadratic distance curve shortens the space between landings as the animal slows. The distance curve meets the steady stride at the same slope. Four beats place the feet in sequence, with a small seeded variation in lift between animals. Each planted foot stays at a fixed distance round the circle while the body passes it. The last landing returns each hoof to its standing position. The slope samples and existing leg solver still set the final angle and height.

The rig reads the current arc distance directly. Reversing or seeking requires no replay. A separate motion seed keeps the poll, ears, eyelids and tail at the same point in their movement at both detail levels. Changing the number of hair strands or timber boards no longer changes this timing.

## Review

Run `node scripts/living/gait-test.mjs` with Node 24 after setup. The test follows the two detail levels for 40 seconds on each authored circuit over a synthetic incline. It checks a point near the toe against first contact through departure, cruising, arrival and the wait, with both ramps sampled at 60 Hz. It also compares joint transforms after reverse playback and direct seeks. Use [stud-test.mjs](stud-test.mjs) for the other horse types and [saddle-test.mjs](saddle-test.mjs) for rider fit.

For a visual check, follow Tenby from the side with the hooves in frame. Inspect the tight turn at Rhuddlan and the opposite travel direction at Coity. Watch an entire arrival and restart, then revisit the same shot in compact mode. The numerical test covers a plane, so uneven ground and stable furniture still need viewer inspection. The step lengths and gestures are animation choices.
