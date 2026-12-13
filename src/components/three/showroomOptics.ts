import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { easeBetween } from "@/components/animations/scrollTimelines";

export function createStorefrontGlass(street: THREE.Texture) {
  // The glazing is a thin sheet. Fresnel blends reflected radiance with the
  // live scene already rendered through it, without a second transmission pass.
  return new THREE.ShaderMaterial({
    name: "Low-iron storefront glazing",
    transparent: true,
    depthWrite: false,
    uniforms: { street: { value: street } },
    vertexShader: `
      varying vec3 worldPoint;
      varying vec3 worldNormal;
      void main() {
        worldPoint = (modelMatrix * vec4(position, 1.0)).xyz;
        worldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPoint, 1.0);
      }
    `,
    fragmentShader: `
      #include <common>
      uniform sampler2D street;
      varying vec3 worldPoint;
      varying vec3 worldNormal;
      void main() {
        vec3 n = normalize(worldNormal);
        vec3 view = normalize(cameraPosition - worldPoint);
        vec3 ray = reflect(-view, n);
        ray.xz = mat2(-0.59, 0.807, -0.807, -0.59) * ray.xz;
        vec3 streetLight = texture2D(street, equirectUv(normalize(ray + vec3(0.0, 0.20, 0.0)))).rgb;
        float edge = pow(1.0 - clamp(dot(view, n), 0.0, 1.0), 5.0);
        float f = 0.0426 + 0.9574 * edge;
        float sheetReflectance = 4.0 * f / (1.0 + 3.0 * f);
        float facingStreet = smoothstep(-0.10, 0.64, cameraPosition.z);
        vec3 glassLight = mix(vec3(0.21, 0.25, 0.23), streetLight * 0.83, facingStreet);
        gl_FragColor = vec4(glassLight * vec3(0.94, 1.0, 0.96), sheetReflectance * mix(0.38, 1.0, facingStreet));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function installFloorReflection(
  floor: THREE.Mesh, material: THREE.MeshStandardMaterial, progress: () => number,
) {
  const plane = new THREE.PlaneGeometry(1, 1);
  const reflector = new Reflector(plane, { textureWidth: 1, textureHeight: 1, multisample: 0 });
  reflector.position.y = -.006;
  reflector.rotation.x = -Math.PI / 2;
  reflector.updateMatrixWorld();

  const reflection = reflector.getRenderTarget();
  const reflectorMaterial = reflector.material as THREE.ShaderMaterial;
  const fromPlane = reflector.matrixWorld.clone().invert();
  const previousView = new THREE.Matrix4();
  const previousProjection = new THREE.Matrix4();
  const bufferSize = new THREE.Vector2();
  const originalRenderHook = floor.onBeforeRender;
  const originalShaderHook = material.onBeforeCompile;
  const uniforms = {
    floorReflection: { value: reflection.texture },
    floorProjection: { value: new THREE.Matrix4() },
    floorPixel: { value: new THREE.Vector2(1, 1) },
    floorReflectionWeight: { value: 0 },
  };
  let rendered = false;

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `
      #include <common>
      uniform mat4 floorProjection;
      varying vec4 floorProjected;
    `).replace("#include <project_vertex>", `
      #include <project_vertex>
      floorProjected = floorProjection * modelMatrix * vec4(transformed, 1.0);
    `);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `
      #include <common>
      uniform sampler2D floorReflection;
      uniform vec2 floorPixel;
      uniform float floorReflectionWeight;
      varying vec4 floorProjected;
    `).replace("#include <opaque_fragment>", `
      if (floorReflectionWeight > 0.0 && floorProjected.w > 0.0) {
        vec2 uv = floorProjected.xy / floorProjected.w;
        vec2 spread = floorPixel * (0.65 + 4.0 * roughnessFactor);
        vec3 mirror = texture2D(floorReflection, uv).rgb * 0.40;
        mirror += texture2D(floorReflection, uv + vec2(spread.x, 0.0)).rgb * 0.15;
        mirror += texture2D(floorReflection, uv - vec2(spread.x, 0.0)).rgb * 0.15;
        mirror += texture2D(floorReflection, uv + vec2(0.0, spread.y)).rgb * 0.15;
        mirror += texture2D(floorReflection, uv - vec2(0.0, spread.y)).rgb * 0.15;
        float viewCosine = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        float fresnel = 0.06 + 0.94 * pow(1.0 - viewCosine, 5.0);
        float glaze = (0.11 + 0.63 * fresnel) * (1.0 - roughnessFactor);
        vec2 edge = smoothstep(vec2(0.001), vec2(0.028), min(uv, 1.0 - uv));
        outgoingLight = mix(outgoingLight, mirror * vec3(0.97, 0.91, 0.83),
          glaze * edge.x * edge.y * floorReflectionWeight);
      }
      #include <opaque_fragment>
    `);
  };

  floor.onBeforeRender = (renderer, scene, camera, geometry, activeMaterial, group) => {
    if (renderer.getRenderTarget() !== null) return;
    const weight = 1 - easeBetween(progress(), .48, .565);
    uniforms.floorReflectionWeight.value = weight;
    if (weight === 0) return;

    renderer.getDrawingBufferSize(bufferSize);
    const scale = Math.min(.39, 680 / bufferSize.x, 420 / bufferSize.y);
    const width = Math.max(32, Math.round(bufferSize.x * scale / 32) * 32);
    const height = Math.max(32, Math.round(bufferSize.y * scale / 32) * 32);
    const resized = reflection.width !== width || reflection.height !== height;
    if (rendered && !resized && camera.matrixWorld.equals(previousView) &&
      camera.projectionMatrix.equals(previousProjection)) return;

    if (!rendered && !renderer.extensions.has("EXT_color_buffer_float")) {
      reflection.texture.type = THREE.UnsignedByteType;
    }
    if (resized) reflection.setSize(width, height);
    uniforms.floorPixel.value.set(1 / width, 1 / height);
    floor.visible = false;
    try {
      reflector.onBeforeRender(renderer, scene, camera, geometry, activeMaterial, group);
    } finally {
      floor.visible = true;
    }
    uniforms.floorProjection.value.copy(reflectorMaterial.uniforms.textureMatrix.value).multiply(fromPlane);
    previousView.copy(camera.matrixWorld);
    previousProjection.copy(camera.projectionMatrix);
    rendered = true;
  };

  return () => {
    floor.onBeforeRender = originalRenderHook;
    material.onBeforeCompile = originalShaderHook;
    reflector.dispose();
    plane.dispose();
  };
}
