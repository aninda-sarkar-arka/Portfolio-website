// Shared depth fade: hide geometry right in front of the lens and far away.
const FADE = /* glsl */ `
  uniform vec4 uFade; // near start, near end, far start, far end
  float depthFade(float d) {
    return smoothstep(uFade.x, uFade.y, d) * (1.0 - smoothstep(uFade.z, uFade.w, d));
  }
`

const NEAR_POINTER = /* glsl */ `
  uniform vec2 uMouse;
  uniform float uAspect;
  float nearPointer(vec4 clip) {
    vec2 ndc = clip.xy / max(clip.w, 0.001);
    vec2 d = (ndc - uMouse) * vec2(uAspect, 1.0);
    return 1.0 - smoothstep(0.0, 0.28, length(d));
  }
`

export const nodeVertex = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aSeed;
  attribute vec2 aFire;
  attribute float aHeat;
  attribute float aGroup;
  uniform float uTime;
  uniform float uScale;
  uniform float uReveal;
  uniform float uHighlight;
  uniform float uMaxPoint;
  uniform float uBackDim;
  varying vec3 vColor;
  varying float vAct;
  varying float vGlow;
  varying float vFade;
  varying float vBack;
  ${FADE}
  ${NEAR_POINTER}
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float since = uTime - aFire.x;
    vAct = since >= 0.0 ? abs(aFire.y) * exp(-since * 2.4) : 0.0;
    vBack = step(aFire.y, -0.001) * step(0.02, vAct);
    float near = nearPointer(gl_Position);
    float lit = uHighlight < -0.5 ? 0.0 : (abs(aGroup - uHighlight) < 0.5 ? 1.0 : -0.45);
    vGlow = near * 0.8 + aHeat * (0.65 + 0.35 * sin(uTime * 2.0 + aSeed * 6.28)) + max(lit, 0.0) * 0.55;
    vColor = aColor;
    float twinkle = 1.0 + 0.12 * sin(uTime * 1.3 + aSeed * 40.0);
    float size = aSize * twinkle * (1.0 + aHeat * 0.7 + vAct * 1.5 + near * 0.9 + max(lit, 0.0) * 0.5);
    gl_PointSize = min(size * uScale / max(-mv.z, 0.1), uMaxPoint);
    vFade = depthFade(-mv.z) * step(aSeed, uReveal) * (1.0 + min(lit, 0.0));
    // Dim the far side of solid shapes so their folds read clearly
    float behind = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).z - mv.z;
    vFade *= 1.0 - uBackDim * smoothstep(-3.0, 8.0, behind);
  }
`

export const nodeFragment = /* glsl */ `
  uniform vec3 uSignal;
  uniform vec3 uReturn;
  uniform vec3 uHot;
  uniform float uGain;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAct;
  varying float vGlow;
  varying float vFade;
  varying float vBack;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float core = 1.0 - smoothstep(0.28, 0.46, d);
    float halo = pow(1.0 - d, 2.4);
    vec3 col = mix(vColor, mix(uSignal, uReturn, vBack), clamp(vAct * 1.5 + vGlow * 0.75, 0.0, 1.0));
    col = mix(col, uHot, clamp((vAct - 0.55) * 1.6, 0.0, 1.0));
    float a = (core * 0.8 + halo * 0.42) * (0.62 + vAct * 0.9 + vGlow * 0.55);
    gl_FragColor = vec4(col, min(1.0, a * uGain) * vFade * uOpacity);
  }
`

export const edgeVertex = /* glsl */ `
  attribute float aT;
  attribute vec4 aPulse; // start, duration, power, direction
  uniform float uBackDim;
  varying float vT;
  varying vec4 vPulse;
  varying float vFade;
  varying float vNear;
  ${FADE}
  ${NEAR_POINTER}
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vT = aT;
    vPulse = aPulse;
    vNear = nearPointer(gl_Position);
    float behind = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).z - mv.z;
    vFade = depthFade(-mv.z) * (1.0 - uBackDim * smoothstep(-3.0, 8.0, behind));
  }
`

export const edgeFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uBase;
  uniform vec3 uSignal;
  uniform vec3 uReturn;
  uniform float uBaseAlpha;
  uniform float uOpacity;
  uniform float uReveal;
  varying float vT;
  varying vec4 vPulse;
  varying float vFade;
  varying float vNear;
  void main() {
    float p = (uTime - vPulse.x) / max(vPulse.y, 0.001);
    float pulse = 0.0;
    if (p >= 0.0 && p <= 1.8) {
      float along = vPulse.w > 0.0 ? vT : 1.0 - vT;
      float behind = p - along;
      float shape = behind >= 0.0 ? exp(-behind * 5.0) : exp(behind * 28.0);
      pulse = shape * abs(vPulse.z) * (1.0 - smoothstep(1.0, 1.8, p));
    }
    vec3 hot = vPulse.z < 0.0 ? uReturn : uSignal;
    vec3 col = mix(uBase, hot, clamp(pulse * 1.6 + vNear * 0.35, 0.0, 1.0));
    col += hot * 0.25 * pulse * pulse;
    float a = uBaseAlpha * uReveal + vNear * 0.22 + pulse * 0.95;
    gl_FragColor = vec4(col, a * vFade * uOpacity);
  }
`

export const fiberVertex = /* glsl */ `
  attribute float aT;
  attribute float aSeed;
  varying float vT;
  varying float vSeed;
  varying float vFade;
  ${FADE}
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vT = aT;
    vSeed = aSeed;
    vFade = depthFade(-mv.z);
  }
`

export const fiberFragment = /* glsl */ `
  uniform float uFlow;
  uniform float uWarp;
  uniform float uOpacity;
  uniform vec3 uBase;
  uniform vec3 uSignal;
  varying float vT;
  varying float vSeed;
  varying float vFade;
  void main() {
    float head = fract(uFlow * (0.6 + vSeed * 0.8) + vSeed * 7.0);
    float behind = fract(head - vT);
    float pulse = exp(-behind * (22.0 - uWarp * 14.0));
    float ends = smoothstep(0.0, 0.12, vT) * (1.0 - smoothstep(0.88, 1.0, vT));
    vec3 col = mix(uBase, uSignal, pulse);
    float a = (0.07 + uWarp * 0.16 + pulse * (0.45 + uWarp * 0.5)) * ends;
    gl_FragColor = vec4(col, a * vFade * uOpacity);
  }
`

export const latentVertex = /* glsl */ `
  attribute vec3 aEnd;
  attribute vec3 aColor;
  attribute float aSeed;
  uniform float uTime;
  uniform float uMix;
  uniform float uScale;
  uniform float uMaxPoint;
  varying vec3 vColor;
  varying float vFade;
  varying float vNear;
  ${FADE}
  ${NEAR_POINTER}
  void main() {
    float m = clamp(uMix * 1.45 - aSeed * 0.45, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 p = mix(position, aEnd, m);
    float wob = 0.5 + (1.0 - m) * 0.9;
    p += wob * vec3(
      sin(uTime * 0.7 + aSeed * 31.0),
      cos(uTime * 0.6 + aSeed * 17.0),
      sin(uTime * 0.5 + aSeed * 53.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vNear = nearPointer(gl_Position);
    vColor = mix(vec3(0.52, 0.6, 0.72), aColor, m);
    gl_PointSize = min((0.55 + vNear * 0.6) * uScale / max(-mv.z, 0.1), uMaxPoint);
    vFade = depthFade(-mv.z);
  }
`

export const latentFragment = /* glsl */ `
  uniform float uOpacity;
  uniform float uAlpha;
  uniform vec3 uSignal;
  varying vec3 vColor;
  varying float vFade;
  varying float vNear;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float a = (1.0 - smoothstep(0.3, 0.5, d)) * 0.8 + pow(1.0 - d, 2.4) * 0.4;
    gl_FragColor = vec4(mix(vColor, uSignal, vNear), a * uAlpha * vFade * uOpacity);
  }
`
