// Optional Three r180 WebGL finish for static, uninstanced wall panels.
// Install after final transforms, before first draw. Use dedicated materials.
export function wallFinish(T, meshes, heightAt, mask) {
  if (!meshes.length) throw Error('No wall meshes selected')
  mask.colorSpace = T.NoColorSpace
  mask.wrapS = mask.wrapT = T.RepeatWrapping
  mask.anisotropy = 4
  mask.needsUpdate = true
  const strength = { value:1 }
  const point = new T.Vector3()
  const surfaces = new Set(), used = new Set()
  for (const mesh of meshes) {
    const g = mesh.geometry
    if (used.has(g) || mesh.isInstancedMesh || !mesh.material.isMeshStandardMaterial)
      throw Error('Expected a unique static mesh with a single standard material')
    used.add(g)
    mesh.updateWorldMatrix(true, false)
    const p = g.attributes.position
    // One vertically measured offset per vertex. Sample the final terrain,
    // including any local grade corrections, in the same coordinate frame.
    const offsets = new Float32Array(p.count)
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
      offsets[i] = point.y - heightAt(point.x,point.z)
      if (!Number.isFinite(offsets[i])) throw Error('Missing grade sample')
    }
    g.setAttribute('aboveGrade', new T.BufferAttribute(offsets,1))
    surfaces.add(mesh.material)
  }
  for (const material of surfaces) {
    const previous = material.onBeforeCompile.bind(material)
    const key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '|mineral-study-1'
    material.onBeforeCompile = (shader, renderer) => {
      previous(shader, renderer)
      const begin = '#include <begin_vertex>'
      const rough = '#include <roughnessmap_fragment>'
      if (!shader.vertexShader.includes(begin) || !shader.fragmentShader.includes(rough))
        throw Error('Review Three shader hooks before using this finish')
      shader.uniforms.wallData = {value:mask}
      shader.uniforms.wallStrength = strength
      shader.vertexShader = 'attribute float aboveGrade; varying vec4 wallPoint;\n' +
        shader.vertexShader.replace(begin, begin + `
          wallPoint = vec4((modelMatrix * vec4(position,1.)).xyz, aboveGrade);
        `)
      shader.fragmentShader = 'uniform sampler2D wallData; uniform float wallStrength; varying vec4 wallPoint;\n' +
        shader.fragmentShader.replace(rough, rough + `
        {
          // Two non-parallel projections keep returns legible. UV variation
          // stays with each block. Beds and run-off cross stone boundaries.
          vec2 along = vec2(dot(wallPoint.xz,vec2(.8,.6)),wallPoint.y);
          vec2 across = vec2(dot(wallPoint.xz,vec2(-.6,.8)),wallPoint.y);
          vec3 a = texture2D(wallData,along * vec2(.29,.67)).rgb;
          vec3 b = texture2D(wallData,across * vec2(.53,.39)+.23).rgb;
          float wash = texture2D(wallData,along * vec2(.095,.18)+b.rb*.055).b;
          float streak = texture2D(wallData,across * vec2(.63,.09)+a.bg*.045).b;
          float grain = a.r*.56+b.r*.44-.5;
          float powder = a.g*.52+b.g*.48-.5;
          float bed = wash*.62+streak*.38-.5;
          float damp = 1.-smoothstep(.02,1.12,wallPoint.w+bed*.94+grain*.46);
          float mineral = clamp(1.13+grain*1.04+powder*.78+bed*.65,.62,1.66);
          vec3 tint = vec3(1.+bed*.22,1.,1.-bed*.19);
          vec3 stain = mix(vec3(1.),vec3(.63,.72,.55),damp*(.68+.32*streak));
          diffuseColor.rgb *= mix(vec3(1.),mineral*tint*stain,wallStrength);
          roughnessFactor = mix(roughnessFactor,
            clamp(roughnessFactor-.22*grain-.13*powder-.14*damp,.54,1.),wallStrength);
        }
        `)
    }
    material.needsUpdate = true
  }
  return strength
}
