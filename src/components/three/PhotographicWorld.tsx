"use client";

import { useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { easeBetween } from "@/components/animations/scrollTimelines";
import {
  ENTRANCE, EXTERIOR_FOCAL, EXTERIOR_ORIGIN, INTERIOR_FOCAL, INTERIOR_ORIGIN,
  INTERIOR_PRINCIPAL, PHOTO_RATIO, PHOTO_SPLIT_POSITION, ROOM,
} from "./photographicPath";
import type { Point } from "./showroomPath";

export const STOREFRONT_TEXTURE = "/images/showroom/gautam-storefront-poster.webp";
export const INTERIOR_TEXTURE = "/images/showroom/gautam-showroom-interior.webp";

function quad(a: Point, b: Point, c: Point, d: Point) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
}

function facadePoint(u: number, v: number): Point {
  const [x, y, depth] = EXTERIOR_ORIGIN;
  return [x + (u - 0.5) * depth / EXTERIOR_FOCAL, y + (v - 0.5) * depth / (EXTERIOR_FOCAL * PHOTO_RATIO), 0];
}

function facadePanel(left: number, bottom: number, right: number, top: number) {
  return quad(facadePoint(left, bottom), facadePoint(right, bottom), facadePoint(right, top), facadePoint(left, top));
}

function projectedPhoto(
  photo: THREE.Texture,
  origin: Point,
  focal: number,
  principal: readonly [number, number],
  streetProjection?: THREE.Texture,
) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: {
      photo: { value: photo },
      source: { value: new THREE.Vector3(...origin) },
      scale: { value: new THREE.Vector2(focal, focal * PHOTO_RATIO) },
      principal: { value: new THREE.Vector2(...principal) },
      street: { value: streetProjection ?? photo },
      streetWeight: { value: streetProjection ? 1 : 0 },
    },
    vertexShader: `
      varying vec3 world;
      void main() {
        vec4 point = modelMatrix * vec4(position, 1.0);
        world = point.xyz;
        gl_Position = projectionMatrix * viewMatrix * point;
      }
    `,
    fragmentShader: `
      uniform sampler2D photo;
      uniform vec3 source;
      uniform vec2 scale;
      uniform vec2 principal;
      uniform sampler2D street;
      uniform float streetWeight;
      varying vec3 world;
      void main() {
        float depth = max(source.z - world.z, 0.06);
        vec2 uv = principal + scale * (world.xy - source.xy) / depth;
        vec2 edge = clamp(uv, vec2(.003), vec2(.997));
        vec3 color = texture2D(photo, edge).rgb;
        ${streetProjection ? `
          // The projected upper-left product yields to the physical inspection model.
          if (world.x < -0.94) {
            float lowEdge = mix(.765, .695, clamp((uv.x - .049) / .146, 0.0, 1.0));
            float mask = smoothstep(.036, .049, uv.x) * (1.0 - smoothstep(.199, .218, uv.x))
              * smoothstep(lowEdge - .012, lowEdge, uv.y) * (1.0 - smoothstep(.921, .938, uv.y));
            vec3 panel = texture2D(photo, vec2(edge.x, lowEdge - .017)).rgb;
            color = mix(color, panel * .92, mask);
          }
          float over = max(abs(uv.x - .5), abs(uv.y - .5)) - .5;
          if (world.y < .012) {
            // Extend the photographed marble into the threshold using a clear patch of floor.
            // Mirror each tile so the edges meet without a hard seam.
            vec2 tile = abs(fract(world.xz * vec2(.72, .68)) * 2.0 - 1.0);
            vec3 marble = texture2D(photo, vec2(.665, .018) + tile * vec2(.084, .083)).rgb;
            float exposed = smoothstep(.004, .074, uv.y) * (1.0 - smoothstep(-.01, .052, over));
            color = mix(marble, color, exposed);
          } else {
            vec3 wall = world.y > 2.92 ? vec3(.66, .53, .42) : vec3(.22, .18, .145);
            color = mix(color, wall, smoothstep(.015, .16, over));
          }
          // Pixels visible from the street are projected onto the same physical surfaces.
          // Reveal the interior view as the actual glass geometry moves aside.
          if (streetWeight > 0.0) {
            vec2 streetUV = vec2(.5) + vec2(${EXTERIOR_FOCAL}, ${EXTERIOR_FOCAL * PHOTO_RATIO})
              * (world.xy - vec2(${EXTERIOR_ORIGIN[0].toFixed(2)}, ${EXTERIOR_ORIGIN[1]})) / (${EXTERIOR_ORIGIN[2]} - world.z);
            color = mix(color, texture2D(street, clamp(streetUV, vec2(.003), vec2(.997))).rgb, streetWeight);
          }
        ` : ""}
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

function roomSurfaces() {
  const { left, right, ceiling, back } = ROOM;
  const front = -0.018;
  return [
    quad([left, 0, front], [right, 0, front], [right, 0, back], [left, 0, back]),
    quad([left, ceiling, front], [right, ceiling, front], [right, ceiling, back], [left, ceiling, back]),
    quad([left, 0, front], [left, 0, back], [left, ceiling, back], [left, ceiling, front]),
    quad([right, 0, front], [right, 0, back], [right, ceiling, back], [right, ceiling, front]),
    quad([left, 0, back], [right, 0, back], [right, ceiling, back], [left, ceiling, back]),
  ];
}

function doorLeaf(width: number, height: number, handleX: number, glass: THREE.Material, metal: THREE.Material) {
  return (
    <>
      <mesh material={glass} position={[0, height / 2, 0]}>
        <planeGeometry args={[width, height]} />
      </mesh>
      {[-width / 2, width / 2].map(x => (
        <mesh key={x} material={metal} position={[x, height / 2, 0]}>
          <boxGeometry args={[0.014, height, 0.023]} />
        </mesh>
      ))}
      {[0, height].map(y => (
        <mesh key={y} material={metal} position={[0, y, 0]}>
          <boxGeometry args={[width, 0.019, 0.026]} />
        </mesh>
      ))}
      <mesh material={metal} position={[handleX, height * 0.37, 0.038]}>
        <boxGeometry args={[0.021, height * 0.26, 0.028]} />
      </mesh>
      {[.25, .49].map(y => (
        <mesh key={y} material={metal} position={[handleX, height * y, 0.019]}>
          <boxGeometry args={[0.035, 0.028, 0.050]} />
        </mesh>
      ))}
    </>
  );
}

export default function PhotographicWorld({
  progressRef, children,
}: { progressRef: MutableRefObject<number>; children: ReactNode }) {
  const renderer = useThree(state => state.gl);
  const [storefront, interior] = useTexture([STOREFRONT_TEXTURE, INTERIOR_TEXTURE]);
  const leftDoor = useRef<THREE.Group>(null);
  const rightDoor = useRef<THREE.Group>(null);
  const front = useMemo(() => {
    const bottom = 0.5 - EXTERIOR_ORIGIN[1] * EXTERIOR_FOCAL * PHOTO_RATIO / EXTERIOR_ORIGIN[2];
    return [
      facadePanel(-.5, ENTRANCE.top, 1.5, 1.5),
      facadePanel(-.5, ENTRANCE.bottom, ENTRANCE.left, ENTRANCE.top),
      facadePanel(ENTRANCE.right, ENTRANCE.bottom, 1.5, ENTRANCE.top),
      facadePanel(-.5, bottom, 1.5, ENTRANCE.bottom),
      quad([-14, 0, 6.2], [14, 0, 6.2], [14, 0, 0], [-14, 0, 0]),
    ];
  }, []);
  const inside = useMemo(roomSurfaces, []);
  const [streetMaterial, roomMaterial, glass, metal] = useMemo(() => {
    for (const texture of [storefront, interior]) {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      texture.needsUpdate = true;
    }
    return [
      projectedPhoto(storefront, EXTERIOR_ORIGIN, EXTERIOR_FOCAL, [.5, .5]),
      projectedPhoto(interior, INTERIOR_ORIGIN, INTERIOR_FOCAL, INTERIOR_PRINCIPAL, storefront),
      new THREE.MeshBasicMaterial({ color: "#a5c3d5", opacity: .075, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: "#352e27", metalness: .72, roughness: .29 }),
    ] as const;
  }, [storefront, interior, renderer]);

  useEffect(() => () => {
    [...front, ...inside, streetMaterial, roomMaterial, glass, metal].forEach(item => item.dispose());
  }, [front, inside, streetMaterial, roomMaterial, glass, metal]);

  const [doorLeft, doorBottom] = facadePoint(ENTRANCE.left, ENTRANCE.bottom);
  const [doorRight, doorTop] = facadePoint(ENTRANCE.right, ENTRANCE.top);
  const leafWidth = (doorRight - doorLeft) / 2;
  const height = doorTop - doorBottom;

  useFrame(() => {
    const progress = progressRef.current;
    const doors = easeBetween(progress, .112, .202) * (1 - easeBetween(progress, .28, .345));
    const photographedGlass = 1 - easeBetween(progress, .075, .131);
    if (leftDoor.current) leftDoor.current.position.x = doorLeft + leafWidth * (.5 - doors * .94);
    if (rightDoor.current) rightDoor.current.position.x = doorRight - leafWidth * (.5 - doors * .94);
    if (leftDoor.current) leftDoor.current.visible = photographedGlass < .24;
    if (rightDoor.current) rightDoor.current.visible = photographedGlass < .24;
    roomMaterial.uniforms.streetWeight.value = photographedGlass;
  }, -3);

  return (
    <>
      {front.map((geometry, index) => <mesh key={index} geometry={geometry} material={streetMaterial} />)}
      {inside.map((geometry, index) => <mesh key={index} geometry={geometry} material={roomMaterial} />)}
      <group ref={leftDoor} position={[doorLeft + leafWidth / 2, doorBottom, .018]}>
        {doorLeaf(leafWidth, height, leafWidth * .43, glass, metal)}
      </group>
      <group ref={rightDoor} position={[doorRight - leafWidth / 2, doorBottom, .023]}>
        {doorLeaf(leafWidth, height, -leafWidth * .43, glass, metal)}
      </group>
      <group name="FeaturedSplitAC" position={PHOTO_SPLIT_POSITION} rotation-y={Math.PI / 2} scale={.345}>
        {children}
      </group>
    </>
  );
}
