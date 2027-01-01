import assert from 'node:assert/strict'

// Find the actual string by its uninterrupted edges between the nocks.
// Works on an isolated bow or one sewn into a skinned hand's draw.
export function checkBow(geometry,side,hand){
  const {position,skinIndex}=geometry.attributes
  const indices=geometry.index.array
  const ends=new Set()
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(hand!==undefined&&skinIndex.getX(a)!==hand)continue
    const y=position.getY(a)
    if(Math.max(Math.abs(y-position.getY(b)),Math.abs(y-position.getY(c)))<1.6)continue
    ends.add(a).add(b).add(c)
  }
  assert(ends.size,'Missing bowstring')
  let x=0,z=0
  for(const i of ends){
    assert(side*position.getX(i)<0,'String faces away from the archer')
    assert(position.getZ(i)<0,'String faces forward')
    x+=position.getX(i)
    z+=position.getZ(i)
  }
  return {x:x/ends.size,z:z/ends.size}
}
