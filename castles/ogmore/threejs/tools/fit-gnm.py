"""Transfer a GNM v4 identity to the textured, animated gate watchman's topology."""
import hashlib
import json
from pathlib import Path
import numpy as np

work = Path('work')
model = work/'gnm_head.npz'
if hashlib.sha256(model.read_bytes()).hexdigest() != '89bfb586614cf9baf7afbbe552877d6e96ea9d1877117fb8d01ebca0b0a2fc44':
    raise ValueError('Expected Google GNM Head v4_0')
data = np.load(model, allow_pickle=False)
skin = data['vertex_groups'][list(data['vertex_group_names']).index('skin_exterior')] > .5
template = data['template_vertex_positions']
# Work in metres. Register the nasal tip and keep the neck bind unchanged.
anchor = template[np.argmax(template[:, 2])]
source = json.loads((work/'head.json').read_text())
points = np.array(source['pos'])
nose = points[np.argmax(points[:, 2])]
ref = (template-anchor)*[1.035,1.035,1.02]+nose
mask = skin & (ref[:,2]>.022) & (ref[:,1]>1.505)
coeff = np.array([.65,-.8,.63,-1.15,.78,-.55,1.1,.6,-.51,.8])
offset = np.einsum('i,ijk->jk',coeff,data['vertex_identity_basis'][:len(coeff)])
# Rigid eye components and eyelids should travel together. Smooth the
# deformation field over adjacent samples across UV and material seams.
result = points.copy()
for i,p in enumerate(points):
    fade = np.clip(min((p[2]-.025)/.055,(p[1]-1.51)/.06,(1.81-p[1])/.05),0,1)
    if not fade:
        continue
    d2 = ((ref[mask]-p)**2).sum(axis=1)
    weight = np.exp(-(d2-d2.min())/(2*.012**2))
    delta = np.average(offset[mask],axis=0,weights=weight)
    # Blend the front surface only. Leave lips, eyelid margins and eye
    # sockets on their animated topology, retaining the original skin UVs.
    w = np.exp(-(((ref[mask,:2]-p[:2])**2).sum(axis=1))/(2*.004**2))
    w *= np.clip(1-np.abs(ref[mask,2]-p[2])/.017,0,1)
    if w.sum()>.01 and (p[1]<1.59 or 1.632<p[1]<1.665 or p[1]>1.707):
        delta[2]+=.32*(np.average(ref[mask,2],weights=w)-p[2])
    result[i]+=fade*delta*min(1,.009/max(1e-8,np.linalg.norm(delta)))
assert np.isfinite(result).all()
change = np.linalg.norm(result-points,axis=1)
print('Changed vertices',int((change>.0001).sum()),'peak mm',change.max()*1000)
(work/'head-fit.json').write_text(json.dumps(result.tolist()))
