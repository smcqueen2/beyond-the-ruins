# Ogmore household and garrison

These are imagined routines for the reconstruction around 1280. [Cadw](https://cadw.gov.wales/visit/places-to-visit/ogmore-castle) describes the early curtain wall. [Coflein](https://coflein.gov.uk/en/sites/93019) records the gatehouse and drawbridge abutments. Neither source establishes these individuals, their appearance, their duties or the exact routes.

## Release sequence

1. Set the delivery at the pottery stall. Fit an older shepherd and give the apron separate gathering and settling shapes.
2. Give the gate watchman a beat on solid ground, a walking rig and a GNM facial fitting trial. Check the route with the bridge raised and lowered.
3. Add separately timed sentries and bowmen to the wall walks. Check clearance, loading, movement, replay and phone layouts.

## The market

The carrier faces the yard at the front of the stall. The basket base and both ankles sample the terrain independently. The upper apron seam stays pinned. The lower panel gathers over bent knees and settles after lifting. These corrections use the same scene clock as the hands.

For the shepherd, use Male_Adult_05.mid.glb from the mid archive described in review/household/README.md. Extract its local ZIP entry at bytes 54902648–56075984 inclusive to work/Male_Adult_05.glb, then follow Household-detail.md. The previous resident table describes an earlier release. Both the identity and clothing are artistic choices.

## Gate passage

The guard walks 2.16 m along one side of the paving. His 16.2 second loop includes two turns, scanning pauses and a carry lift that keeps the hand on the spear. The top of the paving varies by a few millimetres. The route samples use 9.239 m as the walking plane. The 0.55 m movement envelope stays over 1.79 m beyond the maximum extent of the rising span in the 85-angle bridge report. Use the Household menu or `#watchman`.

The watchman is a hybrid face pilot. After preparing the face maps, download [Google GNM v4_0](https://huggingface.co/google/gnm-v4/tree/main/v4_0) gnm_head.npz to work. Run `python tools/fit-gnm.py` with NumPy before exporting tools/guard.py. The script checks the published digest, samples a new identity and fits the displacements to the animated head. The fitted shape preserves the skin UVs and facial controls. No model weights are shipped. See WATCHMAN-LICENSE.txt. To reproduce the original head omit the fit argument in guard.py.

## The upper watch

The gatehouse lookout crosses its boarded roof. Two bowmen and a second spearman patrol the timber walks along the southern curtain. The routes stop short of the turret, turn towards the ditch and use separate clocks derived from scene time. Select Play scene motion. Dragging, zooming or flying takes control of either tracking camera. Reset the chosen view to resume tracking.

| Household view | Link fragment | Beat length |
| --- | --- | --- |
| Gatehouse lookout | #lookout | 2.30 m |
| Wall archer | #archer | 5.84 m |
| South wall bowman | #bowman | 8.49 m |
| Curtain watch | #sentry | 2.14 m |

The soldiers share one streamed model with independent skeletons and different coat dyes and scales. Both archers wear close caps and carry strung bows and fletched arrows. At distance, a simplified bow, string and quiver remain in the instance batches. A failed watchman download leaves the whole garrison on these lightweight figures.

Run tools/household-test.mjs for poses and ground contacts, tools/outfit-test.mjs for the asset contract and tools/tour-test.mjs against the built viewer. Run tools/resident-test.mjs and tools/actor-test.mjs with the hosted site root including a trailing slash. The resident test visits all eight links and checks that selecting all five soldiers in one page needs one watchman request.
