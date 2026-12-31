// East, north, elevation in metres, using the same local grid as scene.json.
// Start close to the dock, then pull back for all three towers at the Usk stop.
export const entrance = {eye:[35.617,12.823,1.9],look:[4.41,2.756,6.3]}
export const portraitDistance = {usk:1.72,tide:1.3,crossing:1.3}

// Only travel through open space. Cut between rooms where the positions
// of doors, stairs and intervening floors are uncertain.
export const approaches = {
  'entrance-usk': [],
  'usk-tide': [[75,44,38],[10,105,71],[-94,66,92]],
  'tide-gate': [[-85,35,57],[-54,46,20],[-42,39,6]],
  'gate-steward': [[-31,44,4],[-19,52,6]],
  'stair-dock': [[-23,-36,25],[19,-34,28],[39,-12,11]]
}
