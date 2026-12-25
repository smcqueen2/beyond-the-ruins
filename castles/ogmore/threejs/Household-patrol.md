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
