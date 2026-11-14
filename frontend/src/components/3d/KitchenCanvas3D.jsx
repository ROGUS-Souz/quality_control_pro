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
  Eye
} from 'lucide-react';

/**
 * KitchenCanvas3D - Cozinha Industrial Interativa 3D de Alta Fidelidade (Three.js WebGL)
 * 
 * Refatoração Visual, Iluminação de Estúdio & Pathfinding RDC 216/04:
 * 1. Iluminação de Estúdio com RoomEnvironment + PMREMGenerator, ACESFilmicToneMapping e 4 luminárias de teto.
 * 2. Inox escovado realista, piso antiderrapante cinza claro e azulejos com rejunte procedural.
 * 3. Bancadas com pés tubulares de inox, sapatas niveladoras e cantos arredondados (RoundedBoxGeometry).
 * 4. Coifa trapezoidal, fritadeira com cestos aramados, geladeiras duplas com 4 portas e pias de higienização suspensas.
 * 5. Personagens com formas orgânicas suaves (CapsuleGeometry + articulações esféricas) sem blocos quadrados.
 * 6. Pathfinding contínuo do Garçom via CatmullRomCurve3 com abertura de porta por proximidade sem colisão física.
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
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let animId;
    let destroyed = false;

    // =========================================================================
    // 1. CENA, CÂMERA & RENDERER COM TONE MAPPING E ENVIRONMENT MAP
    // =========================================================================
    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.FogExp2(0x0f172a, 0.038);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    // Câmera oblíqua superior (~45 graus) enquadrando toda a cozinha
    camera.position.set(1.8, 6.4, 8.2);
    camera.lookAt(0, 0.8, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Tone Mapping & Sombras Suaves (conforme especificação)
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

    // =========================================================================
    // 2. TEXTURAS PROCEDURAIS & MATERIAIS REALISTAS
    // =========================================================================
    
    // Textura procedural de azulejos claros com rejunte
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

    // Aço Inox Escovado (Refletivo e Claro)
    const matInox = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.6,
      roughness: 0.28
    });

    // Inox Escuro para cubas e chapas
    const matInoxEscuro = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.55,
      roughness: 0.35
    });

    // Piso Antiderrapante Sanitário Cinza Claro
    const matPiso = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.7,
      metalness: 0.05
    });

    // Grelha Metálica do Ralo Sifonado Rente ao Chão
    const matRalo = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.7,
      roughness: 0.3
    });

    // Paredes Azulejadas Claras
    const matParede = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.5,
      metalness: 0.05,
      map: tileTexture
    });

    // Dólmã e Avental dos Profissionais
    const matDolma = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.02
    });

    const matAvental = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.9,
      metalness: 0.0
    });

    const matTouca = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0
    });

    const matSapato = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.8,
      metalness: 0.1
    });

    // Tons de Pele Limpos e Suaves
    const matPeleClara = new THREE.MeshStandardMaterial({ color: 0xdf9b76, roughness: 0.65 });
    const matPeleMorena = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.65 });
    const matPeleMedia = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.65 });

    // Acessórios e Ingredientes
    const matTabuaVerde = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 });
    const matTabuaBranca = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    const matPepino = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4 });
    const matPrato = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0.1 });
    const matComida = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
    const matCarneChapa = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 });
    const matPortaVaivem = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.65 });
    const matVidro = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45, roughness: 0.1 });

    // =========================================================================
    // 3. ILUMINAÇÃO DE ESTÚDIO (HEMISPHERE + DIRECTIONAL + 4 LUMINÁRIAS)
    // =========================================================================

    // Iluminação global clara e limpa
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xdbeafe, 1.4);
    scene.add(hemiLight);

    // Luz Direcional superior projetando sombras suaves
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
    dirLight.position.set(-8, 15, 10);
    dirLight.castShadow = true;
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 35;
    dirLight.shadow.camera.left = -9;
    dirLight.shadow.camera.right = 9;
    dirLight.shadow.camera.top = 9;
    dirLight.shadow.camera.bottom = -9;
    scene.add(dirLight);

    // 4 Luminárias Embutidas no Teto (PointLights)
    const ceilingLights = [
      new THREE.Vector3(-2.8, 3.8, -1.6),
      new THREE.Vector3(2.8, 3.8, -1.6),
      new THREE.Vector3(-2.8, 3.8, 1.8),
      new THREE.Vector3(2.8, 3.8, 1.8),
    ];

    ceilingLights.forEach((pos) => {
      const pLight = new THREE.PointLight(0xffffff, 0.8, 12);
      pLight.position.copy(pos);
      scene.add(pLight);

      // Spot visual embutido no teto
      const fixtureMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 0.03, 16),
        matInox
      );
      fixtureMesh.position.set(pos.x, 3.98, pos.z);
      scene.add(fixtureMesh);
    });

    // Luz âmbar sutil dos queimadores do fogão
    const stoveLight = new THREE.PointLight(0xf97316, 2.2, 4.0);
    stoveLight.position.set(3.8, 1.05, -1.9);
    scene.add(stoveLight);

    // =========================================================================
    // 4. ARQUITETURA DA COZINHA (PISO E PAREDES)
    // =========================================================================

    // Piso Antiderrapante
    const floorGeo = new THREE.PlaneGeometry(13, 10);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(floorGeo, matPiso);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Ralos sifonados com grelha metálica embutidos rentes ao chão
    const raloGeo = new THREE.BoxGeometry(0.22, 0.005, 7.2);
    const ralo1 = new THREE.Mesh(raloGeo, matRalo);
    ralo1.position.set(-1.8, 0.003, 0.2);
    scene.add(ralo1);

    const ralo2 = new THREE.Mesh(raloGeo, matRalo);
    ralo2.position.set(1.9, 0.003, 0.2);
    scene.add(ralo2);

    // Paredes
    const backWallGeo = new THREE.BoxGeometry(13, 4.2, 0.1);
    const backWall = new THREE.Mesh(backWallGeo, matParede);
    backWall.position.set(0, 2.1, -4.5);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const leftWallGeo = new THREE.BoxGeometry(0.1, 4.2, 10);
    const leftWall = new THREE.Mesh(leftWallGeo, matParede);
    leftWall.position.set(-6.5, 2.1, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rightWallGeo = new THREE.BoxGeometry(0.1, 4.2, 10);
    const rightWall = new THREE.Mesh(rightWallGeo, matParede);
    rightWall.position.set(6.5, 2.1, 0);
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    // Faixa Bate-carrinho Inox
    const bumperGeo = new RoundedBoxGeometry(13, 0.18, 0.03, 4, 0.015);
    const bumper = new THREE.Mesh(bumperGeo, matInox);
    bumper.position.set(0, 0.88, -4.43);
    scene.add(bumper);

    // =========================================================================
    // 5. PORTA VAIVÉM COM PIVÔ NA DOBRADIÇA (SEM COLISÃO FÍSICA)
    // =========================================================================
    // Batente na parede esquerda em X: -6.45, abertura entre Z: -2.0 e Z: -1.0
    // O pivô da dobradiça fica exatamente em (-6.45, 0, -2.0)
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-6.45, 0, -2.0);

    const doorLeafGeo = new RoundedBoxGeometry(0.05, 2.2, 0.96, 4, 0.025);
    // Deslocado em metade da largura (0.48) para girar a partir da borda da dobradiça
    const doorLeafMesh = new THREE.Mesh(doorLeafGeo, matPortaVaivem);
    doorLeafMesh.position.set(0, 1.1, 0.48);
    doorLeafMesh.castShadow = true;
    doorPivot.add(doorLeafMesh);

    // Visor circular de vidro na folha
    const portholeGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.07, 24);
    portholeGeo.rotateZ(Math.PI / 2);
    const portholeMesh = new THREE.Mesh(portholeGeo, matVidro);
    portholeMesh.position.set(0, 1.5, 0.48);
    doorPivot.add(portholeMesh);

    // Placa de empurrar (push plate inox)
    const pushPlate = new THREE.Mesh(
      new RoundedBoxGeometry(0.06, 0.35, 0.14, 4, 0.01),
      matInox
    );
    pushPlate.position.set(0, 1.05, 0.82);
    doorPivot.add(pushPlate);

    scene.add(doorPivot);

    // =========================================================================
    // 6. FÁBRICA DE BANCADAS PROFISSIONAIS (TAMPO + 4 PÉS TUBULARES + SAPATAS)
    // =========================================================================
    function createStainlessTable(width, depth, height = 0.88, topThickness = 0.08, hasShelf = true) {
      const tableGroup = new THREE.Group();

      // Tampo com bordas arredondadas (RoundedBoxGeometry)
      const topGeo = new RoundedBoxGeometry(width, topThickness, depth, 4, 0.035);
      const topMesh = new THREE.Mesh(topGeo, matInox);
      topMesh.position.y = height - topThickness / 2;
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      tableGroup.add(topMesh);

      // 4 Pés Cilíndricos de Inox com sapatas niveladoras
      const legHeight = height - topThickness;
      const legRadius = 0.022;
      const legGeo = new THREE.CylinderGeometry(legRadius, legRadius, legHeight, 16);
      const footGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.025, 16);

      const offsetX = width / 2 - 0.07;
      const offsetZ = depth / 2 - 0.07;

      const corners = [
        [-offsetX, -offsetZ],
        [offsetX, -offsetZ],
        [-offsetX, offsetZ],
        [offsetX, offsetZ]
      ];

      corners.forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, matInox);
        leg.position.set(lx, legHeight / 2, lz);
        leg.castShadow = true;
        tableGroup.add(leg);

        const foot = new THREE.Mesh(footGeo, matInoxEscuro);
        foot.position.set(lx, 0.0125, lz);
        tableGroup.add(foot);
      });

      // Prateleira Inferior Lisa em Inox
      if (hasShelf) {
        const shelfGeo = new RoundedBoxGeometry(width - 0.09, 0.025, depth - 0.09, 4, 0.02);
        const shelfMesh = new THREE.Mesh(shelfGeo, matInox);
        shelfMesh.position.y = 0.22;
        shelfMesh.castShadow = true;
        shelfMesh.receiveShadow = true;
        tableGroup.add(shelfMesh);
      }

      return tableGroup;
    }

    // =========================================================================
    // 7. POSTOS DE TRABALHO & EQUIPAMENTOS DETALHADOS
    // =========================================================================

    // A. ZONA DE LAVAGEM (Esquerda Frontal -X, +Z)
    const sinkUnit = new THREE.Group();
    sinkUnit.position.set(-4.0, 0, 1.8);

    // Mesa de inox aberta
    const sinkTable = createStainlessTable(2.4, 0.88, 0.88, 0.08, true);
    sinkUnit.add(sinkTable);

    // Duas cubas profundas embutidas com cantos arredondados
    const bowlGeo = new RoundedBoxGeometry(0.72, 0.36, 0.62, 4, 0.03);
    const bowl1 = new THREE.Mesh(bowlGeo, matInoxEscuro);
    bowl1.position.set(-0.35, 0.68, 0);
    sinkUnit.add(bowl1);

    const bowl2 = new THREE.Mesh(bowlGeo, matInoxEscuro);
    bowl2.position.set(0.55, 0.68, 0);
    sinkUnit.add(bowl2);

    // Torneira curva pescoço-de-ganso de inox
    const faucetGroup = new THREE.Group();
    faucetGroup.position.set(0.1, 0.88, -0.32);

    const faucetBase = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 12), matInox);
    faucetBase.position.y = 0.14;
    faucetGroup.add(faucetBase);

    // Curva pescoço de ganso (TorusGeometry arc)
    const faucetArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.09, 0.016, 12, 16, Math.PI),
      matInox
    );
    faucetArc.position.set(0, 0.28, 0.09);
    faucetArc.rotation.z = Math.PI / 2;
    faucetGroup.add(faucetArc);

    sinkUnit.add(faucetGroup);

    // Escorredor vazado de pratos inox
    const rackGeo = new RoundedBoxGeometry(0.5, 0.28, 0.72, 4, 0.02);
    const rack = new THREE.Mesh(rackGeo, matInox);
    rack.position.set(-0.85, 1.02, 0);
    sinkUnit.add(rack);

    // Lixeira com pedal inox ao lado
    const trashGroup = new THREE.Group();
    trashGroup.position.set(-4.0, 0, 2.7);

    const trashBody = new THREE.Mesh(
      new RoundedBoxGeometry(0.38, 0.68, 0.38, 4, 0.04),
      matInox
    );
    trashBody.position.y = 0.34;
    trashBody.castShadow = true;
    trashGroup.add(trashBody);

    const trashPedal = new THREE.Mesh(
      new RoundedBoxGeometry(0.12, 0.02, 0.1, 4, 0.005),
      matInoxEscuro
    );
    trashPedal.position.set(0, 0.02, 0.22);
    trashGroup.add(trashPedal);

    scene.add(trashGroup);
    scene.add(sinkUnit);

    // B. ILHA CENTRAL DE PRÉ-PREPARO (Centro 0, 0, 0)
    const island = new THREE.Group();
    island.position.set(0, 0, 0);

    const islandTable = createStainlessTable(2.6, 1.2, 0.88, 0.08, true);
    island.add(islandTable);

    // Cubas Gastronorm (GNs) embutidas no centro
    for (let i = 0; i < 3; i++) {
      const gnGeo = new RoundedBoxGeometry(0.34, 0.12, 0.25, 4, 0.02);
      const gn = new THREE.Mesh(gnGeo, matInoxEscuro);
      gn.position.set(-0.38 + i * 0.38, 0.9, -0.22);
      island.add(gn);
    }

    // Tábua verde de hortifrúti (esquerda para P2)
    const boardGreen1Geo = new RoundedBoxGeometry(0.52, 0.03, 0.36, 4, 0.02);
    const boardGreen1 = new THREE.Mesh(boardGreen1Geo, matTabuaVerde);
    boardGreen1.position.set(-0.7, 0.9, 0.15);
    island.add(boardGreen1);

    // Tábua branca de apoio (direita)
    const boardWhiteGeo = new RoundedBoxGeometry(0.52, 0.03, 0.36, 4, 0.02);
    const boardWhite = new THREE.Mesh(boardWhiteGeo, matTabuaBranca);
    boardWhite.position.set(0.7, 0.9, 0.15);
    island.add(boardWhite);

    scene.add(island);

    // C. BANCADA DE CORTE FRONTAL (Direita Frontal +X, +Z)
    const frontBench = new THREE.Group();
    frontBench.position.set(2.8, 0, 2.2);

    const frontTable = createStainlessTable(1.6, 0.88, 0.88, 0.08, true);
    frontBench.add(frontTable);

    const boardGreen2 = new THREE.Mesh(boardGreen1Geo, matTabuaVerde);
    boardGreen2.position.set(0, 0.9, 0.05);
    frontBench.add(boardGreen2);

    // Pepinos fatiados sobre a bancada
    for (let i = 0; i < 6; i++) {
      const pepinoGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.016, 14);
      const pepino = new THREE.Mesh(pepinoGeo, matPepino);
      pepino.position.set(-0.12 + i * 0.048, 0.925, 0.05);
      frontBench.add(pepino);
    }

    scene.add(frontBench);

    // D. LINHA QUENTE SOB COIFA TRAPEZOIDAL (Parede Direita +X, -Z a +Z)
    const hotLine = new THREE.Group();
    hotLine.position.set(4.2, 0, -0.6);

    // 1. Fogão Industrial (ao fundo)
    const stoveGroup = new THREE.Group();
    stoveGroup.position.set(0, 0, -1.5);

    const stoveBody = new THREE.Mesh(
      new RoundedBoxGeometry(0.92, 0.88, 1.15, 4, 0.04),
      matInox
    );
    stoveBody.position.y = 0.44;
    stoveBody.castShadow = true;
    stoveGroup.add(stoveBody);

    // 4 Bocas com grelhas de ferro fundido
    for (let gx = -0.22; gx <= 0.22; gx += 0.44) {
      for (let gz = -0.28; gz <= 0.28; gz += 0.56) {
        const grate = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 0.025, 16),
          matInoxEscuro
        );
        grate.position.set(gx, 0.89, gz);
        stoveGroup.add(grate);
      }
    }

    // Caldeirão grande de inox sobre o fogão
    const potGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.42, 24);
    const pot = new THREE.Mesh(potGeo, matInox);
    pot.position.set(0, 1.1, -0.28);
    pot.castShadow = true;
    stoveGroup.add(pot);

    // Alças do caldeirão
    const handle1 = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 16, Math.PI), matInox);
    handle1.position.set(-0.29, 1.18, -0.28);
    handle1.rotation.y = Math.PI / 2;
    stoveGroup.add(handle1);

    const handle2 = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 16, Math.PI), matInox);
    handle2.position.set(0.29, 1.18, -0.28);
    handle2.rotation.y = -Math.PI / 2;
    stoveGroup.add(handle2);

    hotLine.add(stoveGroup);

    // 2. Chapa Quente (no meio)
    const griddleGroup = new THREE.Group();
    griddleGroup.position.set(0, 0, -0.3);

    const griddleBody = new THREE.Mesh(
      new RoundedBoxGeometry(0.92, 0.88, 0.95, 4, 0.04),
      matInox
    );
    griddleBody.position.y = 0.44;
    griddleBody.castShadow = true;
    griddleGroup.add(griddleBody);

    // Placa de cocção escurecida com canaleta de gordura
    const plateGeo = new RoundedBoxGeometry(0.8, 0.04, 0.84, 4, 0.02);
    const plate = new THREE.Mesh(plateGeo, matInoxEscuro);
    plate.position.set(0, 0.89, 0);
    griddleGroup.add(plate);

    // 2 Hambúrgueres suculentos na chapa
    const patty1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.026, 18), matCarneChapa);
    patty1.position.set(-0.12, 0.925, -0.15);
    griddleGroup.add(patty1);

    const patty2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.026, 18), matCarneChapa);
    patty2.position.set(-0.12, 0.925, 0.18);
    griddleGroup.add(patty2);

    hotLine.add(griddleGroup);

    // 3. Fritadeira Dupla com Cestos Aramados (na frente)
    const fryerGroup = new THREE.Group();
    fryerGroup.position.set(0, 0, 0.85);

    const fryerBody = new THREE.Mesh(
      new RoundedBoxGeometry(0.92, 0.88, 0.85, 4, 0.04),
      matInox
    );
    fryerBody.position.y = 0.44;
    fryerBody.castShadow = true;
    fryerGroup.add(fryerBody);

    // Duas cubas de óleo
    const vat1 = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.25, 0.55, 4, 0.02), matInoxEscuro);
    vat1.position.set(-0.2, 0.8, 0);
    fryerGroup.add(vat1);

    const vat2 = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.25, 0.55, 4, 0.02), matInoxEscuro);
    vat2.position.set(0.2, 0.8, 0);
    fryerGroup.add(vat2);

    // 2 Cestos Aramados com Cabos Pretos (conforme especificação)
    function createFryerBasket() {
      const basket = new THREE.Group();
      // Corpo vazado aramado
      const bMesh = new THREE.Mesh(
        new RoundedBoxGeometry(0.26, 0.16, 0.42, 4, 0.015),
        matInox
      );
      basket.add(bMesh);

      // Cabo ergonômico preto
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.28, 12),
        matSapato
      );
      handle.position.set(0, 0.16, 0.28);
      handle.rotation.x = Math.PI / 4;
      basket.add(handle);

      return basket;
    }

    const basket1 = createFryerBasket();
    basket1.position.set(-0.2, 0.96, 0);
    fryerGroup.add(basket1);

    const basket2 = createFryerBasket();
    basket2.position.set(0.2, 0.96, 0);
    fryerGroup.add(basket2);

    hotLine.add(fryerGroup);

    // 4. Coifa de Exaustão Trapezoidal Inox (Larga na base, afunilando para o teto)
    const hoodGroup = new THREE.Group();
    hoodGroup.position.set(0, 2.5, -0.3);

    // Base larga da coifa
    const hoodBaseGeo = new RoundedBoxGeometry(1.28, 0.35, 3.8, 4, 0.04);
    const hoodBase = new THREE.Mesh(hoodBaseGeo, matInox);
    hoodBase.castShadow = true;
    hoodGroup.add(hoodBase);

    // Topo afunilado trapezoidal
    const hoodTaperGeo = new RoundedBoxGeometry(0.85, 0.4, 3.2, 4, 0.04);
    const hoodTaper = new THREE.Mesh(hoodTaperGeo, matInox);
    hoodTaper.position.set(-0.15, 0.32, 0);
    hoodTaper.castShadow = true;
    hoodGroup.add(hoodTaper);

    // Duto cilíndrico de sucção até o teto
    const ductGeo = new THREE.CylinderGeometry(0.24, 0.24, 1.2, 20);
    const duct = new THREE.Mesh(ductGeo, matInox);
    duct.position.set(-0.15, 0.95, 0);
    hoodGroup.add(duct);

    hotLine.add(hoodGroup);
    scene.add(hotLine);

    // E. BANCADA DE EMPRATAMENTO & PASSE (Fundo Central 0, 0, -2.8)
    const platingBench = new THREE.Group();
    platingBench.position.set(0, 0, -2.8);

    const platingTable = createStainlessTable(2.8, 0.85, 0.88, 0.08, true);
    platingBench.add(platingTable);

    // Prato pronto na bancada para o passe
    const platingDish = new THREE.Group();
    platingDish.position.set(0.1, 0.89, 0);

    const dishBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.02, 20),
      matPrato
    );
    platingDish.add(dishBase);

    const dishFood = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 14, 10),
      matComida
    );
    dishFood.scale.set(1.1, 0.4, 1.1);
    dishFood.position.y = 0.02;
    platingDish.add(dishFood);

    platingBench.add(platingDish);
    scene.add(platingBench);

    // F. GELADEIRAS DUPLAS INOX AO FUNDO COM RELEVO DE 4 PORTAS
    function createDoubleReachInFridge(posX) {
      const fridgeGroup = new THREE.Group();
      fridgeGroup.position.set(posX, 0, -4.1);

      // Gabinete principal de inox
      const bodyMesh = new THREE.Mesh(
        new RoundedBoxGeometry(1.15, 2.2, 0.8, 4, 0.04),
        matInox
      );
      bodyMesh.position.y = 1.1;
      bodyMesh.castShadow = true;
      fridgeGroup.add(bodyMesh);

      // Relevo de 4 portas frontais independentes
      const doorWidth = 0.52;
      const doorHeight = 0.96;
      const doorThickness = 0.035;
      const doorGeo = new RoundedBoxGeometry(doorWidth, doorHeight, doorThickness, 4, 0.02);

      const handleGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.5, 12);

      const doorPositions = [
        [-0.28, 1.62], // superior esq
        [0.28, 1.62],  // superior dir
        [-0.28, 0.58], // inferior esq
        [0.28, 0.58]   // inferior dir
      ];

      doorPositions.forEach(([dx, dy]) => {
        const door = new THREE.Mesh(doorGeo, matInox);
        door.position.set(dx, dy, 0.41);
        fridgeGroup.add(door);

        // Puxador vertical de inox tubular
        const handle = new THREE.Mesh(handleGeo, matInoxEscuro);
        handle.position.set(dx > 0 ? dx - 0.2 : dx + 0.2, dy, 0.44);
        fridgeGroup.add(handle);
      });

      // Painel Digital de Temperatura LED verde
      const display = new THREE.Mesh(
        new RoundedBoxGeometry(0.18, 0.06, 0.02, 4, 0.01),
        new THREE.MeshBasicMaterial({ color: 0x10b981 })
      );
      display.position.set(0, 2.12, 0.41);
      fridgeGroup.add(display);

      return fridgeGroup;
    }

    const fridge1 = createDoubleReachInFridge(-1.2);
    scene.add(fridge1);

    const fridge2 = createDoubleReachInFridge(0.2);
    scene.add(fridge2);

    // G. PIAS DE HIGIENIZAÇÃO DAS MÃOS SUSPENSAS NA PAREDE DO FUNDO
    function createHandwashStation(posX) {
      const station = new THREE.Group();
      station.position.set(posX, 0.95, -4.38);

      // Pia suspensa com cantos arredondados
      const sinkMesh = new THREE.Mesh(
        new RoundedBoxGeometry(0.44, 0.26, 0.38, 4, 0.03),
        matInox
      );
      sinkMesh.castShadow = true;
      station.add(sinkMesh);

      // Torneira pescoço de ganso com sensor
      const faucet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.22, 10),
        matInox
      );
      faucet.position.set(0, 0.22, -0.1);
      station.add(faucet);

      // Saboneteira antibacteriana líquida
      const soap = new THREE.Mesh(
        new RoundedBoxGeometry(0.1, 0.18, 0.08, 4, 0.015),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
      );
      soap.position.set(0, 0.48, -0.05);
      station.add(soap);

      // Dispenser de papel toalha branco
      const towel = new THREE.Mesh(
        new RoundedBoxGeometry(0.28, 0.32, 0.14, 4, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 })
      );
      towel.position.set(0, 0.85, -0.05);
      station.add(towel);

      return station;
    }

    const handSink1 = createHandwashStation(-2.6);
    scene.add(handSink1);

    const handSink2 = createHandwashStation(1.8);
    scene.add(handSink2);

    // =========================================================================
    // 8. SISTEMAS DE PARTÍCULAS 3D: VAPOR DO CALDEIRÃO E FUMAÇA DA CHAPA
    // =========================================================================

    // A. Vapor do Caldeirão subindo para a coifa
    const steamCount = 55;
    const steamGeo = new THREE.BufferGeometry();
    const steamPositions = new Float32Array(steamCount * 3);
    const steamSpeeds = new Float32Array(steamCount * 3);

    for (let i = 0; i < steamCount; i++) {
      steamPositions[i * 3] = 4.2 + (Math.random() - 0.5) * 0.22;
      steamPositions[i * 3 + 1] = 1.3 + Math.random() * 1.3;
      steamPositions[i * 3 + 2] = -1.78 + (Math.random() - 0.5) * 0.22;

      steamSpeeds[i * 3] = (Math.random() - 0.5) * 0.003;
      steamSpeeds[i * 3 + 1] = 0.009 + Math.random() * 0.014;
      steamSpeeds[i * 3 + 2] = (Math.random() - 0.5) * 0.003;
    }

    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
    const steamMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.12,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const steamParticles = new THREE.Points(steamGeo, steamMat);
    scene.add(steamParticles);

    // B. Fumaça suave da chapa de hambúrguer
    const griddleCount = 40;
    const griddleSmokeGeo = new THREE.BufferGeometry();
    const griddlePositions = new Float32Array(griddleCount * 3);
    for (let i = 0; i < griddleCount; i++) {
      griddlePositions[i * 3] = 4.1 + (Math.random() - 0.5) * 0.35;
      griddlePositions[i * 3 + 1] = 0.95 + Math.random() * 1.5;
      griddlePositions[i * 3 + 2] = -0.9 + (Math.random() - 0.5) * 0.55;
    }
    griddleSmokeGeo.setAttribute('position', new THREE.BufferAttribute(griddlePositions, 3));
    const griddleSmokeMat = new THREE.PointsMaterial({
      color: 0xffedd5,
      size: 0.09,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const griddleParticles = new THREE.Points(griddleSmokeGeo, griddleSmokeMat);
    scene.add(griddleParticles);

    // =========================================================================
    // 9. PERSONAGENS COM FORMAS ORGÂNICAS E SUAVES (CAPSULEGEOMETRY + ESFERAS)
    // =========================================================================

    function createChefRig(skinMat, heightScale = 1.0) {
      const root = new THREE.Group();

      const pelvis = new THREE.Group();
      pelvis.position.y = 0.88 * heightScale;
      root.add(pelvis);

      // Quadril com CapsuleGeometry suave
      const hipsMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.12, 0.07, 8, 16),
        matDolma
      );
      pelvis.add(hipsMesh);

      // Coluna / Tronco orgânico
      const spine = new THREE.Group();
      spine.position.y = 0.08 * heightScale;
      pelvis.add(spine);

      // Peito em cápsula suave
      const chestMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.15, 0.24, 8, 16),
        matDolma
      );
      chestMesh.position.y = 0.16 * heightScale;
      chestMesh.castShadow = true;
      spine.add(chestMesh);

      // Avental branco cobrindo do peito até os joelhos
      const apron = new THREE.Mesh(
        new RoundedBoxGeometry(0.28, 0.62, 0.035, 4, 0.02),
        matAvental
      );
      apron.position.set(0, -0.05 * heightScale, 0.12 * heightScale);
      spine.add(apron);

      // Pescoço
      const neck = new THREE.Group();
      neck.position.y = 0.34 * heightScale;
      spine.add(neck);

      const head = new THREE.Group();
      neck.add(head);

      // Cabeça em SphereGeometry oval suave (scale.y = 1.1)
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 14), skinMat);
      face.scale.set(0.94, 1.1, 0.95);
      face.position.y = 0.11 * heightScale;
      head.add(face);

      // Touca sanitária branca cobrindo 100% do cabelo
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.124, 18, 14), matTouca);
      cap.scale.set(1.02, 0.92, 1.05);
      cap.position.set(0, 0.14 * heightScale, -0.01 * heightScale);
      head.add(cap);

      // Braço Esquerdo com articulação esférica no ombro e cotovelo
      const leftClavicle = new THREE.Group();
      leftClavicle.position.set(-0.21 * heightScale, 0.28 * heightScale, 0);
      spine.add(leftClavicle);

      // Articulação do Ombro Esquerdo
      const lShoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), matDolma);
      leftClavicle.add(lShoulderJoint);

      const leftArm = new THREE.Group();
      leftClavicle.add(leftArm);
      const lArmMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.042, 0.16, 8, 16),
        matDolma
      );
      lArmMesh.position.y = -0.11 * heightScale;
      leftArm.add(lArmMesh);

      // Articulação do Cotovelo Esquerdo
      const lElbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), matDolma);
      lElbowJoint.position.y = -0.22 * heightScale;
      leftArm.add(lElbowJoint);

      const leftForearm = new THREE.Group();
      leftForearm.position.y = -0.22 * heightScale;
      leftArm.add(leftForearm);
      const lForeMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.038, 0.15, 8, 16),
        matDolma
      );
      lForeMesh.position.y = -0.1 * heightScale;
      leftForearm.add(lForeMesh);

      const leftHand = new THREE.Group();
      leftHand.position.y = -0.2 * heightScale;
      leftForearm.add(leftHand);
      const lHandMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
      leftHand.add(lHandMesh);

      // Braço Direito com articulação esférica no ombro e cotovelo
      const rightClavicle = new THREE.Group();
      rightClavicle.position.set(0.21 * heightScale, 0.28 * heightScale, 0);
      spine.add(rightClavicle);

      // Articulação do Ombro Direito
      const rShoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), matDolma);
      rightClavicle.add(rShoulderJoint);

      const rightArm = new THREE.Group();
      rightClavicle.add(rightArm);
      const rArmMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.042, 0.16, 8, 16),
        matDolma
      );
      rArmMesh.position.y = -0.11 * heightScale;
      rightArm.add(rArmMesh);

      // Articulação do Cotovelo Direito
      const rElbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), matDolma);
      rElbowJoint.position.y = -0.22 * heightScale;
      rightArm.add(rElbowJoint);

      const rightForearm = new THREE.Group();
      rightForearm.position.y = -0.22 * heightScale;
      rightArm.add(rightForearm);
      const rForeMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.038, 0.15, 8, 16),
        matDolma
      );
      rForeMesh.position.y = -0.1 * heightScale;
      rightForearm.add(rForeMesh);

      const rightHand = new THREE.Group();
      rightHand.position.y = -0.2 * heightScale;
      rightForearm.add(rightHand);
      const rHandMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
      rightHand.add(rHandMesh);

      // Pernas em CapsuleGeometry e sapatos arredondados
      const thighGeo = new THREE.CapsuleGeometry(0.052, 0.22, 8, 16);
      const kneeGeo = new THREE.SphereGeometry(0.05, 12, 10);
      const calfGeo = new THREE.CapsuleGeometry(0.048, 0.22, 8, 16);
      // Sapatos pretos arredondados (CapsuleGeometry rotacionado horizontalmente)
      const shoeGeo = new THREE.CapsuleGeometry(0.042, 0.11, 8, 16);
      shoeGeo.rotateX(Math.PI / 2);

      // Perna Esquerda
      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.09 * heightScale, -0.06 * heightScale, 0);
      pelvis.add(leftLeg);

      const lThigh = new THREE.Mesh(thighGeo, matDolma);
      lThigh.position.y = -0.15 * heightScale;
      leftLeg.add(lThigh);

      const lKnee = new THREE.Mesh(kneeGeo, matDolma);
      lKnee.position.y = -0.32 * heightScale;
      leftLeg.add(lKnee);

      const leftCalf = new THREE.Group();
      leftCalf.position.y = -0.32 * heightScale;
      leftLeg.add(leftCalf);

      const lCalfMesh = new THREE.Mesh(calfGeo, matDolma);
      lCalfMesh.position.y = -0.15 * heightScale;
      leftCalf.add(lCalfMesh);

      const leftShoe = new THREE.Mesh(shoeGeo, matSapato);
      leftShoe.position.set(0, -0.32 * heightScale, 0.04 * heightScale);
      leftCalf.add(leftShoe);

      // Perna Direita
      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.09 * heightScale, -0.06 * heightScale, 0);
      pelvis.add(rightLeg);

      const rThigh = new THREE.Mesh(thighGeo, matDolma);
      rThigh.position.y = -0.15 * heightScale;
      rightLeg.add(rThigh);

      const rKnee = new THREE.Mesh(kneeGeo, matDolma);
      rKnee.position.y = -0.32 * heightScale;
      rightLeg.add(rKnee);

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

    const p1Plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.015, 16), matPrato);
    p1.leftHand.add(p1Plate);
    const p1Sponge = new THREE.Mesh(
      new RoundedBoxGeometry(0.05, 0.03, 0.07, 4, 0.01),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.9 })
    );
    p1.rightHand.add(p1Sponge);

    // 2. PERSONAGEM 2: COZINHEIRA ILHA CENTRAL 1 (Mulher)
    const p2 = createChefRig(matPeleMorena, 0.96);
    p2.root.position.set(-1.15, 0, 0.15);
    p2.root.rotation.y = Math.PI / 2; // voltada para a ilha (+X)
    scene.add(p2.root);

    const knife1 = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.035, 0.22, 4, 0.005), matInox);
    knife1.position.set(0, -0.05, 0.08);
    p2.rightHand.add(knife1);

    // 3. PERSONAGEM 3: COZINHEIRA CORTE FRONTAL 2 (Mulher)
    const p3 = createChefRig(matPeleClara, 0.97);
    p3.root.position.set(2.8, 0, 1.6);
    p3.root.rotation.y = 0; // voltada para a bancada (+Z)
    scene.add(p3.root);

    const knife2 = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.035, 0.22, 4, 0.005), matInox);
    knife2.position.set(0, -0.05, 0.08);
    p3.rightHand.add(knife2);

    // 4. PERSONAGEM 4: COZINHEIRO DO FOGÃO (Homem)
    const p4 = createChefRig(matPeleMorena, 1.03);
    p4.root.position.set(3.55, 0, -2.1);
    p4.root.rotation.y = Math.PI / 2; // voltado para o fogão (+X)
    scene.add(p4.root);

    const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.45, 10), matInox);
    ladle.position.set(0, -0.15, 0.15);
    ladle.rotateX(Math.PI / 4);
    p4.rightHand.add(ladle);

    // 5. PERSONAGEM 5: COZINHEIRA DA CHAPA (Mulher)
    const p5 = createChefRig(matPeleMedia, 0.98);
    p5.root.position.set(3.55, 0, -0.9);
    p5.root.rotation.y = Math.PI / 2; // voltada para a chapa (+X)
    scene.add(p5.root);

    const spatula = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.012, 0.25, 4, 0.005), matInox);
    spatula.position.set(0, -0.05, 0.1);
    p5.rightHand.add(spatula);

    // 6. PERSONAGEM 6: COZINHEIRO DE EMPRATAMENTO (Homem)
    const p6 = createChefRig(matPeleClara, 1.01);
    p6.root.position.set(0.1, 0, -3.4);
    p6.root.rotation.y = 0; // voltado para o passe (+Z)
    scene.add(p6.root);

    const tongs = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 8), matInox);
    tongs.position.set(0, -0.05, 0.06);
    p6.rightHand.add(tongs);

    // 7. PERSONAGEM 7: GARÇOM DE SERVIÇO (Homem)
    const p7 = createChefRig(matPeleClara, 1.02);
    scene.add(p7.root);

    // Prato carregado pelo garçom
    const waiterDish = new THREE.Group();
    const wDishBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.02, 20), matPrato);
    waiterDish.add(wDishBase);
    const wDishFood = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), matComida);
    wDishFood.scale.set(1.1, 0.4, 1.1);
    wDishFood.position.y = 0.02;
    waiterDish.add(wDishFood);
    waiterDish.visible = false;
    p7.root.add(waiterDish);

    // =========================================================================
    // 10. CURVA DE PATHFINDING CONTÍNUO DO GARÇOM (CatmullRomCurve3)
    // =========================================================================
    // Trajeto especificado pelo usuário sem colisão:
    // P0: Fora da sala (-6.5, -1.5)
    // P1: Centro do vão da porta (-4.2, -1.5)
    // P2: Dentro da cozinha (-2.8, -1.5)
    // P3: Curva aberta no corredor (-1.5, -2.6)
    // P4: Parada ao lado do passe (0.8, -2.6)
    const waiterCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-6.5, 0, -1.5),
      new THREE.Vector3(-4.2, 0, -1.5),
      new THREE.Vector3(-2.8, 0, -1.5),
      new THREE.Vector3(-1.5, 0, -2.6),
      new THREE.Vector3(0.8, 0, -2.6)
    ]);

    // Posição inicial no ponto 0 fora da sala
    p7.root.position.copy(waiterCurve.getPointAt(0));

    // =========================================================================
    // 11. CONTROLE DE MOUSE PARALLAX SUAVE EM 3D
    // =========================================================================
    let mouseX = 0;
    let mouseY = 0;
    let targetCamX = 1.8;
    let targetCamY = 6.4;

    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetCamX = 1.8 + nx * 0.75;
      targetCamY = 6.4 + ny * 0.45;
    };

    const handleMouseLeave = () => {
      targetCamX = 1.8;
      targetCamY = 6.4;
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
    // 12. LOOP DE ANIMAÇÃO & MÁQUINAS DE ESTADOS (FSM 14s)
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

      // Parallax suave da câmera com interpolação
      camera.position.x += (targetCamX - camera.position.x) * 0.05;
      camera.position.y += (targetCamY - camera.position.y) * 0.05;
      camera.lookAt(0, 0.8, 0);

      // Micro-respiração procedural (0.25 Hz)
      const breath = Math.sin(time * 1.5) * 0.015;

      // -----------------------------------------------------------------------
      // ANIMAÇÃO P1: LAVADOR DE LOUÇA (Loop 6s)
      // -----------------------------------------------------------------------
      const t1 = time % 6.0;
      p1.spine.rotation.x = 0.14 + Math.sin(time * 1.5) * 0.02;

      if (t1 < 1.5) {
        const p = t1 / 1.5;
        p1.leftArm.rotation.x = -0.6 - p * 0.3;
        p1.rightArm.rotation.x = -0.5 - p * 0.4;
      } else if (t1 < 4.0) {
        const scrub = t1 - 1.5;
        p1.leftArm.rotation.x = -0.9 + Math.sin(scrub * 8) * 0.08;
        p1.leftArm.rotation.z = 0.2 + Math.cos(scrub * 4) * 0.1;
        p1.rightArm.rotation.x = -0.9 + Math.sin(scrub * 12) * 0.14;
        p1.rightArm.rotation.z = -0.3 + Math.cos(scrub * 12) * 0.14;
        p1.spine.rotation.y = Math.sin(scrub * 6) * 0.04;
      } else if (t1 < 5.2) {
        p1.leftArm.rotation.x = -0.7;
        p1.rightArm.rotation.x = -0.7;
        p1.leftArm.rotation.z = -0.15;
        p1.rightArm.rotation.z = 0.15;
      } else {
        const p = (t1 - 5.2) / 0.8;
        p1.leftArm.rotation.x = -0.7 + p * 0.2;
        p1.rightArm.rotation.x = -0.7 + p * 0.2;
      }

      // -----------------------------------------------------------------------
      // ANIMAÇÃO P2: COZINHEIRA ILHA CENTRAL (Loop 4s - Rocking Motion)
      // -----------------------------------------------------------------------
      const t2 = time % 4.0;
      p2.spine.rotation.x = 0.16 + breath;

      if (t2 < 2.5) {
        const cut = Math.abs(Math.sin(t2 * 14));
        p2.rightArm.rotation.x = -0.85 - cut * 0.15;
        p2.rightForearm.rotation.x = -0.4 - cut * 0.25;
        p2.leftArm.rotation.x = -0.85;
        p2.leftForearm.rotation.x = -0.35 + Math.sin(t2 * 4) * 0.03;
      } else if (t2 < 3.2) {
        p2.rightArm.rotation.x = -0.9;
        p2.rightArm.rotation.z = -0.3 + Math.sin((t2 - 2.5) * 5) * 0.15;
      } else {
        const p = (t2 - 3.2) / 0.8;
        p2.leftArm.rotation.x = -0.9 - Math.sin(p * Math.PI) * 0.2;
      }

      // -----------------------------------------------------------------------
      // ANIMAÇÃO P3: COZINHEIRA CORTE FRONTAL (Loop assíncrono 5s)
      // -----------------------------------------------------------------------
      const t3 = (time + 1.8) % 5.0;
      p3.spine.rotation.x = 0.15 + breath;

      if (t3 < 3.0) {
        const cut = Math.abs(Math.sin(t3 * 8));
        p3.rightArm.rotation.x = -0.82 - cut * 0.12;
        p3.rightForearm.rotation.x = -0.38 - cut * 0.2;
        p3.leftArm.rotation.x = -0.82;
      } else if (t3 < 3.8) {
        p3.head.rotation.y = Math.sin((t3 - 3.0) * Math.PI * 2) * 0.22;
        p3.rightArm.rotation.x = -0.6;
      } else {
        p3.head.rotation.y = 0;
        p3.leftArm.rotation.x = -0.75 + Math.sin(t3 * 5) * 0.08;
        p3.rightArm.rotation.x = -0.75 + Math.cos(t3 * 5) * 0.08;
      }

      // -----------------------------------------------------------------------
      // ANIMAÇÃO P4: COZINHEIRO DO FOGÃO (Loop 5s - Concha no caldeirão)
      // -----------------------------------------------------------------------
      const t4 = time % 5.0;
      p4.spine.rotation.x = 0.12 + breath;

      if (t4 < 3.5) {
        const stirAngle = t4 * 5;
        p4.rightArm.rotation.x = -0.95 + Math.sin(stirAngle) * 0.18;
        p4.rightArm.rotation.z = 0.1 + Math.cos(stirAngle) * 0.18;
        p4.spine.rotation.y = Math.sin(stirAngle) * 0.06;
      } else if (t4 < 4.3) {
        p4.rightArm.rotation.x = -0.6;
        p4.rightArm.rotation.z = 0.0;
        p4.head.rotation.x = 0.15;
      } else {
        p4.rightArm.rotation.x = -0.85;
      }

      // -----------------------------------------------------------------------
      // ANIMAÇÃO P5: COZINHEIRA DA CHAPA (Loop 6s - Espátula e virada)
      // -----------------------------------------------------------------------
      const t5 = time % 6.0;
      p5.spine.rotation.x = 0.12 + breath;

      if (t5 < 2.0) {
        p5.rightArm.rotation.x = -0.7;
        p5.rightForearm.rotation.x = -0.3;
      } else if (t5 < 3.2) {
        const flip = (t5 - 2.0) / 1.2;
        p5.rightArm.rotation.x = -0.9;
        p5.rightForearm.rotation.z = Math.sin(flip * Math.PI) * 0.8;
        patty1.rotation.x = flip * Math.PI;
      } else if (t5 < 4.5) {
        const press = Math.sin((t5 - 3.2) * 8) * 0.08;
        p5.rightArm.rotation.x = -0.95 + press;
      } else {
        p5.rightArm.rotation.x = -0.6;
      }

      // -----------------------------------------------------------------------
      // FSM INTEGRADA (14s): EMPRATAMENTO (P6) & GARÇOM (P7) VIA CATMULL-ROM
      // -----------------------------------------------------------------------
      const fsmTime = time % 14.0;

      // P6: Cozinheiro de Empratamento
      if (fsmTime < 6.0) {
        p6.spine.rotation.x = 0.22 + breath;
        p6.head.rotation.x = 0.25;
        p6.rightArm.rotation.x = -0.9 + Math.sin(fsmTime * 6) * 0.06;
        p6.leftArm.rotation.x = -0.85 + Math.cos(fsmTime * 4) * 0.04;
        platingDish.position.set(0.1, 0.89, 0);
        platingDish.visible = true;
      } else if (fsmTime < 8.0) {
        const p = (fsmTime - 6.0) / 2.0;
        const ease = 0.5 - 0.5 * Math.cos(p * Math.PI);
        platingDish.position.x = 0.1 + ease * 0.75;
        p6.rightArm.rotation.x = -0.9;
        p6.leftArm.rotation.x = -0.9;
        p6.spine.rotation.y = -ease * 0.2;
      } else {
        p6.spine.rotation.y = 0;
        p6.spine.rotation.x = 0.18;
      }

      // P7: Garçom com navegação suave pela spline
      if (fsmTime < 4.5) {
        // Estado 1: Aguardando fora do salão
        setFaseGarcom("Aguardando Chamada no Salão");
        p7.root.position.copy(waiterCurve.getPointAt(0));
        p7.root.visible = false;
        waiterDish.visible = false;
        p7.leftLeg.rotation.x = 0;
        p7.rightLeg.rotation.x = 0;
      } else if (fsmTime < 8.0) {
        // Estado 2: Entra pela porta e caminha suavemente até o passe (t: 0 -> 1)
        setFaseGarcom("Garçom em Deslocamento Seguro");
        p7.root.visible = true;

        const walkProg = (fsmTime - 4.5) / 3.5;
        const currentPos = waiterCurve.getPointAt(walkProg);
        p7.root.position.copy(currentPos);

        // Orientação contínua na curva olhando para o ponto futuro
        const lookTarget = waiterCurve.getPointAt(Math.min(walkProg + 0.03, 1));
        p7.root.lookAt(lookTarget.x, p7.root.position.y, lookTarget.z);

        // Passada natural
        const stride = Math.sin(walkProg * 26);
        p7.leftLeg.rotation.x = stride * 0.55;
        p7.rightLeg.rotation.x = -stride * 0.55;
        p7.leftArm.rotation.x = -stride * 0.35;
        p7.rightArm.rotation.x = stride * 0.35;
      } else if (fsmTime < 9.5) {
        // Estado 3: Parada no passe, coleta do prato e aceno
        setFaseGarcom("Passe: Coleta do Prato Finalizado");
        p7.root.visible = true;
        p7.root.position.copy(waiterCurve.getPointAt(1.0));
        p7.root.lookAt(-0.3, 0, -2.8); // voltado para o passe/cozinheiro

        p7.leftLeg.rotation.x = 0;
        p7.rightLeg.rotation.x = 0;
        p7.head.rotation.x = 0.14; // Aceno respeitoso
        p7.leftArm.rotation.x = -1.15;
        p7.rightArm.rotation.x = -1.15;

        if (fsmTime > 8.8) {
          platingDish.visible = false;
          waiterDish.visible = true;
          waiterDish.position.set(0, 0.98, 0.32);
        }
      } else {
        // Estado 4: Retorno seguro ao salão (t: 1 -> 0)
        setFaseGarcom("Transporte Seguro ao Salão");
        p7.root.visible = true;

        const returnProg = (fsmTime - 9.5) / 4.5;
        const returnT = Math.max(1.0 - returnProg, 0);
        const currentPos = waiterCurve.getPointAt(returnT);
        p7.root.position.copy(currentPos);

        // Olha para o ponto futuro no trajeto de volta
        const lookTarget = waiterCurve.getPointAt(Math.max(returnT - 0.03, 0));
        p7.root.lookAt(lookTarget.x, p7.root.position.y, lookTarget.z);

        // Passada firme com prato estabilizado na altura do tórax
        const stride = Math.sin(returnProg * 26);
        p7.leftLeg.rotation.x = stride * 0.55;
        p7.rightLeg.rotation.x = -stride * 0.55;

        p7.leftArm.rotation.x = -1.25;
        p7.rightArm.rotation.x = -1.25;
        p7.leftArm.rotation.z = -0.18;
        p7.rightArm.rotation.z = 0.18;

        // Oculta ao sair completamente pelo Ponto 0
        if (returnT <= 0.02) {
          p7.root.visible = false;
        }
      }

      // -----------------------------------------------------------------------
      // ABERTURA SUAVE DA PORTA POR PROXIMIDADE (SEM BLOQUEIO FÍSICO)
      // -----------------------------------------------------------------------
      // Centro do batente em X: -6.45, Z: -1.5
      const distGarcomPorta = Math.hypot(p7.root.position.x - (-6.45), p7.root.position.z - (-1.5));
      const isNearDoor = p7.root.visible && distGarcomPorta < 1.8;
      const targetAngle = isNearDoor ? Math.PI * 0.45 : 0;
      doorPivot.rotation.y = THREE.MathUtils.lerp(doorPivot.rotation.y, targetAngle, 0.1);

      // -----------------------------------------------------------------------
      // ATUALIZAÇÃO DAS PARTÍCULAS: VAPOR E FUMAÇA
      // -----------------------------------------------------------------------
      const sPos = steamGeo.attributes.position.array;
      for (let i = 0; i < steamCount; i++) {
        sPos[i * 3 + 1] += steamSpeeds[i * 3 + 1];
        sPos[i * 3] += Math.sin(time * 4 + i) * 0.003;
        if (sPos[i * 3 + 1] > 2.8) {
          sPos[i * 3] = 4.2 + (Math.random() - 0.5) * 0.25;
          sPos[i * 3 + 1] = 1.3;
          sPos[i * 3 + 2] = -1.78 + (Math.random() - 0.5) * 0.25;
        }
      }
      steamGeo.attributes.position.needsUpdate = true;

      const gPos = griddleSmokeGeo.attributes.position.array;
      for (let i = 0; i < griddleCount; i++) {
        gPos[i * 3 + 1] += 0.007;
        if (gPos[i * 3 + 1] > 2.7) {
          gPos[i * 3] = 4.1 + (Math.random() - 0.5) * 0.35;
          gPos[i * 3 + 1] = 0.95;
          gPos[i * 3 + 2] = -0.9 + (Math.random() - 0.5) * 0.55;
        }
      }
      griddleSmokeGeo.attributes.position.needsUpdate = true;

      // Pulsação suave do queimador a gás
      stoveLight.intensity = 2.0 + Math.sin(time * 12) * 0.4;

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
      tileTexture.dispose();
      matDolma.dispose();
      matAvental.dispose();
      matTouca.dispose();
      matSapato.dispose();
      steamGeo.dispose();
      steamMat.dispose();
      griddleSmokeGeo.dispose();
      griddleSmokeMat.dispose();

      if (envTexture) envTexture.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div 
      ref={containerRef} 
      className={`relative w-full aspect-[16/10] sm:aspect-[16/9.5] rounded-3xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl select-none group ${className}`}
    >
      {/* Canvas WebGL Three.js */}
      <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" />

      {/* Badge Superior: Status Sanitário RDC 216/04 */}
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

      {/* Badge Superior Direito: Indicador de FPS e FSM do Garçom */}
      <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 flex items-center gap-2 pointer-events-none">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/85 border border-white/10 backdrop-blur-md shadow-lg text-[11px] text-slate-300">
          <Clock size={12} className="text-amber-400" />
          <span className="font-semibold text-white">{faseGarcom}</span>
          <span className="text-slate-500">|</span>
          <span className="font-mono text-[10px] text-emerald-400">{fps} FPS</span>
        </div>
      </div>

      {/* Pinos Interativos de Inspeção Sanitária nas Estações */}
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
              className={`relative flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full shadow-lg transition-all duration-300 cursor-pointer ${
                ativa 
                  ? 'bg-white text-slate-950 scale-125 ring-4 ring-amber-400 shadow-amber-500/50' 
                  : `${est.cor} text-white hover:scale-115 hover:ring-2 hover:ring-white/80`
              }`}
              title={est.nome}
            >
              <Icone size={13} strokeWidth={2.5} />
              {!ativa && (
                <span className={`absolute -inset-1 rounded-full ${est.cor} opacity-40 animate-ping pointer-events-none`} />
              )}
            </button>

            {/* Popover Detalhado da Auditoria RDC 216/04 */}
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
                <div className="pt-2 mt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Conformidade Sanitária</span>
                  <span className="text-amber-400 font-bold">100% Auditado</span>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Legenda Flutuante Inferior */}
      <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-20 pointer-events-none">
        <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-white/10 backdrop-blur-md text-[10px] sm:text-[11px] text-slate-400">
          <span className="flex items-center gap-1 text-slate-300 font-semibold">
            <Eye size={12} className="text-amber-400" /> 7 Colaboradores Ativos
          </span>
          <span>•</span>
          <span>Passe Automatizado (FSM 14s)</span>
          <span>•</span>
          <span className="hidden sm:inline">Porta Vaivém c/ Sensor de Proximidade</span>
        </div>
      </div>
    </div>
  );
}
