import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OperatorId, TeamId, WeaponId } from '@breakshooter/shared';
import { CharacterRig, type CharacterRigPoseInput } from '../game/CharacterRig.ts';
import type { VisualStyle } from '../game/settings.ts';
import { TextureAtlas } from '../game/TextureAtlas.ts';

type PreviewView = 'compare' | 'operators' | 'joints';
type PreviewBg = 'studio' | 'snow' | 'desert' | 'port';

type PreviewPoseMode = 'standing' | 'run_crouch_stride' | 'crouch_stride';

interface PreviewEntry {
  id: string;
  label: string;
  team: TeamId;
  operatorId: OperatorId;
  weaponId: WeaponId;
  x: number;
  yaw: number;
  mode: PreviewPoseMode;
  hideWeapon?: boolean;
  rig: CharacterRig;
}

interface RigStats {
  bodyDrawCalls: number;
  totalDrawCalls: number;
  triangles: number;
  outlines: number;
  maxY: number;
}

function parseParams(): {
  view: PreviewView;
  reverseTeam: boolean;
  style: VisualStyle;
  bg: PreviewBg;
  animate: boolean;
  showHud: boolean;
} {
  const params = new URLSearchParams(window.location.search);
  const rawView = params.get('view');
  const view: PreviewView =
    rawView === 'operators' || rawView === 'joints' ? rawView : 'compare';
  const reverseTeam = params.get('team') === 'reverse';
  const style: VisualStyle = params.get('style') === 'classic' ? 'classic' : 'stylized';
  const rawBg = params.get('bg');
  const bg: PreviewBg =
    rawBg === 'snow' || rawBg === 'desert' || rawBg === 'port' ? rawBg : 'studio';
  const animate = params.get('animate') === '1';
  const showHud = params.get('hud') !== '0';
  return { view, reverseTeam, style, bg, animate, showHud };
}

function createStudioGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#E8EDF3';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#CFD8E3';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeStyle = '#DCE3EC';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function measureRigStats(rig: CharacterRig): RigStats {
  rig.root.updateMatrixWorld(true);
  let bodyDrawCalls = 0;
  let totalDrawCalls = 0;
  let triangles = 0;
  let outlines = 0;
  const box = new THREE.Box3();
  const v = new THREE.Vector3();

  const weaponSocket = rig.root.getObjectByName('weapon-socket');
  const isVisible = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  };
  const isUnderWeapon = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (cur === weaponSocket) return true;
      cur = cur.parent;
    }
    return false;
  };

  rig.root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !isVisible(obj)) return;
    const dc = Math.max(1, obj.geometry.groups.length);
    totalDrawCalls += dc;
    if (!isUnderWeapon(obj)) {
      bodyDrawCalls += dc;
    }
    if (obj.userData?.isRigOutline) {
      outlines += 1;
    }
    const pos = obj.geometry.getAttribute('position');
    const tri = obj.geometry.index
      ? obj.geometry.index.count / 3
      : (pos?.count ?? 0) / 3;
    triangles += tri;

    if (pos) {
      for (let i = 0; i < pos.count; i += 1) {
        v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
        box.expandByPoint(v);
      }
    }
  });

  return {
    bodyDrawCalls,
    totalDrawCalls,
    triangles: Math.round(triangles),
    outlines,
    maxY: Number.isFinite(box.max.y) ? box.max.y : 0,
  };
}

function makePose(
  x: number,
  yaw: number,
  mode: PreviewPoseMode
): CharacterRigPoseInput {
  return {
    x,
    y: 0,
    z: 0,
    yaw,
    pitch: 0,
    speedHoriz: mode === 'standing' ? 0 : mode === 'run_crouch_stride' ? 4.8 : 3.8,
    isCrouching: mode !== 'standing',
    isGrounded: true,
    isAlive: true,
    awaitingDeploy: false,
    spawnProtected: false,
  };
}

function setWeaponVisibility(rig: CharacterRig, visible: boolean): void {
  const ws = rig.root.getObjectByName('weapon-socket');
  if (ws) {
    ws.visible = visible;
  }
}

/**
 * DEV-Only Three.js WebGL karakter önizleme stüdyosu (`?preview=characters`).
 * Gerçek CharacterRig + TextureAtlas + oyun içi aydınlatma ile QA'nın
 * Seçenek 1 referans görsellerini 1:1 doğrulamasını sağlar.
 */
export function CharacterPreviewStudio() {
  const init = parseParams();
  const [view, setView] = useState<PreviewView>(init.view);
  const [reverseTeam, setReverseTeam] = useState<boolean>(init.reverseTeam);
  const [style, setStyle] = useState<VisualStyle>(init.style);
  const [bg, setBg] = useState<PreviewBg>(init.bg);
  const [animate, setAnimate] = useState<boolean>(init.animate);
  const [showHud] = useState<boolean>(init.showHud);
  const [stats, setStats] = useState<RigStats | null>(null);
  const [captions, setCaptions] = useState<
    Array<{ id: string; label: string; team: TeamId }>
  >([]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const styleRef = useRef<VisualStyle>(style);
  const bgRef = useRef<PreviewBg>(bg);
  const animateRef = useRef<boolean>(animate);
  const applyStyleBgRef = useRef<((nextStyle: VisualStyle, nextBg: PreviewBg) => void) | null>(
    null
  );

  styleRef.current = style;
  bgRef.current = bg;
  animateRef.current = animate;

  // URL senkronizasyonu (yenileme & QA derin link paylaşımı için)
  useEffect(() => {
    const params = new URLSearchParams();
    params.set('preview', 'characters');
    params.set('view', view);
    if (reverseTeam) params.set('team', 'reverse');
    if (style === 'classic') params.set('style', 'classic');
    if (bg !== 'studio') params.set('bg', bg);
    if (animate) params.set('animate', '1');
    if (!showHud) params.set('hud', '0');
    window.history.replaceState(null, '', `?${params.toString()}`);
  }, [view, reverseTeam, style, bg, animate, showHud]);

  // Canlı stil/ortam geçişi (CharacterRig.setVisualStyle canlı doğrulaması için rig'leri yeniden kurmadan!)
  useEffect(() => {
    applyStyleBgRef.current?.(style, bg);
  }, [style, bg]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      view === 'operators' ? 27 : view === 'joints' ? 28 : 31,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      120
    );

    // Joints görünümünde HUD üst boşluğunu koru; tüm kafa/omuz ve bükülü eklemler kadrajda kalsın.
    const baseTargetY = view === 'joints' ? 0.98 : 0.94;
    const baseDist =
      view === 'operators' ? 7.2 : view === 'joints' ? 4.4 : 5.0;
    let orbitYaw = 0;
    let orbitZoom = 1;

    const updateCamera = () => {
      const dist = baseDist * orbitZoom;
      const camY = view === 'joints' ? 1.05 : 1.08;
      camera.position.set(
        Math.sin(orbitYaw) * dist,
        camY,
        Math.cos(orbitYaw) * dist
      );
      camera.lookAt(0, baseTargetY, 0);
    };
    updateCamera();

    const hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0x8a95a5, 1.15);
    const dirKeyLight = new THREE.DirectionalLight(0xfffaf2, 1.45);
    dirKeyLight.position.set(4.5, 8.5, 6.5);
    dirKeyLight.castShadow = true;
    dirKeyLight.shadow.mapSize.set(2048, 2048);
    dirKeyLight.shadow.camera.left = -5.5;
    dirKeyLight.shadow.camera.right = 5.5;
    dirKeyLight.shadow.camera.top = 5.5;
    dirKeyLight.shadow.camera.bottom = -5.5;
    dirKeyLight.shadow.camera.near = 1;
    dirKeyLight.shadow.camera.far = 24;
    dirKeyLight.shadow.bias = -0.00045;
    dirKeyLight.shadow.normalBias = 0.03;

    const dirFillLight = new THREE.DirectionalLight(0xc2dcf8, 0.48);
    dirFillLight.position.set(-5.0, 4.0, 3.5);
    scene.add(hemiLight, dirKeyLight, dirFillLight);

    const atlas = new TextureAtlas();
    atlas.setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

    const studioGridTex = createStudioGridTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      map: studioGridTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const floorGeo = new THREE.PlaneGeometry(36, 36);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const flipTeam = (t: TeamId): TeamId =>
      reverseTeam ? (t === 'red' ? 'blue' : 'red') : t;

    const entries: PreviewEntry[] = [];
    const addEntry = (
      id: string,
      label: string,
      baseTeam: TeamId,
      operatorId: OperatorId,
      weaponId: WeaponId,
      x: number,
      yaw: number,
      mode: PreviewPoseMode,
      hideWeapon = false
    ) => {
      const team = flipTeam(baseTeam);
      const curStyle = styleRef.current;
      const rig = new CharacterRig(
        atlas,
        team,
        label,
        false,
        false,
        operatorId,
        curStyle,
        curStyle === 'stylized'
      );
      rig.setEquipment(weaponId, 'primary');
      // Hedef pozu gerçek CharacterRig.update() ile deterministik olarak oturt
      if (mode === 'run_crouch_stride') {
        // Öne eğik dinamik diz-bükülü taktik koşu/çömelme adımı (ref-character-square-compare.png Sol Panel)
        for (let step = 0; step < 4; step += 1) {
          rig.update(0.055, {
            x,
            y: 0,
            z: 0,
            yaw,
            pitch: 0,
            speedHoriz: 5.4,
            isCrouching: false,
            isGrounded: true,
            isAlive: true,
            awaitingDeploy: false,
            spawnProtected: false,
          });
        }
        for (let step = 0; step < 3; step += 1) {
          rig.update(0.04, makePose(x, yaw, mode));
        }
      } else if (mode === 'crouch_stride') {
        // Tam çömelme + belirgin asimetrik bükülü diz/dirsek adımı (sin(phi) ~ +1)
        for (let step = 0; step < 4; step += 1) {
          rig.update(0.055, makePose(x, yaw, mode));
        }
        rig.update(0.35, {
          ...makePose(x, yaw, mode),
          speedHoriz: 0,
        });
        rig.update(0.05, makePose(x, yaw, mode));
      } else {
        rig.update(0.016, makePose(x, yaw, mode));
      }
      if (hideWeapon) {
        setWeaponVisibility(rig, false);
      }
      scene.add(rig.root);
      entries.push({
        id,
        label,
        team,
        operatorId,
        weaponId,
        x,
        yaw,
        mode,
        hideWeapon,
        rig,
      });
    };

    if (view === 'compare') {
      addEntry(
        'kaplan-stand',
        'AYAKTA HAZIR',
        'red',
        'kaplan',
        'rifle',
        -0.82,
        Math.PI + 0.4,
        'standing'
      );
      addEntry(
        'kaplan-crouch',
        'KOŞU / ÇÖMELME (DİZ & DİRSEK BÜKÜLÜ)',
        'red',
        'kaplan',
        'rifle',
        0.82,
        Math.PI + 0.45,
        'run_crouch_stride'
      );
    } else if (view === 'joints') {
      addEntry(
        'joints-kaplan',
        'KAPLAN — DİZ & DİRSEK YAKIN',
        'red',
        'kaplan',
        'rifle',
        -0.68,
        Math.PI + 0.65,
        'crouch_stride',
        true
      );
      addEntry(
        'joints-kurt',
        'KURT — AÇIK KOL & DİZ YAKIN',
        'red',
        'kurt',
        'rifle',
        0.68,
        Math.PI - 0.65,
        'crouch_stride',
        true
      );
    } else {
      addEntry('op-kaplan', 'KAPLAN', 'red', 'kaplan', 'rifle', -2.25, Math.PI + 0.35, 'standing');
      addEntry('op-tilki', 'TİLKİ', 'blue', 'tilki', 'smg', -0.75, Math.PI + 0.35, 'standing');
      addEntry('op-kurt', 'KURT', 'red', 'kurt', 'rifle', 0.75, Math.PI + 0.35, 'standing');
      addEntry('op-sahin', 'ŞAHİN', 'blue', 'sahin', 'sniper', 2.25, Math.PI + 0.35, 'standing');
    }

    setCaptions(entries.map((e) => ({ id: e.id, label: e.label, team: e.team })));

    const applyEnvironment = (nextStyle: VisualStyle, nextBg: PreviewBg) => {
      const isStylized = nextStyle === 'stylized';
      renderer.toneMapping = isStylized
        ? THREE.ACESFilmicToneMapping
        : THREE.NoToneMapping;
      renderer.toneMappingExposure = isStylized
        ? nextBg === 'snow' || nextBg === 'desert'
          ? 1.04
          : nextBg === 'port'
            ? 1.02
            : 1.0
        : 1.0;
      renderer.shadowMap.enabled = isStylized;
      renderer.shadowMap.needsUpdate = true;

      for (const entry of entries) {
        entry.rig.setVisualStyle(nextStyle, atlas, isStylized);
      }

      if (nextBg === 'snow') {
        scene.background = new THREE.Color(isStylized ? 0x9ab0c8 : 0xa3b7cc);
        scene.fog = new THREE.Fog(0xb4c5d8, 16, 42);
        hemiLight.color.setHex(isStylized ? 0xcfe0f2 : 0xd5e4f2);
        hemiLight.groundColor.setHex(0x6e7d90);
        hemiLight.intensity = 1.06;
        dirKeyLight.color.setHex(0xf2f6ff);
        dirKeyLight.intensity = isStylized ? 1.28 : 1.05;
        dirKeyLight.position.set(4.8, 7.2, 5.4);
        dirFillLight.color.setHex(0x9ec2e8);
        dirFillLight.intensity = isStylized ? 0.46 : 0.34;
        const snowTex = atlas.getMapTexture('snow_ground', nextStyle);
        snowTex.repeat.set(16, 16);
        floorMat.map = snowTex;
      } else if (nextBg === 'desert') {
        scene.background = new THREE.Color(isStylized ? 0x7cc2f2 : 0x90c8ee);
        scene.fog = new THREE.Fog(0xe6d3b3, 16, 42);
        hemiLight.color.setHex(isStylized ? 0xbfe0ff : 0xd8ecff);
        hemiLight.groundColor.setHex(isStylized ? 0xb08b60 : 0x8a7154);
        hemiLight.intensity = isStylized ? 1.02 : 1.08;
        dirKeyLight.color.setHex(isStylized ? 0xffe8be : 0xfff2d6);
        dirKeyLight.intensity = isStylized ? 1.65 : 0.96;
        dirKeyLight.position.set(4.6, 7.4, 5.2);
        dirFillLight.color.setHex(isStylized ? 0x8fbce8 : 0xb0d2f2);
        dirFillLight.intensity = isStylized ? 0.46 : 0.32;
        const desertTex = atlas.getMapTexture('desert_sand_cobble', nextStyle);
        desertTex.repeat.set(16, 16);
        floorMat.map = desertTex;
      } else if (nextBg === 'port') {
        scene.background = new THREE.Color(0x9fb4c7);
        scene.fog = new THREE.Fog(0xa6bacb, 16, 40);
        hemiLight.color.setHex(0xdceaf8);
        hemiLight.groundColor.setHex(0x55606d);
        hemiLight.intensity = isStylized ? 0.95 : 1.08;
        dirKeyLight.color.setHex(0xfff0d9);
        dirKeyLight.intensity = isStylized ? 1.32 : 0.92;
        dirKeyLight.position.set(4.8, 6.2, 5.0);
        dirFillLight.color.setHex(0x9cc2e4);
        dirFillLight.intensity = 0.36;
        const portTex = atlas.getMapTexture('port_asphalt_yard', nextStyle);
        portTex.repeat.set(16, 16);
        floorMat.map = portTex;
      } else {
        scene.background = new THREE.Color(0xeef2f6);
        scene.fog = null;
        hemiLight.color.setHex(0xf8fbff);
        hemiLight.groundColor.setHex(0x8a95a5);
        hemiLight.intensity = isStylized ? 1.12 : 1.18;
        dirKeyLight.color.setHex(0xfffaf2);
        dirKeyLight.intensity = isStylized ? 1.38 : 0.95;
        dirKeyLight.position.set(4.5, 8.5, 6.5);
        dirFillLight.color.setHex(0xc8e0fa);
        dirFillLight.intensity = isStylized ? 0.48 : 0.34;
        floorMat.map = studioGridTex;
      }
      floorMat.needsUpdate = true;

      if (entries[0]) {
        setStats(measureRigStats(entries[0].rig));
      }
    };

    applyStyleBgRef.current = applyEnvironment;
    applyEnvironment(styleRef.current, bgRef.current);

    let dragging = false;
    let lastPointerX = 0;
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastPointerX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      orbitYaw -= dx * 0.008;
      updateCamera();
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      orbitZoom = Math.max(0.55, Math.min(1.65, orbitZoom + e.deltaY * 0.001));
      updateCamera();
    };
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (animateRef.current) {
        for (const entry of entries) {
          entry.rig.update(dt, makePose(entry.x, entry.yaw, entry.mode));
          if (entry.hideWeapon) {
            setWeaponVisibility(entry.rig, false);
          }
        }
      }
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      applyStyleBgRef.current = null;
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      for (const entry of entries) {
        entry.rig.dispose();
      }
      floorGeo.dispose();
      floorMat.dispose();
      studioGridTex.dispose();
      atlas.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [view, reverseTeam]);

  const btnStyle = (active: boolean): React.CSSProperties => ({
    padding: '5px 10px',
    borderRadius: 6,
    border: active ? '1px solid #38bdf8' : '1px solid rgba(148,163,184,0.35)',
    background: active ? 'rgba(56,189,248,0.22)' : 'rgba(15,23,42,0.72)',
    color: active ? '#f8fafc' : '#cbd5e1',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  });

  return (
    <div
      style={{
        position: 'relative',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        background: '#eef2f6',
        fontFamily: 'Inter, system-ui, sans-serif',
        userSelect: 'none',
      }}
    >
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {showHud && (
        <div
          style={{
            position: 'absolute',
            top: 14,
            left: 14,
            right: 14,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '10px 14px',
            borderRadius: 10,
            background: 'rgba(15, 23, 42, 0.84)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(148, 163, 184, 0.28)',
            color: '#f1f5f9',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 800, fontSize: 13, letterSpacing: '0.04em' }}>
              v1.8.5 SEÇENEK 1 PREVIEW
            </span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button style={btnStyle(view === 'compare')} onClick={() => setView('compare')}>
                Compare
              </button>
              <button style={btnStyle(view === 'operators')} onClick={() => setView('operators')}>
                4 Operators
              </button>
              <button style={btnStyle(view === 'joints')} onClick={() => setView('joints')}>
                Joints
              </button>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                style={btnStyle(style === 'stylized')}
                onClick={() => setStyle('stylized')}
              >
                Stylized
              </button>
              <button
                style={btnStyle(style === 'classic')}
                onClick={() => setStyle('classic')}
              >
                Classic
              </button>
            </div>
            <button
              style={btnStyle(reverseTeam)}
              onClick={() => setReverseTeam((prev) => !prev)}
            >
              {reverseTeam ? 'Takım: Ters' : 'Takım: Standart'}
            </button>
            <div style={{ display: 'flex', gap: 4 }}>
              {(['studio', 'snow', 'desert', 'port'] as const).map((b) => (
                <button key={b} style={btnStyle(bg === b)} onClick={() => setBg(b)}>
                  {b.toUpperCase()}
                </button>
              ))}
            </div>
            <button style={btnStyle(animate)} onClick={() => setAnimate((a) => !a)}>
              {animate ? 'Anim: AÇIK' : 'Anim: SABİT'}
            </button>
          </div>

          {stats && (
            <div
              style={{
                display: 'flex',
                gap: 12,
                fontSize: 12,
                fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                color: '#93c5fd',
              }}
            >
              <span>Body DC: {stats.bodyDrawCalls}</span>
              <span>Total DC: {stats.totalDrawCalls}</span>
              <span>Tris: {stats.triangles}</span>
              <span>Outlines: {stats.outlines}</span>
              <span>MaxY: {stats.maxY.toFixed(3)}m</span>
            </div>
          )}
        </div>
      )}

      <div
        style={{
          position: 'absolute',
          bottom: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: view === 'operators' ? 56 : 96,
          pointerEvents: 'none',
        }}
      >
        {captions.map((cap) => (
          <div
            key={cap.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 12px',
              borderRadius: 6,
              background: 'rgba(15, 23, 42, 0.85)',
              color: '#f8fafc',
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.04em',
              border: '1px solid rgba(148,163,184,0.3)',
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 2,
                background: cap.team === 'red' ? '#E03E36' : '#3B82F6',
                display: 'inline-block',
              }}
            />
            <span>{cap.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
