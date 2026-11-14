import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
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
  Eye
} from 'lucide-react';

/**
 * KitchenCanvas3D - Cozinha Industrial Interativa 3D em Tempo Real (Three.js WebGL)
 * 
 * Atende com rigor técnico absoluto à especificação de direção sanitária (RDC 216/04):
 * - Estilo 3D limpo de estúdio (aço inox escovado, azulejos claros, piso antiderrapante, coifa industrial)
 * - Câmera oblíqua em ~45° enquadrando toda a profundidade com mouse parallax suave
 * - 7 Personagens Articulados em 3D (dólmã branca impecável, avental branco, touca cobrindo todo o cabelo, sapato preto antiderrapante, sem adornos):
 *   1. Auxiliar de Limpeza / Lavador de Louça (Esquerda frontal, ciclo 6s na pia de inox)
 *   2. Cozinheira de Pré-Preparo 1 (Ilha central, corte "rocking motion" 4s na tábua verde)
 *   3. Cozinheira de Pré-Preparo 2 (Bancada frontal dir., corte assíncrono 5s e organização)
 *   4. Cozinheiro de Cocção Fogão (Linha quente, concha mexendo caldeirão 5s + vapor 3D)
 *   5. Cozinheira de Cocção Chapa (Linha quente, espátula virando hambúrguer 6s + fumaça 3D)
 *   6. Cozinheiro de Empratamento (Bancada do fundo, montagem e passe do prato 14s FSM)
 *   7. Garçom de Serviço (Entrada pela porta vaivém, caminhada segura, coleta do prato e saída 14s FSM)
 */

export default function KitchenCanvas3D({ className = "" }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const [estacaoAtiva, setEstacaoAtiva] = useState(null);
  const [faseGarcom, setFaseGarcom] = useState("Aguardando Chamada");
  const [fps, setFps] = useState(60);

  // Estações Sanitárias de Inspeção (RDC 216/04)
  const estacoesSanitarias = [
    {
      id: 'lavagem',
      nome: 'Zona de Lavagem & Sanitização',
      x: 18,
      y: 72,
      icone: Droplets,
      cor: 'bg-blue-500',
      status: 'POP-01 • Água 45°C',
      desc: 'Pia dupla inox profunda. Escovação com esponja sanitária, enxágue contínuo e escorredor ventilado.'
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
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let animId;
    let destroyed = false;

    // 1. CENA E RENDERER
    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0f1d);
    scene.fog = new THREE.FogExp2(0x0a0f1d, 0.045);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    // Câmera oblíqua superior (~45 graus) enquadrando toda a cozinha
    camera.position.set(1.8, 6.2, 7.8);
    camera.lookAt(0, 0.8, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 2. MATERIAIS SANITÁRIOS COMPARTILHADOS
    const matInox = new THREE.MeshStandardMaterial({
      color: 0xd8e0e8,
      metalness: 0.92,
      roughness: 0.22
    });

    const matInoxEscuro = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.85,
      roughness: 0.4
    });

    const matPiso = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.65,
      metalness: 0.12
    });

    const matRalo = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.95,
      roughness: 0.28
    });

    const matParede = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.3,
      metalness: 0.05
    });

    const matDolma = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.8,
      metalness: 0.02
    });

    const matAvental = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.85,
      metalness: 0.0
    });

    const matTouca = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0
    });

    const matSapato = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.8,
      metalness: 0.1
    });

    const matPeleClara = new THREE.MeshStandardMaterial({ color: 0xdf9b76, roughness: 0.6 });
    const matPeleMorena = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.6 });
    const matPeleMedia = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.6 });

    const matTabuaVerde = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4 });
    const matTabuaBranca = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const matPepino = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4 });
    const matPrato = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.08 });
    const matComida = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 });
    const matCarneChapa = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 });
    const matPortaVaivem = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.65 });
    const matVidro = new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.45, roughness: 0.1 });

    // 3. ILUMINAÇÃO DE ESTÚDIO INDUSTRIAL
    const ambLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.8);
    dirLight.position.set(5, 12, 6);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 25;
    dirLight.shadow.camera.left = -6;
    dirLight.shadow.camera.right = 6;
    dirLight.shadow.camera.top = 6;
    dirLight.shadow.camera.bottom = -6;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    // Luz de preenchimento fria (azulejos e inox)
    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.9);
    fillLight.position.set(-6, 8, -4);
    scene.add(fillLight);

    // Luz âmbar dos queimadores do fogão
    const stoveLight = new THREE.PointLight(0xf97316, 2.0, 4.5);
    stoveLight.position.set(3.8, 1.0, -1.9);
    scene.add(stoveLight);

    // 4. ESTRUTURA FÍSICA DA COZINHA (ARQUITETURA & PISO)
    // Piso
    const floorGeo = new THREE.PlaneGeometry(12, 9);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(floorGeo, matPiso);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Ralos sifonados com grelha inox longitudinal (2 canaletas no piso)
    const raloGeo = new THREE.BoxGeometry(0.24, 0.02, 6.5);
    const ralo1 = new THREE.Mesh(raloGeo, matRalo);
    ralo1.position.set(-1.8, 0.01, 0.2);
    scene.add(ralo1);

    const ralo2 = new THREE.Mesh(raloGeo, matRalo);
    ralo2.position.set(1.9, 0.01, 0.2);
    scene.add(ralo2);

    // Paredes
    const backWallGeo = new THREE.BoxGeometry(12, 4.5, 0.1);
    const backWall = new THREE.Mesh(backWallGeo, matParede);
    backWall.position.set(0, 2.25, -4.5);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const leftWallGeo = new THREE.BoxGeometry(0.1, 4.5, 9);
    const leftWall = new THREE.Mesh(leftWallGeo, matParede);
    leftWall.position.set(-6.0, 2.25, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rightWallGeo = new THREE.BoxGeometry(0.1, 4.5, 9);
    const rightWall = new THREE.Mesh(rightWallGeo, matParede);
    rightWall.position.set(6.0, 2.25, 0);
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    // Faixa Bate-carrinho Inox Sanitária
    const bumperGeo = new THREE.BoxGeometry(12, 0.2, 0.03);
    const bumper = new THREE.Mesh(bumperGeo, matInox);
    bumper.position.set(0, 0.9, -4.44);
    scene.add(bumper);

    // Porta Vaivém na Parede Esquerda (-X, 0)
    const doorFrame = new THREE.Group();
    doorFrame.position.set(-5.95, 0, -1.8);

    const doorLeaf = new THREE.Group();
    const doorLeafGeo = new THREE.BoxGeometry(0.06, 2.2, 1.0);
    doorLeafGeo.translate(0, 1.1, 0.5);
    const doorLeafMesh = new THREE.Mesh(doorLeafGeo, matPortaVaivem);
    doorLeafMesh.castShadow = true;
    doorLeaf.add(doorLeafMesh);

    // Visor circular de vidro
    const portholeGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.08, 20);
    portholeGeo.rotateZ(Math.PI / 2);
    portholeGeo.translate(0, 1.5, 0.5);
    const portholeMesh = new THREE.Mesh(portholeGeo, matVidro);
    doorLeaf.add(portholeMesh);

    doorFrame.add(doorLeaf);
    scene.add(doorFrame);

    // =========================================================================
    // 5. POSTOS DE TRABALHO & EQUIPAMENTOS DE INOX
    // =========================================================================

    // A. ZONA DE LAVAGEM (Esquerda Frontal -X, +Z)
    const sinkUnit = new THREE.Group();
    sinkUnit.position.set(-4.0, 0, 1.8);

    // Bancada da pia
    const sinkBenchGeo = new THREE.BoxGeometry(2.3, 0.88, 0.85);
    sinkBenchGeo.translate(0, 0.44, 0);
    const sinkBench = new THREE.Mesh(sinkBenchGeo, matInox);
    sinkBench.castShadow = true;
    sinkBench.receiveShadow = true;
    sinkUnit.add(sinkBench);

    // Duas cubas profundas recortadas
    const bowlGeo = new THREE.BoxGeometry(0.75, 0.4, 0.65);
    const bowl1 = new THREE.Mesh(bowlGeo, matInoxEscuro);
    bowl1.position.set(-0.35, 0.68, 0);
    sinkUnit.add(bowl1);

    const bowl2 = new THREE.Mesh(bowlGeo, matInoxEscuro);
    bowl2.position.set(0.55, 0.68, 0);
    sinkUnit.add(bowl2);

    // Torneira pescoço de ganso alta
    const faucetGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.45, 10);
    const faucet = new THREE.Mesh(faucetGeo, matInox);
    faucet.position.set(0.1, 1.1, -0.32);
    sinkUnit.add(faucet);

    // Escorredor de louças inox
    const rackGeo = new THREE.BoxGeometry(0.45, 0.28, 0.7);
    const rack = new THREE.Mesh(rackGeo, matInox);
    rack.position.set(-0.9, 1.02, 0);
    sinkUnit.add(rack);

    // Lixeira com pedal inox ao lado
    const trashGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.65, 16);
    const trash = new THREE.Mesh(trashGeo, matInox);
    trash.position.set(-4.0, 0.32, 2.6);
    trash.castShadow = true;
    scene.add(trash);

    scene.add(sinkUnit);

    // B. ILHA CENTRAL DE PRÉ-PREPARO (Centro 0, 0, 0)
    const island = new THREE.Group();
    island.position.set(0, 0, 0);

    const islandTopGeo = new THREE.BoxGeometry(2.5, 0.88, 1.2);
    islandTopGeo.translate(0, 0.44, 0);
    const islandTop = new THREE.Mesh(islandTopGeo, matInox);
    islandTop.castShadow = true;
    islandTop.receiveShadow = true;
    island.add(islandTop);

    // Cubas Gastronorm (GNs) no centro da bancada
    for (let i = 0; i < 3; i++) {
      const gnGeo = new THREE.BoxGeometry(0.32, 0.12, 0.24);
      const gn = new THREE.Mesh(gnGeo, matInoxEscuro);
      gn.position.set(-0.3 + i * 0.38, 0.9, -0.2);
      island.add(gn);
    }

    // Tábua verde de corte (lado esquerdo para P2)
    const boardGreen1Geo = new THREE.BoxGeometry(0.5, 0.025, 0.35);
    const boardGreen1 = new THREE.Mesh(boardGreen1Geo, matTabuaVerde);
    boardGreen1.position.set(-0.7, 0.89, 0.15);
    island.add(boardGreen1);

    // Tábua branca de apoio (lado direito)
    const boardWhiteGeo = new THREE.BoxGeometry(0.5, 0.025, 0.35);
    const boardWhite = new THREE.Mesh(boardWhiteGeo, matTabuaBranca);
    boardWhite.position.set(0.7, 0.89, 0.15);
    island.add(boardWhite);

    scene.add(island);

    // C. BANCADA DE CORTE FRONTAL (Direita Frontal +X, +Z)
    const frontBench = new THREE.Group();
    frontBench.position.set(2.8, 0, 2.2);

    const frontTopGeo = new THREE.BoxGeometry(1.6, 0.88, 0.85);
    frontTopGeo.translate(0, 0.44, 0);
    const frontTop = new THREE.Mesh(frontTopGeo, matInox);
    frontTop.castShadow = true;
    frontTop.receiveShadow = true;
    frontBench.add(frontTop);

    const boardGreen2 = new THREE.Mesh(boardGreen1Geo, matTabuaVerde);
    boardGreen2.position.set(0, 0.89, 0.05);
    frontBench.add(boardGreen2);

    // Pepinos fatiados sobre a bancada
    for (let i = 0; i < 5; i++) {
      const pepinoGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.015, 12);
      const pepino = new THREE.Mesh(pepinoGeo, matPepino);
      pepino.position.set(-0.1 + i * 0.045, 0.91, 0.05);
      frontBench.add(pepino);
    }

    scene.add(frontBench);

    // D. LINHA QUENTE SOB COIFA (Parede Direita +X, -Z a +Z)
    const hotLine = new THREE.Group();
    hotLine.position.set(4.2, 0, -0.6);

    // Fogão industrial (ao fundo)
    const stoveGeo = new THREE.BoxGeometry(0.9, 0.88, 1.1);
    stoveGeo.translate(0, 0.44, -1.3);
    const stove = new THREE.Mesh(stoveGeo, matInoxEscuro);
    stove.castShadow = true;
    hotLine.add(stove);

    // Caldeirão grande de inox sobre a boca do fogão
    const potGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.42, 20);
    const pot = new THREE.Mesh(potGeo, matInox);
    pot.position.set(0, 1.09, -1.3);
    pot.castShadow = true;
    hotLine.add(pot);

    // Chapa quente (no meio)
    const griddleGeo = new THREE.BoxGeometry(0.9, 0.88, 1.0);
    griddleGeo.translate(0, 0.44, 0);
    const griddle = new THREE.Mesh(griddleGeo, matInox);
    griddle.castShadow = true;
    hotLine.add(griddle);

    // Placa de aço escuro da chapa com 2 hambúrgueres
    const plateGeo = new THREE.BoxGeometry(0.78, 0.04, 0.88);
    const plate = new THREE.Mesh(plateGeo, matInoxEscuro);
    plate.position.set(0, 0.89, 0);
    hotLine.add(plate);

    const patty1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 16), matCarneChapa);
    patty1.position.set(-0.12, 0.92, -0.15);
    hotLine.add(patty1);

    const patty2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 16), matCarneChapa);
    patty2.position.set(-0.12, 0.92, 0.18);
    hotLine.add(patty2);

    // Fritadeira dupla (na frente)
    const fryerGeo = new THREE.BoxGeometry(0.9, 0.88, 0.9);
    fryerGeo.translate(0, 0.44, 1.1);
    const fryer = new THREE.Mesh(fryerGeo, matInox);
    fryer.castShadow = true;
    hotLine.add(fryer);

    // Coifa de Exaustão Industrial Única (cobre toda a linha quente)
    const hoodGeo = new THREE.BoxGeometry(1.2, 0.65, 3.8);
    const hood = new THREE.Mesh(hoodGeo, matInox);
    hood.position.set(0, 2.8, -0.1);
    hood.castShadow = true;
    hotLine.add(hood);

    // Duto de sucção no teto
    const ductGeo = new THREE.CylinderGeometry(0.24, 0.24, 1.2, 16);
    const duct = new THREE.Mesh(ductGeo, matInox);
    duct.position.set(0, 3.6, -0.1);
    hotLine.add(duct);

    scene.add(hotLine);

    // E. BANCADA DE EMPRATAMENTO & GELADEIRAS (Fundo Central 0, 0, -Z)
    const platingBench = new THREE.Group();
    platingBench.position.set(0, 0, -2.6);

    const platingTopGeo = new THREE.BoxGeometry(2.8, 0.88, 0.85);
    platingTopGeo.translate(0, 0.44, 0);
    const platingTop = new THREE.Mesh(platingTopGeo, matInox);
    platingTop.castShadow = true;
    platingTop.receiveShadow = true;
    platingBench.add(platingTop);

    // Pilha de pratos brancos rasos (lado direito de P6)
    const plateStack = new THREE.Group();
    plateStack.position.set(0.8, 0.89, 0);
    for (let i = 0; i < 6; i++) {
      const pMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.015, 16), matPrato);
      pMesh.position.y = i * 0.018;
      plateStack.add(pMesh);
    }
    platingBench.add(plateStack);

    // Prato sendo empratado (alvo da FSM)
    const platingDish = new THREE.Group();
    platingDish.position.set(0.1, 0.89, 0);

    const dishBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.02, 18), matPrato);
    platingDish.add(dishBase);
    const dishFood = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), matComida);
    dishFood.scale.set(1.1, 0.4, 1.1);
    dishFood.position.y = 0.02;
    platingDish.add(dishFood);

    platingBench.add(platingDish);

    scene.add(platingBench);

    // Geladeiras / Freezers Duplos Inox ao fundo
    const fridge1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.8), matInox);
    fridge1.position.set(-1.1, 1.1, -4.0);
    fridge1.castShadow = true;
    scene.add(fridge1);

    const fridge2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.8), matInox);
    fridge2.position.set(0.3, 1.1, -4.0);
    fridge2.castShadow = true;
    scene.add(fridge2);

    // Pias exclusivas de higienização das mãos
    const handSink1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.4), matInox);
    handSink1.position.set(-2.4, 0.9, -4.2);
    scene.add(handSink1);

    const handSink2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.4), matInox);
    handSink2.position.set(1.6, 0.9, -4.2);
    scene.add(handSink2);

    // =========================================================================
    // 6. SISTEMAS DE PARTÍCULAS 3D: VAPOR, FUMAÇA E ÁGUA
    // =========================================================================

    // A. Vapor do Caldeirão subindo para a coifa
    const steamCount = 50;
    const steamGeo = new THREE.BufferGeometry();
    const steamPositions = new Float32Array(steamCount * 3);
    const steamSpeeds = new Float32Array(steamCount * 3);

    for (let i = 0; i < steamCount; i++) {
      steamPositions[i * 3] = 4.2 + (Math.random() - 0.5) * 0.22;
      steamPositions[i * 3 + 1] = 1.3 + Math.random() * 1.4;
      steamPositions[i * 3 + 2] = -1.9 + (Math.random() - 0.5) * 0.22;

      steamSpeeds[i * 3] = (Math.random() - 0.5) * 0.003;
      steamSpeeds[i * 3 + 1] = 0.008 + Math.random() * 0.012;
      steamSpeeds[i * 3 + 2] = (Math.random() - 0.5) * 0.003;
    }

    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
    const steamMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.12,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const steamParticles = new THREE.Points(steamGeo, steamMat);
    scene.add(steamParticles);

    // B. Fumaça suave da chapa de hambúrguer
    const griddleCount = 35;
    const griddleSmokeGeo = new THREE.BufferGeometry();
    const griddlePositions = new Float32Array(griddleCount * 3);
    for (let i = 0; i < griddleCount; i++) {
      griddlePositions[i * 3] = 4.1 + (Math.random() - 0.5) * 0.35;
      griddlePositions[i * 3 + 1] = 0.95 + Math.random() * 1.5;
      griddlePositions[i * 3 + 2] = -0.6 + (Math.random() - 0.5) * 0.55;
    }
    griddleSmokeGeo.setAttribute('position', new THREE.BufferAttribute(griddlePositions, 3));
    const griddleSmokeMat = new THREE.PointsMaterial({
      color: 0xffedd5,
      size: 0.09,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const griddleParticles = new THREE.Points(griddleSmokeGeo, griddleSmokeMat);
    scene.add(griddleParticles);

    // =========================================================================
    // 7. CRIAÇÃO DOS 7 PERSONAGENS PROCEDURAIS (RIG E HIERARQUIA 3D)
    // =========================================================================

    function createChefRig(skinMat, heightScale = 1.0) {
      const root = new THREE.Group();

      const pelvis = new THREE.Group();
      pelvis.position.y = 0.88 * heightScale;
      root.add(pelvis);

      // Quadril
      const hipsMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.16, 12), matDolma);
      pelvis.add(hipsMesh);

      // Coluna / Tronco
      const spine = new THREE.Group();
      spine.position.y = 0.08 * heightScale;
      pelvis.add(spine);

      const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.32, 12), matDolma);
      chestMesh.position.y = 0.16 * heightScale;
      chestMesh.castShadow = true;
      spine.add(chestMesh);

      // Avental branco cobrindo do peito até os joelhos
      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.64, 0.04), matAvental);
      apron.position.set(0, -0.06 * heightScale, 0.13 * heightScale);
      spine.add(apron);

      // Cabeça & Touca
      const neck = new THREE.Group();
      neck.position.y = 0.34 * heightScale;
      spine.add(neck);

      const head = new THREE.Group();
      neck.add(head);

      const face = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), skinMat);
      face.scale.set(0.92, 1.1, 0.95);
      face.position.y = 0.11 * heightScale;
      head.add(face);

      // Touca sanitária cobrindo 100% do cabelo
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), matTouca);
      cap.scale.set(1.02, 0.92, 1.05);
      cap.position.set(0, 0.14 * heightScale, -0.01 * heightScale);
      head.add(cap);

      // Braço Esquerdo
      const leftClavicle = new THREE.Group();
      leftClavicle.position.set(-0.21 * heightScale, 0.28 * heightScale, 0);
      spine.add(leftClavicle);

      const leftArm = new THREE.Group();
      leftClavicle.add(leftArm);
      const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.24, 10), matDolma);
      lArmMesh.position.y = -0.12 * heightScale;
      leftArm.add(lArmMesh);

      const leftForearm = new THREE.Group();
      leftForearm.position.y = -0.24 * heightScale;
      leftArm.add(leftForearm);
      const lForeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.22, 10), matDolma);
      lForeMesh.position.y = -0.11 * heightScale;
      leftForearm.add(lForeMesh);

      const leftHand = new THREE.Group();
      leftHand.position.y = -0.22 * heightScale;
      leftForearm.add(leftHand);
      const lHandMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
      leftHand.add(lHandMesh);

      // Braço Direito
      const rightClavicle = new THREE.Group();
      rightClavicle.position.set(0.21 * heightScale, 0.28 * heightScale, 0);
      spine.add(rightClavicle);

      const rightArm = new THREE.Group();
      rightClavicle.add(rightArm);
      const rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.24, 10), matDolma);
      rArmMesh.position.y = -0.12 * heightScale;
      rightArm.add(rArmMesh);

      const rightForearm = new THREE.Group();
      rightForearm.position.y = -0.24 * heightScale;
      rightArm.add(rightForearm);
      const rForeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.22, 10), matDolma);
      rForeMesh.position.y = -0.11 * heightScale;
      rightForearm.add(rForeMesh);

      const rightHand = new THREE.Group();
      rightHand.position.y = -0.22 * heightScale;
      rightForearm.add(rightHand);
      const rHandMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
      rightHand.add(rHandMesh);

      // Pernas e sapatos antiderrapantes pretos
      const legGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.4, 10);
      legGeo.translate(0, -0.2 * heightScale, 0);
      const shoeGeo = new THREE.BoxGeometry(0.09, 0.07, 0.17);
      shoeGeo.translate(0, -0.035 * heightScale, 0.04 * heightScale);

      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.09 * heightScale, -0.06 * heightScale, 0);
      pelvis.add(leftLeg);
      leftLeg.add(new THREE.Mesh(legGeo, matDolma));

      const leftCalf = new THREE.Group();
      leftCalf.position.y = -0.4 * heightScale;
      leftLeg.add(leftCalf);
      leftCalf.add(new THREE.Mesh(legGeo, matDolma));
      const leftShoe = new THREE.Mesh(shoeGeo, matSapato);
      leftShoe.position.y = -0.4 * heightScale;
      leftCalf.add(leftShoe);

      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.09 * heightScale, -0.06 * heightScale, 0);
      pelvis.add(rightLeg);
      rightLeg.add(new THREE.Mesh(legGeo, matDolma));

      const rightCalf = new THREE.Group();
      rightCalf.position.y = -0.4 * heightScale;
      rightLeg.add(rightCalf);
      rightCalf.add(new THREE.Mesh(legGeo, matDolma));
      const rightShoe = new THREE.Mesh(shoeGeo, matSapato);
      rightShoe.position.y = -0.4 * heightScale;
      rightCalf.add(rightShoe);

      return {
        root,
        pelvis,
        spine,
        neck,
        head,
        leftArm,
        leftForearm,
        leftHand,
        rightArm,
        rightForearm,
        rightHand,
        leftLeg,
        leftCalf,
        rightLeg,
        rightCalf
      };
    }

    // 1. PERSONAGEM 1: AUXILIAR DE LIMPEZA / PIA (Homem)
    const p1 = createChefRig(matPeleMedia, 1.02);
    p1.root.position.set(-3.6, 0, 1.15);
    p1.root.rotation.y = 0; // voltado para a pia (+Z)
    scene.add(p1.root);

    // Prato e esponja na mão
    const p1Plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.015, 14), matPrato);
    p1.leftHand.add(p1Plate);
    const p1Sponge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.07), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.9 }));
    p1.rightHand.add(p1Sponge);

    // 2. PERSONAGEM 2: COZINHEIRA ILHA CENTRAL 1 (Mulher)
    const p2 = createChefRig(matPeleMorena, 0.96);
    p2.root.position.set(-1.15, 0, 0.15);
    p2.root.rotation.y = Math.PI / 2; // voltada para a ilha (+X)
    scene.add(p2.root);

    // Faca de cabo branco na mão direita
    const knife1 = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.035, 0.22), matInox);
    knife1.position.set(0, -0.05, 0.08);
    p2.rightHand.add(knife1);

    // 3. PERSONAGEM 3: COZINHEIRA CORTE FRONTAL 2 (Mulher)
    const p3 = createChefRig(matPeleClara, 0.97);
    p3.root.position.set(2.8, 0, 1.6);
    p3.root.rotation.y = 0; // voltada para a bancada (+Z)
    scene.add(p3.root);

    const knife2 = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.035, 0.22), matInox);
    knife2.position.set(0, -0.05, 0.08);
    p3.rightHand.add(knife2);

    // 4. PERSONAGEM 4: COZINHEIRO DO FOGÃO (Homem)
    const p4 = createChefRig(matPeleMorena, 1.03);
    p4.root.position.set(3.55, 0, -1.9);
    p4.root.rotation.y = Math.PI / 2; // voltado para o fogão (+X)
    scene.add(p4.root);

    // Concha longa de inox
    const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.45, 8), matInox);
    ladle.position.set(0, -0.15, 0.15);
    ladle.rotateX(Math.PI / 4);
    p4.rightHand.add(ladle);

    // 5. PERSONAGEM 5: COZINHEIRA DA CHAPA (Mulher)
    const p5 = createChefRig(matPeleMedia, 0.98);
    p5.root.position.set(3.55, 0, -0.6);
    p5.root.rotation.y = Math.PI / 2; // voltada para a chapa (+X)
    scene.add(p5.root);

    // Espátula inox de cabo branco
    const spatula = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 0.25), matInox);
    spatula.position.set(0, -0.05, 0.1);
    p5.rightHand.add(spatula);

    // 6. PERSONAGEM 6: COZINHEIRO DE EMPRATAMENTO (Homem)
    const p6 = createChefRig(matPeleClara, 1.01);
    p6.root.position.set(0.1, 0, -3.2);
    p6.root.rotation.y = 0; // voltado para a frente (+Z)
    scene.add(p6.root);

    // Pinça culinária na mão direita
    const tongs = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 8), matInox);
    tongs.position.set(0, -0.05, 0.06);
    p6.rightHand.add(tongs);

    // 7. PERSONAGEM 7: GARÇOM / COPEIRO DE SERVIÇO (Homem)
    const p7 = createChefRig(matPeleClara, 1.02);
    // Inicia oculto atrás da porta
    p7.root.position.set(-5.6, 0, -1.8);
    scene.add(p7.root);

    // Prato que o garçom carrega quando faz o passe
    const waiterDish = new THREE.Group();
    const wDishBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.02, 18), matPrato);
    waiterDish.add(wDishBase);
    const wDishFood = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), matComida);
    wDishFood.scale.set(1.1, 0.4, 1.1);
    wDishFood.position.y = 0.02;
    waiterDish.add(wDishFood);
    waiterDish.visible = false;
    p7.root.add(waiterDish);

    // =========================================================================
    // 8. CONTROLE DE MOUSE PARALLAX SUAVE EM 3D
    // =========================================================================
    let mouseX = 0;
    let mouseY = 0;
    let targetCamX = 1.8;
    let targetCamY = 6.2;

    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetCamX = 1.8 + nx * 0.75;
      targetCamY = 6.2 + ny * 0.45;
    };

    const handleMouseLeave = () => {
      targetCamX = 1.8;
      targetCamY = 6.2;
    };

    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('mouseleave', handleMouseLeave);

    const handleResize = () => {
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (cw === 0 || ch === 0) return;
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    };

    window.addEventListener('resize', handleResize);

    // =========================================================================
    // 9. LOOP DE ANIMAÇÃO & MÁQUINAS DE ESTADO (FSM 14s)
    // =========================================================================
    let lastTime = performance.now();
    let frameCounter = 0;
    let fpsAcc = 0;

    const renderLoop = (now) => {
      if (destroyed) return;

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

      // Parallax suave da câmera
      camera.position.x += (targetCamX - camera.position.x) * 0.05;
      camera.position.y += (targetCamY - camera.position.y) * 0.05;
      camera.lookAt(0, 0.8, 0);

      // Micro-respiração procedural nos personagens (0.25 Hz)
      const breath = Math.sin(time * 1.5) * 0.015;

      // -----------------------------------------------------------------------
      // ANIMAÇÃO PERSONAGEM 1: LAVADOR DE LOUÇA (Loop de 6s)
      // -----------------------------------------------------------------------
      const t1 = time % 6.0;
      p1.spine.rotation.x = 0.14 + Math.sin(time * 1.5) * 0.02;

      if (t1 < 1.5) {
        // Mergulha prato na cuba esquerda
        const p = t1 / 1.5;
        p1.leftArm.rotation.x = -0.6 - p * 0.3;
        p1.rightArm.rotation.x = -0.5 - p * 0.4;
      } else if (t1 < 4.0) {
        // Esfrega prato em movimentos circulares contínuos
        const scrubTime = t1 - 1.5;
        p1.leftArm.rotation.x = -0.9 + Math.sin(scrubTime * 8) * 0.08;
        p1.leftArm.rotation.z = 0.2 + Math.cos(scrubTime * 4) * 0.1;
        p1.rightArm.rotation.x = -0.9 + Math.sin(scrubTime * 12) * 0.14;
        p1.rightArm.rotation.z = -0.3 + Math.cos(scrubTime * 12) * 0.14;
        p1.spine.rotation.y = Math.sin(scrubTime * 6) * 0.04;
      } else if (t1 < 5.2) {
        // Move para enxágue sob a torneira
        p1.leftArm.rotation.x = -0.7;
        p1.rightArm.rotation.x = -0.7;
        p1.leftArm.rotation.z = -0.15;
        p1.rightArm.rotation.z = 0.15;
      } else {
        // Coloca no escorredor e retorna
        const p = (t1 - 5.2) / 0.8;
        p1.leftArm.rotation.x = -0.7 + p * 0.2;
        p1.rightArm.rotation.x = -0.7 + p * 0.2;
      }

      // -----------------------------------------------------------------------
      // ANIMAÇÃO PERSONAGEM 2: COZINHEIRA ILHA CENTRAL (Loop de 4s)
      // Rocking motion de corte na tábua verde
      // -----------------------------------------------------------------------
      const t2 = time % 4.0;
      p2.spine.rotation.x = 0.16 + breath;

      if (t2 < 2.5) {
        // Corte rápido culinário
        const cut = Math.abs(Math.sin(t2 * 14));
        p2.rightArm.rotation.x = -0.85 - cut * 0.15;
        p2.rightForearm.rotation.x = -0.4 - cut * 0.25;
        p2.leftArm.rotation.x = -0.85;
        p2.leftForearm.rotation.x = -0.35 + Math.sin(t2 * 4) * 0.03; // garra recuando
      } else if (t2 < 3.2) {
        // Empurra legumes com a lâmina
        p2.rightArm.rotation.x = -0.9;
        p2.rightArm.rotation.z = -0.3 + Math.sin((t2 - 2.5) * 5) * 0.15;
      } else {
        // Puxa novo legume da GN
        const p = (t2 - 3.2) / 0.8;
        p2.leftArm.rotation.x = -0.9 - Math.sin(p * Math.PI) * 0.2;
      }

      // -----------------------------------------------------------------------
      // ANIMAÇÃO PERSONAGEM 3: COZINHEIRA CORTE FRONTAL (Loop assíncrono 5s)
      // -----------------------------------------------------------------------
      const t3 = (time + 1.8) % 5.0;
      p3.spine.rotation.x = 0.15 + breath;

      if (t3 < 3.0) {
        const cut = Math.abs(Math.sin(t3 * 8));
        p3.rightArm.rotation.x = -0.82 - cut * 0.12;
        p3.rightForearm.rotation.x = -0.38 - cut * 0.2;
        p3.leftArm.rotation.x = -0.82;
      } else if (t3 < 3.8) {
        // Checagem visual da bancada
        p3.head.rotation.y = Math.sin((t3 - 3.0) * Math.PI * 2) * 0.22;
        p3.rightArm.rotation.x = -0.6;
      } else {
        // Reorganiza rodelas
        p3.head.rotation.y = 0;
        p3.leftArm.rotation.x = -0.75 + Math.sin(t3 * 5) * 0.08;
        p3.rightArm.rotation.x = -0.75 + Math.cos(t3 * 5) * 0.08;
      }

      // -----------------------------------------------------------------------
      // ANIMAÇÃO PERSONAGEM 4: COZINHEIRO DO FOGÃO (Loop de 5s)
      // Mexendo o caldeirão industrial com concha
      // -----------------------------------------------------------------------
      const t4 = time % 5.0;
      p4.spine.rotation.x = 0.12 + breath;

      if (t4 < 3.5) {
        // Movimento circular amplo mexendo o caldo
        const stirAngle = t4 * 5;
        p4.rightArm.rotation.x = -0.95 + Math.sin(stirAngle) * 0.18;
        p4.rightArm.rotation.z = 0.1 + Math.cos(stirAngle) * 0.18;
        p4.spine.rotation.y = Math.sin(stirAngle) * 0.06;
      } else if (t4 < 4.3) {
        // Levanta a concha 10cm para observar o caldo
        p4.rightArm.rotation.x = -0.6;
        p4.rightArm.rotation.z = 0.0;
        p4.head.rotation.x = 0.15;
      } else {
        // Retorna concha ao caldo
        p4.rightArm.rotation.x = -0.85;
      }

      // -----------------------------------------------------------------------
      // ANIMAÇÃO PERSONAGEM 5: COZINHEIRA DA CHAPA (Loop de 6s)
      // Virando e pressionando hambúrgueres na grelha
      // -----------------------------------------------------------------------
      const t5 = time % 6.0;
      p5.spine.rotation.x = 0.12 + breath;

      if (t5 < 2.0) {
        // Postura atenta observando cocção
        p5.rightArm.rotation.x = -0.7;
        p5.rightForearm.rotation.x = -0.3;
      } else if (t5 < 3.2) {
        // Desliza espátula e vira
        const flip = (t5 - 2.0) / 1.2;
        p5.rightArm.rotation.x = -0.9;
        p5.rightForearm.rotation.z = Math.sin(flip * Math.PI) * 0.8;
        patty1.rotation.x = flip * Math.PI;
      } else if (t5 < 4.5) {
        // Pressiona com a espátula
        const press = Math.sin((t5 - 3.2) * 8) * 0.08;
        p5.rightArm.rotation.x = -0.95 + press;
      } else {
        // Postura recuada segura
        p5.rightArm.rotation.x = -0.6;
      }

      // -----------------------------------------------------------------------
      // COREOGRAFIA INTEGRADA FSM (14s): EMPRATAMENTO (P6) & GARÇOM (P7)
      // -----------------------------------------------------------------------
      const fsmTime = time % 14.0;

      // P6: Cozinheiro de Empratamento
      if (fsmTime < 6.0) {
        // Estado 1: Montagem detalhada com pinça
        p6.spine.rotation.x = 0.22 + breath;
        p6.head.rotation.x = 0.25;
        p6.rightArm.rotation.x = -0.9 + Math.sin(fsmTime * 6) * 0.06;
        p6.leftArm.rotation.x = -0.85 + Math.cos(fsmTime * 4) * 0.04;
        platingDish.position.set(0.1, 0.89, 0);
        platingDish.visible = true;
      } else if (fsmTime < 8.0) {
        // Estado 2: Finalização e Passe (Move prato para sua esquerda / X: 0.9)
        const p = (fsmTime - 6.0) / 2.0;
        const ease = 0.5 - 0.5 * Math.cos(p * Math.PI);
        platingDish.position.x = 0.1 + ease * 0.8;
        p6.rightArm.rotation.x = -0.9;
        p6.leftArm.rotation.x = -0.9;
        p6.spine.rotation.y = -ease * 0.2;
      } else {
        // Estado 3: Preparação do próximo prato
        p6.spine.rotation.y = 0;
        p6.spine.rotation.x = 0.18;
      }

      // P7: Garçom de Serviço
      if (fsmTime < 4.5) {
        // Estado 1: Oculto atrás da porta vaivém
        setFaseGarcom("Aguardando Chamada no Salão");
        p7.root.position.set(-5.6, 0, -1.8);
        doorLeaf.rotation.y = 0;
        waiterDish.visible = false;
      } else if (fsmTime < 8.0) {
        // Estado 2: Abre porta vaivém e caminha até o passe
        setFaseGarcom("Garçom em Deslocamento Seguro");
        const walkProg = (fsmTime - 4.5) / 3.5;
        const walkX = -4.8 + walkProg * 5.7; // De -4.8 até +0.9
        p7.root.position.set(walkX, 0, -1.8);
        p7.root.rotation.y = Math.PI / 2; // andando para a direita (+X)

        // Balanço das pernas e braços da caminhada
        const stride = Math.sin(walkProg * 24);
        p7.leftLeg.rotation.x = stride * 0.5;
        p7.rightLeg.rotation.x = -stride * 0.5;
        p7.leftArm.rotation.x = -stride * 0.35;
        p7.rightArm.rotation.x = stride * 0.35;

        // Porta vaivém balança nos primeiros segundos
        if (walkProg < 0.3) {
          doorLeaf.rotation.y = Math.sin(walkProg * Math.PI * 3.3) * 1.3;
        } else {
          doorLeaf.rotation.y *= 0.92;
        }
      } else if (fsmTime < 9.5) {
        // Estado 3: Coleta do prato finalizado
        setFaseGarcom("Passe: Coleta do Prato Finalizado");
        p7.root.position.set(0.9, 0, -1.8);
        p7.root.rotation.y = -Math.PI / 2; // vira para o balcão (-X / voltado p/ balcão)
        p7.leftLeg.rotation.x = 0;
        p7.rightLeg.rotation.x = 0;

        // Aceno de cabeça e mãos pegando o prato
        p7.head.rotation.x = 0.12;
        p7.leftArm.rotation.x = -1.1;
        p7.rightArm.rotation.x = -1.1;

        if (fsmTime > 8.8) {
          platingDish.visible = false;
          waiterDish.visible = true;
          waiterDish.position.set(0, 1.05, 0.32);
        }
      } else {
        // Estado 4: Retorno e saída com prato estabilizado
        setFaseGarcom("Transporte Seguro ao Salão");
        const returnProg = (fsmTime - 9.5) / 4.5;
        const returnX = 0.9 - returnProg * 5.7;
        p7.root.position.set(returnX, 0, -1.8);
        p7.root.rotation.y = -Math.PI / 2; // andando para a esquerda (-X)

        // Braços seguram o prato estabilizado (IK compensation)
        p7.leftArm.rotation.x = -1.2;
        p7.rightArm.rotation.x = -1.2;
        p7.leftArm.rotation.z = -0.2;
        p7.rightArm.rotation.z = 0.2;

        const stride = Math.sin(returnProg * 24);
        p7.leftLeg.rotation.x = stride * 0.5;
        p7.rightLeg.rotation.x = -stride * 0.5;

        // Abre a porta para sair no final
        if (returnProg > 0.8) {
          doorLeaf.rotation.y = -Math.sin((returnProg - 0.8) * Math.PI * 5) * 1.2;
        } else {
          doorLeaf.rotation.y *= 0.92;
        }
      }

      // -----------------------------------------------------------------------
      // PARTÍCULAS: VAPOR DO CALDEIRÃO E FUMAÇA DA CHAPA
      // -----------------------------------------------------------------------
      const sPos = steamGeo.attributes.position.array;
      for (let i = 0; i < steamCount; i++) {
        sPos[i * 3 + 1] += steamSpeeds[i * 3 + 1];
        sPos[i * 3] += Math.sin(time * 4 + i) * 0.003;
        if (sPos[i * 3 + 1] > 2.8) {
          sPos[i * 3] = 4.2 + (Math.random() - 0.5) * 0.25;
          sPos[i * 3 + 1] = 1.3;
          sPos[i * 3 + 2] = -1.9 + (Math.random() - 0.5) * 0.25;
        }
      }
      steamGeo.attributes.position.needsUpdate = true;

      const gPos = griddleGeo.attributes.position.array;
      for (let i = 0; i < griddleCount; i++) {
        gPos[i * 3 + 1] += 0.007;
        if (gPos[i * 3 + 1] > 2.7) {
          gPos[i * 3] = 4.1 + (Math.random() - 0.5) * 0.35;
          gPos[i * 3 + 1] = 0.95;
          gPos[i * 3 + 2] = -0.6 + (Math.random() - 0.5) * 0.55;
        }
      }
      griddleGeo.attributes.position.needsUpdate = true;

      // Pulsação suave do queimador a gás
      stoveLight.intensity = 1.8 + Math.sin(time * 12) * 0.4;

      // Render Three.js
      renderer.render(scene, camera);
      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);

    // CLEANUP DISPOSAL
    return () => {
      destroyed = true;
      cancelAnimationFrame(animId);

      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('resize', handleResize);

      // Desalocar geometrias e materiais
      floorGeo.dispose();
      matPiso.dispose();
      matInox.dispose();
      matInoxEscuro.dispose();
      matParede.dispose();
      matDolma.dispose();
      matAvental.dispose();
      matTouca.dispose();
      matSapato.dispose();
      matPeleClara.dispose();
      matPeleMorena.dispose();
      matPeleMedia.dispose();
      steamGeo.dispose();
      steamMat.dispose();
      griddleGeo.dispose();
      griddleSmokeMat.dispose();

      renderer.dispose();
    };
  }, []);

  return (
    <div 
      ref={containerRef}
      className={`relative w-full aspect-[16/9.8] max-h-[82vh] rounded-3xl overflow-hidden border border-slate-700/80 shadow-2xl bg-slate-950 select-none ${className}`}
    >
      {/* Canvas Three.js WebGL Real 3D */}
      <canvas 
        ref={canvasRef} 
        className="w-full h-full block cursor-grab active:cursor-grabbing" 
      />

      {/* Vinheta Estilizada de Estúdio */}
      <div className="absolute inset-0 bg-radial from-transparent via-transparent to-slate-950/45 pointer-events-none" />

      {/* Pinos Interativos de Auditoria Sanitária (RDC 216/04) */}
      <div className="absolute inset-0 pointer-events-none">
        {estacoesSanitarias.map((estacao) => {
          const Icone = estacao.icone;
          const isSelected = estacaoAtiva?.id === estacao.id;

          return (
            <div
              key={estacao.id}
              style={{ left: `${estacao.x}%`, top: `${estacao.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
            >
              <button
                type="button"
                onClick={() => setEstacaoAtiva(isSelected ? null : estacao)}
                onMouseEnter={() => setEstacaoAtiva(estacao)}
                onMouseLeave={() => setEstacaoAtiva(null)}
                className={`relative flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full text-white cursor-pointer transition-all duration-300 shadow-xl ${
                  estacao.cor
                } ${isSelected ? 'scale-125 ring-4 ring-white/70' : 'hover:scale-115 opacity-85 hover:opacity-100'}`}
                title={estacao.nome}
              >
                <span className="absolute inset-0 rounded-full bg-white/40 animate-ping pointer-events-none" />
                <Icone size={13} className="relative z-10" />
              </button>

              {/* Tooltip de Auditoria Sanitária */}
              {isSelected && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 w-60 sm:w-64 p-3 bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-2xl shadow-2xl text-white text-xs z-30 animate-fadeIn pointer-events-none">
                  <div className="flex items-center justify-between gap-1 border-b border-slate-800 pb-1.5 mb-1.5">
                    <strong className="text-[11px] font-black tracking-tight text-white flex items-center gap-1">
                      <CheckCircle2 size={12} className="text-emerald-400" />
                      {estacao.nome}
                    </strong>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {estacao.status}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-300 leading-relaxed">
                    {estacao.desc}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Header Flutuante da Cozinha (Status da Coreografia FSM e Personagens) */}
      <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2 pointer-events-none">
        <div className="bg-slate-900/85 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10 text-white shadow-xl flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-bold text-slate-200">
            7 Profissionais em Ação • RDC 216/04
          </span>
        </div>

        <div className="bg-slate-900/85 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-amber-300 shadow-xl text-[10px] font-bold hidden sm:flex items-center gap-1.5">
          <Clock size={11} className="text-amber-400" />
          <span>FSM Serviço: {faseGarcom}</span>
        </div>
      </div>

      {/* Rodapé Flutuante com Metadados da Engine 3D */}
      <div className="absolute bottom-3 right-4 z-20 flex items-center gap-2 text-[10px] text-slate-400 pointer-events-none">
        <span className="bg-slate-900/80 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-white/5 font-mono">
          WebGL • Three.js • {fps} FPS
        </span>
      </div>
    </div>
  );
}
