import * as T from 'three'

// The model has explicit layers for each period. Exchange those alone,
// leaving the surviving fabric intact. Three clips the shadow, main and
// reflected draws at the same height, including on a reversed transition.
export function restoration(meshes) {
  const bounds = new T.Box3()
  const sunken = new T.Plane(new T.Vector3(0,-1,0))
  const exposed = new T.Plane(new T.Vector3(0,1,0))
  const moving = []
  for (const mesh of meshes) {
    const phase = mesh.userData.phase
    if (!phase || phase==='both') continue
    const original = mesh.material
    if (original.name==='water') continue
    // Batches of the same stone can share a material across the three
    // phases. Preserve the shader hooks and textures, isolate their cut.
    const local = mesh.material = original.clone()
    local.onBeforeCompile = original.onBeforeCompile
    local.customProgramCacheKey = original.customProgramCacheKey
    local.clippingPlanes = [phase==='past' ? sunken : exposed]
    local.clipShadows = true
    bounds.expandByObject(mesh)
    moving.push(mesh)
  }
  // The contact pass uses a plain depth override without clipping.
  // During the reveal it can safely sample the unchanged masonry only.
  const contact = moving.filter(m=>m.layers.isEnabled(1))
  return (phase,t = phase==='past' ? 1 : 0) => {
    const y = T.MathUtils.lerp(bounds.min.y-.05,bounds.max.y+.05,t)
    sunken.constant = y
    exposed.constant = -y
    for (const mesh of contact) {
      if (t>0 && t<1) mesh.layers.disable(1)
      else mesh.layers.enable(1)
    }
    for (const mesh of moving) mesh.visible = mesh.userData.phase==='past' ? t>0 : t<1
    return {y,base:bounds.min.y}
  }
}
