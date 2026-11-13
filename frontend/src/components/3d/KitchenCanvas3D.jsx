import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { 
  Thermometer, 
  Droplets, 
  ChefHat, 
  ShieldCheck, 
  Sparkles,
  Flame,
  Clock,
  CheckCircle2,
  Maximize2
} from 'lucide-react';

/**
 * KitchenCanvas3D - Cozinha Profissional Animada em 3D com Three.js
 * 
 * Baseado na ilustração oficial da cozinha industrial (1024x571).
 * Implementa:
 * 1. Fundo 3D em perspectiva com mouse parallax real (Three.js)
 * 2. Sistema de Partículas 3D:
 *    - Vapor volumétrico do Caldeirão subindo para a coifa
 *    - Fumaça e fagulhas da Chapa de Grelhados
 *    - Fluxo contínuo de água e respingos na pia de lavagem
 *    - Partículas de atmosfera/ar da cozinha em suspensão
 * 3. Animação Procedural dos 6 Cozinheiros em ação contínua:
 *    - Cozinheiro 1 (Pia esq.): Braços esfregando louça, água corrente e reflexos
 *    - Cozinheiro 2 (Fundos): Montagem de pratos e manipulação em frente aos refrigeradores
 *    - Cozinheiro 3 (Ilha central): Corte ritmado de legumes na tábua verde
 *    - Cozinheiro 4 (Fogão): Concha mexendo o caldeirão em ciclo elíptico + vibração
 *    - Cozinheiro 5 (Chapa): Espátula virando hambúrgueres + calor da grelha
 *    - Cozinheiro 6 (Primeiro plano dir.): Fatiamento veloz com faca de chef e brilho na lâmina
 * 4. Pinos Interativos de Auditoria Sanitária (RDC 216/04 e POPs)
 */

export default function KitchenCanvas3D({ className = "" }) {
  const containerRef = useRef(null);
  const canvas3dRef = useRef(null);
  const canvasAnimRef = useRef(null);

  const [pontoAtivo, setPontoAtivo] = useState(null);
  const [fps, setFps] = useState(60);

  // Pontos de Controle Sanitário para Inspeção Interativa
  const postosTrabalho = [
    {
      id: 'pia',
      nome: 'Pia de Higienização de Utensílios',
      x: 14.5,
      y: 56.5,
      icone: Droplets,
      cor: 'bg-blue-500',
      status: 'POP-01 Ativo',
      detalhe: 'Água a 45°C com detergente desengordurante neutro e sanitização final com álcool 70%.'
    },
    {
      id: 'ilha_preparo',
      nome: 'Ilha Central de Pré-Preparo de Hortifrúti',
      x: 42.5,
      y: 53.0,
      icone: ChefHat,
      cor: 'bg-emerald-500',
      status: 'Cloração 150ppm',
      detalhe: 'Higienização de vegetais por imersão clorada por 15 min. Tábua verde padronizada.'
    },
    {
      id: 'caldeirao',
      nome: 'Fogão Industrial: PCC Térmico 01',
      x: 64.5,
      y: 43.5,
      icone: Flame,
      cor: 'bg-amber-500',
      status: '84.2°C • Conforme',
      detalhe: 'Cocção segura acima de 74°C no centro geométrico. Monitorado em tempo real.'
    },
    {
      id: 'chapa',
      nome: 'Chapa de Grelhados e Carnes',
      x: 77.0,
      y: 48.0,
      icone: Thermometer,
      cor: 'bg-orange-500',
      status: 'Grelha 185°C',
      detalhe: 'Ponto seguro de cocção. Monitoramento de fumaça e exaustão contínua pela coifa.'
    },
    {
      id: 'refrigeracao',
      nome: 'Câmaras Frigoríficas de Inox',
      x: 35.0,
      y: 35.0,
      icone: ShieldCheck,
      cor: 'bg-indigo-500',
      status: '1.4°C • Conforme',
      detalhe: 'Refrigeração de carnes e laticínios conforme POP-03. Registro automático de temperatura.'
    },
    {
      id: 'porcionamento',
      nome: 'Bancada Frontal de Finalização',
      x: 85.0,
      y: 76.0,
      icone: Sparkles,
      cor: 'bg-purple-500',
      status: 'Corte de Alta Precisão',
      detalhe: 'Manipulação imediata pós-higienização para montagem e serviço ágil.'
    }
  ];

  useEffect(() => {
    const container = containerRef.current;
    const canvas3d = canvas3dRef.current;
    const canvasAnim = canvasAnimRef.current;
    if (!container || !canvas3d || !canvasAnim) return;

    let animationFrameId;
    let isDestroyed = false;

    // =========================================================================
    // 1. THREE.JS: CENA, CÂMERA E RENDERER COM PARALLAX
    // =========================================================================
    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0, 4.8);

    const renderer = new THREE.WebGLRenderer({
      canvas: canvas3d,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Carregamento da Textura da Cozinha
    const textureLoader = new THREE.TextureLoader();
    const kitchenTexture = textureLoader.load('/kitchen-art.jpg', () => {
      kitchenTexture.generateMipmaps = true;
      kitchenTexture.minFilter = THREE.LinearMipmapLinearFilter;
    });

    // Plano de Fundo 3D em 16:9
    const planeGeo = new THREE.PlaneGeometry(5.2, 5.2 * (571 / 1024));
    const planeMat = new THREE.MeshBasicMaterial({ 
      map: kitchenTexture,
      transparent: true,
      opacity: 0.98
    });
    const kitchenMesh = new THREE.Mesh(planeGeo, planeMat);
    scene.add(kitchenMesh);

    // =========================================================================
    // 2. SISTEMAS DE PARTÍCULAS 3D EM TEMPO REAL (THREE.JS)
    // =========================================================================
    
    // A. Vapor do Caldeirão (Stock Pot Steam)
    const steamCount = 60;
    const steamGeo = new THREE.BufferGeometry();
    const steamPositions = new Float32Array(steamCount * 3);
    const steamSpeeds = new Float32Array(steamCount * 3);
    const steamLifes = new Float32Array(steamCount);

    // Coordenadas mundiais 3D do topo do caldeirão
    const pot3dX = 0.76;
    const pot3dY = 0.32;

    for (let i = 0; i < steamCount; i++) {
      steamPositions[i * 3] = pot3dX + (Math.random() - 0.5) * 0.14;
      steamPositions[i * 3 + 1] = pot3dY + Math.random() * 0.45;
      steamPositions[i * 3 + 2] = 0.05 + (Math.random() - 0.5) * 0.05;

      steamSpeeds[i * 3] = (Math.random() - 0.5) * 0.003;
      steamSpeeds[i * 3 + 1] = 0.005 + Math.random() * 0.008; // Sobe em direção à coifa
      steamSpeeds[i * 3 + 2] = 0;

      steamLifes[i] = Math.random();
    }

    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
    const steamMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.065,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const steamPoints = new THREE.Points(steamGeo, steamMat);
    scene.add(steamPoints);

    // B. Fumaça e Brilho da Chapa (Griddle Sizzle)
    const griddleCount = 45;
    const griddleGeo = new THREE.BufferGeometry();
    const griddlePositions = new Float32Array(griddleCount * 3);
    const griddleSpeeds = new Float32Array(griddleCount * 3);
    const griddle3dX = 1.38;
    const griddle3dY = 0.05;

    for (let i = 0; i < griddleCount; i++) {
      griddlePositions[i * 3] = griddle3dX + (Math.random() - 0.5) * 0.25;
      griddlePositions[i * 3 + 1] = griddle3dY + Math.random() * 0.4;
      griddlePositions[i * 3 + 2] = 0.06;

      griddleSpeeds[i * 3] = (Math.random() - 0.5) * 0.004;
      griddleSpeeds[i * 3 + 1] = 0.004 + Math.random() * 0.007;
      griddleSpeeds[i * 3 + 2] = 0;
    }

    griddleGeo.setAttribute('position', new THREE.BufferAttribute(griddlePositions, 3));
    const griddleMat = new THREE.PointsMaterial({
      color: 0xffd8a8,
      size: 0.05,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const griddlePoints = new THREE.Points(griddleGeo, griddleMat);
    scene.add(griddlePoints);

    // C. Gotas e Respingos da Pia de Lavagem
    const waterCount = 30;
    const waterGeo = new THREE.BufferGeometry();
    const waterPositions = new Float32Array(waterCount * 3);
    const waterSpeeds = new Float32Array(waterCount * 3);
    const sink3dX = -1.82;
    const sink3dY = -0.32;

    for (let i = 0; i < waterCount; i++) {
      waterPositions[i * 3] = sink3dX + (Math.random() - 0.5) * 0.1;
      waterPositions[i * 3 + 1] = sink3dY + Math.random() * 0.2;
      waterPositions[i * 3 + 2] = 0.08;

      waterSpeeds[i * 3] = (Math.random() - 0.5) * 0.004;
      waterSpeeds[i * 3 + 1] = -0.008 - Math.random() * 0.006; // Água cai na cuba
      waterSpeeds[i * 3 + 2] = 0;
    }

    waterGeo.setAttribute('position', new THREE.BufferAttribute(waterPositions, 3));
    const waterMat = new THREE.PointsMaterial({
      color: 0x93c5fd,
      size: 0.035,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const waterPoints = new THREE.Points(waterGeo, waterMat);
    scene.add(waterPoints);

    // D. Poeira de Luz e Atmosfera da Cozinha
    const dustCount = 40;
    const dustGeo = new THREE.BufferGeometry();
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 4.5;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 2.5;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 1.5;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.02,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // =========================================================================
    // 3. CONTROLE DE MOUSE PARALLAX EM 3D
    // =========================================================================
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetX = x * 0.28;
      targetY = y * 0.18;
    };

    const handleMouseLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('mouseleave', handleMouseLeave);

    // =========================================================================
    // 4. CANVAS 2D: ANIMAÇÕES PROCEDURAIS DOS 6 COZINHEIROS
    // =========================================================================
    const ctx = canvasAnim.getContext('2d');

    const resizeCanvases = () => {
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (cw === 0 || ch === 0) return;

      renderer.setSize(cw, ch);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();

      canvasAnim.width = cw;
      canvasAnim.height = ch;
    };

    window.addEventListener('resize', resizeCanvases);
    resizeCanvases();

    // Loop de Animação Principal
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsTimer = 0;

    const animate = (time) => {
      if (isDestroyed) return;

      const delta = (time - lastTime) / 1000;
      lastTime = time;

      // Cálculo de FPS
      frameCount++;
      fpsTimer += delta;
      if (fpsTimer >= 1.0) {
        setFps(Math.round(frameCount / fpsTimer));
        frameCount = 0;
        fpsTimer = 0;
      }

      const t = time * 0.001;

      // 1. Suavização da Câmera 3D (Lerp)
      mouseX += (targetX - mouseX) * 0.05;
      mouseY += (targetY - mouseY) * 0.05;
      camera.position.x = mouseX;
      camera.position.y = mouseY;
      camera.lookAt(0, 0, 0);

      kitchenMesh.rotation.y = mouseX * 0.08;
      kitchenMesh.rotation.x = -mouseY * 0.06;

      // 2. Animar Vapor do Caldeirão (Three.js)
      const steamPos = steamGeo.attributes.position.array;
      for (let i = 0; i < steamCount; i++) {
        steamPos[i * 3 + 1] += steamSpeeds[i * 3 + 1];
        steamPos[i * 3] += Math.sin(t * 3 + i) * 0.002;

        // Se passar da coifa ou do tempo de vida, reseta para a boca do caldeirão
        if (steamPos[i * 3 + 1] > pot3dY + 0.65) {
          steamPos[i * 3] = pot3dX + (Math.random() - 0.5) * 0.12;
          steamPos[i * 3 + 1] = pot3dY;
        }
      }
      steamGeo.attributes.position.needsUpdate = true;

      // 3. Animar Fumaça da Chapa (Three.js)
      const griddlePos = griddleGeo.attributes.position.array;
      for (let i = 0; i < griddleCount; i++) {
        griddlePos[i * 3 + 1] += griddleSpeeds[i * 3 + 1];
        griddlePos[i * 3] += Math.sin(t * 4 + i) * 0.0015;

        if (griddlePos[i * 3 + 1] > griddle3dY + 0.55) {
          griddlePos[i * 3] = griddle3dX + (Math.random() - 0.5) * 0.22;
          griddlePos[i * 3 + 1] = griddle3dY;
        }
      }
      griddleGeo.attributes.position.needsUpdate = true;

      // 4. Animar Água da Pia (Three.js)
      const waterPos = waterGeo.attributes.position.array;
      for (let i = 0; i < waterCount; i++) {
        waterPos[i * 3 + 1] += waterSpeeds[i * 3 + 1];
        waterPos[i * 3] += (Math.random() - 0.5) * 0.002;

        if (waterPos[i * 3 + 1] < sink3dY - 0.25) {
          waterPos[i * 3] = sink3dX + (Math.random() - 0.5) * 0.08;
          waterPos[i * 3 + 1] = sink3dY;
        }
      }
      waterGeo.attributes.position.needsUpdate = true;

      // 5. Renderizar Cena 3D
      renderer.render(scene, camera);

      // =======================================================================
      // 6. RENDERIZAR MOVIMENTOS DOS 6 COZINHEIROS NO CANVAS 2D
      // =======================================================================
      const cw = canvasAnim.width;
      const ch = canvasAnim.height;

      ctx.clearRect(0, 0, cw, ch);

      // Escala proporcional da imagem 1024x571 projetada
      const scaleX = cw / 1024;
      const scaleY = ch / 571;

      // -----------------------------------------------------------------------
      // COZINHEIRO 1: PIA DE LAVAGEM (Esquerda)
      // Lavando louça/mãos na cuba com água corrente e respingos
      // -----------------------------------------------------------------------
      const c1x = 135 * scaleX;
      const c1y = 350 * scaleY;
      const c1Scrub = Math.sin(t * 6) * (4 * scaleY);
      const c1Head = Math.sin(t * 3) * (2 * scaleY);

      // Jato de Água da Torneira
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.75)';
      ctx.lineWidth = 2.5 * scaleX;
      ctx.moveTo(88 * scaleX, 320 * scaleY);
      ctx.bezierCurveTo(90 * scaleX, 335 * scaleY, 98 * scaleX, 350 * scaleY, 115 * scaleX, 370 * scaleY);
      ctx.stroke();

      // Respingos dinâmicos na cuba
      for (let j = 0; j < 4; j++) {
        const dropPhase = (t * 8 + j * 1.5) % 3;
        ctx.fillStyle = `rgba(186, 230, 253, ${0.8 - dropPhase * 0.25})`;
        ctx.beginPath();
        ctx.arc(
          (115 + Math.sin(j + t * 4) * 12) * scaleX, 
          (370 - dropPhase * 8) * scaleY, 
          (1.8 - dropPhase * 0.4) * scaleX, 
          0, 
          Math.PI * 2
        );
        ctx.fill();
      }

      // Braços/Mãos esfregando a louça
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.ellipse(c1x + c1Scrub, c1y, 14 * scaleX, 8 * scaleY, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Reflexo sutil de água na cuba
      ctx.fillStyle = `rgba(147, 197, 253, ${0.15 + Math.sin(t * 4) * 0.08})`;
      ctx.fillRect(100 * scaleX, 355 * scaleY, 40 * scaleX, 22 * scaleY);
      ctx.restore();

      // -----------------------------------------------------------------------
      // COZINHEIRO 2: BANCADA DO FUNDO (Centro-Fundo)
      // Manipulando travessas e preparando ingredientes
      // -----------------------------------------------------------------------
      const c2x = 440 * scaleX;
      const c2y = 252 * scaleY;
      const c2Arm = Math.cos(t * 4) * (3 * scaleX);

      ctx.save();
      // Brilho sutil da faca/utensílio do fundo
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.ellipse(c2x + c2Arm, c2y, 8 * scaleX, 5 * scaleY, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // -----------------------------------------------------------------------
      // COZINHEIRA 3: ILHA CENTRAL DE PREPARO (Centro)
      // Fatiando pepino/vegetais na tábua verde com ritmo constante
      // -----------------------------------------------------------------------
      const c3BoardX = 428 * scaleX;
      const c3BoardY = 338 * scaleY;
      const c3Chop = Math.abs(Math.sin(t * 7.5)) * (9 * scaleY);
      const c3Glint = (t * 2) % 1;

      ctx.save();
      // Movimento da Faca e Braço Direito (Corte)
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2 * scaleX;

      // Lâmina em ação
      ctx.beginPath();
      ctx.moveTo(c3BoardX - 10 * scaleX, c3BoardY - 14 * scaleY - c3Chop);
      ctx.lineTo(c3BoardX + 16 * scaleX, c3BoardY - 4 * scaleY - c3Chop * 0.7);
      ctx.lineTo(c3BoardX + 14 * scaleX, c3BoardY - c3Chop * 0.7);
      ctx.lineTo(c3BoardX - 12 * scaleX, c3BoardY - 8 * scaleY - c3Chop);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Flash/Brilho metálico da faca ao atingir a tábua
      if (c3Chop < 2 * scaleY) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(c3BoardX + 8 * scaleX, c3BoardY - 2 * scaleY, 3.5 * scaleX, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // -----------------------------------------------------------------------
      // COZINHEIRO 4: FOGÃO INDUSTRIAL & CALDEIRÃO (Direita)
      // Mexendo o grande caldeirão com concha em movimento elíptico
      // -----------------------------------------------------------------------
      const potX = 648 * scaleX;
      const potY = 245 * scaleY;
      const stirX = Math.cos(t * 3.5) * (7 * scaleX);
      const stirY = Math.sin(t * 3.5) * (3.5 * scaleY);

      ctx.save();
      // Cabo da Concha em Movimento Elíptico
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.8 * scaleX;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(595 * scaleX, 230 * scaleY); // Mão do cozinheiro
      ctx.lineTo(potX + stirX, potY + stirY); // Ponta da concha no caldeirão
      ctx.stroke();

      // Brilho alaranjado do queimador a gás sob a panela (Pulsando)
      const flamePulse = 0.45 + Math.sin(t * 12) * 0.15;
      const gradFlame = ctx.createRadialGradient(potX, 290 * scaleY, 2, potX, 290 * scaleY, 24 * scaleX);
      gradFlame.addColorStop(0, `rgba(249, 115, 22, ${flamePulse})`);
      gradFlame.addColorStop(0.6, `rgba(234, 88, 12, ${flamePulse * 0.5})`);
      gradFlame.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gradFlame;
      ctx.fillRect(potX - 30 * scaleX, 275 * scaleY, 60 * scaleX, 30 * scaleY);
      ctx.restore();

      // -----------------------------------------------------------------------
      // COZINHEIRO 5: CHAPA QUENTE / GRELHADOS (Extrema Direita)
      // Pressionando espátula e virando hambúrgueres na grelha
      // -----------------------------------------------------------------------
      const griddleX = 785 * scaleX;
      const griddleY = 308 * scaleY;
      const spatulaPress = Math.sin(t * 5) > 0.4 ? (3 * scaleY) : 0;

      ctx.save();
      // Espátula Inox
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1 * scaleX;
      ctx.fillRect(griddleX - 6 * scaleX, griddleY - 10 * scaleY + spatulaPress, 14 * scaleX, 4 * scaleY);
      
      // Cabo da espátula até a mão
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2 * scaleX;
      ctx.beginPath();
      ctx.moveTo(760 * scaleX, 290 * scaleY);
      ctx.lineTo(griddleX, griddleY - 8 * scaleY + spatulaPress);
      ctx.stroke();

      // Calor da Chapa (Efeito térmico sutil)
      const heatWave = Math.sin(t * 8) * (2 * scaleX);
      ctx.fillStyle = 'rgba(251, 146, 60, 0.12)';
      ctx.fillRect(griddleX - 25 * scaleX + heatWave, griddleY - 20 * scaleY, 50 * scaleX, 15 * scaleY);
      ctx.restore();

      // -----------------------------------------------------------------------
      // COZINHEIRA 6: PRIMEIRO PLANO DIREITO (Corte em Alta Frequência)
      // Fatiamento contínuo de pepinos na tábua verde com a grande faca de chef
      // -----------------------------------------------------------------------
      const c6KnifeX = 860 * scaleX;
      const c6KnifeY = 475 * scaleY;
      const c6Chop = Math.abs(Math.sin(t * 8.5)) * (14 * scaleY);
      const c6Angle = -0.15 + (c6Chop / 14) * 0.12;

      ctx.save();
      ctx.translate(c6KnifeX, c6KnifeY);
      ctx.rotate(c6Angle);

      // Grande Lâmina de Aço Inox
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5 * scaleX;

      ctx.beginPath();
      ctx.moveTo(-35 * scaleX, -8 * scaleY - c6Chop);
      ctx.lineTo(38 * scaleX, -2 * scaleY - c6Chop * 0.6);
      ctx.lineTo(35 * scaleX, 3 * scaleY - c6Chop * 0.6);
      ctx.lineTo(-30 * scaleX, 1 * scaleY - c6Chop);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Brilho / Sheen sliding da lâmina em movimento
      const glintX = (-30 + ((t * 3.5) % 1) * 65) * scaleX;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.ellipse(glintX, -3 * scaleY - c6Chop * 0.8, 3.5 * scaleX, 1.2 * scaleY, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Partículas de fatiamento quando a faca atinge a tábua
      if (c6Chop < 2.5 * scaleY) {
        ctx.fillStyle = '#4ade80'; // verde pepino fresco
        ctx.beginPath();
        ctx.arc(28 * scaleX, 2 * scaleY, 2.2 * scaleX, 0, Math.PI * 2);
        ctx.arc(34 * scaleX, 0, 1.8 * scaleX, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Próximo Frame
      animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);

    // =========================================================================
    // CLEANUP & DISPOSAL (Conforme regras do threejs-fundamentals)
    // =========================================================================
    return () => {
      isDestroyed = true;
      cancelAnimationFrame(animationFrameId);

      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('resize', resizeCanvases);

      // Desalocar Geometrias, Materiais e Texturas
      planeGeo.dispose();
      planeMat.dispose();
      kitchenTexture.dispose();

      steamGeo.dispose();
      steamMat.dispose();
      griddleGeo.dispose();
      griddleMat.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();

      renderer.dispose();
    };
  }, []);

  return (
    <div 
      ref={containerRef}
      className={`relative w-full aspect-[1024/571] max-h-[82vh] rounded-3xl overflow-hidden border border-slate-700/80 shadow-2xl bg-slate-950 select-none group ${className}`}
    >
      {/* 1. Canvas 3D (Three.js - Fundo, Câmera Parallax e Partículas 3D) */}
      <canvas 
        ref={canvas3dRef} 
        className="absolute inset-0 w-full h-full object-cover z-0" 
      />

      {/* 2. Canvas 2D (Overlay de Animação Procedural dos 6 Cozinheiros) */}
      <canvas 
        ref={canvasAnimRef} 
        className="absolute inset-0 w-full h-full pointer-events-none z-10" 
      />

      {/* 3. Vinheta Cinemática e Iluminação Ambiente */}
      <div className="absolute inset-0 bg-radial from-transparent via-transparent to-slate-950/50 pointer-events-none z-15" />

      {/* 4. Pinos Interativos de Auditoria Sanitária (RDC 216/04) */}
      <div className="absolute inset-0 z-20 pointer-events-none">
        {postosTrabalho.map((posto) => {
          const Icone = posto.icone;
          const isSelected = pontoAtivo?.id === posto.id;

          return (
            <div
              key={posto.id}
              style={{ left: `${posto.x}%`, top: `${posto.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
            >
              {/* Botão Pulsante do Posto de Trabalho */}
              <button
                type="button"
                onClick={() => setPontoAtivo(isSelected ? null : posto)}
                onMouseEnter={() => setPontoAtivo(posto)}
                onMouseLeave={() => setPontoAtivo(null)}
                className={`relative flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full text-white cursor-pointer transition-all duration-300 shadow-lg ${
                  posto.cor
                } ${isSelected ? 'scale-125 ring-4 ring-white/60' : 'hover:scale-115 opacity-80 hover:opacity-100'}`}
                title={posto.nome}
              >
                <span className="absolute inset-0 rounded-full bg-white/40 animate-ping pointer-events-none" />
                <Icone size={13} className="relative z-10" />
              </button>

              {/* Tooltip Detalhado do Ponto de Inspeção */}
              {isSelected && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 sm:w-64 p-3 bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl shadow-2xl text-white text-xs z-30 animate-fadeIn pointer-events-none">
                  <div className="flex items-center justify-between gap-1 border-b border-slate-800 pb-1.5 mb-1.5">
                    <strong className="text-[11px] font-black tracking-tight text-white flex items-center gap-1">
                      <CheckCircle2 size={12} className="text-emerald-400" />
                      {posto.nome}
                    </strong>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {posto.status}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-300 leading-relaxed font-normal">
                    {posto.detalhe}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 5. Header Flutuante da Cozinha (Status em Tempo Real) */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2 pointer-events-none">
        <div className="bg-slate-900/85 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-white shadow-xl flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-bold text-slate-200">
            6 Estações Ativas • Operação em Andamento
          </span>
        </div>
      </div>

      {/* 6. Rodapé Flutuante com Metadados da Cena */}
      <div className="absolute bottom-3 right-4 z-20 flex items-center gap-2 text-[10px] text-slate-400/80 pointer-events-none">
        <span className="bg-slate-900/70 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-white/5">
          Three.js 3D Parallax • {fps} FPS
        </span>
      </div>
    </div>
  );
}
