import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { ThreeDErrorStage } from "../../scripts/analytics";
import type { ProductModelData } from "../../wix/storefront/product-model";

export interface Product3DViewerProps {
  model: ProductModelData;
  selectedColorChoiceId: string | null;
  customZones?: Record<string, string> | null;
  onLoaded?: () => void;
  onError: (error: unknown, stage: ThreeDErrorStage) => void;
}

function isWebGLSupported(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function resolvePreset(model: ProductModelData, choiceId: string | null) {
  if (choiceId) {
    const byId = model.presets.find((p) => p.choiceId === choiceId);
    if (byId) return byId;
  }
  if (model.madeFromColor) {
    const byOrigin = model.presets.find((p) => p.color === model.madeFromColor);
    if (byOrigin) return byOrigin;
  }
  return model.presets[0] ?? null;
}

function applyZoneColors(
  root: THREE.Object3D,
  partZoneByNode: Map<string, string>,
  zoneColors: Record<string, string>,
) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const nodeName = mesh.name || mesh.parent?.name || "";
    const zone = partZoneByNode.get(mesh.name) ?? partZoneByNode.get(nodeName);
    if (!zone) return;
    const hex = zoneColors[zone];
    if (!hex) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of materials) {
      if (mat && "color" in mat && mat.color instanceof THREE.Color) {
        mat.color.set(hex);
        mat.needsUpdate = true;
      }
    }
  });
}

interface ShoeSceneProps {
  model: ProductModelData;
  selectedColorChoiceId: string | null;
  customZones?: Record<string, string> | null;
  onLoaded?: () => void;
  onError: (error: unknown, stage: ThreeDErrorStage) => void;
}

function ShoeScene({ model, selectedColorChoiceId, customZones, onLoaded, onError }: ShoeSceneProps) {
  const { camera } = useThree();
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const [root, setRoot] = useState<THREE.Group | null>(null);
  const [floorRadius, setFloorRadius] = useState(1);

  const partZoneByNode = useMemo(() => {
    const map = new Map<string, string>();
    for (const part of model.parts) {
      if (part.node && part.zone) map.set(part.node, part.zone);
    }
    return map;
  }, [model.parts]);

  const activePreset = useMemo(
    () => resolvePreset(model, selectedColorChoiceId),
    [model, selectedColorChoiceId],
  );

  const effectiveZones = useMemo(() => {
    if (customZones && Object.keys(customZones).length > 0) {
      return { ...(activePreset?.zones ?? {}), ...customZones };
    }
    return activePreset?.zones ?? null;
  }, [activePreset, customZones]);

  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    loader.load(
      model.modelUrl,
      (gltf) => {
        if (cancelled) return;
        try {
          const scene = gltf.scene;
          scene.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            if (Array.isArray(mesh.material)) {
              mesh.material = mesh.material.map((m) => m.clone());
            } else if (mesh.material) {
              mesh.material = mesh.material.clone();
            }
          });

          const wrapper = new THREE.Group();
          wrapper.rotation.y = (model.rotateY * Math.PI) / 180;
          wrapper.add(scene);

          // Center horizontally and rest the sole on y = 0.
          wrapper.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(wrapper);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          wrapper.position.set(-center.x, -box.min.y, -center.z);

          const maxDim = Math.max(size.x, size.y, size.z, 0.1);
          const fov = (camera as THREE.PerspectiveCamera).fov ?? 35;
          const dist = (maxDim / (2 * Math.tan((fov * Math.PI) / 360))) * 1.45;
          camera.position.set(dist * 0.55, size.y * 0.72, dist);
          camera.near = Math.max(0.01, dist * 0.02);
          camera.far = dist * 20;
          camera.updateProjectionMatrix();

          if (controlsRef.current) {
            controlsRef.current.target.set(0, size.y * 0.45, 0);
            controlsRef.current.update();
          }

          if (effectiveZones) {
            applyZoneColors(scene, partZoneByNode, effectiveZones);
          }

          setFloorRadius(maxDim * 2.5);
          setRoot(wrapper);
          onLoaded?.();
        } catch (err) {
          onError(err, "render");
        }
      },
      undefined,
      (err) => {
        if (cancelled) return;
        onError(err, "load");
      },
    );

    return () => {
      cancelled = true;
    };
  }, [model.modelUrl, model.rotateY, camera, onLoaded, onError, partZoneByNode]);

  useEffect(() => {
    if (!root || !effectiveZones) return;
    applyZoneColors(root, partZoneByNode, effectiveZones);
  }, [root, effectiveZones, partZoneByNode]);

  return (
    <>
      <color attach="background" args={["#F5F1EA"]} />
      <hemisphereLight args={["#ffffff", "#8d8d8d", 2.2]} />
      <directionalLight position={[3, 5, 4]} intensity={2.2} castShadow />
      <directionalLight position={[-3, 2, -2]} intensity={1.1} />

      {root && <primitive object={root} />}

      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[floorRadius, 48]} />
        <shadowMaterial opacity={0.14} />
      </mesh>

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        minDistance={0.25}
        maxDistance={6}
        maxPolarAngle={Math.PI * 0.52}
      />
    </>
  );
}

export default function Product3DViewer({
  model,
  selectedColorChoiceId,
  customZones = null,
  onLoaded,
  onError,
}: Product3DViewerProps) {
  const [webglOk] = useState(() => isWebGLSupported());

  useEffect(() => {
    if (!webglOk) {
      onError(new Error("WebGL is unavailable in this browser"), "webgl");
    }
  }, [webglOk, onError]);

  if (!webglOk) return null;

  return (
    <Canvas
      className="kix-pdp-3d-canvas"
      shadows
      dpr={[1, 2]}
      camera={{ fov: 35, position: [0.4, 0.3, 0.8] }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener(
          "webglcontextlost",
          (e) => {
            e.preventDefault();
            onError(new Error("WebGL context lost"), "webgl");
          },
          { once: true },
        );
      }}
    >
      <ShoeScene
        model={model}
        selectedColorChoiceId={selectedColorChoiceId}
        customZones={customZones}
        onLoaded={onLoaded}
        onError={onError}
      />
    </Canvas>
  );
}
