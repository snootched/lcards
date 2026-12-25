/**
 * A planet's atmosphere: a glowing rim round the body. A shell a little larger
 * than the body, drawn from its back faces with additive blending, so only the
 * ring between the body's limb and the shell's edge shows (the body hides the
 * rest). It writes no depth, so labels are unaffected. Brightest at the limb,
 * gone at the shell's edge, and dim on the night side when the body is lit.
 *
 * @module core/astrometrics/layers/atmosphere
 */
import { Mesh, ShaderMaterial, SphereGeometry, AdditiveBlending, BackSide } from 'three';

const VERT = /* glsl */`
  varying vec3 vLocal;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vLocal = normalize(position);
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;

const FRAG = /* glsl */`
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uOpacity;
  uniform float uSpan;      // the facing of the shell where the body's limb is: the rim runs from 0 to this
  uniform float uLighting;
  uniform vec3 uSun;
  varying vec3 vLocal;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    // a back face: 0 at the shell's edge, growing toward the body's limb
    float facing = clamp(-dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
    float glow = pow(clamp(facing / uSpan, 0.0, 1.0), 2.0);
    float day = uLighting > 0.5 ? mix(0.12, 1.0, smoothstep(-0.25, 0.35, dot(normalize(vLocal), uSun))) : 1.0;
    gl_FragColor = vec4(uColor * (glow * uIntensity * day * uOpacity), 1.0);
  }`;

/**
 * @param {{ radius: number, thickness: number, color: number[], intensity: number, lighting: boolean }} o -
 *   thickness: the rim's depth as a fraction of the radius
 * @returns {{ mesh: Mesh, setSun: (direction: number[]) => void, setIntensity: (value: number) => void, dispose: () => void }}
 */
export function atmosphereShell(o) {
  const outer = o.radius * (1 + o.thickness);
  const material = new ShaderMaterial({
    uniforms: {
      uColor: { value: [o.color[0], o.color[1], o.color[2]] },
      uIntensity: { value: o.intensity },
      // (the scene's fades multiply this: distance-fade.js)
      uOpacity: { value: 1 },
      uSpan: { value: Math.max(0.02, Math.sqrt(1 - (o.radius / outer) ** 2)) },
      uLighting: { value: o.lighting ? 1 : 0 },
      uSun: { value: [0, 0, 1] }
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: BackSide,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false
  });
  const mesh = new Mesh(new SphereGeometry(outer, 64, 32), material);
  mesh.renderOrder = 1;
  return {
    mesh,
    setSun: (direction) => { /** @type {any} */ (material.uniforms.uSun).value = direction; },
    setIntensity: (value) => { /** @type {any} */ (material.uniforms.uIntensity).value = value; },
    dispose: () => { mesh.geometry.dispose(); material.dispose(); }
  };
}
