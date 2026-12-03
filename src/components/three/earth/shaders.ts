import {
  AdditiveBlending,
  BackSide,
  Color,
  ShaderMaterial,
  type Texture,
  Vector3,
} from "three"

/** Atmosphere blue: only ever inside 3D glow. */
export const ATMOSPHERE = new Color("#7FA8FF")
/** Re-entry orange, for the station marker. */
export const ACCENT = new Color("#FF5A1F")
const STARLIGHT = new Color("#EDEDEA")

/** World-space normal and position, for lighting against a world-space sun. */
const worldVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPosition = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

export type EarthTextures = {
  readonly day: Texture
  readonly night: Texture
  readonly clouds: Texture
}

/**
 * The planet's surface in one pass: day map lit by the sun, a soft
 * terminator, city lights on the night side (dimmed under cloud), drifting
 * clouds with their shadows, a sun glint on open ocean only, and blue
 * haze thickening toward the limb.
 */
export function createEarthMaterial({ day, night, clouds }: EarthTextures): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uDay: { value: day },
      uNight: { value: night },
      uClouds: { value: clouds },
      uSun: { value: new Vector3(0, 0, -1) },
      uAtmosphere: { value: ATMOSPHERE },
      uCloudShift: { value: 0 },
    },
    vertexShader: worldVertex,
    fragmentShader: /* glsl */ `
      uniform sampler2D uDay;
      uniform sampler2D uNight;
      uniform sampler2D uClouds;
      uniform vec3 uSun;
      uniform vec3 uAtmosphere;
      uniform float uCloudShift;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vPosition;

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vPosition);
        vec3 L = normalize(uSun);
        float ndl = dot(N, L);
        float diffuse = max(ndl, 0.0);
        float daylight = smoothstep(-0.08, 0.22, ndl);

        vec3 day = texture2D(uDay, vUv).rgb;
        vec3 night = texture2D(uNight, vUv).rgb;
        vec2 cloudUv = vec2(vUv.x + uCloudShift, vUv.y);
        float cloud = smoothstep(0.12, 0.9, texture2D(uClouds, cloudUv).r);
        // Shadows fall slightly away from the sun.
        float shade = smoothstep(0.12, 0.9, texture2D(uClouds, cloudUv + vec2(-0.0012, 0.0008)).r);

        vec3 ground = day * (diffuse * 1.35) * (1.0 - shade * 0.45 * daylight);
        vec3 sky = vec3(0.92, 0.94, 0.97) * diffuse * 1.15;
        vec3 color = mix(ground, sky, cloud * 0.88);

        // Glint only where the day map is open water.
        float ocean = smoothstep(0.015, 0.07, day.b - day.r) * (1.0 - cloud);
        vec3 H = normalize(L + V);
        color += vec3(1.0, 0.9, 0.78) * pow(max(dot(N, H), 0.0), 90.0) * ocean * daylight * 0.9;

        float nightSide = 1.0 - smoothstep(-0.22, 0.06, ndl);
        color += night * vec3(1.0, 0.82, 0.6) * 1.8 * nightSide * (1.0 - cloud * 0.75);
        // A trace of earthshine keeps the night side from going flat black.
        color += day * 0.012 * nightSide;

        float facing = clamp(dot(N, V), 0.0, 1.0);
        float sunlit = smoothstep(-0.3, 0.45, ndl);
        float haze = pow(1.0 - facing, 4.0);
        color = mix(color, uAtmosphere * (0.04 + 0.55 * sunlit), haze * 0.45);
        color += uAtmosphere * pow(1.0 - facing, 9.0) * (0.05 + 0.45 * sunlit);

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

/**
 * Fresnel atmosphere on a slightly larger back-facing shell. The glow is
 * strongest right on the limb, where a line of sight crosses the most air,
 * and fades to nothing at the shell's edge, which keeps the rim thin. It
 * brightens on the sunlit side and where the sun sits behind the limb.
 */
export function createAtmosphereMaterial(scale: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uColor: { value: ATMOSPHERE },
      uSun: { value: new Vector3(0, 0, -1) },
      uStrength: { value: 1 },
      // -dot(N, V) on the shell where a line of sight grazes the planet.
      uLimbDepth: { value: Math.sqrt(1 - 1 / (scale * scale)) },
    },
    vertexShader: worldVertex,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uSun;
      uniform float uStrength;
      uniform float uLimbDepth;
      varying vec3 vNormal;
      varying vec3 vPosition;

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vPosition);
        vec3 L = normalize(uSun);
        float depth = clamp(-dot(N, V) / uLimbDepth, 0.0, 1.0);
        float rim = pow(depth, 3.5);
        float sunlit = smoothstep(-0.35, 0.45, dot(N, L));
        float backlit = pow(max(dot(-V, L), 0.0), 8.0);
        vec3 color = uColor * rim * (0.08 + 0.55 * sunlit + 0.8 * backlit) * uStrength;
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: BackSide,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
}

/**
 * Soft round points of a fixed pixel size (stars are at infinity, the
 * orbit dots are tiny). Per point: aSize in CSS px, aAlpha, aPhase for
 * twinkle. `uTrail` brightens orbit dots just behind the station.
 */
export function createPointsMaterial(color: Color = STARLIGHT): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uColor: { value: color },
      uPixelRatio: { value: 1 },
      uTime: { value: 0 },
      uTwinkle: { value: 0 },
      uOpacity: { value: 1 },
      uStation: { value: 0 },
      uTrail: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aAlpha;
      attribute float aPhase;
      uniform float uPixelRatio;
      uniform float uTime;
      uniform float uTwinkle;
      uniform float uStation;
      uniform float uTrail;
      varying float vAlpha;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio;
        float twinkle = 1.0 - uTwinkle * (0.5 + 0.5 * sin(uTime * 0.9 + aPhase));
        // aPhase doubles as the dot's angle on the orbit.
        float behind = mod(uStation - aPhase, 6.2831853);
        vAlpha = aAlpha * twinkle * (1.0 + uTrail * 3.5 * exp(-behind * 5.0));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.1, d) * vAlpha * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
        #include <colorspace_fragment>
      }
    `,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
}

/** The station: a white-hot core in an orange halo. */
export function createStationMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uColor: { value: ACCENT },
      uPixelRatio: { value: 1 },
      uOpacity: { value: 1 },
      uSize: { value: 22 },
    },
    vertexShader: /* glsl */ `
      uniform float uPixelRatio;
      uniform float uSize;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize * uPixelRatio;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float core = smoothstep(0.09, 0.03, d);
        float halo = exp(-d * d * 40.0) * 0.85;
        vec3 color = mix(uColor * halo, vec3(1.0, 0.93, 0.86), core);
        float a = max(core, halo) * uOpacity;
        gl_FragColor = vec4(color * uOpacity, a);
        #include <colorspace_fragment>
      }
    `,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
}
