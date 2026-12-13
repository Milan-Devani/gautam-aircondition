"use client";

import { useEffect, useMemo, type MutableRefObject, type ReactNode } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { easeBetween } from "@/components/animations/scrollTimelines";
import { SPLIT_POSITION } from "./showroomPath";
import { createStorefrontGlass, installFloorReflection } from "./showroomOptics";

const ROOT = "/models/showroom/";
const ASSET = ROOT + "gautam-showroom.glb";
export const DECODERS = ROOT + "decoders/";
const STREET = ROOT + "street.hdr";
const MATERIAL_TEXTURES = [
  "marble-color", "marble-normal", "marble-arm", "pavement-color", "pavement-normal",
  "walnut-color", "walnut-normal", "walnut-arm", "wool-color", "wool-normal",
  "plaster-color", "plaster-normal",
].map((name) => ROOT + name + ".ktx2");

export function preloadShowroom() {
  useGLTF.preload(ASSET, DECODERS + "draco/");
  useLoader.preload(RGBELoader, STREET);
}

function SignBacklight() {
  const glow = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 224;
    const context = canvas.getContext("2d");
    if (context) {
      context.font = "700 137px 'Segoe UI', Arial, sans-serif";
      context.fillStyle = "white";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.filter = "blur(13px)";
      context.fillText("GAUTAM", 384, 115);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  useEffect(() => () => glow.dispose(), [glow]);

  return (
    <>
      <mesh position={[0, 4.058, .321]}>
        <planeGeometry args={[3.4, .97]} />
        <meshBasicMaterial map={glow} color="#7eb5de" opacity={.23}
          transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0, 2.239, -13.775]}>
        <planeGeometry args={[1.20, .35]} />
        <meshBasicMaterial map={glow} color="#f7dfba" opacity={.17}
          transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </>
  );
}

export default function ShowroomWorld({
  progressRef, planarReflection, children,
}: {
  progressRef: MutableRefObject<number>;
  planarReflection: boolean;
  children: ReactNode;
}) {
  const renderer = useThree((state) => state.gl);
  const configureTextures = (loader: KTX2Loader) => loader.setTranscoderPath(DECODERS + "basis/")
    .setWorkerLimit(2).detectSupport(renderer);
  useLoader.preload(KTX2Loader, MATERIAL_TEXTURES, configureTextures);
  const gltf = useGLTF(ASSET, DECODERS + "draco/");
  const textures = useLoader(KTX2Loader, MATERIAL_TEXTURES, configureTextures);
  const street = useLoader(RGBELoader, STREET);

  const architecture = useMemo(() => {
    const world = gltf.scene.clone(true);
    const [marble, marbleNormal, marbleArm, pavement, pavementNormal,
      walnut, walnutNormal, walnutArm, wool, woolNormal, plaster, plasterNormal] = textures;
    textures.forEach((texture) => {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = Math.min(6, renderer.capabilities.getMaxAnisotropy());
      texture.needsUpdate = true;
    });
    [marble, pavement, walnut, wool, plaster].forEach((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
    });

    const marblePBR = new THREE.MeshStandardMaterial({
      name: "Polished marble with AO, roughness and normal maps",
      color: "#dedce0", map: marble, normalMap: marbleNormal, roughnessMap: marbleArm,
      aoMap: marbleArm, aoMapIntensity: .4, roughness: .46, metalness: .025, vertexColors: true,
      normalScale: new THREE.Vector2(.12, .12), envMapIntensity: planarReflection ? .38 : .62,
    });
    const concrete = new THREE.MeshStandardMaterial({
      name: "Outdoor stone paving", color: "#f1d5b9", map: pavement,
      normalMap: pavementNormal, normalScale: new THREE.Vector2(.23, .23), roughness: .67,
      vertexColors: true,
    });
    const glazing = createStorefrontGlass(street);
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

    const materials: THREE.Material[] = [marblePBR, concrete, glazing, contact];
    const finishes = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    let floor: THREE.Mesh | undefined;
    world.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.MeshStandardMaterial)) return;
      const name = object.material.name;
      if (name === "MarbleFloor") {
        object.material = marblePBR;
        floor = object;
        if (object.geometry.getAttribute("uv") && !object.geometry.getAttribute("uv1")) {
          object.geometry.setAttribute("uv1", object.geometry.getAttribute("uv"));
        }
      } else if (name === "OutdoorPavement") {
        object.material = concrete;
      } else if (name === "StorefrontGlass") {
        object.material = glazing;
      } else if (name === "ContactShade") {
        object.material = contact;
      } else if (object.geometry.hasAttribute("uv") &&
        ["Travertine cladding", "Ivory plaster", "Graphite display panels", "Rift-cut walnut", "Woven upholstery"].includes(name)) {
        let finish = finishes.get(object.material);
        if (!finish) {
          finish = object.material.clone();
          switch (name) {
            case "Rift-cut walnut":
              finish.color.set("#e2c0a1");
              finish.map = walnut;
              finish.normalMap = walnutNormal;
              finish.roughnessMap = walnutArm;
              finish.aoMap = walnutArm;
              finish.aoMapIntensity = .31;
              finish.normalScale.setScalar(.36);
              break;
            case "Woven upholstery":
              finish.color.set("#a69b89");
              finish.map = wool;
              finish.normalMap = woolNormal;
              finish.normalScale.setScalar(.54);
              break;
            default:
              finish.map = plaster;
              finish.normalMap = plasterNormal;
              finish.normalScale.setScalar(name === "Graphite display panels" ? .11 : .26);
          }
          finishes.set(object.material, finish);
          materials.push(finish);
        }
        if (finish.aoMap && !object.geometry.hasAttribute("uv1")) {
          object.geometry.setAttribute("uv1", object.geometry.getAttribute("uv"));
        }
        object.material = finish;
      }
    });

    const left = world.getObjectByName("DoorLeft");
    const right = world.getObjectByName("DoorRight");
    if (!left || !right || !floor) throw new Error("Showroom model is missing the floor or sliding door rig");

    return { world, left, right, leftOrigin: left.position.x, rightOrigin: right.position.x, floor, marblePBR, materials };
  }, [gltf.scene, textures, street, renderer, planarReflection]);

  useEffect(() => {
    const disposeReflection = planarReflection
      ? installFloorReflection(architecture.floor, architecture.marblePBR, () => progressRef.current)
      : undefined;
    architecture.marblePBR.needsUpdate = planarReflection;
    return () => {
      disposeReflection?.();
      architecture.materials.forEach((material) => material.dispose());
    };
  }, [architecture, progressRef, planarReflection]);

  useFrame(() => {
    const p = progressRef.current;
    const doors = easeBetween(p, .128, .188) * (1 - easeBetween(p, .243, .321));
    architecture.left.position.x = architecture.leftOrigin - doors * 1.64;
    architecture.right.position.x = architecture.rightOrigin + doors * 1.64;
  }, -3);

  return (
    <>
      <primitive object={architecture.world} />
      <SignBacklight />
      <group name="FeaturedSplitAC" position={SPLIT_POSITION} rotation-y={Math.PI / 2} scale={.51}>
        {children}
      </group>
    </>
  );
}
