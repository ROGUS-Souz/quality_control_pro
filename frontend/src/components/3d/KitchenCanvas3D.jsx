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
  Eye,
  Info,
  RotateCcw
} from 'lucide-react';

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
 * Cena 100% 3D WebGL (Three.js r187):
 * - Iluminação de estúdio realista (RoomEnvironment, ACESFilmic Tone Mapping, sombras suaves PCFSoft)
 * - Perspectiva humana a nível dos olhos (altura ~1.8m), enquadrando toda a profundidade operacional
 * - 7 profissionais em uniforme sanitário branco (dolmã, touca, avental, sapatos emborrachados) em ação contínua
 * - Detalhamento completo de equipamentos: bancadas inox com bordas marinadas, coifa industrial com dutos,
 *   fogão 6 bocas com caldeirão e partículas de vapor, chapa de grelhados, fritadeiras duplas, pias profundas,
 *   geladeiras comerciais verticais com display digital e ralos grelhados no piso.
 * - Pinos 3D com projeção interativa para auditoria de POPs da RDC 216/04.
 */
export default function KitchenCanvas3D({ className = "" }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const [hasWebGL, setHasWebGL] = useState(true);
  const [estacaoAtiva, setEstacaoAtiva] = useState(null);
  const [fps, setFps] = useState(60);

  // 6 Estações Sanitárias Oficiais RDC 216/04 ancoradas às coordenadas 3D do mundo
  const estacoesSanitarias = useMemo(() => [
    {
      id: 'lavagem',
      nome: 'Pia Dupla de Higienização de Panelas',
      worldPos: new THREE.Vector3(-3.1, 1.15, 1.1),
      icone: Droplets,
      cor: 'bg-blue-600',
      status: 'POP-01 • Água 45°C',
      temp: '45.0°C',
      desc: 'Pia dupla inox profunda para desincrustação e desinfecção de utensílios pesados. Fluxo unidirecional para prevenir contaminação cruzada.'
    },
    {
      id: 'pre_preparo',
      nome: 'Ilha Central: Pré-Preparo de Hortifrúti',
      worldPos: new THREE.Vector3(-0.4, 1.1, 0.4),
      icone: ChefHat,
      cor: 'bg-emerald-600',
      status: 'Cloração 150ppm',
      temp: '18.2°C',
      desc: 'Manipulação de vegetais crus em tábua plástica verde exclusiva. Imersão por 15 minutos em solução clorada de 100 a 250 ppm.'
    },
    {
      id: 'corte_frontal',
      nome: 'Bancada Frontal: Corte e Porcionamento Frio',
      worldPos: new THREE.Vector3(1.3, 1.12, 1.9),
      icone: CheckCircle2,
      cor: 'bg-teal-600',
      status: 'Mise en Place Imediato',
      temp: '16.5°C',
      desc: 'Chefe em primeiro plano cortando fatias frescas com faca de aço cirúrgico e tábua higienizada. Porcionamento imediato para cocção.'
    },
    {
      id: 'fogao',
      nome: 'Linha Quente: PCC Térmico Caldeirão',
      worldPos: new THREE.Vector3(2.35, 1.35, -2.1),
      icone: Flame,
      cor: 'bg-amber-600',
      status: '84.5°C • Conforme',
      temp: '84.5°C',
      desc: 'Cocção de caldos sob coifa com exaustão centrífuga contínua. Garantia sanitária de temperatura no miolo superior a 70°C por mais de 2 minutos.'
    },
    {
      id: 'chapa',
      nome: 'Chapa de Cocção Rápida & Grelhados',
      worldPos: new THREE.Vector3(2.35, 1.25, -0.9),
      icone: Thermometer,
      cor: 'bg-orange-600',
      status: 'Chapa a 185°C',
      temp: '185.0°C',
      desc: 'Selamento térmico de proteínas. Manuseio com espátulas individuais para evitar transferência de alérgenos.'
    },
    {
      id: 'empratamento',
      nome: 'Bancada de Empratamento & Passe',
      worldPos: new THREE.Vector3(-0.35, 1.15, -1.5),
      icone: Sparkles,
      cor: 'bg-purple-600',
      status: 'Passe Ativo',
      temp: '65.0°C',
      desc: 'Finalização higiênica e liberação imediata para o salão sem retrocesso de fluxo (conforme item 4.1.4 da RDC 216/04).'
    },
    {
      id: 'refrigeradores',
      nome: 'Câmara Fria & Geladeiras Comerciais',
      worldPos: new THREE.Vector3(-1.3, 1.8, -4.0),
      icone: Thermometer,
      cor: 'bg-cyan-600',
      status: '3.2°C • Conforme',
      temp: '3.2°C',
      desc: 'Câmaras de refrigeração para laticínios e pré-preparados mantidos rigorosamente abaixo de 4°C com registro diário de máxima e mínima.'
    }
  ], []);

  // Coordenadas 2D projetadas via refs diretas (zero re-render React a 60fps)
  const pinRefs = useRef({});

  useEffect(() => {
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

    let width = container.clientWidth || 800;
    let height = container.clientHeight || 500;

    // 1. CENA COM AMBIENTE CLARO DE ESTÚDIO GASTRONÔMICO
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);

    // 2. CÂMERA EM PERSPECTIVA HUMANA DIAGONAL CINEMATOGRÁFICA
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 80);
    const baseCamPos = new THREE.Vector3(1.35, 1.82, 3.45);
    const targetCamLook = new THREE.Vector3(-0.30, 1.25, -0.65);
    camera.position.copy(baseCamPos);
    camera.lookAt(targetCamLook);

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
    renderer.toneMappingExposure = 1.30;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    // RoomEnvironment para reflexos fiéis de aço inoxidável e azulejos
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envRenderTarget = pmremGenerator.fromScene(roomEnv);
    const envTexture = envRenderTarget.texture;
    scene.environment = envTexture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3. TEXTURAS PROCEDURAIS RICAS
    function createTileTexture() {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      // Azulejos brancos limpos com brilho acetinado
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.5;
      const step = 64;
      for (let x = 0; x <= 512; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
        ctx.stroke();
      }
      for (let y = 0; y <= 512; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(8, 4);
      return tex;
    }

    function createFloorTexture() {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      // Piso epóxi cinza acetinado antiderrapante com textura sutil
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        ctx.fillStyle = Math.random() > 0.5 ? '#94a3b8' : '#e2e8f0';
        ctx.fillRect(x, y, 2.5, 2.5);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(12, 12);
      return tex;
    }

    const tileTexture = createTileTexture();
    const floorTexture = createFloorTexture();

    // MATERIAIS SANITÁRIOS E METÁLICOS RDC 216/04
    const matInoxPolido = new THREE.MeshStandardMaterial({ 
      color: 0xf1f5f9, 
      metalness: 0.88, 
      roughness: 0.18,
      envMapIntensity: 1.2
    });
    const matInoxEscovado = new THREE.MeshStandardMaterial({ 
      color: 0xd1d5db, 
      metalness: 0.75, 
      roughness: 0.30,
      envMapIntensity: 1.0
    });
    const matInoxEscuro = new THREE.MeshStandardMaterial({ 
      color: 0x334155, 
      metalness: 0.65, 
      roughness: 0.40 
    });
    const matPiso = new THREE.MeshStandardMaterial({ 
      color: 0xcfd8dc, 
      roughness: 0.38, 
      metalness: 0.15, 
      map: floorTexture 
    });
    const matRalo = new THREE.MeshStandardMaterial({ 
      color: 0x64748b, 
      metalness: 0.85, 
      roughness: 0.25 
    });
    const matParede = new THREE.MeshStandardMaterial({ 
      color: 0xf8fafc, 
      roughness: 0.25, 
      metalness: 0.08, 
      map: tileTexture 
    });
    const matTeto = new THREE.MeshStandardMaterial({ 
      color: 0xe2e8f0, 
      roughness: 0.85 
    });
    const matLed = new THREE.MeshBasicMaterial({ color: 0xffffff });
    
    // Uniformes Brancos e Vestimentas
    const matDolma = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.80 });
    const matBotao = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.40, metalness: 0.5 });
    const matAvental = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.86 });
    const matTouca = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.90 });
    const matSapato = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.70, metalness: 0.1 });
    
    // Tons de Pele Variados
    const matPele1 = new THREE.MeshStandardMaterial({ color: 0xdf9b76, roughness: 0.60 });
    const matPele2 = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.60 });
    const matPele3 = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.60 });

    // Insumos e Utensílios
    const matTabuaVerde = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 });
    const matTabuaVermelha = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const matPepino = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.30 });
    const matPepinoMiolo = new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.40 });
    const matTomate = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 });
    const matCenoura = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.30 });
    const matCarne = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.55 });
    const matPrato = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.10, metalness: 0.15 });
    const matComida = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.50 });
    const matFaca = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.92, roughness: 0.12 });
    const matCaboFaca = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });

    // 4. SISTEMA DE ILUMINAÇÃO DE ESTÚDIO GASTRONÔMICO
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.4);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.8);
    keyLight.position.set(-6, 12, 7);
    keyLight.castShadow = true;
    keyLight.shadow.bias = -0.0003;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -9;
    scene.add(keyLight);

    // Luz de preenchimento quente sob a coifa industrial
    const hoodLight = new THREE.PointLight(0xffedd5, 1.9, 6.5);
    hoodLight.position.set(2.35, 2.3, -0.8);
    scene.add(hoodLight);

    // 5. ARQUITETURA DA SALA DE COZINHA PROFISSIONAL
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 12).rotateX(-Math.PI / 2), matPiso);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Dois ralos lineares longitudinais paralelos com grelha inox
    [-1.4, 1.5].forEach((rx) => {
      const raloBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.01, 9.8), matInoxEscuro);
      raloBase.position.set(rx, 0.005, -0.2);
      scene.add(raloBase);

      // Grelha com barras transversais de aço inox
      for (let z = -4.8; z <= 4.6; z += 0.28) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.008, 0.06), matRalo);
        slat.position.set(rx, 0.01, z);
        scene.add(slat);
      }
    });

    // Parede do Fundo
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.4, 0.15), matParede);
    backWall.position.set(0, 2.2, -4.6);
    backWall.receiveShadow = true;
    scene.add(backWall);

    // Parede da Esquerda (com azulejos)
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.15, 4.4, 12), matParede);
    leftWall.position.set(-5.6, 2.2, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    // Teto com luminárias embutidas
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(16, 12).rotateX(Math.PI / 2), matTeto);
    ceiling.position.set(0, 3.8, 0);
    scene.add(ceiling);

    // Luminárias de teto embutidas com painéis LED
    const ledPositions = [
      [-2.5, -2.2], [1.5, -2.2],
      [-2.5, 0.4], [1.5, 0.4],
      [-2.5, 2.5], [1.5, 2.5]
    ];
    ledPositions.forEach(([lx, lz]) => {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.6).rotateX(Math.PI / 2), matLed);
      panel.position.set(lx, 3.79, lz);
      scene.add(panel);

      const pLight = new THREE.PointLight(0xffffff, 0.65, 7.5);
      pLight.position.set(lx, 3.55, lz);
      scene.add(pLight);
    });

    // Armários e Dutos Superiores de Aço Inox
    const upperCabinets = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.65, 6.8, 4, 0.02), matInoxEscovado);
    upperCabinets.position.set(-5.3, 3.25, 0.2);
    scene.add(upperCabinets);

    const backUpperDuct = new THREE.Mesh(new RoundedBoxGeometry(3.8, 0.75, 0.65, 4, 0.02), matInoxEscovado);
    backUpperDuct.position.set(-0.8, 3.25, -4.2);
    scene.add(backUpperDuct);

    // Helper: Fabricação de Bancadas Industriais Inox de Alta Fidelidade
    function createIndustrialBench(bWidth, bDepth, bHeight = 0.88, hasShelf = true) {
      const grp = new THREE.Group();

      // Tampo com borda marinada (previne escorrimento de líquidos conforme RDC 216)
      const top = new THREE.Mesh(new RoundedBoxGeometry(bWidth, 0.07, bDepth, 4, 0.015), matInoxPolido);
      top.position.y = bHeight - 0.035;
      top.castShadow = true;
      top.receiveShadow = true;
      grp.add(top);

      // Pernas tubulares e pés niveladores reguláveis
      const legH = bHeight - 0.07;
      const legGeo = new THREE.CylinderGeometry(0.024, 0.024, legH, 14);
      const footGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.025, 14);
      const ox = bWidth / 2 - 0.07;
      const oz = bDepth / 2 - 0.07;

      [[-ox, -oz], [ox, -oz], [-ox, oz], [ox, oz]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, matInoxEscovado);
        leg.position.set(lx, legH / 2, lz);
        leg.castShadow = true;
        grp.add(leg);

        const foot = new THREE.Mesh(footGeo, matInoxEscuro);
        foot.position.set(lx, 0.012, lz);
        grp.add(foot);
      });

      if (hasShelf) {
        const shelf = new THREE.Mesh(new RoundedBoxGeometry(bWidth - 0.10, 0.022, bDepth - 0.10, 4, 0.01), matInoxEscovado);
        shelf.position.y = 0.22;
        shelf.receiveShadow = true;
        grp.add(shelf);
      }
      return grp;
    }

    // 6. ESTAÇÃO 1: BANCADA FRONTAL DIREITA (CORTE DE PEPINO EM PRIMEIRO PLANO)
    const frontPrep = new THREE.Group();
    frontPrep.position.set(1.4, 0, 2.3);
    frontPrep.rotation.y = -0.15;
    frontPrep.add(createIndustrialBench(1.95, 0.90, 0.88, true));

    // Tábua verde de polietileno em primeiro plano
    const boardFront = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.035, 0.44, 4, 0.02), matTabuaVerde);
    boardFront.position.set(-0.25, 0.89, -0.05);
    boardFront.castShadow = true;
    frontPrep.add(boardFront);

    // Rodelas e pedaços de pepino sobre a tábua
    const cucumberPieces = [];
    for (let i = 0; i < 8; i++) {
      const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 14), matPepino);
      pep.position.set(-0.36 + i * 0.044, 0.915, -0.05 + (i % 2) * 0.025);
      pep.castShadow = true;
      frontPrep.add(pep);
      cucumberPieces.push(pep);
    }
    // Parte inteira do pepino ao lado
    const uncutCucumber = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 14), matPepino);
    uncutCucumber.rotation.z = Math.PI / 2;
    uncutCucumber.position.set(-0.02, 0.92, 0.08);
    frontPrep.add(uncutCucumber);

    scene.add(frontPrep);

    // 7. ESTAÇÃO 2: PIA DUPLA DE LAVAGEM & HIGIENIZAÇÃO (ESQUERDA)
    const sinkStation = new THREE.Group();
    sinkStation.position.set(-3.2, 0, 1.2);
    sinkStation.add(createIndustrialBench(2.45, 0.95, 0.88, true));

    // Duas cubas profundas de aço inoxidável
    const sinkBowlGeo = new RoundedBoxGeometry(0.76, 0.38, 0.68, 4, 0.03);
    const bowlL = new THREE.Mesh(sinkBowlGeo, matInoxEscuro);
    bowlL.position.set(-0.42, 0.65, 0);
    sinkStation.add(bowlL);

    const bowlR = new THREE.Mesh(sinkBowlGeo, matInoxEscuro);
    bowlR.position.set(0.55, 0.65, 0);
    sinkStation.add(bowlR);

    // Torneira pescoço de ganso com misturador
    const faucetArch = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 12, 18, Math.PI), matInoxPolido);
    faucetArch.position.set(0.07, 1.20, -0.25);
    faucetArch.rotation.z = Math.PI / 2;
    sinkStation.add(faucetArch);

    // Panela inox grande na cuba sendo esfregada
    const washingPan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.14, 18), matInoxPolido);
    washingPan.position.set(0.55, 0.88, 0);
    sinkStation.add(washingPan);

    // Escorredor lateral com pratos limpos
    const drainerRack = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.26, 0.76, 4, 0.02), matInoxEscovado);
    drainerRack.position.set(-0.95, 1.0, 0);
    sinkStation.add(drainerRack);

    // Lixeira de pedal inox
    const trashBin = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.72, 0.42, 4, 0.03), matInoxEscuro);
    trashBin.position.set(-1.18, 0.36, 1.08);
    sinkStation.add(trashBin);

    scene.add(sinkStation);

    // 8. ESTAÇÃO 3: ILHA CENTRAL DE PRÉ-PREPARO
    const centerIsland = new THREE.Group();
    centerIsland.position.set(-0.35, 0, 0.2);
    centerIsland.add(createIndustrialBench(2.65, 1.28, 0.88, true));

    // Tábuas de corte plásticas coloridas (Verde = Hortifrúti, Vermelha = Carnes Cruas)
    const boardCenterGreen = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.03, 0.38, 4, 0.02), matTabuaVerde);
    boardCenterGreen.position.set(-0.6, 0.89, 0.28);
    centerIsland.add(boardCenterGreen);

    const boardCenterRed = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.03, 0.38, 4, 0.02), matTabuaVermelha);
    boardCenterRed.position.set(0.6, 0.89, 0.28);
    centerIsland.add(boardCenterRed);

    // Cubas Gastronorm (GN) de inox com mise en place
    for (let i = 0; i < 3; i++) {
      const gnBox = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.14, 0.26, 4, 0.02), matInoxEscovado);
      gnBox.position.set(-0.4 + i * 0.4, 0.94, -0.28);
      centerIsland.add(gnBox);

      // Insumos dentro das cubas (tomate picado, cenoura picada)
      const matInsumo = i === 0 ? matTomate : i === 1 ? matCenoura : matPepinoMiolo;
      const insumoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.22), matInsumo);
      insumoMesh.position.set(-0.4 + i * 0.4, 0.98, -0.28);
      centerIsland.add(insumoMesh);
    }
    scene.add(centerIsland);

    // 9. ESTAÇÃO 4: BANCADA TRASEIRA DE EMPRATAMENTO & PASSE
    const backIsland = new THREE.Group();
    backIsland.position.set(-0.3, 0, -1.8);
    backIsland.add(createIndustrialBench(2.65, 0.95, 0.88, true));

    // Pratos de porcelana branca em montagem
    for (let i = 0; i < 2; i++) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.022, 20), matPrato);
      plate.position.set(-0.45 + i * 0.8, 0.89, 0);
      const foodGarnish = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), matComida);
      foodGarnish.scale.set(1.1, 0.4, 1.1);
      foodGarnish.position.y = 0.025;
      plate.add(foodGarnish);
      backIsland.add(plate);
    }
    scene.add(backIsland);

    // 10. ESTAÇÃO 5: LINHA QUENTE SOB COIFA (PAREDE DIREITA)
    const hotLine = new THREE.Group();
    hotLine.position.set(2.4, 0, -0.9);

    // Fogão industrial 6 bocas com caldeirão
    const stove = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.88, 1.25, 4, 0.03), matInoxEscuro);
    stove.position.set(0, 0.44, -1.30);
    hotLine.add(stove);

    // Trempes e queimadores de ferro fundido no fogão
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 14), matInoxEscuro);
        burner.position.set(-0.2 + c * 0.4, 0.89, -1.65 + r * 0.35);
        hotLine.add(burner);
      }
    }

    // Caldeirão industrial de inox com pegadores
    const stockpot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.46, 22), matInoxPolido);
    stockpot.position.set(0, 1.12, -1.30);
    stockpot.castShadow = true;
    hotLine.add(stockpot);

    // Chapa industrial de grelhados
    const griddle = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.88, 1.10, 4, 0.03), matInoxEscovado);
    griddle.position.set(0, 0.44, 0.0);
    hotLine.add(griddle);

    // Hambúrgueres / Bifes grelhando na chapa
    const burger1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 16), matCarne);
    burger1.position.set(-0.16, 0.94, -0.18);
    hotLine.add(burger1);

    const burger2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 16), matCarne);
    burger2.position.set(-0.16, 0.94, 0.18);
    hotLine.add(burger2);

    // Fritadeira industrial com 2 cestos aramados
    const fryer = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.88, 0.88, 4, 0.03), matInoxEscuro);
    fryer.position.set(0, 0.44, 1.15);
    hotLine.add(fryer);

    // Coifa industrial de grande porte sobre toda a linha quente
    const hood = new THREE.Mesh(new RoundedBoxGeometry(1.38, 0.58, 3.9, 4, 0.04), matInoxPolido);
    hood.position.set(0, 2.75, -0.1);
    hotLine.add(hood);

    // Duto de exaustão cilíndrico subindo até o teto
    const hoodExhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.6, 18), matInoxEscovado);
    hoodExhaust.position.set(0, 3.25, -0.1);
    hotLine.add(hoodExhaust);

    scene.add(hotLine);

    // 11. GELADEIRAS INDUSTRIAIS VERTICAIS DUPLAS E PIA DE ASSEPSIA NO FUNDO
    const fridge1 = new THREE.Mesh(new RoundedBoxGeometry(1.35, 2.35, 0.88, 4, 0.04), matInoxPolido);
    fridge1.position.set(-2.05, 1.18, -4.1);
    scene.add(fridge1);

    const fridge2 = new THREE.Mesh(new RoundedBoxGeometry(1.35, 2.35, 0.88, 4, 0.04), matInoxPolido);
    fridge2.position.set(-0.60, 1.18, -4.1);
    scene.add(fridge2);

    // Puxadores verticais e display digital de temperatura nas geladeiras
    [-2.05, -0.60].forEach((fx) => {
      const handleL = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.85, 0.03, 2, 0.005), matInoxEscuro);
      handleL.position.set(fx - 0.28, 1.15, -3.62);
      scene.add(handleL);

      const handleR = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.85, 0.03, 2, 0.005), matInoxEscuro);
      handleR.position.set(fx + 0.28, 1.15, -3.62);
      scene.add(handleR);

      // Display digital verde (temperatura sanitária)
      const display = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.06), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
      display.position.set(fx, 2.15, -3.64);
      scene.add(display);
    });

    // Pia de assepsia de mãos
    const handwashSink = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.42, 0.45, 4, 0.03), matInoxEscuro);
    handwashSink.position.set(-3.6, 0.95, -4.3);
    scene.add(handwashSink);

    // Partículas de vapor volumétrico suave subindo do caldeirão no fogão
    const steamCount = 45;
    const steamGeo = new THREE.BufferGeometry();
    const steamPos = new Float32Array(steamCount * 3);
    for (let i = 0; i < steamCount; i++) {
      steamPos[i * 3] = 2.4 + (Math.random() - 0.5) * 0.28;
      steamPos[i * 3 + 1] = 1.35 + Math.random() * 1.2;
      steamPos[i * 3 + 2] = -2.2 + (Math.random() - 0.5) * 0.28;
    }
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
    const steamMat = new THREE.PointsMaterial({ 
      color: 0xffffff, 
      size: 0.16, 
      transparent: true, 
      opacity: 0.38, 
      depthWrite: false 
    });
    const steamParticles = new THREE.Points(steamGeo, steamMat);
    scene.add(steamParticles);

    // 12. RIG ESTILIZADO E ANATÔMICO DOS 7 CHEFES EM UNIFORME SANITÁRIO IMPECÁVEL
    function createChefRig(skinMat, heightScale = 1.0) {
      const root = new THREE.Group();

      const pelvis = new THREE.Group();
      pelvis.position.y = 0.86 * heightScale;
      root.add(pelvis);

      const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.08, 6, 12), matDolma);
      pelvis.add(hips);

      const spine = new THREE.Group();
      spine.position.y = 0.08 * heightScale;
      pelvis.add(spine);

      // Tronco com dolmã branca
      const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.24, 6, 12), matDolma);
      chest.position.y = 0.16 * heightScale;
      chest.castShadow = true;
      spine.add(chest);

      // Botões pretos da dolmã (detalhe estilizado)
      for (let b = 0; b < 3; b++) {
        const btnL = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), matBotao);
        btnL.position.set(-0.04, 0.12 + b * 0.06, 0.135);
        spine.add(btnL);

        const btnR = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), matBotao);
        btnR.position.set(0.04, 0.12 + b * 0.06, 0.135);
        spine.add(btnR);
      }

      // Avental frontal dobrado
      const apron = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.60, 0.03, 4, 0.015), matAvental);
      apron.position.set(0, -0.06 * heightScale, 0.125 * heightScale);
      spine.add(apron);

      const neck = new THREE.Group();
      neck.position.y = 0.32 * heightScale;
      spine.add(neck);

      const head = new THREE.Group();
      neck.add(head);

      const face = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), skinMat);
      face.scale.set(0.95, 1.1, 0.95);
      face.position.y = 0.10 * heightScale;
      head.add(face);

      // Nariz estilizado
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), skinMat);
      nose.position.set(0, 0.10 * heightScale, 0.11);
      head.add(nose);

      // Touca sanitária plissada cobrindo 100% do cabelo
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.126, 16, 12), matTouca);
      cap.scale.set(1.02, 0.94, 1.05);
      cap.position.set(0, 0.14 * heightScale, -0.01);
      head.add(cap);

      // Braço Esquerdo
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

      // Braço Direito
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

      // Pernas e Sapatos de Segurança Antiderrapantes
      const thighGeo = new THREE.CapsuleGeometry(0.052, 0.22, 6, 12);
      const calfGeo = new THREE.CapsuleGeometry(0.046, 0.22, 6, 12);
      const shoeGeo = new THREE.CapsuleGeometry(0.042, 0.11, 6, 12);
      shoeGeo.rotateX(Math.PI / 2);

      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.09, -0.06 * heightScale, 0);
      pelvis.add(leftLeg);
      const lThigh = new THREE.Mesh(thighGeo, matDolma);
      lThigh.position.y = -0.14 * heightScale;
      leftLeg.add(lThigh);

      const leftCalf = new THREE.Group();
      leftCalf.position.y = -0.30 * heightScale;
      leftLeg.add(leftCalf);
      const lCalfMesh = new THREE.Mesh(calfGeo, matDolma);
      lCalfMesh.position.y = -0.14 * heightScale;
      leftCalf.add(lCalfMesh);
      const leftShoe = new THREE.Mesh(shoeGeo, matSapato);
      leftShoe.position.set(0, -0.30 * heightScale, 0.04);
      leftCalf.add(leftShoe);

      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.09, -0.06 * heightScale, 0);
      pelvis.add(rightLeg);
      const rThigh = new THREE.Mesh(thighGeo, matDolma);
      rThigh.position.y = -0.14 * heightScale;
      rightLeg.add(rThigh);

      const rightCalf = new THREE.Group();
      rightCalf.position.y = -0.30 * heightScale;
      rightLeg.add(rightCalf);
      const rCalfMesh = new THREE.Mesh(calfGeo, matDolma);
      rCalfMesh.position.y = -0.14 * heightScale;
      rightCalf.add(rCalfMesh);
      const rightShoe = new THREE.Mesh(shoeGeo, matSapato);
      rightShoe.position.set(0, -0.30 * heightScale, 0.04);
      rightCalf.add(rightShoe);

      return {
        root, pelvis, spine, neck, head,
        leftArm, leftForearm, rightArm, rightForearm
      };
    }

    // 1. CHEFE DO PRIMEIRO PLANO DIREITO (Cortando pepino em tábua verde)
    const chefForeground = createChefRig(matPele1, 0.98);
    chefForeground.root.position.set(1.28, 0, 1.82);
    chefForeground.root.rotation.y = -0.35;
    // Faca de chefe com cabo preto e lâmina brilhante
    const knifeFront = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.045, 0.28), matFaca);
    knifeFront.position.set(0, -0.18, 0.12);
    chefForeground.rightForearm.add(knifeFront);
    const knifeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.035, 0.11), matCaboFaca);
    knifeHandle.position.set(0, -0.18, -0.02);
    chefForeground.rightForearm.add(knifeHandle);
    scene.add(chefForeground.root);

    // 2. LAVADOR DE PANELAS NA PIA (Esquerda)
    const chefDishwasher = createChefRig(matPele3, 1.02);
    chefDishwasher.root.position.set(-2.7, 0, 0.85);
    chefDishwasher.root.rotation.y = 0.2;
    scene.add(chefDishwasher.root);

    // 3. PREPARADOR NA ILHA CENTRAL
    const chefCenterPrep = createChefRig(matPele2, 0.96);
    chefCenterPrep.root.position.set(-0.45, 0, 0.45);
    chefCenterPrep.root.rotation.y = 0.35;
    scene.add(chefCenterPrep.root);

    // 4. CHEF DE EMPRATAMENTO (Ilha Traseira)
    const chefPlater = createChefRig(matPele1, 1.0);
    chefPlater.root.position.set(-0.35, 0, -1.35);
    chefPlater.root.rotation.y = Math.PI;
    scene.add(chefPlater.root);

    // 5. COZINHEIRO DO FOGÃO (Linha Quente - Caldeirão)
    const chefStove = createChefRig(matPele2, 1.04);
    chefStove.root.position.set(1.85, 0, -2.15);
    chefStove.root.rotation.y = Math.PI / 2;
    const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.58, 8), matInoxEscuro);
    ladle.position.set(0, -0.22, 0.18);
    ladle.rotation.x = Math.PI / 4;
    chefStove.rightForearm.add(ladle);
    scene.add(chefStove.root);

    // 6. COZINHEIRO DA CHAPA (Linha Quente - Grelhados)
    const chefGriddle = createChefRig(matPele3, 0.98);
    chefGriddle.root.position.set(1.85, 0, -0.9);
    chefGriddle.root.rotation.y = Math.PI / 2;
    const spatula = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.008, 0.26), matInoxPolido);
    spatula.position.set(0, -0.16, 0.14);
    chefGriddle.rightForearm.add(spatula);
    scene.add(chefGriddle.root);

    // 7. EXPEDIDOR / RT SANITÁRIO (Fundo, conferindo geladeiras)
    const chefExpediter = createChefRig(matPele1, 1.01);
    chefExpediter.root.position.set(-1.8, 0, -3.2);
    chefExpediter.root.rotation.y = 0.1;
    scene.add(chefExpediter.root);

    // 13. PARALLAX SUAVE DO MOUSE
    let mouseX = 0;
    let mouseY = 0;
    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    container.addEventListener('mousemove', handleMouseMove);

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

    const handleResize = () => {
      if (!container || !renderer) return;
      width = container.clientWidth || 800;
      height = container.clientHeight || 500;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 14. LOOP DE RENDERIZAÇÃO E PROJEÇÃO 3D DOS PINOS DE AUDITORIA
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsTimer = 0;
    const tempVec = new THREE.Vector3();

    const renderLoop = (now) => {
      if (destroyed || isPaused) return;

      const rawDelta = (now - lastTime) / 1000;
      const delta = Math.min(Math.max(rawDelta, 0), 0.1);
      lastTime = now;
      const time = now * 0.001;

      frameCount++;
      fpsTimer += delta;
      if (fpsTimer >= 1.0) {
        setFps(Math.round(frameCount / fpsTimer));
        frameCount = 0;
        fpsTimer = 0;
      }

      // Parallax sutil e elegante da câmera
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, baseCamPos.x + mouseX * 0.22, 0.04);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, baseCamPos.y - mouseY * 0.14, 0.04);
      camera.lookAt(targetCamLook.x, targetCamLook.y, targetCamLook.z);

      // --- Animações Contínuas dos 7 Chefs ---
      // 1. Chefe da frente: Corte rítmico de pepino
      const cutSpeed = time * 7.5;
      chefForeground.rightArm.rotation.x = -0.85 + Math.sin(cutSpeed) * 0.16;
      chefForeground.rightForearm.rotation.x = -0.45 + Math.abs(Math.sin(cutSpeed)) * 0.20;
      chefForeground.leftForearm.rotation.x = -0.75 + Math.sin(cutSpeed * 0.5) * 0.03;
      chefForeground.head.rotation.x = 0.28;

      // 2. Lavador de panelas: Esfregamento circular contínuo na cuba
      const washSpeed = time * 5.2;
      chefDishwasher.rightArm.rotation.x = -0.9 + Math.sin(washSpeed) * 0.13;
      chefDishwasher.rightArm.rotation.z = Math.cos(washSpeed) * 0.12;
      chefDishwasher.leftArm.rotation.x = -0.85 + Math.cos(washSpeed) * 0.13;
      chefDishwasher.leftArm.rotation.z = -Math.sin(washSpeed) * 0.12;
      chefDishwasher.spine.rotation.y = Math.sin(washSpeed * 0.5) * 0.05;

      // 3. Preparador da ilha central: Fatiamento rápido
      const prepSpeed = time * 8.5;
      chefCenterPrep.rightArm.rotation.x = -0.88 + Math.abs(Math.sin(prepSpeed)) * -0.18;
      chefCenterPrep.head.rotation.x = 0.22;

      // 4. Chef de empratamento: Delicadeza na finalização
      const plateSpeed = time * 3.4;
      chefPlater.rightArm.rotation.x = -0.82 + Math.sin(plateSpeed) * 0.10;
      chefPlater.rightForearm.rotation.x = -0.55 + Math.cos(plateSpeed) * 0.12;

      // 5. Cozinheiro do fogão: Meximento circular no caldeirão
      const stirSpeed = time * 4.4;
      chefStove.rightArm.rotation.x = -0.92 + Math.sin(stirSpeed) * 0.14;
      chefStove.rightArm.rotation.z = Math.cos(stirSpeed) * 0.14;

      // 6. Cozinheiro da chapa: Manuseio de espátula
      const griddleSpeed = time * 2.8;
      chefGriddle.rightArm.rotation.x = -0.85 + Math.sin(griddleSpeed) * 0.15;

      // 7. Expedidor: Conferência e anotação
      const expSpeed = time * 1.8;
      chefExpediter.head.rotation.y = Math.sin(expSpeed) * 0.22;

      // Subida de partículas de vapor da panela (independente de FPS)
      const posArr = steamGeo.attributes.position.array;
      for (let i = 0; i < steamCount; i++) {
        posArr[i * 3 + 1] += 0.55 * delta;
        if (posArr[i * 3 + 1] > 2.65) {
          posArr[i * 3 + 1] = 1.35;
          posArr[i * 3] = 2.4 + (Math.random() - 0.5) * 0.28;
        }
      }
      steamGeo.attributes.position.needsUpdate = true;

      // Projeção 3D -> 2D dos pinos interativos diretamente no DOM (zero re-render)
      estacoesSanitarias.forEach((est) => {
        const el = pinRefs.current[est.id];
        if (!el) return;
        tempVec.copy(est.worldPos);
        tempVec.project(camera);
        if (tempVec.z < 1.0) {
          const screenX = ((tempVec.x + 1) / 2) * 100;
          const screenY = ((-tempVec.y + 1) / 2) * 100;
          el.style.left = `${screenX.toFixed(2)}%`;
          el.style.top = `${screenY.toFixed(2)}%`;
          el.style.display = '';
        } else {
          el.style.display = 'none';
        }
      });

      renderer.render(scene, camera);
      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);

    return () => {
      destroyed = true;
      if (animId) cancelAnimationFrame(animId);
      container.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      resizeObserver.disconnect();

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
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

      if (envRenderTarget) envRenderTarget.dispose();
      renderer.dispose();
    };
  }, [estacoesSanitarias]);

  // Fallback gracioso para celulares sem suporte a WebGL
  if (!hasWebGL) {
    return (
      <div className={`relative w-full aspect-[16/10] sm:aspect-[16/9.5] rounded-3xl overflow-hidden bg-white border border-[#ffefd6] p-6 flex flex-col items-center justify-center text-center shadow-lg ${className}`}>
        <div className="w-16 h-16 rounded-2xl brand-gradient text-white flex items-center justify-center mb-3 shadow-md shadow-amber-500/20">
          <ChefHat size={32} />
        </div>
        <h3 className="text-base font-extrabold text-slate-900 mb-1">Cozinha Industrial Operacional 3D</h3>
        <p className="text-xs text-slate-500 max-w-sm mb-4 leading-relaxed">
          Modo otimizado ativado para seu dispositivo. Rotinas e POPs sanitários RDC 216/04 monitorados em tempo real.
        </p>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef} 
      className={`relative w-full aspect-[16/10] sm:aspect-[16/9.5] rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/90 shadow-xl select-none group ${className}`}
    >
      {/* Canvas 3D Único e Soberano (WebGL Three.js) */}
      <canvas 
        ref={canvasRef} 
        className="w-full h-full block cursor-grab active:cursor-grabbing" 
      />

      {/* Badges Superiores de Status Sanitário */}
      <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 z-20 flex items-center gap-2 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 border border-slate-200/90 backdrop-blur-md shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-[11px] font-extrabold text-slate-900 tracking-wide">
            Cozinha Operacional 3D
          </span>
          <span className="text-[10px] text-amber-800 font-bold px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200">
            RDC 216/04
          </span>
        </div>
      </div>

      <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 flex items-center gap-2 pointer-events-none">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 border border-slate-200/90 backdrop-blur-md shadow-sm text-[11px] text-slate-600 font-semibold">
          <Clock size={12} className="text-[#b86e00]" />
          <span>Produção em Tempo Real</span>
          <span className="text-slate-300">|</span>
          <span className="font-mono text-[10px] text-emerald-700 font-bold">{fps} FPS</span>
        </div>
      </div>

      {/* Pinos Interativos de Inspeção Sanitária RDC 216/04 Projetados pelo Mundo 3D */}
      {estacoesSanitarias.map((est) => {
        const Icone = est.icone;
        const ativa = estacaoAtiva?.id === est.id;

        return (
          <div
            key={est.id}
            ref={(el) => { pinRefs.current[est.id] = el; }}
            style={{ display: 'none' }}
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
          >
            <button
              type="button"
              aria-label={`Inspecionar ${est.nome}`}
              onClick={() => setEstacaoAtiva(ativa ? null : est)}
              className={`touch-target relative flex items-center justify-center w-8 h-8 rounded-full shadow-lg transition-all duration-300 cursor-pointer ${
                ativa 
                  ? 'bg-amber-500 text-white scale-125 ring-4 ring-amber-300 shadow-amber-500/50' 
                  : `${est.cor} text-white hover:scale-115 hover:ring-2 hover:ring-white active:scale-95`
              }`}
              title={`${est.nome} • Clique para inspecionar parâmetros`}
            >
              <Icone size={14} strokeWidth={2.4} />
              <span className="absolute -inset-1 rounded-full animate-ping opacity-30 bg-inherit pointer-events-none" />
            </button>

            {/* Modal Flutuante com Detalhes da Estação */}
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

      {/* Legenda de Interação no Rodapé */}
      <div className="absolute bottom-2.5 inset-x-3 sm:inset-x-4 z-20 pointer-events-none flex items-center justify-between text-[10px] text-white/90 drop-shadow-md">
        <span className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10 font-medium">
          <Eye size={12} className="text-amber-400" />
          <span>Mova o cursor para navegar • Clique nos pinos para auditar</span>
        </span>
        <span className="hidden sm:inline bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10 font-bold text-amber-300">
          7 Postos em Movimento Contínuo (Three.js WebGL)
        </span>
      </div>
    </div>
  );
}
