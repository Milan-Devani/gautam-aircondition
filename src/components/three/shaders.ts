import * as THREE from "three";

/**
 * Custom GLSL flow-field ShaderMaterial for sleek, silky luminous laminar cooling
 * air ribbons with smooth sinusoidal turbulence and soft edge feathering.
 */
export function createAirflowRibbonMaterial({
  deepColor = "#0284c7",
  lightColor = "#7dd3fc",
  phaseOffset = 0,
}: {
  deepColor?: string;
  lightColor?: string;
  phaseOffset?: number;
} = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uPhaseOffset: { value: phaseOffset },
      uColorDeep: { value: new THREE.Color(deepColor) },
      uColorLight: { value: new THREE.Color(lightColor) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      uniform float uTime;
      uniform float uPhaseOffset;

      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);

        vec3 displaced = position;
        float dist = uv.x;
        float wave = sin(dist * 7.5 - uTime * 1.8 + uPhaseOffset) * 0.075 * smoothstep(0.05, 0.9, dist);
        float sway = cos(dist * 9.2 - uTime * 1.25 + uPhaseOffset * 1.3) * 0.036 * dist;
        displaced.y += sin(dist * 12.0 - uTime * 2.0 + uPhaseOffset) * dist * 0.034;
        displaced.x += wave;
        displaced.z += sway;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      uniform float uTime;
      uniform float uIntensity;
      uniform float uPhaseOffset;
      uniform vec3 uColorDeep;
      uniform vec3 uColorLight;

      void main() {
        float along = vUv.x;
        // Soft start right at louver exit and silky dissolve down the room
        float lengthFade = smoothstep(0.0, 0.12, along) * (1.0 - smoothstep(0.58, 1.0, along));

        // Circumferential soft edge feathering across tube radius
        float radialEdge = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.y));
        float pulse = 0.63 + 0.20 * sin(along * 19.0 - uTime * 2.6 + uPhaseOffset)
          + 0.16 * sin(along * 47.0 + vUv.y * 8.0 - uTime * 3.1);

        float fresnel = pow(1.0 - abs(vNormal.z), 1.4);
        vec3 col = mix(uColorDeep, uColorLight, along * 0.65 + fresnel * 0.3);

        float alpha = uIntensity * lengthFade * radialEdge * (0.05 + 0.11 * pulse);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Subtle Fresnel-accented internal chamber glow plane radiating cool blue light
 * inside the air discharge throat once active cooling begins.
 */
export function createChamberGlowMaterial(color = "#38bdf8"): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uColor: { value: new THREE.Color(color) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;

      void main() {
        vec2 centered = vUv - 0.5;
        float ellipseDist = length(vec2(centered.x * 0.9, centered.y * 1.8));
        float glow = (1.0 - smoothstep(0.05, 0.55, ellipseDist));
        float shimmer = 0.92 + 0.08 * sin(uTime * 1.8 + vUv.x * 6.0);
        float alpha = glow * shimmer * uIntensity * 0.38;
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}
