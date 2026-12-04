import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/**
 * Black Widow Spider overlay — the spider walks around the page and follows
 * the cursor. A fixed transparent canvas floats ABOVE the book (z-index 9000,
 * below the theme switcher at 9999) and never intercepts pointer input.
 *
 * The model is the real Sketchfab GLB ("Black Widow Spider" by Aiden Vang,
 * CC-BY-SA-4.0) with its built-in Walk2 / idle_0 animations — no procedural
 * leg rig. Walk2 is in-place (no root motion), so the component drives the
 * position itself and crossfades the clips.
 *
 * Locomotion is deliberately NOT a smooth glide: real spiders dart in short
 * quick bursts, freeze, then dart again. The tick loop runs a scurry cycle —
 * a fast dart (~0.15–0.30s at ~2.25x base speed, Walk2 sped up) followed by
 * a full freeze (~0.2–0.6s, idle_0) — with a small random heading jitter per
 * burst and an occasional (~1 in 4) larger sidestep. Every burst re-aims at
 * the cursor, so the spider always converges on the pointer; it never
 * wanders off.
 *
 * Camera: orthographic, top-down. World X = screen X, world Z = screen Y
 * (down). The spider stands on the XZ plane, Y up.
 *
 * Model forward axis: the spider's head points along its local +Z after the
 * GLTF load (verified visually — see README). Heading math below assumes
 * that; FORWARD_OFFSET corrects it if the model is ever re-exported.
 *   rotation.y = PI/2 - heading + FORWARD_OFFSET
 * where heading = atan2(dy, dx) in screen space.
 */
const FORWARD_OFFSET = 0;

const SPIDER_URL = `${import.meta.env.BASE_URL}assets/black-widow-spider.glb`;

interface SpiderDebug {
  loaded: boolean;
  clip: string;
  phase: string;
  x: number;
  y: number;
  tx: number;
  ty: number;
  heading: number;
  moving: boolean;
}

declare global {
  interface Window {
    __spider?: SpiderDebug;
  }
}

function shortestAngle(from: number, to: number): number {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export default function SpiderOverlay({ enabled }: { enabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let raf = 0;

    const reducedMotion =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400);
    camera.position.set(0, 100, 0);
    camera.up.set(0, 0, -1);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x333333, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(30, 80, -40);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.7);
    fill.position.set(-40, 60, 50);
    scene.add(fill);

    const debug: SpiderDebug = {
      loaded: false,
      clip: "none",
      phase: "pause",
      x: 0,
      y: 0,
      tx: 0,
      ty: 0,
      heading: 0,
      moving: false,
    };
    window.__spider = debug;

    // Screen-space state (CSS px, origin top-left of the viewport).
    const pos = { x: 120, y: 0 };
    const target = { x: 120, y: 0 };
    let heading = -Math.PI / 2; // start facing up
    let currentClip = "";
    let mixer: THREE.AnimationMixer | null = null;
    let walkAction: THREE.AnimationAction | null = null;
    let idleAction: THREE.AnimationAction | null = null;
    let spiderGroup: THREE.Group | null = null;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
      // Keep the spider inside the viewport after a resize. The margin is
      // about half the spider's length so it never hangs off an edge.
      const edge = w < 600 ? 60 : 85;
      pos.x = THREE.MathUtils.clamp(pos.x, edge, Math.max(edge, w - edge));
      pos.y = THREE.MathUtils.clamp(pos.y, edge, Math.max(edge, h - edge));
      target.x = THREE.MathUtils.clamp(target.x, 40, Math.max(40, w - 40));
      target.y = THREE.MathUtils.clamp(target.y, 40, Math.max(40, h - 40));
      // Scale: model footprint is ~3 units; measured leg-tip span ~160px
      // on desktop, ~110px on phones (the posed box's longest axis is the
      // diagonal leg span, so the on-screen span is smaller than 3 units
      // times the scale — verified by measuring screenshots).
      const pxPerUnit = w < 600 ? 49 : 72;
      if (spiderGroup) spiderGroup.scale.setScalar(pxPerUnit);
    };
    // Start on a patch of plain background, not on the dragon's black body
    // where a black spider would be camouflaged: desktop left of the cover
    // title; phone below the landscape band (plain red there).
    if (window.innerWidth < 600) {
      pos.y = window.innerHeight - 170;
    } else {
      pos.x = 200;
      pos.y = Math.round(window.innerHeight * 0.44);
    }
    target.y = pos.y;
    target.x = pos.x;
    resize();
    window.addEventListener("resize", resize);

    const onPointer = (e: PointerEvent) => {
      target.x = THREE.MathUtils.clamp(e.clientX, 40, window.innerWidth - 40);
      target.y = THREE.MathUtils.clamp(e.clientY, 40, window.innerHeight - 40);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });

    const playClip = (name: string) => {
      if (!mixer || currentClip === name) return;
      const next = name === "Walk2" ? walkAction : idleAction;
      const prev = currentClip === "Walk2" ? walkAction : idleAction;
      if (!next) return;
      currentClip = name;
      debug.clip = name;
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.12).play();
      if (prev && prev !== next) prev.fadeOut(0.12);
    };

    new GLTFLoader().load(
      SPIDER_URL,
      (gltf) => {
        if (disposed) return;
        spiderGroup = new THREE.Group();
        const model = gltf.scene;
        // NORMALISE the model: the Sketchfab FBX chain carries a ~146x
        // internal scale (its posed box is ~440 units wide, not ~3), so
        // centre it on its own footprint, scale the footprint to ~3 units,
        // and keep its feet (y ~= 0) on the ground plane. Without this the
        // spider renders thousands of px off-screen.
        const box = new THREE.Box3().setFromObject(model);
        const centre = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const norm = 3.0 / Math.max(size.x, size.z);
        model.position.set(-centre.x, -box.min.y, -centre.z);
        const inner = new THREE.Group();
        inner.add(model);
        inner.scale.setScalar(norm);
        spiderGroup.add(inner);
        spiderGroup.scale.setScalar(window.innerWidth < 600 ? 49 : 72);
        scene.add(spiderGroup);
        // Skinned meshes + a normalised wrapper: never let frustum culling
        // hide the spider (its bind-pose bounds do not match the posed mesh).
        // The GLB material is spec/gloss-only (KHR_materials_pbrSpecularGlossiness),
        // which three r180 no longer supports, so the loaded material has no map
        // and defaults to white — tint it glossy near-black instead.
        model.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            m.frustumCulled = false;
            const mat = m.material as THREE.MeshStandardMaterial;
            if (mat && mat.isMeshStandardMaterial) {
              mat.color.setHex(0x0d0d0d);
              mat.roughness = 0.5;
              mat.metalness = 0.15;
            }
          }
        });

        // Debug snapshot (read by the verification probe): what is actually
        // in the scene, and what the renderer draws.
        const dbg: Record<string, unknown> = {
          boxMin: box.min.toArray(),
          boxMax: box.max.toArray(),
          centre: centre.toArray(),
          meshes: [] as Record<string, unknown>[],
        };
        model.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            const g = m.geometry;
            if (!g.boundingSphere) g.computeBoundingSphere();
            const mat = m.material as THREE.MeshStandardMaterial;
            (dbg.meshes as Record<string, unknown>[]).push({
              name: m.name,
              visible: m.visible,
              frustumCulled: m.frustumCulled,
              isSkinnedMesh: (m as unknown as { isSkinnedMesh?: boolean }).isSkinnedMesh,
              matType: mat?.type,
              opacity: mat?.opacity,
              transparent: mat?.transparent,
              map: !!(mat as unknown as { map?: unknown }).map,
              bs: g.boundingSphere
                ? { c: g.boundingSphere.center.toArray(), r: g.boundingSphere.radius }
                : null,
              worldPos: m.getWorldPosition(new THREE.Vector3()).toArray(),
            });
          }
        });
        (window as unknown as Record<string, unknown>).__spiderDebug = dbg;

        mixer = new THREE.AnimationMixer(model);
        const clips = new Map(gltf.animations.map((c) => [c.name, c]));
        const walk = clips.get("Walk2");
        const idle = clips.get("idle_0");
        if (walk) {
          walkAction = mixer.clipAction(walk);
          walkAction.setLoop(THREE.LoopRepeat, Infinity);
        }
        if (idle) {
          idleAction = mixer.clipAction(idle);
          idleAction.setLoop(THREE.LoopRepeat, Infinity);
        }
        playClip("idle_0");
        debug.loaded = true;
      },
      undefined,
      (err) => {
        console.error("[spider] failed to load GLB:", err);
      },
    );

    // Scurry state: the spider darts, freezes, darts again. `phaseT` is the
    // seconds left in the current phase; `burstHeading` is the heading picked
    // for the current dart (target heading + jitter / occasional sidestep).
    let phase: "dart" | "pause" = "pause";
    let phaseT = 0.3;
    let burstHeading = heading;

    const clock = new THREE.Clock();
    let tickCount = 0;
    const tick = () => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const w = window.innerWidth;
      const h = window.innerHeight;

      let moving = false;
      if (enabledRef.current && spiderGroup && !reducedMotion) {
        const dx = target.x - pos.x;
        const dy = target.y - pos.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 26) {
          phaseT -= dt;
          if (phaseT <= 0) {
            if (phase === "pause") {
              // Start a dart: quick burst toward the cursor, with a small
              // random heading jitter; about 1 in 4 bursts sidesteps wider.
              phase = "dart";
              phaseT = 0.15 + Math.random() * 0.15;
              const desired = Math.atan2(dy, dx);
              const sidestep = Math.random() < 0.25;
              const jitter =
                (Math.random() * 2 - 1) * (sidestep ? 0.6 : 0.09);
              burstHeading = desired + jitter;
            } else {
              // Freeze completely between bursts.
              phase = "pause";
              phaseT = 0.2 + Math.random() * 0.4;
            }
          }
          if (phase === "dart") {
            moving = true;
            // Spiders turn fast — snap the heading toward the burst heading.
            heading +=
              shortestAngle(heading, burstHeading) * Math.min(1, dt * 14);
            const base = w < 600 ? 190 : 260;
            const speed =
              base * 2.25 * THREE.MathUtils.clamp(dist / 140, 0.35, 1);
            pos.x += Math.cos(heading) * speed * dt;
            pos.y += Math.sin(heading) * speed * dt;
          }
        } else {
          // Arrived at the cursor: stay frozen (idle).
          phase = "pause";
          phaseT = Math.max(phaseT, 0.25);
        }
      }
      debug.x = Math.round(pos.x);
      debug.y = Math.round(pos.y);
      debug.tx = Math.round(target.x);
      debug.ty = Math.round(target.y);
      debug.heading = heading;
      debug.moving = moving;
      debug.phase = phase;

      if (spiderGroup) {
        spiderGroup.position.set(pos.x - w / 2, 0, pos.y - h / 2);
        spiderGroup.rotation.y = Math.PI / 2 - heading + FORWARD_OFFSET;
      }
      if (mixer) {
        playClip(moving ? "Walk2" : "idle_0");
        // Legs scurry faster during a burst, normal rate otherwise.
        if (walkAction) walkAction.setEffectiveTimeScale(moving ? 1.7 : 1);
        mixer.update(dt);
      }
      if (enabledRef.current) renderer.render(scene, camera);
      if ((tickCount++ & 63) === 0) {
        const dbg = (window as unknown as Record<string, unknown>).__spiderDebug as
          | Record<string, unknown>
          | undefined;
        if (dbg) {
          dbg.renderInfo = { ...renderer.info.render };
          dbg.groupPos = spiderGroup
            ? spiderGroup.position.toArray()
            : null;
          dbg.groupScale = spiderGroup ? spiderGroup.scale.x : null;
          dbg.camFrustum = [
            camera.left,
            camera.right,
            camera.top,
            camera.bottom,
            camera.near,
            camera.far,
          ];
        }
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      mixer?.stopAllAction();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          mats.forEach((m) => m?.dispose());
        }
      });
      renderer.dispose();
      if (window.__spider === debug) delete window.__spider;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="dt-spider-canvas"
      aria-hidden="true"
      style={{ display: enabled ? "block" : "none" }}
    />
  );
}
