"use client";

import { useEffect, useMemo, type MutableRefObject, type ReactNode } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { easeBetween } from "@/components/animations/scrollTimelines";
import { SPLIT_POSITION } from "./showroomPath";

const ROOT = "/models/showroom/";
const ASSET = ROOT + "gautam-showroom.glb";
export const DECODERS = ROOT + "decoders/";
const MATERIAL_TEXTURES = [
  ROOT + "marble-color.ktx2",
  ROOT + "marble-normal.ktx2",
  ROOT + "marble-arm.ktx2",
  ROOT + "pavement-color.ktx2",
  ROOT + "pavement-normal.ktx2",
];

export function preloadShowroom() {
  useGLTF.preload(ASSET, DECODERS + "draco/");
}

export default function ShowroomWorld({
  progressRef, children,
}: {
  progressRef: MutableRefObject<number>;
  children: ReactNode;
}) {
  const renderer = useThree((state) => state.gl);
  const gltf = useGLTF(ASSET, DECODERS + "draco/");
  const [marble, marbleNormal, marbleArm, pavement, pavementNormal] = useLoader(
    KTX2Loader,
    MATERIAL_TEXTURES,
    (loader) => loader.setTranscoderPath(DECODERS + "basis/").detectSupport(renderer)
  );

  const architecture = useMemo(() => {
    const world = gltf.scene.clone(true);
    [marble, marbleNormal, marbleArm, pavement, pavementNormal].forEach((texture) => {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = Math.min(6, renderer.capabilities.getMaxAnisotropy());
    });
    marble.colorSpace = pavement.colorSpace = THREE.SRGBColorSpace;

    const marblePBR = new THREE.MeshStandardMaterial({
      name: "Polished marble with AO, roughness and normal maps",
      color: "#e9e3d9", map: marble, normalMap: marbleNormal, roughnessMap: marbleArm,
      aoMap: marbleArm, aoMapIntensity: .78, roughness: .21, metalness: .055, vertexColors: true,
      normalScale: new THREE.Vector2(.20, .20), envMapIntensity: .54,
    });
    const concrete = new THREE.MeshStandardMaterial({
      name: "Outdoor stone paving", color: "#bfc5c9", map: pavement,
      normalMap: pavementNormal, normalScale: new THREE.Vector2(.27, .27), roughness: .81,
      vertexColors: true,
    });
    const glazing = new THREE.MeshPhysicalMaterial({
      name: "Laminated storefront glass",
      color: "#b8c9cd", roughness: .13, metalness: .18, ior: 1.47, envMapIntensity: 1.23,
      transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide,
      forceSinglePass: true,
    });
    // A thin, parallel sheet of glass preserves the transmitted ray direction.
    // Use Fresnel reflectance and alpha for the two contributions in one pass.
    glazing.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
        float incidence = abs(dot(normal, normalize(vViewPosition)));
        float edgeReflectance = pow(1. - incidence, 5.);
        diffuseColor.a *= .090 + .54 * edgeReflectance;
        #include <opaque_fragment>
      `);
    };
    const contact = new THREE.ShaderMaterial({
      name: "Feathered static contact shadow",
      transparent: true, depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float radial = length(vUv * 2. - 1.);
          float opacity = 0.31 * (1. - smoothstep(0.04, 1.0, radial));
          gl_FragColor = vec4(0.075,0.056,0.036,opacity);
        }
      `,
    });

    world.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || Array.isArray(object.material)) return;
      const name = object.material.name;
      if (name === "MarbleFloor") {
        object.material = marblePBR;
        if (object.geometry.getAttribute("uv") && !object.geometry.getAttribute("uv1")) {
          object.geometry.setAttribute("uv1", object.geometry.getAttribute("uv"));
        }
      } else if (name === "OutdoorPavement") {
        object.material = concrete;
      } else if (name === "StorefrontGlass") {
        object.material = glazing;
      } else if (name === "ContactShade") {
        object.material = contact;
      }
    });

    const left = world.getObjectByName("DoorLeft");
    const right = world.getObjectByName("DoorRight");
    if (!left || !right) throw new Error("Showroom model is missing the sliding door rig");

    return { world, left, right, leftOrigin: left.position.x, rightOrigin: right.position.x,
      materials: [marblePBR, concrete, glazing, contact] };
  }, [gltf.scene, marble, marbleNormal, marbleArm, pavement, pavementNormal, renderer]);

  useEffect(() => () => architecture.materials.forEach((material) => material.dispose()), [architecture]);

  useFrame(() => {
    const p = progressRef.current;
    const doors = easeBetween(p, .128, .188) * (1 - easeBetween(p, .243, .321));
    architecture.left.position.x = architecture.leftOrigin - doors * 1.64;
    architecture.right.position.x = architecture.rightOrigin + doors * 1.64;
  }, -3);

  return (
    <>
      <primitive object={architecture.world} />
      <group name="FeaturedSplitAC" position={SPLIT_POSITION} rotation-y={Math.PI / 2} scale={.51}>
        {children}
      </group>
    </>
  );
}
