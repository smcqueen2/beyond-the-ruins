# Authoring one castle
Write castles/SLUG/scene.mjs exporting a plain default object. Use local metres [east,north,up], courtyard ground at 0, near origin. Angles degrees counterclockwise from east along WIDTH. Local front faces SOUTH at 0, east at 90. No external includes. See below. Arrays can be constructed in JS. Dimensions and coordinates are interpretations unless measured. Include short code comments. Use the research pack and check the primary sources or plan. Update the local README to describe the reconstruction, evidence limits and approximations with links. No edits to catalogue or other folders. No generated HTML. Required keys unless marked optional.

- period: string, e.g. 'Around 1330'
- stone: hex CSS '#xxxxxx' multiplier on grey limestone, close to white (e.g. '#e3e1da')
- terrain: 'ridge' | 'hill' | 'coast' | 'valley' | 'dunes' | 'plain'
- radius: [eastRadius,northRadius] plateau ellipse, keep buildings on level plateau. Beyond the edge ground falls into landscape.
- water: optional [x,y,angle,level] infinite shore line extends along angle (0 east), water lies on local front (south), level below zero. Optional fifth item width for a river.
- walls: array of [x1,y1,x2,y2,height,thickness,base=0] straight crenellated curtains, split at openings. Any base >0 adds foundation below to zero for raised sections.
- towers: array [shape,x,y,width,depth,height,angle=0,base=0,roof='flat']. shape one of 'round','square','D' (round front, square rear), 'polygon' (octagon), 'apse' (two rounded ends along depth). Roof 'flat' crenellated or 'cap' pitched. Tower windows and loops automatic.
- halls: array [x,y,width,depth,eavesHeight,angle=0,base=0,kind='hall'] pitched ridgeline along width. kind 'hall','chapel','service','timber' or 'house'. Automatic south door, gable windows, chimneys etc.
- gates: array [x,y,width,depth,height,angle=0,base=0,passageWidth=3]. Arched through passage along local front-back axis with moving grille. Width >= passageWidth + 1, height >= 5. Space flanking towers separately.
- paths: array [x1,y1,x2,y2,width,z1=0,z2=0,kind='road'] can also use 'bridge' for timber with rails or 'steps' for masonry stairs, or 'wallwalk' for stone raised plain connection. Road is level/linear at given height. First path should be an accessible court area suitable for people, several metres clear of walls.
- details: optional array [type,x,y,angle=0,base=0] where type 'well','cart','market','fire','barrels','flag' (neutral pennant, specify roof height if placed above a tower), 'tent','cross','boat'. Position within site, do not overlap routes.
- views: array of at least 6 distinct site-specific views, each [slug,shortTitle,[cameraX,Y,Z],[lookX,Y,Z],caption]. First view is three-quarter high establishing view showing whole site (vertical FOV 48 deg desktop), also include gate approach, ground-level views, detail, top-down plan, principal features. Write concise visitor prose indicating uncertainty. Include distinctive local aspects from the research. Avoid occlusions and camera collisions.
- optional fields for more varied construction: courts: array of [arrayOfXYpoints,topZ] creates a raised stone terrace with flat gravel top. ditches: array [x1,y1,x2,y2,width,depth] lowered terrain trench, no negative depth. keep all buildings outside ditches. Optional custom geometry solids: array [arrayOfXYpoints,baseZ,topZ,material='stone'] simple polygonal prisms ('stone','wood','tile','rock','lime'), for special shapes. Use non-self-intersecting polygons.
- Optional roofs: array [x,y,width,depth,eavesZ,rise,angle=0] for pitched slate roofs and gables on custom structures.

- Optional watch replaces the default guard route on a gate. Supply a gate array at the actual walk height, or false to omit the guard.
- Optional pool is [arrayOfXYpoints,waterZ] for a wet ditch. It adds a water surface without lowering ground. Shape the trench separately with ditches.
