import { AdditiveBlending, ShaderMaterial, Vector3 } from "three";
import { ACCENT } from "@/components/three/earth/shaders";
import { ARC_LIFT } from "../utils/orbit";

/**
 * A dotted arc between two points, bent on the GPU: each dot carries only
 * its place along the arc (aT), so the ends can move every frame (the
 * station is one of them) without touching the geometry. The bend is
 * `arcPoint` in orbit.ts, in GLSL. Bright heads travel from `uFrom` to
 * `uTo`; `uDraw` draws the arc in from its start.
 */
export function createArcMaterial(shape: 0 | 1): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uFrom: { value: new Vector3() },
      uTo: { value: new Vector3() },
      uShape: { value: shape },
      uLiftBase: { value: ARC_LIFT.base },
      uLiftPerRadian: { value: ARC_LIFT.perRadian },
      uColor: { value: ACCENT },
      uPixelRatio: { value: 1 },
      uTime: { value: 0 },
      uDraw: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aT;
      uniform vec3 uFrom;
      uniform vec3 uTo;
      uniform float uShape;
      uniform float uLiftBase;
      uniform float uLiftPerRadian;
      uniform float uPixelRatio;
      uniform float uTime;
      uniform float uDraw;
      varying float vAlpha;

      const float HALF_PI = 1.5707963;
      const float PI = 3.1415927;

      void main() {
        vec3 a = normalize(uFrom);
        vec3 b = normalize(uTo);
        float angle = acos(clamp(dot(a, b), -1.0, 1.0));
        float s = sin(angle);
        vec3 direction = s < 1e-5 ? a : (sin((1.0 - aT) * angle) * a + sin(aT * angle) * b) / s;
        float curve = mix(sin(aT * HALF_PI), 1.0 - cos(aT * HALF_PI), uShape);
        float lift = (uLiftBase + uLiftPerRadian * angle) * sin(aT * PI);
        float radius = mix(length(uFrom), length(uTo), curve) + lift;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(direction * radius, 1.0);

        // Three heads per arc, each with a short tail behind it.
        float head = pow(fract(aT * 3.0 - uTime * 0.18), 9.0);
        vAlpha = (0.26 + 0.74 * head) * step(aT, uDraw);
        gl_PointSize = (1.9 + 2.1 * head) * uPixelRatio;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.15, d) * vAlpha;
        gl_FragColor = vec4(uColor * a, a);
        #include <colorspace_fragment>
      }
    `,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}
