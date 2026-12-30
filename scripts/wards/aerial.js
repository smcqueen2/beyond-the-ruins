// After the sky has supplied the height integral, shape the remaining
// visibility in world metres. Keep the castle legible in the plan view,
// where the camera can be hundreds of metres above it. The outer terrain
// mesh extends at least 848 m past the ward radius on each axis.
export function horizon(chunks,site){
  const radius=Math.max(...site.radius)
  const anchor='hazeColour*=mix'
  if(chunks.fog_fragment.includes('float wardDistance='))return
  chunks.fog_fragment=chunks.fog_fragment.replace(anchor,`
    vec3 surfaceM=cameraPosition+pathToEye;
    float wardDistance=length(surfaceM.xz)-${radius.toFixed(2)};
    float travelled=length(pathToEye);
    float outside=min(max(0.,wardDistance),max(0.,travelled-60.));
    // Let the colour of the receiver carry through the first layer of
    // air. A pale constant veil hides the detail in shaded tower faces.
    float aerialDepth=smoothstep(25.,425.,outside);
    float highGround=smoothstep(6.,84.,surfaceM.y)*smoothstep(-.43,.075,line.y);
    float openAir=mix(.51,.86,aerialDepth)-.21*highGround;
    float valleyMist=outside*(.00275-.00077*highGround);
    float valleyFloor=1.-exp(-valleyMist*(.22+.83*valleyMist));
    float scatter=max(valleyFloor,fogFactor*openAir);
    // Blue skylight dominates at right angles to the sun. In the
    // sunward view let the warmer forward scatter in the sky take over.
    float cool=(1.-forward)*(1.-.63*scatter);
    hazeColour*=mix(vec3(1.),vec3(.63,.81,1.025),cool);
    // Merge land and water into the original sky colour at the cut.
    // Shut off this distant fade as the visitor flies up to a hillside.
    float farEdge=smoothstep(490.,820.,wardDistance)*smoothstep(80.,340.,travelled);
    fogFactor=mix(scatter,1.,farEdge);
    hazeColour=mix(hazeColour,fogColor,farEdge);
    hazeColour*=mix`)
}
