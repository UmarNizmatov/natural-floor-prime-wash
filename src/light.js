// Cheap "baked-at-runtime" lighting for linear LED tubes.
// Each tube becomes a few point samples; irradiance is evaluated per vertex (geometry is
// subdivided where it matters) and added as indirect diffuse. No dynamic lights, no shadows:
// the empty rooms barely need them, and phones stay fast.
import * as T from 'three';

export function tubeSamples(tubes, per = 3) {
  const out = [];
  for (const t of tubes) {
    const len = Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1], t.b[2] - t.a[2]);
    for (let i = 0; i < per; i++) {
      const k = (i + 0.5) / per;
      out.push(new T.Vector4(t.a[0] + (t.b[0] - t.a[0]) * k, t.a[1] + (t.b[1] - t.a[1]) * k, t.a[2] + (t.b[2] - t.a[2]) * k, (t.power ?? 1) * len / per));
    }
  }
  return out;
}

export function makeTubeLight(tubes, color = 0xfff6ea, gain = 1) {
  const samples = tubeSamples(tubes);
  const uniforms = { uTL: { value: samples }, uTubeColor: { value: new T.Color(color).multiplyScalar(gain) } };
  const N = samples.length;
  const vert = (s) => s
    .replace('#include <common>', `#include <common>\nuniform vec4 uTL[${N}]; uniform vec3 uTubeColor; varying vec3 vTubeE;`)
    .replace('#include <project_vertex>', `#include <project_vertex>
{
  vec4 twp = modelMatrix * vec4(transformed, 1.0);
  vec3 twn = normalize(mat3(modelMatrix) * objectNormal);
  float te = 0.0;
  for (int i = 0; i < ${N}; i++) {
    vec3 L = uTL[i].xyz - twp.xyz; float d2 = dot(L, L); L *= inversesqrt(d2);
    float cr = max(dot(twn, L), 0.0);
    float ce = 0.25 + 0.75 * max(-L.y, 0.0);
    te += uTL[i].w * cr * ce / (d2 + 0.08);
  }
  vTubeE = uTubeColor * te;
}`);
  const frag = (s) => s
    .replace('#include <common>', '#include <common>\nvarying vec3 vTubeE;')
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += vTubeE * BRDF_Lambert(diffuseColor.rgb);');
  function patch(mat, extra) {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = vert(sh.vertexShader);
      sh.fragmentShader = frag(sh.fragmentShader);
      if (extra) extra(sh, r);
      if (prev && prev !== T.Material.prototype.onBeforeCompile) prev(sh, r);
    };
    mat.customProgramCacheKey = () => 'tube' + N + (extra ? extra.key || 'x' : '');
    return mat;
  }
  return { uniforms, patch, samples };
}

// Vertex ambient occlusion: darken vertices near inside corners. aoFn(x,y,z,nx,ny,nz) -> 0..1
export function bakeAO(geo, mesh, aoFn) {
  mesh.updateMatrixWorld(true);
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const col = new Float32Array(pos.count * 3);
  const v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
    const a = aoFn(v.x, v.y, v.z, n.x, n.y, n.z);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = a;
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
}

// soft occlusion term for distance d to an occluder edge
export const occ = (d, r = 0.7, k = 0.45) => 1 - k * (1 - Math.min(1, Math.max(0, d / r))) ** 2;
