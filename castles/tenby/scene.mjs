// East, north and height in metres. The lower ward sets the datum.
// Salter’s entrance detail turned to put the inner passage uphill to the north.
const walls = [], solids = [];
function run(points, height, depth) {
  for (let i=1; i<points.length; i++) walls.push([...points[i-1],...points[i],height,depth]);
}
function box(x,y,w,d,lo,hi,mat='stone') {
  solids.push([[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]],lo,hi,mat]);
}

// The barbican is an open yard. Keep the western entry and northern exit clear.
run([[-61.4,-19],[-61.4,-21.95]],5.3,.84);
run([[-62,-25.95],[-62.2,-29.4],[-60.5,-30.1],[-59,-30.5],
  [-57.7,-30.6],[-56.6,-30.3],[-55.7,-29.5],[-55,-28.2],
  [-54.7,-26.2],[-54.7,-23.6],[-54.9,-21.6],[-54.9,-19]],5.3,.8);
// Curtain across the neck. The northern walk has a set of narrow firing slits.
run([[-55,-19],[-51,-25],[-44,-31.5],[-27,-33],[-16,-32],
  [-10,-29],[-4,-25]],4.7,1.48);
run([[-65,3],[-63,-9],[-61.25,-19]],6.35,2.08);
run([[-65,25],[-65,3]],6.35,2.08);
run([[-38,39],[-54,34],[-65,25]],4.9,1.52);
for (let i=0;i<6;i++) {
  const y=4.9+3.62*i;
  box(-66.06,y,.075,.155,3.15,4.32,'wood');
  for(const s of [-1,1]){
    box(-66.095,y+s*.164,.16,.16,3.11,4.38);
    box(-66.1,y,.2,.57,3.74+s*.661,3.86+s*.661);
  }
}
// A flight of stone steps against the sheltered face carries the wall walk down to the yard.
for(let i=0; i<35; i++) box(-62.98,6+i*.338,1.88,.34,-.25,6.35*(i+1)/35);
box(-62.98,18.65,1.88,1.98,-.25,6.35);

// An outcrop beneath the lookout, in three uneven ledges.
const summit=[[1,1],[5,-3],[13,-4.5],[21,-2],[24,2],[22,9],[16,13],
  [10,14],[4,12],[.3,8]];
for (const [scale,low,high] of [[1.32,-.36,1.36],[1.16,1.33,2.74],[1,2.7,3.85]]) {
  solids.push([summit.map(([x,y])=>[12+(x-12)*scale,5+(y-5)*scale]),low,high,'rock']);
}
// The summit detail in Salter has its own orientation. Both doors face south.
for(let i=0;i<22;i++) box(-9.2+i*.42,1.8,.423,1.86,-.35,(i+1)*.175);
box(2.15,1.8,4.58,1.86,-.35,3.86);
const floor=3.85, deck=12.4, rad=Math.PI/180;
function arc(x,y,r,a,b){
  const n=Math.ceil((b-a)/10);
  return Array.from({length:n+1},(_,i)=>{
    const t=(a+(b-a)*i/n)*rad;
    return [x+r*Math.cos(t),y+r*Math.sin(t)];
  });
}
function drum(a,b,lo,hi,r=2.9){
  solids.push([[...arc(12,4.7,r,a,b),...arc(12,4.7,1.46,a,b).reverse()],lo,hi,'stone']);
}
// Continuous reveal through the battered foot, then an isolated high east light.
for(let i=0;i<5;i++) drum(-81,261,floor+.32*i,floor+.32*(i+1),3.15-.05*i);
drum(-81,261,5.45,5.85);
for(const [lo,hi] of [[5.85,8.92],[10.24,deck]]){
  drum(0,180,lo,hi);
  drum(180,360,lo,hi);
}
drum(9,351,8.92,10.24);
box(14.87,4.7,.3,1.3,10.24,10.45);
box(14.87,4.7,.32,1.34,8.77,8.92);
box(12,1.86,1.26,.34,5.85,6.1);
for(const z of [8.04,deck]) solids.push([arc(12,4.7,1.49,0,350),z-.21,z,'wood']);
// Leave a west opening in the parapet for the stair head.
for(let i=0;i<9;i++){
  const a=-168+i*336/9;
  solids.push([[...arc(12,4.7,2.93,a,a+336/9),...arc(12,4.7,2.37,a,a+336/9).reverse()],deck,deck+.66]);
  solids.push([[...arc(12,4.7,2.93,a+8,a+29),...arc(12,4.7,2.37,a+8,a+29).reverse()],deck+.66,deck+1.37]);
}
// A narrow square shaft with the north light splayed towards the newel.
const cx=7.74;
box(6.42,4.7,.6,2,floor,deck+1);
box(9.03,4.7,.56,2,floor,deck);
box(8.79,3.4,1.26,.6,floor,5.97);
box(6.68,3.4,1.12,.6,floor,5.97);
box(cx,3.4,3.24,.6,5.97,deck+1);
box(7.7,3.06,1.31,.25,5.97,6.21);
for(const [lo,hi] of [[floor,6.34],[7.19,9.45],[10.3,deck+1]])box(cx,6,3.24,.6,lo,hi);
for(const lo of [6.34,9.45])for(const s of [-1,1]){
  solids.push([[[cx+s*.38,5.7],[cx+s*1.62,5.7],[cx+s*1.62,6.3],[cx+s*.085,6.3]],lo,lo+.85]);
}
solids.push([arc(cx,4.7,.165,0,340),floor,deck+.39]);
// Forty-five reconstructed winders, two turns and a quarter to the east exit.
for(let i=0;i<45;i++){
  const a=-90+i*18,z=floor+(i+1)*.19;
  solids.push([[[cx,4.7],...arc(cx,4.7,1.038,a,a+18.1)],z-.23,z]);
}
box(9,4.7,.62,1.24,deck-.2,deck);
for(const s of [-1,1])box(9,4.7+s*.8,.64,.4,deck,deck+1);

// A narrow rock stack and smaller ledges recall the Castle Beach side of the hill.
for(const [x,y,r,h] of [[22,-70,4.6,-6.3],[28,-73,2.9,-10.8],[31,-69,2,-11.5],
  [84,52,5,-9.6],[89,48,3.3,-12.8],[91,54,2,-11.4]]) {
  for(const [k,z] of [[1.3,h-2.2],[1,h]]) solids.push([
    [[-1,0],[-.7,-.68],[.07,-.92],[.86,-.51],[1,.18],[.32,.85],[-.76,.63]]
      .map(([u,v])=>[x+r*k*u,y+r*k*v]),-23,z,'rock']);
}

export default {
  period:'Around 1300',
  stone:'#dededa', terrain:'coast', radius:[84,49],
  // A continuous sea surface follows the irregular three-sided drop of the land.
  pool:[[[-600,-650],[700,-650],[700,650],[-600,650]],-15],
  walls, solids,
  gates:[[-58,-19,6.55,5.08,7.25,0,0,2.12],[-61.72,-23.95,4.1,1.29,5.3,-81,0,2.18]],
  towers:[], // The paired tower and stair are built as cuttable solids above.
  halls:[
    [-34,-24.8,22,8.3,6.85,180,0,'hall'],
    [-18.4,-19.2,17.4,6.8,4.85,-90,0,'service'],
    [-42.3,-13,8.5,4.8,3.1,180,0,'timber'],
    [-29.2,11.4,15.1,6.4,4.38,0,0,'house'],
    [-44.8,10,11.7,5.4,3.3,0,0,'timber'],
  ],
  paths:[
    [-47,-2,-26,-2,3.8],[-26,-2,-15,1.8,2.6],[-15,1.8,-9.4,1.8,2],
    [-132,-7,-108,-13,6.2,-9,-6.2],[-108,-13,-85,-20,4.7,-6.2,-2.9],
    [-85,-20,-68,-23,3.6,-2.9,-.5],[-68,-23,-62,-23.9,2.2,-.5,0],
    [-62,-23.9,-58,-24.5,1.98],[-58,-24.5,-58,-13,1.99],
    [-58,-13,-52,-5,3.1],[-52,-5,-47,-2,3.2],
    [-35,-2,-34,-17,2.4],[-34,-17,-34,-20.65,1.9],
    [-34,-17,-21.8,-19.2,1.89],[-41,-2,-42.3,-10.6,1.74],
    [-29,-2,-29.2,8.2,2.1],[-45,-2,-44.8,7.3,1.95],
    [-52,-5,-62.98,5.8,1.76],
  ],
  details:[
    ['well',-36,4.4,14],['barrels',-25,-15.6,10],['cart',-49.2,-10,-34],
    ['barrels',-40,5.4,-25],['flag',12,4.7,18,deck],
    ['boat',49,-87,-17,-15],['boat',97,65,28,-15],
  ],
  history:{
    headland:'Picture the hill before the landscaped walks and the monument on the summit. The beaches lie on opposite sides of a rocky headland. Welsh forces took an earlier fort here twice in the twelfth century. The stonework we see today probably belongs to the following century, when Tenby formed part of the lordship of Pembroke. We still cannot say who commissioned it.',
    harbour:'Imagine carrying a full basket up this road. As the slope steepens you have the castle wall close beside you, and at the top you can see only a few paces ahead. Someone standing above the arch could watch you coming for much longer. The rising road and the position of the gateway give us that contrast, though the medieval road surface has gone from our picture.',
    barbican:'Try following the line of a long cart through here. The driver would have to swing the team round in a very small space before lining up with the second opening. Now imagine trying to rush the entrance with other people pressing in behind you. The bend itself would slow you down. That effect survives even if we take away every battlement in this view.',
    passage:'The narrow strip of daylight ahead gives a sense of how much masonry you have to pass through. A survey in thirteen eighty six tells us something a plan cannot show. By then the castle gates were rotting. Even behind thick stone walls, the people responsible for Tenby still had to find money for timber and skilled hands to keep an entrance secure.',
    museum:'A child coming to school on Castle Hill in the nineteenth century would have walked into part of the old castle. The builders had used the shell of a domestic building, already roofless in early pictures. When the museum opened here in eighteen seventy eight, the walls found another use. Imagine stripping away those later changes. A gable gives us a roof line, but who ate or slept beneath it?',
    neck:'Look along the outside face and pick out the thin upright slits. Step round to the sheltered side in your imagination. A defender could move along the top, keeping the stone parapet between himself and the approach. On this side of Castle Hill the surviving masonry tells us a great deal about how the wall worked, even where we have lost the route it followed.',
    lookout:'Think of a boat moving along the coast. With each stroke of the oars the buildings below would shift against one another, while this little tower would stand clear on the high ground. Its walls take up much of that small circle. There is barely space for a few people inside. Its usefulness as a mark for sailors is an attractive possibility, though its builders left us no such explanation.',
    stair:'Look for the two low doorways facing you. Take the one on the left and imagine your hand following a stone post as the steps wind round it. That post is the newel. The stair gives the roof its own approach, leaving the little round chamber beside it free. The plan shows the start of the winding flight. We have had to work out the rest of the climb.',
    plan:'Start at the gate and look east towards the tip of the headland. How much of that open ground could someone have reached from the beach? The cliffs make a formidable barrier, yet at low tide short pieces of battlemented wall have been recorded. We have left their position unresolved. A change in the tide can reveal evidence that a walk over the top of the hill would miss.',
  },
  views:[
    ['headland','Castle Hill',[-106,-138,100],[-11,0,0],
      'A narrow neck joined the castle to Tenby. Most of the buildings cluster towards the town, leaving the small watchtower to mark the summit.'],
    ['harbour','Up from the harbour',[-67.35,-21.87,1.36],[-61.7,-24,2.23],
      'The climb from the harbour ends at a small arch in the side of the barbican. The castle gate is still out of sight.'],
    ['barbican','A turn under guard',[-66,-35,15],[-58.45,-23.2,2.6],
      'Trace the bend between the two arches. The curved wall encloses a little open yard where arrivals had to turn towards the square gate.'],
    ['passage','The inner arch',[-58,-27.1,1.68],[-58,-18,2.75],
      'Look up the passage from inside the barbican. The plan gives a good idea of its width. The overhead defences are a reconstruction.'],
    ['museum','Where the museum stands',[-27,-8,1.68],[-34,-24,4.5],
      'The school that became Tenby Museum incorporated a medieval building. Its surviving walls and the gables in early views suggest a possible hall.'],
    ['neck','The northern wall',[-82,25,6.1],[-65,14,4.1],
      'A stretch of wall on the north still has arrow slits and a walk behind its parapet. The line running south to the entrance is less certain.'],
    ['lookout','A landmark at sea',[28,4.7,6.1],[12,4.7,8.6],
      'From the east the round lookout hides its later stair tower. Cadw gives its diameter as about 5.8 metres. Imagine picking it out from a passing boat.'],
    ['stair','The western stair',[1,-10,5.5],[9.4,4.7,8.2],
      'The square addition houses a spiral stair to the roof. Both parts are medieval, though we cannot be sure the stair was here by 1300.'],
    ['plan','Across the neck',[-7,-.1,160],[-7,0,0],
      'North is up. Follow the landward curtain between the surviving fragments. The model leaves open the question of how far walls continued along the cliffs.'],
  ],
};
