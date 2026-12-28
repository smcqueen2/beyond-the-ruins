# Food preparation at the hearth

The seven menus illustrate household activity. The choices of equipment, ingredients, serving colours, portions and placement are conjectural. They do not identify a recorded recipe or surviving object. The vegetables, fish and extra place settings echo the imagined [working scenes](work.mjs).

| Site | Visible work |
| --- | --- |
| Coity | Broad beans in a split pod, small onions and a round loaf |
| Flint | A river fish from the market, cut herbs and two small rolls |
| Kenfig | Leeks, sliced stems and a pair of jugs from the potter |
| Kidwelly | A mortar and pestle, spices and two bowls of golden broth |
| Newcastle | Peas, herbs and a cut loaf for the next party |
| Rhuddlan | An open grain sack, barley ears and greens |
| Tenby | Two sea fish from the market, a cut loaf and reddish stew |

[scullery.js](scullery.js) uses the cook's frame in metres with +Z towards the visitor. The trestle has a level top. Its four legs sample the yard separately. The back corner leaves space for the cook's hand. [hearth.js](hearth.js) supplies ground contact and the light from the fire. The liquid colours follow [cookfire.js](cookfire.js).

Codex assisted the original geometry, code, tests and visual review. [scullery-food.js](scullery-food.js) reuses the [market fish](trade-fish.js) and [garden cabbage](trade-garden.js). The trestle, turned vessels, grain and linen use the project's existing [workshop](trade-workshop.js), including its jug and its optional host wood maps. There are no new downloaded models, textures, third-party dependencies or historical claims. Eligible project code and art follow the existing [code](../../LICENSE) and [content](../../LICENSE-CONTENT.md) licences. Existing resources retain their notices.

Run `node scripts/living/scullery-test.mjs` with Node 24. It builds three seeds at each detail level for every menu, verifies the footprint, planted feet and hand clearance, checks the serving and central board from two approach angles and checks repeatability. Full detail uses three meshes. Compact mode combines the food and towel in a single batch beside the timber. The test excludes the actor, cauldron, live terrain and walls. Review all seven hearth views in context, including a phone layout. Check that the meal reads against the rim, the knife lies on the block and the gesturing hand clears the rear dishes.
