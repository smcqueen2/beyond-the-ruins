import {MathUtils} from 'three'
import {track} from './pressure.js'
import {practiceTime} from './drill.js'

// The operator stays on one side of the engagement line. Follow the
// pair along the yard, allowing one person to lead the frame. Ease out
// to see both feet on the passes, move in as the weapons cross. The
// two fixed wide views remain available for a stationary comparison.
// Seconds, azimuth, distance, eye height, target east, north and height.
const marks=track([
 [0,.515,3.49,9.94,7.49,2.68,9.72],
 [1.41,.329,3.29,9.75,7.473,2.53,9.735],
 [2.88,.056,3.14,9.56,7.421,2.807,9.693],
 [3.96,-.209,2.953,9.614,7.292,2.718,9.655],
 [5.59,-.472,3.26,9.69,7.328,2.48,9.68],
 [6.52,-.423,3.275,9.832,7.437,2.437,9.713],
 [7.73,-.137,3.21,9.679,7.401,2.829,9.718],
 [9.53,.128,3.398,9.93,7.557,2.737,9.72],
 [11.97,.511,3.53,9.782,7.265,2.651,9.713],
 [13.94,.363,3.325,9.65,7.406,2.81,9.788],
 [14.98,.096,3.168,9.604,7.585,2.634,9.678],
 [16.179,-.192,3.49,9.643,7.737,2.961,9.737],
 [17.143,-.38,3.305,9.837,7.615,2.78,9.706],
 [18.361,-.476,3.148,9.921,7.379,2.623,9.675],
 [19.29,-.363,3.205,9.67,7.337,2.453,9.578],
 [21.28,.057,2.993,9.588,7.489,2.701,9.721],
 [22.93,.397,3.458,9.825,7.474,2.676,9.736],
 [24.64,.51,3.559,9.707,7.43,2.881,9.789],
 [26.62,.116,3.082,9.591,7.436,2.899,9.663],
 [28.17,-.209,3.239,9.729,7.269,2.589,9.625],
 [29.67,.124,3.353,9.891,7.356,2.628,9.699],
 [31,.515,3.49,9.94,7.49,2.68,9.72]
])

// A passing boot crosses both the view switch and the playback strip.
// Allow more room and aim a little lower on the moving shot alone.
// The fixed cameras retain their original portrait and landscape fit.
export function practiceFraming(height,aspect,following){
 const {smoothstep}=MathUtils
 const landscape=smoothstep(aspect,1,1.55)
 const portrait=.18*(1-smoothstep(aspect,.4,.72))
 if(!following)return {room:1+.14*(1-smoothstep(height,390,595))*landscape+portrait,drop:0}
 const short=landscape*(1-smoothstep(height,430,595))
 const tight=1-smoothstep(height,320,390)
 return {room:1+short*(.25+.12*tight)+portrait,drop:short*(.14+.04*tight)}
}

export function followPair(time,eye,aim,room,drop=0){
 const [,angle,distance,y,x,n,height]=marks(practiceTime(time))
 const radius=distance*room
 eye.set(x-radius*Math.cos(angle),y,-n-radius*Math.sin(angle))
 aim.set(x,height-drop,-n)
}
