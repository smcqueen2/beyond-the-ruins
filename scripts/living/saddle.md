# From the saddle

The mounted view follows a speculative exercise circuit from [errands.mjs](errands.mjs). Its viewpoint and route are artistic choices. The shot does not document a specific rider, practice ground or historical event.

## Camera and controls

Call `saddle(route,time,seed,height)` with the same route, elapsed scene seconds, seed and terrain sampler as the rider. Both `eye` and `look` use east, north and height in metres. Convert them to the scene's coordinates before updating the camera.

The horse's [1.23 m walking stride](stud.js) sets the timing of a 6 mm vertical movement. The eye is 802 mm above the 1.49 m seat. The camera follows the curve with a small inward lean and a level horizon. It looks slightly ahead of the horse's heading, easing to a stationary view while the horse waits. The same timestamp always gives the same view. No separate animation clock or inertia runs during a pause.

Use a 0.36 m near plane while tracking. This excludes the helmet, mail and clasps but keeps both gloves and the reins in view. Restore the host camera's ordinary near plane and projection matrix when leaving the saddle. A wide lens leaves room beneath the horse's ears for the gloves. On a phone the shared viewer collapses the reading panel to a title while riding. Expand it for the caption and controls. The expanded panel covers the lower part of the shot.

## Verification

Run `node scripts/living/saddle-test.mjs` with Node 24 after setup. It samples all exercise routes in both costume detail levels against the real horse, rider, tack and local watchman asset. It checks pauses, repeatability, the direction and rate of the turn, the helmet and mantle against the near plane, glove positions and lateral ear movement. The terrain in this test is a gentle synthetic slope.

Inspect full and compact views in a browser. Check the outside of a turn, the transition back to standing, the gloves at the lower edge of the picture and the return to an ordinary stop. Verify pause and reduced motion separately. A human should review camera comfort and placement in the actual scene. Codex assisted the implementation and tests. No new assets are needed.
