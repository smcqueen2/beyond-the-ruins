# The two speakers at court

The eleven cuts in [court-dress.mjs](court-dress.mjs) are imagined clothing
for nine conversations. They do not establish ownership, rank beyond the
existing role, family arms, local fashion or the presence of a particular
person. Names such as pearl and brass describe how the materials catch
light in the model. The [source portraits](people.md) and their original
terms are unchanged. The new designs are original procedural work with
Codex assistance. No new third-party assets or textures are needed.

| Conversation | Visible detail |
| --- | --- |
| Candleston | A short mantle pinned to one side |
| Cilgerran | A deeper, gathered front with two fastenings |
| Coity | A diagonal cord for the lady and a centred chain for her companion |
| Dinefwr | A hanging stone on the lady's pointed mantle and a plain side pin on the noble's |
| Kidwelly | An off-centre fastening and one loop across the breast |
| Laugharne | A single shoulder pin over plain wool |
| Ogmore | A dark binding and a cord leading across the folds |
| Raglan | Two side fastenings leading to the centre stone |
| Swansea | A short, uneven fall over the shoulder and a diagonal cord |

Each garment has a front, shoulder and back profile. The edges are sewn
together without overlapping surfaces. A fastening is placed by sampling
the actual triangle under the pin. Cord sections follow those triangles
as the fabric gathers. At distance the main clasp and coloured edge remain.
The short mantle, pin and binding use up to 260 triangles at distance
and 1,912 close up, within the existing costume draw. The shirt, sleeves,
long back and headdress are separate parts of that draw.

## Review

Run `node scripts/living/court-dress-test.mjs` for fastenings, seam
continuity, eligibility and geometry limits. Run `node scripts/living/shoulder-test.mjs`
to pose each of the two sleeves under its mantle and sample the neckline
against the shirt in both resolutions. These are sampled clearances.
Use the restored portrait and conversation cameras to inspect the seam
when a noble shows the coin and when the other speaker answers.

The [costume visibility check](culling.mjs) only excludes an entire
detailed costume if its posed joint bounds are all behind the camera.
The independent face and shadow passes keep their existing visibility.
`node scripts/living/culling-test.mjs` compares with skinned vertices in
the Kidwelly kitchen and checks that turning back restores the draw.
This does not reduce the cost of rendering the castle's sun shadows.
