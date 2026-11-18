import React, { useEffect, useRef, useState, useMemo } from 'react';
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
  Info,
  Maximize2
} from 'lucide-react';
import kitchenArtImg from '../../assets/kitchen-art.jpg';

/**
 * Utilitário de detecção de contexto WebGL com fallback para dispositivos sem suporte.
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
 * KitchenCanvas3D - Cozinha Industrial Interativa 3D de Alta Fidelidade (RDC 216/04)
 * 
 * Modos de Visualização:
 * 1. "living_art" (Padrão): A ilustração original em altíssima resolução trazida à vida
 *    com profundidade 3D (parallax reativo ao mouse/touch), partículas de vapor dinâmicas no fogão,
 *    ondulações de calor na chapa, brilho metálico na coifa e movimento de corte na bancada frontal.
 * 2. "three_mesh": Maquete 3D interativa procedural em Three.js r187 com iluminação de estúdio
 *    (RoomEnvironment), materiais metálicos ACESFilmic e 7 rigs de cozinheiros operando em tempo real.
 */
export default function KitchenCanvas3D({ className = "" }) {
  const containerRef = useRef(null);
  const threeCanvasRef = useRef(null);
  const fxCanvasRef = useRef(null);

  const [hasWebGL, setHasWebGL] = useState(true);
  const [visualMode, setVisualMode] = useState('living_art'); // 'living_art' | 'three_mesh'
  const [estacaoAtiva, setEstacaoAtiva] = useState(null);
  const [fps, setFps] = useState(60);

  // Parallax interativo suave com mouse
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  // 6 Estações Sanitárias Oficiais RDC 216/04 com mapeamento cirúrgico na arte e na cena
  const estacoesSanitarias = useMemo(() => [
    {
      id: 'lavagem',
      nome: 'Pia Dupla de Higienização de Panelas',
      artX: 13.5,
      artY: 64.0,
      meshX: 16,
      meshY: 65,
      icone: Droplets,
      cor: 'bg-blue-600',
      status: 'POP-01 • Água 45°C',
      temp: '45.0°C',
      desc: 'Área de lavagem de utensílios pesados. Desincrustação com detergente neutro e sanitização contínua. Separação física rigorosa da área limpa.'
    },
    {
      id: 'pre_preparo',
      nome: 'Ilha Central: Pré-Preparo de Hortifrúti',
      artX: 42.0,
      artY: 51.5,
      meshX: 43,
      meshY: 53,
      icone: ChefHat,
      cor: 'bg-emerald-600',
      status: 'Cloração 150ppm',
      temp: '18.2°C',
      desc: 'Manipulação de vegetais crus em tábua plástica verde exclusiva. Imersão por 15 minutos em solução clorada de 100 a 250 ppm.'
    },
    {
      id: 'corte_frontal',
      nome: 'Bancada Frontal: Corte e Porcionamento Frio',
      artX: 86.5,
      artY: 81.0,
      meshX: 77,
      meshY: 75,
      icone: CheckCircle2,
      cor: 'bg-teal-600',
      status: 'Mise en Place Imediato',
      temp: '16.5°C',
      desc: 'Chefe em primeiro plano cortando fatias frescas em tábua verde higienizada com faca de aço cirúrgico. Sem espera em temperatura ambiente.'
    },
    {
      id: 'fogao',
      nome: 'Linha Quente: PCC Térmico Caldeirão',
      artX: 64.8,
      artY: 41.2,
      meshX: 62,
      meshY: 42,
      icone: Flame,
      cor: 'bg-amber-600',
      status: '84.5°C • Conforme',
      temp: '84.5°C',
      desc: 'Cocção de caldos e molhos sob coifa com exaustão forçada. Garantia sanitária de temperatura no miolo superior a 70°C por mais de 2 minutos.'
    },
    {
      id: 'chapa',
      nome: 'Chapa de Cocção Rápida & Grelhados',
      artX: 77.0,
      artY: 47.8,
      meshX: 75,
      meshY: 48,
      icone: Thermometer,
      cor: 'bg-orange-600',
      status: 'Chapa a 185°C',
      temp: '185.0°C',
      desc: 'Selamento térmico de proteínas. Manuseio com espátulas individuais para evitar contaminação de alérgenos.'
    },
    {
      id: 'empratamento',
      nome: 'Bancada de Empratamento & Passe',
      artX: 43.5,
      artY: 37.8,
      meshX: 45,
      meshY: 38,
      icone: Sparkles,
      cor: 'bg-purple-600',
      status: 'Passe Ativo',
      temp: '65.0°C',
      desc: 'Finalização higiênica e liberação para o salão sem retrocesso de fluxo (conforme RDC 216/04 item 4.1.4).'
    },
    {
      id: 'refrigeradores',
      nome: 'Câmara Fria & Geladeiras Industriais',
      artX: 32.5,
      artY: 32.5,
      meshX: 25,
      meshY: 34,
      icone: Thermometer,
      cor: 'bg-cyan-600',
      status: '3.2°C • Conforme',
      temp: '3.2°C',
      desc: 'Refrigeração de laticínios e pré-preparados mantidos rigorosamente abaixo de 4°C com registro de termômetro de máxima e mínima.'
    }
  ], []);

  // =========================================================================
  // EFEITOS ESPECIAIS NA ILUSTRAÇÃO VIVA (VAPOR NO FOGÃO, LUZ METÁLICA, CORTE)
  // =========================================================================
  useEffect(() => {
    if (visualMode !== 'living_art') return;
    const canvas = fxCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = null;
    let width = (canvas.width = canvas.offsetWidth || 800);
    let height = (canvas.height = canvas.offsetHeight || 500);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth || 800;
      height = canvas.height = canvas.offsetHeight || 500;
    };
    window.addEventListener('resize', handleResize);

    // Sistema de partículas de vapor do caldeirão no fogão
    const particles = [];
    const maxParticles = 40;

    for (let i = 0; i < maxParticles; i++) {
      particles.push({
        x: 0.648 * width + (Math.random() - 0.5) * 16,
        y: 0.415 * height + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.8 - Math.random() * 1.2,
        size: 5 + Math.random() * 8,
        maxSize: 22 + Math.random() * 14,
        alpha: 0.05 + Math.random() * 0.25,
        life: Math.random()
      });
    }

    let lastTime = performance.now();
    let frameCount = 0;
    let fpsTimer = 0;

    const renderFx = (now) => {
      const delta = (now - lastTime) / 1000;
      lastTime = now;
      const time = now * 0.001;

      frameCount++;
      fpsTimer += delta;
      if (fpsTimer >= 1.0) {
        setFps(Math.round(frameCount / fpsTimer));
        frameCount = 0;
        fpsTimer = 0;
      }

      ctx.clearRect(0, 0, width, height);

      // 1. Partículas de Vapor Suave subindo do caldeirão sob a coifa
      const potX = 0.648 * width;
      const potY = 0.415 * height;

      particles.forEach((p) => {
        p.life += delta * 0.45;
        if (p.life >= 1.0) {
          p.life = 0;
          p.x = potX + (Math.random() - 0.5) * 18;
          p.y = potY + (Math.random() - 0.5) * 6;
          p.size = 5 + Math.random() * 8;
        }

        p.x += p.vx + Math.sin(time * 3 + p.y * 0.05) * 0.25;
        p.y += p.vy;
        p.size += delta * 14;

        const currentAlpha = Math.sin(p.life * Math.PI) * p.alpha;

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        grad.addColorStop(0, `rgba(255, 255, 255, ${currentAlpha * 0.9})`);
        grad.addColorStop(0.5, `rgba(240, 245, 255, ${currentAlpha * 0.4})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // 2. Brilho Rítmico de Corte da Faca na Bancada Frontal (x ~ 86.5%, y ~ 82%)
      const knifeX = 0.865 * width;
      const knifeY = 0.825 * height;
      const cutPulse = Math.sin(time * 6.0);
      if (cutPulse > 0.4) {
        const sheenIntensity = (cutPulse - 0.4) * 0.8;
        ctx.save();
        ctx.translate(knifeX, knifeY);
        ctx.rotate(-0.35);

        const sheenGrad = ctx.createLinearGradient(-35, -2, 35, 2);
        sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        sheenGrad.addColorStop(0.5, `rgba(255, 255, 255, ${sheenIntensity * 0.75})`);
        sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.fillStyle = sheenGrad;
        ctx.fillRect(-35, -3, 70, 6);
        ctx.restore();
      }

      // 3. Brilho Metálico Suave varrendo a Coifa Inox (x ~ 72%, y ~ 20%)
      const hoodSheenPos = ((Math.sin(time * 0.6) + 1) / 2) * (width * 0.4) + width * 0.55;
      const hoodGrad = ctx.createLinearGradient(hoodSheenPos - 60, 0, hoodSheenPos + 60, 0);
      hoodGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      hoodGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.08)');
      hoodGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = hoodGrad;
      ctx.fillRect(width * 0.52, height * 0.08, width * 0.46, height * 0.22);

      // 4. Cintilação de Calor na Chapa Quente (x ~ 77%, y ~ 47%)
      const chapaX = 0.77 * width;
      const chapaY = 0.47 * height;
      const heatFlicker = Math.sin(time * 8.0) * 0.04 + 0.06;
      const chapaGrad = ctx.createRadialGradient(chapaX, chapaY, 2, chapaX, chapaY, 32);
      chapaGrad.addColorStop(0, `rgba(255, 240, 200, ${heatFlicker})`);
      chapaGrad.addColorStop(1, 'rgba(255, 200, 150, 0)');
      ctx.fillStyle = chapaGrad;
      ctx.beginPath();
      ctx.arc(chapaX, chapaY, 32, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(renderFx);
    };

    animId = requestAnimationFrame(renderFx);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [visualMode]);

  // =========================================================================
  // MODO THREE.JS: MAQUETE 3D COM 7 RIGS E ROOMENVIRONMENT
  // =========================================================================
  useEffect(() => {
    if (visualMode !== 'three_mesh') return;
    if (!isWebGLAvailable()) {
      setHasWebGL(false);
      return;
    }

    const container = containerRef.current;
    const canvas = threeCanvasRef.current;
    if (!container || !canvas) return;

    let animId = null;
    let destroyed = false;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 80);
    camera.position.set(1.4, 1.82, 3.35);
    camera.lookAt(-0.35, 1.25, -0.7);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
        precision: 'mediump'
      });
    } catch (e) {
      console.warn("Falha ao inicializar WebGLRenderer:", e);
      setHasWebGL(false);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // RoomEnvironment para reflexos fiéis de aço inoxidável
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTexture = pmremGenerator.fromScene(roomEnv).texture;
    scene.environment = envTexture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Materiais Metálicos e Sanitários
    const matInox = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.28 });
    const matInoxEscovado = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.60, roughness: 0.35 });
    const matInoxEscuro = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.60, roughness: 0.38 });
    const matPiso = new THREE.MeshStandardMaterial({ color: 0xcfd8dc, roughness: 0.45, metalness: 0.12 });
    const matRalo = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 });
    const matParede = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.05 });
    const matTeto = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 });
    
    // Uniformes Brancos Impecáveis e Rigs
    const matDolma = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
    const matAvental = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88 });
    const matTouca = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
    const matSapato = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75, metalness: 0.1 });
    const matPele1 = new THREE.MeshStandardMaterial({ color: 0xdf9b76, roughness: 0.65 });
    const matPele2 = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.65 });
    const matPele3 = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.65 });
    const matTabuaVerde = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.40 });
    const matPepino = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35 });
    const matCarne = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 });
    const matFaca = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.85, roughness: 0.15 });

    // Iluminação Clara de Estúdio
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.5);
    scene.add(hemiLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1.6);
    mainLight.position.set(-6, 12, 8);
    mainLight.castShadow = true;
    scene.add(mainLight);

    const hoodTaskLight = new THREE.PointLight(0xfffbeb, 1.8, 6.0);
    hoodTaskLight.position.set(2.4, 2.3, -0.8);
    scene.add(hoodTaskLight);

    // Estrutura da Sala
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 12).rotateX(-Math.PI / 2), matPiso);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Ralos lineares longitudinais
    [-1.4, 1.5].forEach((rx) => {
      const ralo = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.008, 9.5), matRalo);
      ralo.position.set(rx, 0.004, -0.2);
      scene.add(ralo);
    });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.4, 0.15), matParede);
    backWall.position.set(0, 2.2, -4.6);
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.15, 4.4, 12), matParede);
    leftWall.position.set(-5.6, 2.2, 0);
    scene.add(leftWall);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(16, 12).rotateX(Math.PI / 2), matTeto);
    ceiling.position.set(0, 3.8, 0);
    scene.add(ceiling);

    // Armários e Dutos Superiores Inox
    const upperCabinets = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.6, 6.5, 4, 0.02), matInoxEscovado);
    upperCabinets.position.set(-5.3, 3.3, 0.2);
    scene.add(upperCabinets);

    // Helper: Fabricação de Bancadas Industriais Inox
    function createBench(bWidth, bDepth, bHeight = 0.88, hasShelf = true) {
      const grp = new THREE.Group();
      const top = new THREE.Mesh(new RoundedBoxGeometry(bWidth, 0.07, bDepth, 4, 0.02), matInox);
      top.position.y = bHeight - 0.035;
      top.castShadow = true;
      grp.add(top);

      const legH = bHeight - 0.07;
      const legGeo = new THREE.CylinderGeometry(0.022, 0.022, legH, 12);
      const ox = bWidth / 2 - 0.06;
      const oz = bDepth / 2 - 0.06;

      [[-ox, -oz], [ox, -oz], [-ox, oz], [ox, oz]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, matInox);
        leg.position.set(lx, legH / 2, lz);
        grp.add(leg);
      });

      if (hasShelf) {
        const shelf = new THREE.Mesh(new RoundedBoxGeometry(bWidth - 0.08, 0.02, bDepth - 0.08, 4, 0.01), matInoxEscuro);
        shelf.position.y = 0.22;
        grp.add(shelf);
      }
      return grp;
    }

    // Bancadas e Estações
    const frontPrep = new THREE.Group();
    frontPrep.position.set(1.4, 0, 2.3);
    frontPrep.rotation.y = -0.15;
    frontPrep.add(createBench(1.9, 0.88, 0.88, true));
    const boardFront = new THREE.Mesh(new RoundedBoxGeometry(0.65, 0.035, 0.42, 4, 0.02), matTabuaVerde);
    boardFront.position.set(-0.25, 0.89, -0.05);
    frontPrep.add(boardFront);
    for (let i = 0; i < 7; i++) {
      const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.015, 12), matPepino);
      pep.position.set(-0.35 + i * 0.045, 0.915, -0.05 + (i % 2) * 0.02);
      frontPrep.add(pep);
    }
    scene.add(frontPrep);

    const sinkStation = new THREE.Group();
    sinkStation.position.set(-3.2, 0, 1.2);
    sinkStation.add(createBench(2.4, 0.95, 0.88, true));
    const bowlGeo = new RoundedBoxGeometry(0.75, 0.38, 0.68, 4, 0.03);
    const bowlL = new THREE.Mesh(bowlGeo, matInoxEscuro);
    bowlL.position.set(-0.4, 0.65, 0);
    sinkStation.add(bowlL);
    const bowlR = new THREE.Mesh(bowlGeo, matInoxEscuro);
    bowlR.position.set(0.55, 0.65, 0);
    sinkStation.add(bowlR);
    scene.add(sinkStation);

    const centerIsland = new THREE.Group();
    centerIsland.position.set(-0.35, 0, 0.2);
    centerIsland.add(createBench(2.6, 1.25, 0.88, true));
    const boardCenter = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.03, 0.38, 4, 0.02), matTabuaVerde);
    boardCenter.position.set(-0.6, 0.89, 0.25);
    centerIsland.add(boardCenter);
    scene.add(centerIsland);

    const hotLine = new THREE.Group();
    hotLine.position.set(2.4, 0, -0.9);
    const stove = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.88, 1.15, 4, 0.04), matInoxEscuro);
    stove.position.set(0, 0.44, -1.25);
    hotLine.add(stove);
    const stockpot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.45, 20), matInox);
    stockpot.position.set(0, 1.1, -1.25);
    hotLine.add(stockpot);

    const griddle = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.88, 1.05, 4, 0.04), matInoxEscovado);
    griddle.position.set(0, 0.44, 0.0);
    hotLine.add(griddle);

    const fryer = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.88, 0.85, 4, 0.04), matInoxEscuro);
    fryer.position.set(0, 0.44, 1.1);
    hotLine.add(fryer);

    const hood = new THREE.Mesh(new RoundedBoxGeometry(1.35, 0.55, 3.8, 4, 0.04), matInox);
    hood.position.set(0, 2.7, -0.1);
    hotLine.add(hood);
    scene.add(hotLine);

    const fridge1 = new THREE.Mesh(new RoundedBoxGeometry(1.3, 2.3, 0.85, 4, 0.04), matInox);
    fridge1.position.set(-2.0, 1.15, -4.1);
    scene.add(fridge1);

    const fridge2 = new THREE.Mesh(new RoundedBoxGeometry(1.3, 2.3, 0.85, 4, 0.04), matInox);
    fridge2.position.set(-0.55, 1.15, -4.1);
    scene.add(fridge2);

    // Rig dos Personagens
    function createChefRig(skinMat, heightScale = 1.0) {
      const root = new THREE.Group();
      const pelvis = new THREE.Group();
      pelvis.position.y = 0.86 * heightScale;
      root.add(pelvis);

      const spine = new THREE.Group();
      spine.position.y = 0.08 * heightScale;
      pelvis.add(spine);

      const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.24, 6, 12), matDolma);
      chest.position.y = 0.16 * heightScale;
      chest.castShadow = true;
      spine.add(chest);

      const apron = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.60, 0.03, 4, 0.015), matAvental);
      apron.position.set(0, -0.06 * heightScale, 0.12 * heightScale);
      spine.add(apron);

      const neck = new THREE.Group();
      neck.position.y = 0.32 * heightScale;
      spine.add(neck);

      const head = new THREE.Group();
      neck.add(head);

      const face = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), skinMat);
      face.position.y = 0.10 * heightScale;
      head.add(face);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), matTouca);
      cap.position.set(0, 0.14 * heightScale, -0.01);
      head.add(cap);

      const rightArm = new THREE.Group();
      rightArm.position.set(0.20 * heightScale, 0.26 * heightScale, 0);
      spine.add(rightArm);
      const rArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 6, 12), matDolma);
      rArmMesh.position.y = -0.10 * heightScale;
      rightArm.add(rArmMesh);

      const rightForearm = new THREE.Group();
      rightForearm.position.y = -0.20 * heightScale;
      rightArm.add(rightForearm);
      const rForeMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.15, 6, 12), matDolma);
      rForeMesh.position.y = -0.09 * heightScale;
      rightForearm.add(rForeMesh);

      const leftArm = new THREE.Group();
      leftArm.position.set(-0.20 * heightScale, 0.26 * heightScale, 0);
      spine.add(leftArm);
      const lArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 6, 12), matDolma);
      lArmMesh.position.y = -0.10 * heightScale;
      leftArm.add(lArmMesh);

      const leftForearm = new THREE.Group();
      leftForearm.position.y = -0.20 * heightScale;
      leftArm.add(leftForearm);
      const lForeMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.15, 6, 12), matDolma);
      lForeMesh.position.y = -0.09 * heightScale;
      leftForearm.add(lForeMesh);

      return { root, spine, head, rightArm, rightForearm, leftArm, leftForearm };
    }

    const chefForeground = createChefRig(matPele1, 0.98);
    chefForeground.root.position.set(1.28, 0, 1.82);
    chefForeground.root.rotation.y = -0.35;
    const knifeFront = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.005, 0.28), matFaca);
    knifeFront.position.set(0, -0.18, 0.12);
    chefForeground.rightForearm.add(knifeFront);
    scene.add(chefForeground.root);

    const chefDishwasher = createChefRig(matPele3, 1.02);
    chefDishwasher.root.position.set(-2.7, 0, 0.85);
    chefDishwasher.root.rotation.y = 0.2;
    scene.add(chefDishwasher.root);

    const chefCenter = createChefRig(matPele2, 0.96);
    chefCenter.root.position.set(-0.45, 0, 0.45);
    chefCenter.root.rotation.y = 0.35;
    scene.add(chefCenter.root);

    const chefStove = createChefRig(matPele2, 1.04);
    chefStove.root.position.set(1.85, 0, -2.15);
    chefStove.root.rotation.y = Math.PI / 2;
    scene.add(chefStove.root);

    let lastTime = performance.now();

    const renderLoop = (now) => {
      if (destroyed) return;
      const time = now * 0.001;

      const cutSpeed = time * 7.0;
      chefForeground.rightArm.rotation.x = -0.85 + Math.sin(cutSpeed) * 0.18;
      chefForeground.rightForearm.rotation.x = -0.45 + Math.abs(Math.sin(cutSpeed)) * 0.22;

      const washSpeed = time * 5.0;
      chefDishwasher.rightArm.rotation.x = -0.9 + Math.sin(washSpeed) * 0.14;
      chefDishwasher.leftArm.rotation.x = -0.85 + Math.cos(washSpeed) * 0.14;

      const stirSpeed = time * 4.2;
      chefStove.rightArm.rotation.x = -0.92 + Math.sin(stirSpeed) * 0.15;
      chefStove.rightArm.rotation.z = Math.cos(stirSpeed) * 0.15;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);

    return () => {
      destroyed = true;
      if (animId) cancelAnimationFrame(animId);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      });
      if (envTexture) envTexture.dispose();
      renderer.dispose();
    };
  }, [visualMode]);

  const handleMouseMove = (e) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({
      x: THREE.MathUtils.clamp(nx, -1, 1),
      y: THREE.MathUtils.clamp(ny, -1, 1)
    });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  return (
    <div 
      ref={containerRef} 
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative w-full aspect-[16/10] sm:aspect-[16/9.5] rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/90 shadow-xl select-none group perspective-1000 ${className}`}
    >
      {/* 1. MODO LIVING ART (ARTE ORIGINAL EM ALTA RESOLUÇÃO COM PROFUNDIDADE 3D) */}
      {visualMode === 'living_art' && (
        <div 
          className="relative w-full h-full overflow-hidden transition-transform duration-300 ease-out"
          style={{
            transform: `perspective(1000px) rotateY(${tilt.x * 2.8}deg) rotateX(${-tilt.y * 2.2}deg) scale3d(1.025, 1.025, 1.025)`,
            transformStyle: 'preserve-3d'
          }}
        >
          <img 
            src={kitchenArtImg} 
            alt="Cozinha Industrial Operacional RDC 216/04"
            className="w-full h-full object-cover object-center pointer-events-none select-none filter contrast-[1.03] brightness-[1.01]"
          />

          <canvas 
            ref={fxCanvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10 pointer-events-none" />
        </div>
      )}

      {/* 2. MODO THREE.JS MESH (MAQUETE 3D INTERATIVA EM TEMPO REAL) */}
      {visualMode === 'three_mesh' && (
        <canvas 
          ref={threeCanvasRef} 
          className="w-full h-full block cursor-grab active:cursor-grabbing" 
        />
      )}

      {/* BADGES SUPERIORES & TOGGLE DE MODO */}
      <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 z-20 flex items-center gap-2 pointer-events-auto">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/95 border border-slate-200/90 backdrop-blur-md shadow-sm">
          <button
            type="button"
            onClick={() => setVisualMode('living_art')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all flex items-center gap-1.5 cursor-pointer ${
              visualMode === 'living_art'
                ? 'bg-gradient-to-r from-[#ff9d0a] to-[#b86e00] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Sparkles size={12} />
            <span>Arte Original Animada</span>
          </button>

          <button
            type="button"
            onClick={() => setVisualMode('three_mesh')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all flex items-center gap-1.5 cursor-pointer ${
              visualMode === 'three_mesh'
                ? 'bg-gradient-to-r from-[#ff9d0a] to-[#b86e00] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Layers size={12} />
            <span>Maquete 3D WebGL</span>
          </button>
        </div>
      </div>

      {/* Indicador de FPS e Status Sanitário */}
      <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 flex items-center gap-2 pointer-events-none">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 border border-slate-200/90 backdrop-blur-md shadow-sm text-[10px] text-slate-700 font-bold">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span>RDC 216/04</span>
          <span className="text-slate-300">|</span>
          <span className="font-mono text-emerald-700">{fps} FPS</span>
        </div>
      </div>

      {/* PINOS INTERATIVOS DE INSPEÇÃO SANITÁRIA (RDC 216/04) */}
      {estacoesSanitarias.map((est) => {
        const Icone = est.icone;
        const ativa = estacaoAtiva?.id === est.id;
        const posX = visualMode === 'living_art' ? est.artX : est.meshX;
        const posY = visualMode === 'living_art' ? est.artY : est.meshY;

        return (
          <div
            key={est.id}
            style={{ left: `${posX}%`, top: `${posY}%` }}
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
          >
            <button
              type="button"
              onClick={() => setEstacaoAtiva(ativa ? null : est)}
              className={`relative flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full shadow-lg transition-all duration-300 cursor-pointer ${
                ativa 
                  ? 'bg-amber-500 text-white scale-125 ring-4 ring-amber-300 shadow-amber-500/50' 
                  : `${est.cor} text-white hover:scale-115 hover:ring-2 hover:ring-white active:scale-95`
              }`}
              title={`${est.nome} • Clique para ver parâmetros de qualidade`}
            >
              <Icone size={14} strokeWidth={2.4} />
              <span className="absolute -inset-1 rounded-full animate-ping opacity-30 bg-inherit pointer-events-none" />
            </button>

            {ativa && (
              <div className="absolute left-1/2 bottom-full mb-2 -translate-x-1/2 w-64 p-3.5 rounded-2xl bg-white/98 border border-slate-200 shadow-2xl z-30 text-left animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                  <span className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5 truncate">
                    <ShieldCheck size={13} className="text-emerald-600 shrink-0" />
                    {est.nome}
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold shrink-0">
                    {est.temp}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed font-medium mb-2">
                  {est.desc}
                </p>
                <div className="flex items-center justify-between text-[9px] font-bold text-amber-950 bg-[#faf8f5] px-2 py-1 rounded-lg border border-[#ffefd6]">
                  <span>Padrão de Conformidade:</span>
                  <span className="text-emerald-700">{est.status}</span>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Legenda Flutuante no Rodapé */}
      <div className="absolute bottom-2.5 inset-x-3 sm:inset-x-4 z-20 pointer-events-none flex items-center justify-between text-[10px] text-white/90 drop-shadow-md">
        <span className="flex items-center gap-1 bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10 font-medium">
          <Eye size={12} className="text-amber-400" />
          {visualMode === 'living_art' 
            ? 'Perspectiva 3D com Parallax Ativo • Mova o cursor' 
            : 'Câmera em Perspectiva Humana (Three.js WebGL)'}
        </span>
        <span className="hidden sm:inline bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10 font-bold text-amber-300">
          7 Postos em Movimento Contínuo
        </span>
      </div>
    </div>
  );
}
