// East, north, elevation in metres, using the same local grid as scene.json.
// Above Newport Bridge, then down to the water as the city gives way.
export const entrance = {eye:[97.2,-25.33,77],look:[-9.22,-30.53,1.2]}
export const portraitDistance = {entrance:1.34,usk:1.72,tide:1.3,crossing:1.42}

// Only travel through open space. Cut between rooms where the positions
// of doors, stairs and intervening floors are uncertain.
export const approaches = {
  'entrance-usk': [],
  'usk-tide': [[75,44,38],[10,105,71],[-94,66,92]],
  'tide-gate': [[-85,35,57],[-47,34,20],[-39,31,6]],
  'gate-steward': [[-26.35,32.71,4],[-12.19,38.38,6]],
  'stair-dock': [[-23,-36,25],[19,-34,28],[39,-12,11]]
}
