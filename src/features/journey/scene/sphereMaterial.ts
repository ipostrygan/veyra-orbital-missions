import { Color, ShaderMaterial, Vector3 } from "three"
import { noise } from "./noise"

/** Re-entry orange: the cracks, the re-entry edge between looks. */
const ACCENT = new Color("#FF5A1F")
/** Atmosphere blue: only ever inside 3D glow. */
const ATMOSPHERE = new Color("#7FA8FF")

const vertexShader = /* glsl */ `
  varying vec3 vObject;
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    // Object space, so the surface turns with the sphere.
    vObject = position;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPosition = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const fragmentShader = /* glsl */ `
  uniform float uMorph;
  uniform float uTime;
  uniform vec3 uLight;
  uniform vec3 uAccent;
  uniform vec3 uAtmosphere;
  varying vec3 vObject;
  varying vec3 vNormal;
  varying vec3 vPosition;

  ${noise}

  struct Surface {
    vec3 p;      // object-space position on the unit sphere
    vec3 N;
    vec3 V;
    vec3 L;
    float ndl;
    float facing; // 1 facing the camera, 0 on the limb
  };

  /* 0 · Launch: dark rock split by molten cracks. */
  vec3 launchLook(Surface s) {
    vec3 q = s.p * 2.1 + vec3(0.0, uTime * 0.035, 0.0);
    float warp = fbm(q * 0.8);
    float ridge = abs(snoise(q + warp * 0.9));
    float fine = abs(snoise(q * 2.4 + warp * 1.3));
    float crack = smoothstep(0.07, 0.0, ridge) + 0.5 * smoothstep(0.045, 0.0, fine);
    float pulse = 0.75 + 0.25 * sin(uTime * 1.1 + warp * 7.0);

    vec3 rock = vec3(0.045, 0.038, 0.04) * (0.25 + 1.1 * max(s.ndl, 0.0));
    rock *= 0.8 + 0.4 * (fbm(s.p * 9.0) * 0.5 + 0.5);
    vec3 ember = mix(uAccent, vec3(1.0, 0.8, 0.55), smoothstep(0.7, 1.3, crack));
    vec3 color = rock + ember * crack * 1.6 * pulse;
    // Heat showing through the rock beside each crack.
    color += uAccent * 0.1 * smoothstep(0.32, 0.0, ridge) * pulse;
    color += uAccent * pow(1.0 - s.facing, 3.0) * 0.55;
    return color;
  }

  /* 1 · Orbit: a blue planet with drifting cloud and a thin atmosphere. */
  vec3 orbitLook(Surface s) {
    float landNoise = fbm(s.p * 1.5) + 0.06 * snoise(s.p * 7.0);
    float land = smoothstep(0.04, 0.1, landNoise);
    vec3 ocean = mix(vec3(0.006, 0.02, 0.07), vec3(0.02, 0.07, 0.19), fbm(s.p * 3.0) * 0.5 + 0.5);
    vec3 ground = mix(ocean, vec3(0.07, 0.085, 0.1) * (0.8 + 0.5 * fbm(s.p * 10.0)), land);
    vec3 drift = vec3(uTime * 0.012, 0.0, 0.0);
    float cloud = smoothstep(0.05, 0.55, fbm(s.p * 2.4 + drift + 0.6 * fbm(s.p * 1.2)));

    float diffuse = max(s.ndl, 0.0);
    vec3 color = mix(ground, vec3(0.86, 0.89, 0.93), cloud * 0.85) * (0.02 + diffuse * 1.25);
    vec3 H = normalize(s.L + s.V);
    color += vec3(0.95, 0.92, 0.85) * pow(max(dot(s.N, H), 0.0), 70.0) * (1.0 - land) * (1.0 - cloud) * 0.7;
    float sunlit = smoothstep(-0.3, 0.5, s.ndl);
    color += uAtmosphere * pow(1.0 - s.facing, 3.2) * (0.08 + 0.85 * sunlit);
    return color;
  }

  /* 2 · Station: brushed metal plating, some panels lit from within. */
  vec3 stationLook(Surface s) {
    float longitude = atan(s.p.z, s.p.x) / 6.2831853 + 0.5;
    float latitude = asin(clamp(s.p.y, -1.0, 1.0)) / 3.1415927 + 0.5;
    vec2 grid = vec2(longitude * 30.0, latitude * 15.0);
    vec2 cell = floor(grid);
    vec2 f = fract(grid);
    float id = hash(cell);

    float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
    float seam = 1.0 - smoothstep(0.015, 0.05, edge);
    float brushed = snoise(vec3(grid.x * 0.6, grid.y * 90.0, id * 7.0)) * 0.5 + 0.5;

    vec3 metal = vec3(0.3, 0.31, 0.33) * (0.72 + 0.28 * brushed) * (0.82 + 0.3 * id);
    float diffuse = max(s.ndl, 0.0);
    vec3 R = reflect(-s.L, s.N);
    float sheen = pow(max(dot(R, s.V), 0.0), 18.0);
    vec3 color = metal * (0.08 + 0.75 * diffuse) + vec3(0.9, 0.92, 0.95) * sheen * (0.35 + 0.4 * brushed);
    // A cool sky reflected toward the limb.
    color += vec3(0.5, 0.53, 0.58) * pow(1.0 - s.facing, 2.5) * 0.35;

    // A few panels glow, never near the poles, where the grid pinches.
    float temperate = smoothstep(0.82, 0.55, abs(s.p.y));
    float lit = step(0.9, id) * temperate;
    float inset = smoothstep(0.2, 0.26, edge);
    float flicker = 0.85 + 0.15 * sin(uTime * 0.9 + id * 50.0);
    color = mix(color, vec3(1.0, 0.94, 0.84) * 0.95 * flicker, lit * inset);
    color *= 1.0 - seam * 0.6 * temperate;
    return color;
  }

  /* 3 · Return: iridescent re-entry plasma streaming over the hull. */
  vec3 returnLook(Surface s) {
    vec3 flow = vec3(0.0, -uTime * 0.11, 0.0);
    float n = fbm(s.p * 1.7 + flow + 0.7 * fbm(s.p * 2.8 + uTime * 0.04));
    float film = s.facing * 1.4 + n * 1.1 + uTime * 0.04;
    vec3 iridescence = 0.5 + 0.5 * cos(6.2831853 * (film + vec3(0.0, 0.33, 0.67)));
    // Pulled toward grey: an oil-on-steel sheen, not a rainbow.
    iridescence = mix(vec3(dot(iridescence, vec3(0.299, 0.587, 0.114))), iridescence, 0.62) * 0.85;
    float body = 0.12 + 0.88 * pow(1.0 - s.facing, 1.4);
    vec3 color = iridescence * body * 0.85;
    color += vec3(1.0, 0.5, 0.32) * pow(max(n, 0.0), 2.6) * 1.4;
    color += mix(uAccent, vec3(0.72, 0.6, 1.0), 0.5) * pow(1.0 - s.facing, 4.0) * 0.8;
    return color;
  }

  vec3 look(int index, Surface s) {
    if (index == 0) return launchLook(s);
    if (index == 1) return orbitLook(s);
    if (index == 2) return stationLook(s);
    return returnLook(s);
  }

  void main() {
    Surface s;
    s.p = normalize(vObject);
    s.N = normalize(vNormal);
    s.V = normalize(cameraPosition - vPosition);
    s.L = normalize(uLight);
    s.ndl = dot(s.N, s.L);
    s.facing = clamp(dot(s.N, s.V), 0.0, 1.0);

    // Between two looks, the next one burns through along a noisy front.
    int current = int(clamp(floor(uMorph), 0.0, 2.0));
    float t = clamp(uMorph - float(current), 0.0, 1.0);
    vec3 color;
    if (t < 0.001) {
      color = look(current, s);
    } else if (t > 0.999) {
      color = look(current + 1, s);
    } else {
      float front = 0.08 + 0.84 * (snoise(s.p * 1.3 + 4.0) * 0.5 + 0.5);
      float blend = smoothstep(front - 0.05, front + 0.05, t);
      color = mix(look(current, s), look(current + 1, s), blend);
      color += uAccent * (1.0 - smoothstep(0.0, 0.035, abs(t - front))) * 1.8;
    }

    // A dimmer face keeps the title inside the sphere legible.
    color *= mix(0.34, 1.0, smoothstep(0.08, 0.75, 1.0 - s.facing));

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

/**
 * One material, four looks: molten rock, a blue planet, brushed metal with
 * lit panels, and iridescent plasma. `uMorph` runs 0 to 3 through them.
 * All procedural, so the chapter needs no textures.
 */
export function createMorphSphereMaterial(octaves: number): ShaderMaterial {
  return new ShaderMaterial({
    defines: { OCTAVES: octaves },
    uniforms: {
      uMorph: { value: 0 },
      uTime: { value: 0 },
      uLight: { value: new Vector3(-0.55, 0.6, 0.7) },
      uAccent: { value: ACCENT },
      uAtmosphere: { value: ATMOSPHERE },
    },
    vertexShader,
    fragmentShader,
  })
}
