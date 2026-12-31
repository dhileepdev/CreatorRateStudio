import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  EXCLUSIVITY_SPECS,
  NICHE_BENCHMARKS,
  USAGE_RIGHTS_SPECS,
} from '../data/benchmarks';
import { ExclusivityType, UsageRightsTerm } from '../types/calculator';

export type DealTierId = 'organic' | 'paid_90d' | 'annual_buyout';

interface DealTierPreset {
  id: DealTierId;
  label: string;
  usageTerm: UsageRightsTerm;
  exclusivityTerm: ExclusivityType;
  explodeTarget: number;
  summary: string;
}

const SAMPLE_VIEWS = 45000;
const SAMPLE_BASE_FEE = Math.round((SAMPLE_VIEWS / 1000) * NICHE_BENCHMARKS.finance_tech.avgCpm); // $2,025

const DEAL_TIERS: DealTierPreset[] = [
  {
    id: 'organic',
    label: 'Organic Post',
    usageTerm: 'organic_only',
    exclusivityTerm: 'none',
    explodeTarget: 0.0,
    summary: 'Creator publishes once on their own channel with no paid ad license or lockout.',
  },
  {
    id: 'paid_90d',
    label: '90d Paid Ads',
    usageTerm: 'paid_90d',
    exclusivityTerm: 'named_competitors_30d',
    explodeTarget: 0.58,
    summary: 'Separates organic creation from 90-day ad usage and 30-day competitor exclusivity.',
  },
  {
    id: 'annual_buyout',
    label: '1-Year Buyout',
    usageTerm: 'paid_365d',
    exclusivityTerm: 'blanket_vertical_prohibition',
    explodeTarget: 1.0,
    summary: 'Full annual licensing plus blanket category lockout priced explicitly above base fee.',
  },
];

function formatUsd(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function createRoundedRectShape(width: number, depth: number, radius: number): THREE.Shape {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw, hd);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return shape;
}

function createHollowFrameShape(
  outerW: number,
  outerD: number,
  outerR: number,
  inset: number
): THREE.Shape {
  const shape = createRoundedRectShape(outerW, outerD, outerR);
  const hw = outerW / 2 - inset;
  const hd = outerD / 2 - inset;
  const r = Math.max(0.06, outerR - inset * 0.7);
  const hole = new THREE.Path();
  hole.moveTo(-hw + r, -hd);
  hole.lineTo(hw - r, -hd);
  hole.quadraticCurveTo(hw, -hd, hw, -hd + r);
  hole.lineTo(hw, hd - r);
  hole.quadraticCurveTo(hw, hd, hw - r, hd);
  hole.lineTo(-hw + r, hd);
  hole.quadraticCurveTo(-hw, hd, -hw, hd - r);
  hole.lineTo(-hw, -hd + r);
  hole.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  shape.holes.push(hole);
  return shape;
}

function makeScalePlateTexture(isDark: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isDark ? '#111827' : '#e8edf3';
    ctx.fillRect(0, 0, size, size);

    // Subtle machined hairline border
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, size - 48, size - 48);

    // Fine calibration grid inside the pedestal surface
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.06)';
    ctx.lineWidth = 1;
    for (let i = 64; i < size - 48; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 36);
      ctx.lineTo(i, size - 36);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(36, i);
      ctx.lineTo(size - 36, i);
      ctx.stroke();
    }

    // Center compass ring & tick marks
    const cx = size / 2;
    const cy = size / 2;
    ctx.strokeStyle = isDark ? 'rgba(59,130,246,0.36)' : 'rgba(29,78,216,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 168, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const inner = i % 9 === 0 ? 150 : i % 3 === 0 ? 158 : 163;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * 168, cy + Math.sin(a) * 168);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 18, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.42)');
    grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.14)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeEdgeTickTexture(isDark: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isDark ? '#93c5fd' : '#dbeafe';
    for (let i = 0; i <= 24; i++) {
      const x = 32 + (i / 24) * (w - 64);
      const tickH = i % 6 === 0 ? 22 : i % 2 === 0 ? 14 : 8;
      ctx.fillRect(x - 1, h / 2 - tickH / 2, 2, tickH);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function detectSoftwareWebGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

interface CreatorRateSculpture3DProps {
  isDark: boolean;
}

export const CreatorRateSculpture3D: React.FC<CreatorRateSculpture3DProps> = ({ isDark }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeTierId, setActiveTierId] = useState<DealTierId>('paid_90d');
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const activeTier = useMemo(
    () => DEAL_TIERS.find((t) => t.id === activeTierId) ?? DEAL_TIERS[1],
    [activeTierId]
  );

  const breakdown = useMemo(() => {
    const usageSpec = USAGE_RIGHTS_SPECS[activeTier.usageTerm];
    const exclSpec = EXCLUSIVITY_SPECS[activeTier.exclusivityTerm];
    const usageFee = Math.round(SAMPLE_BASE_FEE * usageSpec.multiplier);
    const exclFee = Math.round(SAMPLE_BASE_FEE * exclSpec.multiplier);
    const total = SAMPLE_BASE_FEE + usageFee + exclFee;
    return { usageSpec, exclSpec, usageFee, exclFee, total };
  }, [activeTier]);

  const targetStateRef = useRef({
    explode: activeTier.explodeTarget,
    usageMul: breakdown.usageSpec.multiplier,
    exclMul: breakdown.exclSpec.multiplier,
    isDark,
    resetCamera: false,
  });

  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    targetStateRef.current.explode = activeTier.explodeTarget;
    targetStateRef.current.usageMul = breakdown.usageSpec.multiplier;
    targetStateRef.current.exclMul = breakdown.exclSpec.multiplier;
    targetStateRef.current.isDark = isDark;
    requestRenderRef.current?.();
  }, [activeTier.explodeTarget, breakdown.usageSpec.multiplier, breakdown.exclSpec.multiplier, isDark]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const testCanvas = document.createElement('canvas');
      const testGl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!testGl) {
        setWebglUnavailable(true);
        return;
      }
      testGl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGl();
    const disposables: Array<{ dispose: () => void }> = [];

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute(
      'aria-label',
      'Interactive 3D sponsorship fee stack showing base creative fee, paid ad usage rights, and exclusivity layers'
    );

    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const initialBg = targetStateRef.current.isDark ? 0x0f172a : 0xebeef4;
    scene.background = new THREE.Color(initialBg);
    scene.fog = new THREE.Fog(initialBg, 10, 22);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();
    disposables.push(envTarget);

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    const defaultCamPos = new THREE.Vector3(5.6, 4.15, 6.2);
    const defaultTarget = new THREE.Vector3(0, 1.05, 0);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.6;
    controls.maxDistance = 12;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.update();

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xcfe0f8, 0x334155, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.2);
    keyLight.position.set(5.5, 8.5, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      const d = 4.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.1);
    rimLight.position.set(-5.0, 4.5, -5.5);
    scene.add(rimLight);

    // Subtle ground stage & contact shadow
    const shadowTex = makeContactShadowTexture();
    disposables.push(shadowTex);
    const contactShadowGeo = new THREE.PlaneGeometry(5.8, 5.8);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: targetStateRef.current.isDark ? 0.55 : 0.34,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.002;
    scene.add(contactShadow);
    disposables.push(contactShadowGeo, contactShadowMat);

    // Root sculpture group pivoted at bottom-center (y = 0)
    const sculpture = new THREE.Group();
    scene.add(sculpture);

    // Shared procedural textures
    const scalePlateTex = makeScalePlateTexture(targetStateRef.current.isDark, maxAnisotropy);
    const edgeTickTex = makeEdgeTickTexture(targetStateRef.current.isDark, maxAnisotropy);
    disposables.push(scalePlateTex, edgeTickTex);

    // Materials (varied roughness >= 0.25 and metalness between adjacent parts)
    const plinthMat = new THREE.MeshStandardMaterial({
      color: targetStateRef.current.isDark ? 0x161f30 : 0xdbe3ee,
      roughness: 0.72,
      metalness: 0.08,
    });
    const scalePlateMat = new THREE.MeshStandardMaterial({
      map: scalePlateTex,
      roughness: 0.58,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const steelMat = new THREE.MeshPhysicalMaterial({
      color: targetStateRef.current.isDark ? 0xcbd5e1 : 0x94a3b8,
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: 0.65,
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: targetStateRef.current.isDark ? 0x0f172a : 0x1e293b,
      roughness: 0.48,
      metalness: 0.45,
    });
    const cobaltBaseMat = new THREE.MeshPhysicalMaterial({
      color: 0x4f46e5,
      roughness: 0.34,
      metalness: 0.24,
      clearcoat: 0.4,
      clearcoatRoughness: 0.26,
    });
    const edgeTickMat = new THREE.MeshBasicMaterial({
      map: edgeTickTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: targetStateRef.current.isDark ? 0x22d3ee : 0x67e8f9,
      metalness: 0.05,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 1,
      ior: 1.52,
      thickness: 0.45,
      attenuationColor: new THREE.Color(0x0891b2),
      attenuationDistance: 2.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    });
    const exclusRingMat = new THREE.MeshPhysicalMaterial({
      color: targetStateRef.current.isDark ? 0x334155 : 0x111827,
      metalness: 0.82,
      roughness: 0.26,
      clearcoat: 0.2,
    });
    const exclusCoreMat = new THREE.MeshStandardMaterial({
      color: targetStateRef.current.isDark ? 0x818cf8 : 0x6366f1,
      roughness: 0.38,
      metalness: 0.35,
    });

    disposables.push(
      plinthMat,
      scalePlateMat,
      steelMat,
      darkTrimMat,
      cobaltBaseMat,
      edgeTickMat,
      glassMat,
      exclusRingMat,
      exclusCoreMat
    );

    // 1. Machined Plinth Base (4 sub-parts)
    const plinthGroup = new THREE.Group();
    const plinthShape = createRoundedRectShape(3.6, 3.6, 0.34);
    const plinthGeo = new THREE.ExtrudeGeometry(plinthShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.05,
      bevelThickness: 0.04,
    });
    plinthGeo.rotateX(Math.PI / 2);
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = 0.24;
    plinthMesh.receiveShadow = true;
    plinthMesh.castShadow = true;
    plinthGroup.add(plinthMesh);

    const scaleFaceGeo = new THREE.PlaneGeometry(3.2, 3.2);
    const scaleFaceMesh = new THREE.Mesh(scaleFaceGeo, scalePlateMat);
    scaleFaceMesh.rotation.x = -Math.PI / 2;
    scaleFaceMesh.position.y = 0.282;
    scaleFaceMesh.receiveShadow = true;
    plinthGroup.add(scaleFaceMesh);

    // 4 machined steel feet / anchor pads underneath corner pins
    const rodOffsets: Array<[number, number]> = [
      [-1.32, -1.32],
      [1.32, -1.32],
      [1.32, 1.32],
      [-1.32, 1.32],
    ];
    const rodGeo = new THREE.CylinderGeometry(0.032, 0.032, 2.7, 16);
    const capGeo = new THREE.CylinderGeometry(0.068, 0.075, 0.06, 18);
    const baseCollarGeo = new THREE.CylinderGeometry(0.088, 0.095, 0.05, 18);
    disposables.push(plinthGeo, scaleFaceGeo, rodGeo, capGeo, baseCollarGeo);

    const guideRodMeshes: THREE.Mesh[] = [];
    const capMeshes: THREE.Mesh[] = [];
    rodOffsets.forEach(([x, z]) => {
      const collar = new THREE.Mesh(baseCollarGeo, steelMat);
      collar.position.set(x, 0.305, z);
      collar.castShadow = true;
      plinthGroup.add(collar);

      const rod = new THREE.Mesh(rodGeo, steelMat);
      rod.position.set(x, 0.28 + 1.35, z);
      rod.castShadow = true;
      sculpture.add(rod);
      guideRodMeshes.push(rod);

      const cap = new THREE.Mesh(capGeo, darkTrimMat);
      cap.position.set(x, 2.98, z);
      sculpture.add(cap);
      capMeshes.push(cap);
    });
    sculpture.add(plinthGroup);

    // 2. Layer 1 — Base Creative Fee Slab (3 sub-parts)
    const baseLayer = new THREE.Group();
    const slabShape = createRoundedRectShape(2.42, 2.42, 0.22);
    const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.04,
      bevelThickness: 0.035,
    });
    slabGeo.rotateX(Math.PI / 2);
    const slabMesh = new THREE.Mesh(slabGeo, cobaltBaseMat);
    slabMesh.position.y = 0.455;
    slabMesh.castShadow = true;
    slabMesh.receiveShadow = true;
    baseLayer.add(slabMesh);

    const trimFrameShape = createHollowFrameShape(2.48, 2.48, 0.24, 0.08);
    const trimFrameGeo = new THREE.ExtrudeGeometry(trimFrameShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.015,
      bevelThickness: 0.015,
    });
    trimFrameGeo.rotateX(Math.PI / 2);
    const trimFrameMesh = new THREE.Mesh(trimFrameGeo, darkTrimMat);
    trimFrameMesh.position.y = 0.495;
    trimFrameMesh.castShadow = true;
    baseLayer.add(trimFrameMesh);

    const tickStripGeo = new THREE.PlaneGeometry(1.9, 0.24);
    const tickStripFront = new THREE.Mesh(tickStripGeo, edgeTickMat);
    tickStripFront.position.set(0, 0.245, 1.255);
    baseLayer.add(tickStripFront);
    const tickStripRight = new THREE.Mesh(tickStripGeo, edgeTickMat);
    tickStripRight.position.set(1.255, 0.245, 0);
    tickStripRight.rotation.y = Math.PI / 2;
    baseLayer.add(tickStripRight);

    baseLayer.position.y = 0.34;
    sculpture.add(baseLayer);
    disposables.push(slabGeo, trimFrameGeo, tickStripGeo);

    // 3. Layer 2 — Paid Ad Usage Rights Optical Glass Slab (3 sub-parts)
    const usageLayer = new THREE.Group();
    const glassShape = createRoundedRectShape(2.26, 2.26, 0.2);
    const glassGeo = new THREE.ExtrudeGeometry(glassShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    });
    glassGeo.rotateX(Math.PI / 2);
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.position.y = 0.29;
    glassMesh.renderOrder = 2;
    usageLayer.add(glassMesh);

    const glassCollarShape = createHollowFrameShape(2.38, 2.38, 0.22, 0.065);
    const glassCollarGeo = new THREE.ExtrudeGeometry(glassCollarShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    });
    glassCollarGeo.rotateX(Math.PI / 2);
    const glassCollar = new THREE.Mesh(glassCollarGeo, steelMat);
    glassCollar.position.y = 0.17;
    glassCollar.castShadow = true;
    usageLayer.add(glassCollar);

    const insetBarGeo = new THREE.BoxGeometry(1.5, 0.04, 0.14);
    const insetBar = new THREE.Mesh(insetBarGeo, cobaltBaseMat);
    insetBar.position.set(0, 0.16, 0);
    usageLayer.add(insetBar);

    usageLayer.position.y = 0.92;
    sculpture.add(usageLayer);
    disposables.push(glassGeo, glassCollarGeo, insetBarGeo);

    // 4. Layer 3 — Exclusivity Lockout Crown (4 sub-parts)
    const exclLayer = new THREE.Group();
    const crownShape = createHollowFrameShape(1.96, 1.96, 0.28, 0.34);
    const crownGeo = new THREE.ExtrudeGeometry(crownShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    });
    crownGeo.rotateX(Math.PI / 2);
    const crownMesh = new THREE.Mesh(crownGeo, exclusRingMat);
    crownMesh.position.y = 0.25;
    crownMesh.castShadow = true;
    crownMesh.receiveShadow = true;
    exclLayer.add(crownMesh);

    const puckGeo = new THREE.CylinderGeometry(0.46, 0.5, 0.18, 40);
    const puckMesh = new THREE.Mesh(puckGeo, exclusCoreMat);
    puckMesh.position.y = 0.22;
    puckMesh.castShadow = true;
    exclLayer.add(puckMesh);

    const dialRimGeo = new THREE.TorusGeometry(0.56, 0.032, 16, 48);
    dialRimGeo.rotateX(Math.PI / 2);
    const dialRimMesh = new THREE.Mesh(dialRimGeo, steelMat);
    dialRimMesh.position.y = 0.285;
    exclLayer.add(dialRimMesh);

    const topFinialGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.12, 24);
    const topFinial = new THREE.Mesh(topFinialGeo, steelMat);
    topFinial.position.y = 0.35;
    topFinial.castShadow = true;
    exclLayer.add(topFinial);

    exclLayer.position.y = 1.62;
    sculpture.add(exclLayer);
    disposables.push(crownGeo, puckGeo, dialRimGeo, topFinialGeo);

    // Pre-allocated animation state (zero GC in loop)
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let isDisposed = false;
    let lastTime = performance.now();
    let lastDark = targetStateRef.current.isDark;

    let currentExplode = targetStateRef.current.explode;
    let currentUsageScale = Math.max(0.28, 0.32 + targetStateRef.current.usageMul * 0.9);
    let currentExclScale = Math.max(0.28, 0.34 + targetStateRef.current.exclMul * 0.9);

    const applyThemeMaterials = (dark: boolean) => {
      const bgHex = dark ? 0x0f172a : 0xebeef4;
      (scene.background as THREE.Color).setHex(bgHex);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.setHex(bgHex);
      }
      plinthMat.color.setHex(dark ? 0x162036 : 0xd9e0eb);
      steelMat.color.setHex(dark ? 0xcbd5e1 : 0x94a3b8);
      darkTrimMat.color.setHex(dark ? 0x0f172a : 0x1e293b);
      exclusRingMat.color.setHex(dark ? 0x334155 : 0x111827);
      exclusCoreMat.color.setHex(dark ? 0x818cf8 : 0x6366f1);
      glassMat.color.setHex(dark ? 0x22d3ee : 0x67e8f9);
      contactShadowMat.opacity = dark ? 0.55 : 0.34;

      const nextScaleTex = makeScalePlateTexture(dark, maxAnisotropy);
      const oldScaleTex = scalePlateMat.map;
      scalePlateMat.map = nextScaleTex;
      scalePlateMat.needsUpdate = true;
      oldScaleTex?.dispose();

      const nextTickTex = makeEdgeTickTexture(dark, maxAnisotropy);
      const oldTickTex = edgeTickMat.map;
      edgeTickMat.map = nextTickTex;
      edgeTickMat.needsUpdate = true;
      oldTickTex?.dispose();
    };

    const updateGeometryState = (dt: number) => {
      const target = targetStateRef.current;
      if (target.isDark !== lastDark) {
        lastDark = target.isDark;
        applyThemeMaterials(lastDark);
      }

      const tUsageScale = Math.max(0.28, 0.32 + target.usageMul * 0.9);
      const tExclScale = Math.max(0.28, 0.34 + target.exclMul * 0.9);

      if (prefersReducedMotion) {
        currentExplode = target.explode;
        currentUsageScale = tUsageScale;
        currentExclScale = tExclScale;
      } else {
        currentExplode = THREE.MathUtils.damp(currentExplode, target.explode, 6.2, dt);
        currentUsageScale = THREE.MathUtils.damp(currentUsageScale, tUsageScale, 6.2, dt);
        currentExclScale = THREE.MathUtils.damp(currentExclScale, tExclScale, 6.2, dt);
      }

      const gap1 = 0.06 + currentExplode * 0.52;
      const gap2 = 0.06 + currentExplode * 0.6;

      baseLayer.position.y = 0.30 + currentExplode * 0.06;
      const baseTop = baseLayer.position.y + 0.5;

      usageLayer.scale.y = currentUsageScale;
      usageLayer.position.y = baseTop + gap1;
      const usageTop = usageLayer.position.y + 0.32 * currentUsageScale;

      exclLayer.scale.y = currentExclScale;
      exclLayer.position.y = usageTop + gap2;
      const topHeight = exclLayer.position.y + 0.42 * currentExclScale;

      const rodHeight = Math.max(1.6, topHeight - 0.1);
      guideRodMeshes.forEach((rod) => {
        rod.scale.y = rodHeight / 2.7;
        rod.position.y = 0.28 + rodHeight / 2;
      });
      capMeshes.forEach((cap) => {
        cap.position.y = 0.28 + rodHeight;
      });

      if (target.resetCamera) {
        if (prefersReducedMotion) {
          camera.position.copy(defaultCamPos);
          controls.target.copy(defaultTarget);
          target.resetCamera = false;
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, defaultCamPos.x, 7, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, defaultCamPos.y, 7, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, defaultCamPos.z, 7, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, defaultTarget.x, 7, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, defaultTarget.y, 7, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, defaultTarget.z, 7, dt);
          if (camera.position.distanceTo(defaultCamPos) < 0.02) {
            camera.position.copy(defaultCamPos);
            controls.target.copy(defaultTarget);
            target.resetCamera = false;
          }
        }
      }

      const settled =
        Math.abs(currentExplode - target.explode) < 0.002 &&
        Math.abs(currentUsageScale - tUsageScale) < 0.002 &&
        Math.abs(currentExclScale - tExclScale) < 0.002 &&
        !target.resetCamera;

      return !settled;
    };

    const afterDraw = (cb: () => void) => {
      if (!renderer || isDisposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (isDisposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const requestRender = () => {
      if (isDisposed || !renderer) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (isDisposed || !renderer) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        renderDirty = false;

        const needsMore = updateGeometryState(dt);
        const moved = controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!isDisposed && (renderDirty || needsMore || moved)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;

    const handleControlStart = () => {
      targetStateRef.current.resetCamera = false;
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', requestRender);

    const resize = () => {
      if (!renderer || !container) return;
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      requestRender();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
    };
    const onContextRestored = () => {
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      isDisposed = true;
      requestRenderRef.current = null;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer?.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      scalePlateMat.map?.dispose();
      edgeTickMat.map?.dispose();
      disposables.forEach((d) => d.dispose());
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, []);

  const handleResetView = () => {
    targetStateRef.current.resetCamera = true;
    requestRenderRef.current?.();
  };

  return (
    <div className="flex flex-col rounded-3xl border border-slate-200/90 dark:border-white/10 bg-[#ebeef4] dark:bg-[#0f172a] overflow-hidden shadow-[0_24px_60px_-28px_rgba(17,24,39,0.28)] dark:shadow-[0_28px_68px_-24px_rgba(0,0,0,0.82)]">
      {/* Unobstructed 3D viewport (zero backdrop-blur over WebGL) */}
      <div className="relative h-[340px] sm:h-[400px] lg:h-[430px] w-full">
        {webglUnavailable ? (
          <div
            className="w-full h-full flex items-center justify-center p-8"
            role="img"
            aria-label="Isometric illustration of sponsorship fee layers: base creative fee, paid ad usage rights, and exclusivity"
          >
            <svg viewBox="0 0 360 280" className="w-full max-w-[340px] h-auto" aria-hidden="true">
              <ellipse cx="180" cy="242" rx="110" ry="22" className="fill-slate-900/15 dark:fill-black/40" />
              <polygon points="180,152 280,192 180,232 80,192" className="fill-indigo-600" />
              <polygon points="80,192 180,232 180,252 80,212" className="fill-indigo-700" />
              <polygon points="280,192 180,232 180,252 280,212" className="fill-indigo-500" />
              <polygon points="180,96 270,132 180,168 90,132" className="fill-cyan-400/55 stroke-cyan-300" strokeWidth="1.5" />
              <polygon points="90,132 180,168 180,184 90,148" className="fill-cyan-500/45" />
              <polygon points="270,132 180,168 180,184 270,148" className="fill-cyan-300/45" />
              <polygon points="180,46 248,74 180,102 112,74" className="fill-slate-900 dark:fill-slate-700 stroke-indigo-300" strokeWidth="1.5" />
              <polygon points="112,74 180,102 180,114 112,86" className="fill-slate-950" />
              <polygon points="248,74 180,102 180,114 248,86" className="fill-slate-700" />
            </svg>
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        )}

        {!webglUnavailable && (
          <button
            type="button"
            onClick={handleResetView}
            aria-label="Reset 3D camera angle"
            title="Reset angle"
            className="absolute top-3.5 right-3.5 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-slate-300/90 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.96] transition-all cursor-pointer shadow-xs"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Unified bottom dock — solid surface (zero backdrop-blur over WebGL) */}
      <div className="border-t border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0c1322] p-4 sm:px-5 sm:py-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Sample deal structure"
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700"
          >
            {DEAL_TIERS.map((tier) => {
              const selected = tier.id === activeTierId;
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTierId(tier.id)}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] ${
                    selected
                      ? 'bg-[#4f46e5] dark:bg-[#6366f1] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {tier.label}
                </button>
              );
            })}
          </div>

          <div className="text-right">
            <div
              key={breakdown.total}
              className="value-settle font-mono text-2xl font-bold tabular-nums text-indigo-700 dark:text-indigo-400 leading-none"
            >
              {formatUsd(breakdown.total)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              YouTube · 45,000 views · Finance &amp; SaaS · 3.5% ER
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs">
          <div>
            <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <span aria-hidden="true" className="w-2 h-2 rounded-xs bg-indigo-600 dark:bg-indigo-500 inline-block" />
              Base Fee
            </div>
            <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {formatUsd(SAMPLE_BASE_FEE)}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <span aria-hidden="true" className="w-2 h-2 rounded-xs bg-cyan-500 dark:bg-cyan-400 inline-block" />
              Paid Usage
            </div>
            <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {formatUsd(breakdown.usageFee)}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <span aria-hidden="true" className="w-2 h-2 rounded-xs bg-slate-800 dark:bg-indigo-300 inline-block" />
              Exclusivity
            </div>
            <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {formatUsd(breakdown.exclFee)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
