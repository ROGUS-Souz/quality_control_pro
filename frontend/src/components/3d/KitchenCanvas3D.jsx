import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { 
  Thermometer, 
  Droplets, 
  ChefHat, 
  ShieldCheck, 
  Sparkles,
  Flame,
  CheckCircle2,
  Clock,
  Layers,
  Eye,
  AlertTriangle
} from 'lucide-react';

/**
 * Utilitário de detecção de contexto WebGL com fallback gracioso para celulares antigos.
 */
function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
  } catch (e) {
    return false;
  }
}

/**
 * KitchenCanvas3D - Cozinha Industrial Interativa 3D de Alta Fidelidade (Three.js WebGL)
 * 
 * Otimizações de Memória e Performance (Fase 3):
 * 1. Detecção e Fallback 2D automático se WebGL estiver indisponível.
 * 2. Pausa automática de renderização (`requestAnimationFrame`) quando a aba estiver em segundo plano (visibilitychange).
 * 3. Descarte total e recursivo de geometrias, materiais e texturas (`scene.traverse`) no desmonte para evitar memory leaks.
 * 4. Pés tubulares de inox, cantos arredondados (RoundedBoxGeometry) e iluminação de estúdio (RoomEnvironment).
 * 5. Pathfinding contínuo do Garçom via CatmullRomCurve3 sem colisão física na porta vaivém.
 */
export default function KitchenCanvas3D({ className = "" }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const [hasWebGL, setHasWebGL] = useState(true);
  const [estacaoAtiva, setEstacaoAtiva] = useState(null);
  const [faseGarcom, setFaseGarcom] = useState("Aguardando Chamada");
  const [fps, setFps] = useState(60);

  // 6 Estações Sanitárias de Inspeção Obrigatória (RDC 216/04)
  const estacoesSanitarias = [
    {
      id: 'lavagem',
      nome: 'Zona de Lavagem & Sanitização',
      x: 18,
      y: 72,
      icone: Droplets,
      cor: 'bg-blue-500',
      status: 'POP-01 • Água 45°C',
      desc: 'Pia dupla inox profunda. Escovação com esponja sanitária, torneira alta e escorredor vazado.'
    },
    {
      id: 'pre_preparo',
      nome: 'Ilha Central de Pré-Preparo',
      x: 44,
      y: 52,
      icone: ChefHat,
      cor: 'bg-emerald-500',
      status: 'Cloração 150ppm',
      desc: 'Manipulação de hortifrúti em tábua plástica verde. Separação rigorosa contra contaminação cruzada.'
    },
    {
      id: 'fogao',
      nome: 'Linha Quente: PCC Térmico 01',
      x: 76,
      y: 38,
      icone: Flame,
      cor: 'bg-amber-500',
      status: '84.5°C • Conforme',
      desc: 'Caldeirão industrial sob coifa com exaustão centrífuga. Cocção garantida acima de 74°C.'
    },
    {
      id: 'chapa',
      nome: 'Chapa de Cocção Rápida',
      x: 82,
      y: 54,
      icone: Thermometer,
      cor: 'bg-orange-500',
      status: 'Chapa a 185°C',
      desc: 'Grelhados com espátula inox individual. Ponto seguro no miolo e retenção de gordura.'
    },
    {
      id: 'empratamento',
      nome: 'Bancada de Empratamento & Passe',
      x: 52,
      y: 32,
      icone: Sparkles,
      cor: 'bg-purple-500',
      status: 'Passe Ativo (FSM 14s)',
      desc: 'Montagem com pinça e colher. Entrega sincronizada ao copeiro sem cruzar área de cocção.'
    },
    {
      id: 'corte_frontal',
      nome: 'Bancada de Corte Frontal',
      x: 74,
      y: 84,
      icone: CheckCircle2,
      cor: 'bg-teal-500',
      status: 'Porcionamento Seguro',
      desc: 'Fatiamento imediato para serviço de saladas e guarnições.'
    }
  ];

  useEffect(() => {
    // 1. Verificação prévia de suporte a WebGL
    if (!isWebGLAvailable()) {
      setHasWebGL(false);
      return;
    }

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let animId = null;
    let isPaused = false;
    let destroyed = false;

    // 2. CENA E RENDERER COM TONE MAPPING E ENVIRONMENT MAP
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.FogExp2(0x0f172a, 0.038);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(1.8, 6.4, 8.2);
    camera.lookAt(0, 0.8, 0);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
        precision: 'mediump' // Otimizado para GPU mobile
      });
    } catch (e) {
      console.warn("Falha ao inicializar WebGLRenderer:", e);
      setHasWebGL(false);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Environment Map de Estúdio via RoomEnvironment & PMREMGenerator
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTexture = pmremGenerator.fromScene(roomEnv).texture;
    scene.environment = envTexture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3. TEXTURAS PROCEDURAIS & MATERIAIS
    function createTileTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      const step = 64;
      for (let x = 0; x <= 256; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
      }
      for (let y = 0; y <= 256; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      const texture = new THREE.CanvasTexture(c);
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(10, 5);
      return texture;
    }

    const tileTexture = createTileTexture();

    const matInox = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.28 });
    const matInoxEscuro = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.35 });
    const matPiso = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7, metalness: 0.05 });
    const matRalo = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
    const matParede = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5, metalness: 0.05, map: tileTexture });
    const matDolma = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.02 });
    const matAvental = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9, metalness: 0.0 });
    const matTouca = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.0 });
    const matSapato = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8, metalness: 0.1 });
    const matPeleClara = new THREE.MeshStandardMaterial({ color: 0xdf9b76, roughness: 0.65 });
    const matPeleMorena = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.65 });
    const matPeleMedia = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.65 });
    const matTabuaVerde = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 });
    const matTabuaBranca = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    const matPepino = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4 });
    const matPrato = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0.1 });
    const matComida = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
    const matCarneChapa = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 });
    const matPortaVaivem = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.65 });
    const matVidro = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45, roughness: 0.1 });

    // 4. LUZES DE ESTÚDIO
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xdbeafe, 1.4);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
    dirLight.position.set(-8, 15, 10);
    dirLight.castShadow = true;
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.mapSize.width = 1024; // Otimizado para mobile (evita 2048 em celulares)
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 35;
    dirLight.shadow.camera.left = -9;
    dirLight.shadow.camera.right = 9;
    dirLight.shadow.camera.top = 9;
    dirLight.shadow.camera.bottom = -9;
    scene.add(dirLight);

    const ceilingLights = [
      new THREE.Vector3(-2.8, 3.8, -1.6),
      new THREE.Vector3(2.8, 3.8, -1.6),
      new THREE.Vector3(-2.8, 3.8, 1.8),
      new THREE.Vector3(2.8, 3.8, 1.8),
    ];

    ceilingLights.forEach((pos) => {
      const pLight = new THREE.PointLight(0xffffff, 0.75, 12);
      pLight.position.copy(pos);
      scene.add(pLight);
    });

    const stoveLight = new THREE.PointLight(0xf97316, 2.2, 4.0);
    stoveLight.position.set(3.8, 1.05, -1.9);
    scene.add(stoveLight);

    // 5. ARQUITETURA DA COZINHA
    const floorGeo = new THREE.PlaneGeometry(13, 10);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(floorGeo, matPiso);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const raloGeo = new THREE.BoxGeometry(0.22, 0.005, 7.2);
    const ralo1 = new THREE.Mesh(raloGeo, matRalo);
    ralo1.position.set(-1.8, 0.003, 0.2);
    scene.add(ralo1);

    const ralo2 = new THREE.Mesh(raloGeo, matRalo);
    ralo2.position.set(1.9, 0.003, 0.2);
    scene.add(ralo2);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(13, 4.2, 0.1), matParede);
    backWall.position.set(0, 2.1, -4.5);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.2, 10), matParede);
    leftWall.position.set(-6.5, 2.1, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.2, 10), matParede);
    rightWall.position.set(6.5, 2.1, 0);
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    const bumper = new THREE.Mesh(new RoundedBoxGeometry(13, 0.18, 0.03, 4, 0.015), matInox);
    bumper.position.set(0, 0.88, -4.43);
    scene.add(bumper);

    // 6. PORTA VAIVÉM COM PIVÔ NA DOBRADIÇA (SEM COLISÃO)
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-6.45, 0, -2.0);

    const doorLeafMesh = new THREE.Mesh(new RoundedBoxGeometry(0.05, 2.2, 0.96, 4, 0.025), matPortaVaivem);
    doorLeafMesh.position.set(0, 1.1, 0.48);
    doorLeafMesh.castShadow = true;
    doorPivot.add(doorLeafMesh);

    const portholeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 24), matVidro);
    portholeMesh.rotateZ(Math.PI / 2);
    portholeMesh.position.set(0, 1.5, 0.48);
    doorPivot.add(portholeMesh);

    scene.add(doorPivot);

    // 7. BANCADAS PROFISSIONAIS ABERTAS (TAMPO + PÉS TUBULARES + SAPATAS)
    function createStainlessTable(width, depth, height = 0.88, topThickness = 0.08, hasShelf = true) {
      const tableGroup = new THREE.Group();

      const topMesh = new THREE.Mesh(new RoundedBoxGeometry(width, topThickness, depth, 4, 0.035), matInox);
      topMesh.position.y = height - topThickness / 2;
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      tableGroup.add(topMesh);

      const legHeight = height - topThickness;
      const legRadius = 0.022;
      const legGeo = new THREE.CylinderGeometry(legRadius, legRadius, legHeight, 14);
      const footGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.025, 14);

      const offsetX = width / 2 - 0.07;
      const offsetZ = depth / 2 - 0.07;

      [[-offsetX, -offsetZ], [offsetX, -offsetZ], [-offsetX, offsetZ], [offsetX, offsetZ]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, matInox);
        leg.position.set(lx, legHeight / 2, lz);
        leg.castShadow = true;
        tableGroup.add(leg);

        const foot = new THREE.Mesh(footGeo, matInoxEscuro);
        foot.position.set(lx, 0.0125, lz);
        tableGroup.add(foot);
      });

      if (hasShelf) {
        const shelfMesh = new THREE.Mesh(new RoundedBoxGeometry(width - 0.09, 0.025, depth - 0.09, 4, 0.02), matInox);
        shelfMesh.position.y = 0.22;
        tableGroup.add(shelfMesh);
      }

      return tableGroup;
    }

    // Estações de Trabalho
    const sinkUnit = new THREE.Group();
    sinkUnit.position.set(-4.0, 0, 1.8);
    sinkUnit.add(createStainlessTable(2.4, 0.88, 0.88, 0.08, true));

    const bowlGeo = new RoundedBoxGeometry(0.72, 0.36, 0.62, 4, 0.03);
    const bowl1 = new THREE.Mesh(bowlGeo, matInoxEscuro);
    bowl1.position.set(-0.35, 0.68, 0);
    sinkUnit.add(bowl1);

    const bowl2 = new THREE.Mesh(bowlGeo, matInoxEscuro);
    bowl2.position.set(0.55, 0.68, 0);
    sinkUnit.add(bowl2);

    const faucetArc = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 10, 14, Math.PI), matInox);
    faucetArc.position.set(0.1, 1.16, -0.23);
    faucetArc.rotation.z = Math.PI / 2;
    sinkUnit.add(faucetArc);

    const rack = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.28, 0.72, 4, 0.02), matInox);
    rack.position.set(-0.85, 1.02, 0);
    sinkUnit.add(rack);
    scene.add(sinkUnit);

    // Ilha Central
    const island = new THREE.Group();
    island.position.set(0, 0, 0);
    island.add(createStainlessTable(2.6, 1.2, 0.88, 0.08, true));

    for (let i = 0; i < 3; i++) {
      const gn = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.12, 0.25, 4, 0.02), matInoxEscuro);
      gn.position.set(-0.38 + i * 0.38, 0.9, -0.22);
      island.add(gn);
    }

    const boardGreen1 = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.03, 0.36, 4, 0.02), matTabuaVerde);
    boardGreen1.position.set(-0.7, 0.9, 0.15);
    island.add(boardGreen1);

    const boardWhite = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.03, 0.36, 4, 0.02), matTabuaBranca);
    boardWhite.position.set(0.7, 0.9, 0.15);
    island.add(boardWhite);
    scene.add(island);

    // Bancada de Corte Frontal
    const frontBench = new THREE.Group();
    frontBench.position.set(2.8, 0, 2.2);
    frontBench.add(createStainlessTable(1.6, 0.88, 0.88, 0.08, true));

    const boardGreen2 = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.03, 0.36, 4, 0.02), matTabuaVerde);
    boardGreen2.position.set(0, 0.9, 0.05);
    frontBench.add(boardGreen2);

    for (let i = 0; i < 6; i++) {
      const pepino = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 12), matPepino);
      pepino.position.set(-0.12 + i * 0.048, 0.925, 0.05);
      frontBench.add(pepino);
    }
    scene.add(frontBench);

    // Linha Quente sob Coifa
    const hotLine = new THREE.Group();
    hotLine.position.set(4.2, 0, -0.6);

    const stoveMesh = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.88, 1.15, 4, 0.04), matInox);
    stoveMesh.position.set(0, 0.44, -1.5);
    hotLine.add(stoveMesh);

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.42, 20), matInox);
    pot.position.set(0, 1.1, -1.78);
    hotLine.add(pot);

    const griddleMesh = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.88, 0.95, 4, 0.04), matInox);
    griddleMesh.position.set(0, 0.44, -0.3);
    hotLine.add(griddleMesh);

    const patty1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.026, 16), matCarneChapa);
    patty1.position.set(-0.12, 0.925, -0.45);
    hotLine.add(patty1);

    const patty2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.026, 16), matCarneChapa);
    patty2.position.set(-0.12, 0.925, -0.12);
    hotLine.add(patty2);

    const fryerMesh = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.88, 0.85, 4, 0.04), matInox);
    fryerMesh.position.set(0, 0.44, 0.85);
    hotLine.add(fryerMesh);

    // Coifa Trapezoidal Inox
    const hoodBase = new THREE.Mesh(new RoundedBoxGeometry(1.28, 0.35, 3.8, 4, 0.04), matInox);
    hoodBase.position.set(0, 2.5, -0.3);
    hotLine.add(hoodBase);

    const hoodTaper = new THREE.Mesh(new RoundedBoxGeometry(0.85, 0.4, 3.2, 4, 0.04), matInox);
    hoodTaper.position.set(-0.15, 2.82, -0.3);
    hotLine.add(hoodTaper);

    scene.add(hotLine);

    // Bancada de Empratamento & Passe
    const platingBench = new THREE.Group();
    platingBench.position.set(0, 0, -2.8);
    platingBench.add(createStainlessTable(2.8, 0.85, 0.88, 0.08, true));

    const platingDish = new THREE.Group();
    platingDish.position.set(0.1, 0.89, 0);
    platingDish.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.02, 18), matPrato));
    const dishFood = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), matComida);
    dishFood.scale.set(1.1, 0.4, 1.1);
    dishFood.position.y = 0.02;
    platingDish.add(dishFood);
    platingBench.add(platingDish);
    scene.add(platingBench);

    // Geladeiras Duplas e Pias de Mãos
    const fridge1 = new THREE.Mesh(new RoundedBoxGeometry(1.15, 2.2, 0.8, 4, 0.04), matInox);
    fridge1.position.set(-1.2, 1.1, -4.1);
    scene.add(fridge1);

    const fridge2 = new THREE.Mesh(new RoundedBoxGeometry(1.15, 2.2, 0.8, 4, 0.04), matInox);
    fridge2.position.set(0.2, 1.1, -4.1);
    scene.add(fridge2);

    // Partículas Suaves (Steam e Smoke)
    const steamCount = 35; // Reduzido de 55 para otimizar taxa de quadros no mobile
    const steamGeo = new THREE.BufferGeometry();
    const steamPositions = new Float32Array(steamCount * 3);
    const steamSpeeds = new Float32Array(steamCount * 3);
    for (let i = 0; i < steamCount; i++) {
      steamPositions[i * 3] = 4.2 + (Math.random() - 0.5) * 0.22;
      steamPositions[i * 3 + 1] = 1.3 + Math.random() * 1.3;
      steamPositions[i * 3 + 2] = -1.78 + (Math.random() - 0.5) * 0.22;
      steamSpeeds[i * 3 + 1] = 0.009 + Math.random() * 0.014;
    }
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
    const steamMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.45, depthWrite: false });
    scene.add(new THREE.Points(steamGeo, steamMat));

    // 8. CRIAÇÃO DOS 7 PERSONAGENS PROCEDURAIS COM FORMAS ORGÂNICAS
    function createChefRig(skinMat, heightScale = 1.0) {
      const root = new THREE.Group();

      const pelvis = new THREE.Group();
      pelvis.position.y = 0.88 * heightScale;
      root.add(pelvis);

      const hipsMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.07, 6, 12), matDolma);
      pelvis.add(hipsMesh);

      const spine = new THREE.Group();
      spine.position.y = 0.08 * heightScale;
      pelvis.add(spine);

      const chestMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.24, 6, 12), matDolma);
      chestMesh.position.y = 0.16 * heightScale;
      chestMesh.castShadow = true;
      spine.add(chestMesh);

      const apron = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.62, 0.035, 4, 0.02), matAvental);
      apron.position.set(0, -0.05 * heightScale, 0.12 * heightScale);
      spine.add(apron);

      const neck = new THREE.Group();
      neck.position.y = 0.34 * heightScale;
      spine.add(neck);

      const head = new THREE.Group();
      neck.add(head);

      const face = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), skinMat);
      face.scale.set(0.94, 1.1, 0.95);
      face.position.y = 0.11 * heightScale;
      head.add(face);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.124, 16, 12), matTouca);
      cap.scale.set(1.02, 0.92, 1.05);
      cap.position.set(0, 0.14 * heightScale, -0.01 * heightScale);
      head.add(cap);

      // Braço Esquerdo
      const leftClavicle = new THREE.Group();
      leftClavicle.position.set(-0.21 * heightScale, 0.28 * heightScale, 0);
      spine.add(leftClavicle);

      const leftArm = new THREE.Group();
      leftClavicle.add(leftArm);
      const lArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 6, 12), matDolma);
      lArmMesh.position.y = -0.11 * heightScale;
      leftArm.add(lArmMesh);

      const leftForearm = new THREE.Group();
      leftForearm.position.y = -0.22 * heightScale;
      leftArm.add(leftForearm);
      const lForeMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.15, 6, 12), matDolma);
      lForeMesh.position.y = -0.1 * heightScale;
      leftForearm.add(lForeMesh);

      // Braço Direito
      const rightClavicle = new THREE.Group();
      rightClavicle.position.set(0.21 * heightScale, 0.28 * heightScale, 0);
      spine.add(rightClavicle);

      const rightArm = new THREE.Group();
      rightClavicle.add(rightArm);
      const rArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 6, 12), matDolma);
      rArmMesh.position.y = -0.11 * heightScale;
      rightArm.add(rArmMesh);

      const rightForearm = new THREE.Group();
      rightForearm.position.y = -0.22 * heightScale;
      rightArm.add(rightForearm);
      const rForeMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.15, 6, 12), matDolma);
      rForeMesh.position.y = -0.1 * heightScale;
      rightForearm.add(rForeMesh);

      // Pernas
      const thighGeo = new THREE.CapsuleGeometry(0.052, 0.22, 6, 12);
      const calfGeo = new THREE.CapsuleGeometry(0.048, 0.22, 6, 12);
      const shoeGeo = new THREE.CapsuleGeometry(0.042, 0.11, 6, 12);
      shoeGeo.rotateX(Math.PI / 2);

      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.09 * heightScale, -0.06 * heightScale, 0);
      pelvis.add(leftLeg);
      const lThigh = new THREE.Mesh(thighGeo, matDolma);
      lThigh.position.y = -0.15 * heightScale;
      leftLeg.add(lThigh);

      const leftCalf = new THREE.Group();
      leftCalf.position.y = -0.32 * heightScale;
      leftLeg.add(leftCalf);
      const lCalfMesh = new THREE.Mesh(calfGeo, matDolma);
      lCalfMesh.position.y = -0.15 * heightScale;
      leftCalf.add(lCalfMesh);
      const leftShoe = new THREE.Mesh(shoeGeo, matSapato);
      leftShoe.position.set(0, -0.32 * heightScale, 0.04 * heightScale);
      leftCalf.add(leftShoe);

      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.09 * heightScale, -0.06 * heightScale, 0);
      pelvis.add(rightLeg);
      const rThigh = new THREE.Mesh(thighGeo, matDolma);
      rThigh.position.y = -0.15 * heightScale;
      rightLeg.add(rThigh);

      const rightCalf = new THREE.Group();
      rightCalf.position.y = -0.32 * heightScale;
      rightLeg.add(rightCalf);
      const rCalfMesh = new THREE.Mesh(calfGeo, matDolma);
      rCalfMesh.position.y = -0.15 * heightScale;
      rightCalf.add(rCalfMesh);
      const rightShoe = new THREE.Mesh(shoeGeo, matSapato);
      rightShoe.position.set(0, -0.32 * heightScale, 0.04 * heightScale);
      rightCalf.add(rightShoe);

      return {
        root, pelvis, spine, neck, head,
        leftArm, leftForearm, rightArm, rightForearm,
        leftLeg, leftCalf, rightLeg, rightCalf
      };
    }

    const p1 = createChefRig(matPeleMedia, 1.02);
    p1.root.position.set(-3.6, 0, 1.15);
    scene.add(p1.root);

    const p2 = createChefRig(matPeleMorena, 0.96);
    p2.root.position.set(-1.15, 0, 0.15);
    p2.root.rotation.y = Math.PI / 2;
    scene.add(p2.root);

    const p3 = createChefRig(matPeleClara, 0.97);
    p3.root.position.set(2.8, 0, 1.6);
    scene.add(p3.root);

    const p4 = createChefRig(matPeleMorena, 1.03);
    p4.root.position.set(3.55, 0, -2.1);
    p4.root.rotation.y = Math.PI / 2;
    scene.add(p4.root);

    const p5 = createChefRig(matPeleMedia, 0.98);
    p5.root.position.set(3.55, 0, -0.9);
    p5.root.rotation.y = Math.PI / 2;
    scene.add(p5.root);

    const p6 = createChefRig(matPeleClara, 1.01);
    p6.root.position.set(0.1, 0, -3.4);
    scene.add(p6.root);

    const p7 = createChefRig(matPeleClara, 1.02);
    scene.add(p7.root);

    const waiterDish = new THREE.Group();
    waiterDish.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.02, 16), matPrato));
    waiterDish.visible = false;
    p7.root.add(waiterDish);

    // 9. PATHFINDING CATMULL-ROM
    const waiterCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-6.5, 0, -1.5),
      new THREE.Vector3(-4.2, 0, -1.5),
      new THREE.Vector3(-2.8, 0, -1.5),
      new THREE.Vector3(-1.5, 0, -2.6),
      new THREE.Vector3(0.8, 0, -2.6)
    ]);
    p7.root.position.copy(waiterCurve.getPointAt(0));

    // 10. CONTROLE DE PAUSA POR VISIBILIDADE (PREVENÇÃO DE AQUECIMENTO E DRENAGEM DE BATERIA)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        isPaused = true;
        if (animId) cancelAnimationFrame(animId);
      } else {
        isPaused = false;
        lastTime = performance.now();
        animId = requestAnimationFrame(renderLoop);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // 11. LOOP DE ANIMAÇÃO COM CONTROLE DE TAXA
    let lastTime = performance.now();
    let frameCounter = 0;
    let fpsAcc = 0;

    const renderLoop = (now) => {
      if (destroyed || isPaused) return;

      const delta = (now - lastTime) / 1000;
      lastTime = now;
      const time = now * 0.001;

      frameCounter++;
      fpsAcc += delta;
      if (fpsAcc >= 1.0) {
        setFps(Math.round(frameCounter / fpsAcc));
        frameCounter = 0;
        fpsAcc = 0;
      }

      // Ciclos de animação suaves
      const t1 = time % 6.0;
      if (t1 < 4.0) {
        p1.rightArm.rotation.x = -0.9 + Math.sin(t1 * 10) * 0.14;
      }

      const t2 = time % 4.0;
      if (t2 < 2.5) {
        p2.rightArm.rotation.x = -0.85 - Math.abs(Math.sin(t2 * 12)) * 0.15;
      }

      const t3 = (time + 1.8) % 5.0;
      if (t3 < 3.0) {
        p3.rightArm.rotation.x = -0.82 - Math.abs(Math.sin(t3 * 8)) * 0.12;
      }

      const t4 = time % 5.0;
      if (t4 < 3.5) {
        p4.rightArm.rotation.x = -0.95 + Math.sin(t4 * 4) * 0.15;
      }

      const t5 = time % 6.0;
      if (t5 > 2.0 && t5 < 3.2) {
        patty1.rotation.x = ((t5 - 2.0) / 1.2) * Math.PI;
      }

      // FSM 14s do Garçom
      const fsmTime = time % 14.0;
      if (fsmTime < 4.5) {
        setFaseGarcom("Aguardando Chamada no Salão");
        p7.root.position.copy(waiterCurve.getPointAt(0));
        p7.root.visible = false;
        waiterDish.visible = false;
      } else if (fsmTime < 8.0) {
        setFaseGarcom("Garçom em Deslocamento Seguro");
        p7.root.visible = true;
        const walkProg = (fsmTime - 4.5) / 3.5;
        p7.root.position.copy(waiterCurve.getPointAt(walkProg));
        const target = waiterCurve.getPointAt(Math.min(walkProg + 0.03, 1));
        p7.root.lookAt(target.x, 0, target.z);
        const stride = Math.sin(walkProg * 26);
        p7.leftLeg.rotation.x = stride * 0.5;
        p7.rightLeg.rotation.x = -stride * 0.5;
      } else if (fsmTime < 9.5) {
        setFaseGarcom("Passe: Coleta do Prato");
        p7.root.position.copy(waiterCurve.getPointAt(1.0));
        p7.root.lookAt(-0.3, 0, -2.8);
        p7.leftLeg.rotation.x = 0;
        p7.rightLeg.rotation.x = 0;
        if (fsmTime > 8.8) {
          platingDish.visible = false;
          waiterDish.visible = true;
          waiterDish.position.set(0, 0.98, 0.32);
        }
      } else {
        setFaseGarcom("Transporte ao Salão");
        const returnT = Math.max(1.0 - (fsmTime - 9.5) / 4.5, 0);
        p7.root.position.copy(waiterCurve.getPointAt(returnT));
        const target = waiterCurve.getPointAt(Math.max(returnT - 0.03, 0));
        p7.root.lookAt(target.x, 0, target.z);
        const stride = Math.sin((1 - returnT) * 26);
        p7.leftLeg.rotation.x = stride * 0.5;
        p7.rightLeg.rotation.x = -stride * 0.5;
        if (returnT <= 0.02) p7.root.visible = false;
      }

      // Abertura da porta por proximidade
      const dist = Math.hypot(p7.root.position.x - (-6.45), p7.root.position.z - (-1.5));
      const targetAngle = (p7.root.visible && dist < 1.8) ? Math.PI * 0.45 : 0;
      doorPivot.rotation.y = THREE.MathUtils.lerp(doorPivot.rotation.y, targetAngle, 0.1);

      // Render
      renderer.render(scene, camera);
      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);

    // 12. CLEANUP TOTAL & LIBERAÇÃO RECURSIVA DE MEMÓRIA (Traverse)
    return () => {
      destroyed = true;
      if (animId) cancelAnimationFrame(animId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      // Descarte recursivo de geometrias e materiais de toda a árvore
      scene.traverse((obj) => {
        if (obj.geometry) {
          obj.geometry.dispose();
        }
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((mat) => {
              if (mat.map) mat.map.dispose();
              mat.dispose();
            });
          } else {
            if (obj.material.map) obj.material.map.dispose();
            obj.material.dispose();
          }
        }
      });

      if (envTexture) envTexture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, []);

  // Renderização de Fallback 2D se o dispositivo móvel não suportar WebGL
  if (!hasWebGL) {
    return (
      <div className={`relative w-full aspect-[16/10] sm:aspect-[16/9.5] rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 p-6 flex flex-col items-center justify-center text-center ${className}`}>
        <div className="w-16 h-16 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-3 border border-amber-400/30">
          <ChefHat size={32} />
        </div>
        <h3 className="text-base font-bold text-white mb-1">Cozinha Industrial Operacional</h3>
        <p className="text-xs text-slate-400 max-w-sm mb-4">
          Modo de alta performance ativado para seu dispositivo. Monitoramento e POPs sanitários ativos em tempo real.
        </p>
        <div className="flex flex-wrap gap-2 justify-center">
          {estacoesSanitarias.slice(0, 4).map((est) => (
            <span key={est.id} className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700">
              {est.nome.split(':')[0]} • Conforme
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef} 
      className={`relative w-full aspect-[16/10] sm:aspect-[16/9.5] rounded-3xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl select-none group ${className}`}
    >
      <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" />

      {/* Badges de Status */}
      <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 z-20 flex items-center gap-2 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/85 border border-white/10 backdrop-blur-md shadow-lg">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-[11px] font-bold text-white tracking-wide">
            Cozinha Operacional 3D
          </span>
          <span className="text-[10px] text-amber-400 font-semibold px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20">
            RDC 216/04
          </span>
        </div>
      </div>

      <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 flex items-center gap-2 pointer-events-none">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/85 border border-white/10 backdrop-blur-md shadow-lg text-[11px] text-slate-300">
          <Clock size={12} className="text-amber-400" />
          <span className="font-semibold text-white">{faseGarcom}</span>
          <span className="text-slate-500">|</span>
          <span className="font-mono text-[10px] text-emerald-400">{fps} FPS</span>
        </div>
      </div>

      {/* Pinos Interativos */}
      {estacoesSanitarias.map((est) => {
        const Icone = est.icone;
        const ativa = estacaoAtiva?.id === est.id;

        return (
          <div
            key={est.id}
            style={{ left: `${est.x}%`, top: `${est.y}%` }}
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
          >
            <button
              type="button"
              onClick={() => setEstacaoAtiva(ativa ? null : est)}
              className={`touch-target relative flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full shadow-lg transition-all duration-300 cursor-pointer ${
                ativa 
                  ? 'bg-white text-slate-950 scale-125 ring-4 ring-amber-400 shadow-amber-500/50' 
                  : `${est.cor} text-white hover:scale-115 hover:ring-2 hover:ring-white/80 active:scale-95`
              }`}
              title={est.nome}
            >
              <Icone size={14} strokeWidth={2.5} />
            </button>

            {ativa && (
              <div className="absolute left-1/2 bottom-full mb-2 -translate-x-1/2 w-64 p-3 rounded-2xl bg-slate-900/95 border border-white/20 backdrop-blur-xl shadow-2xl z-30 text-left animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-white/10">
                  <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                    <ShieldCheck size={13} className="text-emerald-400" />
                    {est.nome}
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                    {est.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {est.desc}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
