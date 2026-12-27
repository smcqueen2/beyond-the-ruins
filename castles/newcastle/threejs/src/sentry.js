import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import { surface } from './finish.js';

const { sin, cos, abs, sign, atan2 } = Math;
const ease = T.MathUtils.smoothstep;

// Short locks crossing the front edge of the existing hair mesh. They
// use the head joint and the same colours as the longer locks at the nape.
function forelock(body) {
  const source = body.geometry;
  const xyz=[], rgb=[], ids=[], weights=[], woven=[], indices=[];
  const n=source.attributes.position.count<6000 ? 11 : 15;
  const brown=new T.Color('#4a3528');
  for(let i=0;i<n;i++) {
    const at=(i/(n-1)-.5)*2.22+.037*sin(5*i), base=xyz.length/3;
    const fall=.048+.003*cos(i*1.84)+.004*sin(i*2.36)+.013*abs(at);
    for (let j=0;j<=6;j++) {
      const t=j/6, arch=sin(Math.PI*t);
      const a=at+.35*t+.066*arch-.24;
      const w=.069+.011*arch+.012*t, d=.085+.013*arch+.012*t;
      for(let k=0;k<5;k++) {
        const b=k*Math.PI*.4;
        const across=(.008+.002*cos(i*1.38))*cos(b)*Math.sqrt(arch);
        const depth=.0028*arch*sin(b);
        xyz.push((w+depth)*sin(a)+across*cos(a),1.727-fall*t,
          .008+(d+depth)*cos(a)-across*sin(a));
        const light=(.81+.18*cos(i*3.7)+.22*sin(b))*(1-.19*t);
        rgb.push(brown.r*light,brown.g*light,brown.b*light);
        ids.push(2,0,0,0);
        weights.push(1,0,0,0);
        woven.push(0);
        if(j) {
          const q=base+j*5+k, r=base+j*5+(k+1)%5;
          indices.push(q-5,q,r,r,r-5,q-5);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  g.setAttribute('woven',new T.Uint8BufferAttribute(woven,1));
  g.setIndex(indices);
  g.computeVertexNormals();
  body.geometry=mergeGeometries([source,g]);
  source.dispose();
}

// Follow the indexed strips of the shared attendant. Each piece starts
// with a triangle from the first two vertices to the next ring. The two
// detail settings have different ring sizes, but the same cut and joints.
function* panels(geometry) {
  const idx = geometry.index.array;
  for (let i=0; i<idx.length;) {
    const start = idx[i], width = idx[i+2]-start-1;
    let last = start;
    for (; i<idx.length && idx[i]<=last; i+=3) {
      last = Math.max(last,idx[i+1],idx[i+2]);
    }
    yield { start, width, rows:(last+1-start)/width };
  }
}

// One small step towards the approach on the staff side. Ease the new
// stance out by the hip and let the lower folds follow the forward knee.
function step(side) {
  return side < 0 ? [-.013,.048] : [.025,-.081];
}

function settle(shadow, grade) {
  const { width, height } = shadow.geometry.parameters;
  const sheet = new T.PlaneGeometry(width,height,14,12).rotateX(-Math.PI/2);
  const { position:p, uv } = sheet.attributes;
  for (let i=0; i<p.count; i++) {
    let x=p.getX(i), z=p.getZ(i);
    // Leave the staff's contact fixed. Carry the original penumbra with
    // each heel and the toes, keeping the edge of the sheet stationary.
    const side=sign(x), [dx,dz]=step(side);
    const w=ease(abs(x),0,.09)*(1-ease(abs(x),.21,.32))*(1-ease(abs(z),.21,.39));
    uv.setXY(i,x,z);
    x += dx*w;
    z += dz*w;
    p.setXYZ(i,x,grade(x,z)+.0028,z);
  }
  shadow.position.y = 0;
  shadow.geometry.dispose();
  shadow.geometry = sheet;
  shadow.material.vertexShader = `varying vec2 p;
    void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
}

// Adjust the Newcastle uniform once, in the rest pose. Retain the shared
// arm solver, hand contacts, skeleton and expressive portrait.
export function fitSentry(group) {
  const body = group.children.find(mesh=>mesh.isSkinnedMesh);
  if (!body) return;
  group.updateMatrix();
  const point = new T.Vector3();
  function grade(x,z) {
    point.set(x,0,z).applyMatrix4(group.matrix);
    return surface(point.x,point.z) - group.position.y;
  }
  const sheet = group.children.find(mesh=>mesh.material?.isShaderMaterial);
  if (sheet) settle(sheet, grade);
  const {position:p,color,skinIndex,woven}=body.geometry.attributes;
  for (const {start,width,rows} of panels(body.geometry)) {
    const joint=skinIndex.getX(start), cloth=woven.getX(start);
    const warm=color.getX(start)>2*color.getY(start);
    const x0=p.getX(start), y0=p.getY(start);
    for(let j=0; j<width*rows; j++) {
      const i=start+j, ring=Math.floor(j/width);
      let x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      let r=color.getX(i), g=color.getY(i), b=color.getZ(i), light=1;
      const side=sign(x), a=atan2(x,z);

      if (joint===0 && !cloth && y0<.81) {
        if (x<-.29) {
          // The ferrule follows the same grade as the planted feet.
          if (y<.1) y+=grade(x,z)-.002;
        } else {
          const [dx,dz]=step(side), straight=1-ease(y,.17,.8);
          const bend=sin(Math.PI*ease(y,.17,.8));
          x += dx*straight + side*.004*bend + (z+.042*side)*.13*side*(1-ease(y,.13,.24));
          z += dz*straight + (side<0 ? .024 : .007)*bend;
          y += (grade(x,z)-.0018)*(1-ease(y,.17,.41));
          light=(.65+.38*ease(y,.035,.1))*(1-.47*ease(y,.31,.51));
        }
      } else if (joint===0 && cloth) {
        const front=1-ease(y,.52,.97), leg=sin(4*a-.74)+.36*cos(7*a+3*y);
        const fold=sin(10*a+2.2*y)+.38*cos(6*a-3*y);
        z += front*(.014-.022*sin(a)+.008*leg);
        x += front*(.006*leg+.031*x);
        y += front*(.011*leg-.015*sin(a));
        light=(.85+.25*fold+.12*cos(7*a-2*y))*(1-.38*ease(y,.93,1));
        if(warm) {light*=1.57;g*=1.31;b*=1.36;}
      } else if (joint===1 && cloth && warm) {
        if (rows===8) {
          // Shape the shoulder line and gather the mantle into its pin.
          const t=ring/7, u=atan2(.6*x,z), arm=sin(u);
          const fold=sin(u*9+.78*t)+.45*cos(u*6-1.91*t);
          const pull=1-ease(abs(x-.04),.005,.18);
          const pin=ease(z,.01,.1)*pull;
          const hem=1-ease(t,.23,.67);
          x*=1-.031*ease(abs(arm),.43,.94)+.011*fold;
          x-=.015*ease(-arm,.68,.99)*hem;
          y+=.006*t*t-.017*arm*arm*ease(t,.27,.58)
            +hem*(.01*arm-.031*pin+.008*fold);
          z+=cos(u)*(.006*fold+.005*t*t)+.005*sin(7*u+4*t)*pin;
          light=(.89+.25*fold)*(1-.25*t*t);
          g*=.91;
          b*=.99;
          if (ring===1) {r*=1.27;g*=1.34;b*=1.24;}
          if (ring===0) light*=.69;
        } else {
          y+=.004*ease(y,1.34,1.51);
          z-=.008*ease(y,1.25,1.45);
          light=.71;g*=.9;
        }
      } else if (joint===1 && !cloth && rows===7) {
        // Pin the fastening through the gathered front of the hood.
        x=.04+1.24*(x-.04);
        y=1.415+1.24*(y-1.415);
        z+=.008;
        const radial=Math.hypot(x-.04,y-1.415);
        light=.58+.97*ease(radial,.011,.018)-.4*ease(radial,.018,.02);
      } else if (joint===1 && cloth && !warm && rows>5) {
        const u=sin(a*6+.9)+.52*cos(a*10+y*6);
        const waist=1-ease(y,1.12,1.26);
        x+=.006*u*sin(a)*waist;
        z+=.008*u*cos(a)*waist;
        light=(1+.14*u)*(1-.58*ease(y,1.13,1.31))*(1-.37*(1-ease(y,1.015,1.076)));
        light*=1-.39*ease(x,.075,.14)*ease(z,.04,.087)*(1-ease(y,1.025,1.11));
      } else if (joint===1 && !cloth && rows===3) {
        // Narrow the neck into the portrait and shade the collar and nape.
        const top=ease(y,1.478,1.545);
        x*=1-.16*top;
        z*=1-.15*top;
        light=(.64-.32*top)*(.77+.31*ease(z,-.042,.02));
        g*=1.18;
        b*=1.22;
      } else if (joint===1 && cloth && rows===4) {
        x*=.92;
        light=.68-.37*(1-ease(z,-.01,.066));
      } else if (joint===2) {
        // Pull the locks in over the ears, breaking the straight fringe
        // with an uneven side part. Avoid disturbing the face underneath.
        const temple=ease(abs(x),.04,.086), low=1-ease(y,1.62,1.715);
        const lock=sin(17*a+23*y)+.57*cos(9*a-17*y);
        const fringe=ease(z,.043,.084)*(1-ease(y,1.685,1.721));
        x*=1-.084*temple*low+.016*lock;
        y+=.012*temple*low*(.54+.46*lock)-fringe*(.002*lock+.006*sin(5*a)+.006);
        z+=.001*lock-.006*temple*low+.005*fringe;
        light=.96+.22*lock-.21*low+.09*cos(32*a+13*y);
      } else if (joint>=3) {
        // Seat the gathered sleeve behind the upper edge of the mantle.
        const shoulder=ease(y,1.263,1.436);
        x-=.016*side*shoulder;
        y-=.014*shoulder;
        if (joint===3) x+=.004*ease(y,1.23,1.334);
        // Darken under the sleeve and where the elbow bunches the wool.
        light=(.9+.08*cos(4*a+16*y))*(1-.31*ease(y,1.18,1.37));
        if (warm) {light*=ring===2 ? .82 : 1.47;g*=1.21;}
      } else if (joint===0 && x0<-.29 && width===8 && y0>1.88) {
        // A polished edge along the sides of the leaf-shaped spearhead.
        const rim=1-ease(abs(z-.283),.003,.008);
        light=.77+1.28*rim*ease(y,1.96,1.993);
        b*=1.31;
      } else if (joint===0 && rows===7 && x0<-.35 && y0>1.15) {
        // Carry the grip into the cuff without disturbing the shaft.
        const wrist=1-ease(z,.18,.246);
        z-=.014*wrist;
        x+=.008*wrist;
        y-=.007*wrist;
        light=1-.4*wrist;
      } else if (joint===0 && rows===8 && x0<-.29 && y0>1.15) {
        // Round the knuckles and darken the joins of the fingers.
        const curl=cos(2*Math.PI*j/width);
        light=.72+.37*(1-curl*curl)+.1*ease(y,1.18,1.24);
        y+=.004*sin(.54*ring);
      } else if (joint===0 && rows===7 && x0>.03 && y0>.985 && y0<1.025) {
        if (x0>.1) {
          // Continue the back of the hand inside the cuff.
          const wrist=ease(x,.101,.17);
          x+=.026*wrist;
          y+=wrist*(.017+.43*(y-1.016));
          z-=.006*wrist;
          light=(1-.54*wrist)*(.8+.24*ease(y,.99,1.045));
        } else {
          // The thumb rests across the top of the belt.
          const thumb=1-ease(x,.06,.116);
          z+=.016*thumb;
          y-=.006*thumb;
          light=.97;
        }
      } else if (joint===0 && !cloth && rows===7 && x0>.03 && y0>.94 && y0<.985) {
        // The belt fingers bend over the leather rather than hanging free.
        const flex=1-ease(y,.962,1.002);
        z-=(.024+.012*ease(x,.06,.12))*flex;
        x+=.004*flex;
        y+=.006*flex;
        light=(1-.54*flex)*(.96+.13*cos(2*Math.PI*j/width));
      }
      // Carry a slight belt slope through the pouch, resting hand
      // and lower sleeve, then ease it into the shirt and skirt.
      if (y>.8 && y<1.16 && x>-.28) {
        const belt=ease(y,.8,.97)*(1-ease(y,1.036,1.16));
        y += belt*(.067*x-.029*z);
      }
      // Give the sun-faded sides of the wool a lighter nap. Keep the
      // lower edge dark and dusty and let the mantle shade the shirt.
      if (cloth) {
        if (warm) {r*=1.19;g*=1.52;b*=1.39;}
        else if (b===g) {
          const dust=1-ease(y,.51,.66);
          r*=1.49+.24*dust;
          g*=1.37-.13*dust;
          b*=1.32-.19*dust;
        }
      }
      p.setXYZ(i,x,y,z);
      color.setXYZ(i,r*light,g*light,b*light);
    }
  }
  p.needsUpdate = color.needsUpdate = true;
  body.geometry.computeVertexNormals();
  forelock(body);
}
