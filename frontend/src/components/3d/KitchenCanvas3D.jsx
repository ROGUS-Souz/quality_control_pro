import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function KitchenCanvas3D({ className = "" }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Cena e Câmera
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0f172a, 0.08); // slate-900 mist para profundidade cinemática

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(1.5, 2.8, 5.8);

    // 2. Renderer com otimização
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // 3. Materiais PBR estilizados (Aço Inox, Madeira, Ferro Fundido, Fogo)
    const materialInox = new THREE.MeshStandardMaterial({
      color: 0xcccccc,
      metalness: 0.9,
      roughness: 0.25,
    });

    const materialInoxEscuro = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.8,
      roughness: 0.4,
    });

    const materialTabua = new THREE.MeshStandardMaterial({
      color: 0xd97706, // Madeira nobre
      roughness: 0.6,
      metalness: 0.05
    });

    const materialChama = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.85
    });

    const materialChamaAzul = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.95
    });

    const materialPiso = new THREE.MeshStandardMaterial({
      color: 0x1e293b, // Ardósia escura antiderrapante
      roughness: 0.5,
      metalness: 0.2
    });

    const materialParedeAzulejo = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.3,
      metalness: 0.1
    });

    // Grupo de Objetos para Limpeza
    const disposables = [];

    // 4. Elementos Estruturais da Cozinha
    // Piso
    const floorGeo = new THREE.PlaneGeometry(16, 16);
    floorGeo.rotateX(-Math.PI / 2);
    const floor = new THREE.Mesh(floorGeo, materialPiso);
    floor.position.y = 0;
    scene.add(floor);
    disposables.push(floorGeo);

    // Parede de Fundo (Backsplash)
    const wallGeo = new THREE.PlaneGeometry(16, 8);
    const wall = new THREE.Mesh(wallGeo, materialParedeAzulejo);
    wall.position.set(0, 3, -3.5);
    scene.add(wall);
    disposables.push(wallGeo);

    // Faixa Inox Sanitária na Parede
    const backsplashInoxGeo = new THREE.BoxGeometry(10, 1.2, 0.05);
    const backsplashInox = new THREE.Mesh(backsplashInoxGeo, materialInox);
    backsplashInox.position.set(0, 1.8, -3.45);
    scene.add(backsplashInox);
    disposables.push(backsplashInoxGeo);

    // BANCADA CENTRAL DE PREPARO (ILHA DO CHEF EM AÇO INOX)
    const tableTopGeo = new THREE.BoxGeometry(3.6, 0.12, 1.6);
    const tableTop = new THREE.Mesh(tableTopGeo, materialInox);
    tableTop.position.set(0, 1.1, 0);
    scene.add(tableTop);
    disposables.push(tableTopGeo);

    // Pés da bancada em tubo inox
    const legGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.05, 12);
    disposables.push(legGeo);
    const legPositions = [
      [-1.7, 0.55, -0.7],
      [1.7, 0.55, -0.7],
      [-1.7, 0.55, 0.7],
      [1.7, 0.55, 0.7]
    ];
    legPositions.forEach(pos => {
      const leg = new THREE.Mesh(legGeo, materialInox);
      leg.position.set(...pos);
      scene.add(leg);
    });

    // Prateleira inferior da bancada
    const underShelfGeo = new THREE.BoxGeometry(3.4, 0.04, 1.4);
    const underShelf = new THREE.Mesh(underShelfGeo, materialInoxEscuro);
    underShelf.position.set(0, 0.25, 0);
    scene.add(underShelf);
    disposables.push(underShelfGeo);

    // CUBAS GASTRONORM (GN INOX) SOBRE A PRATELEIRA INFERIOR
    const gnGeo = new THREE.BoxGeometry(0.65, 0.25, 0.45);
    disposables.push(gnGeo);
    const gn1 = new THREE.Mesh(gnGeo, materialInox);
    gn1.position.set(-0.9, 0.38, 0.1);
    scene.add(gn1);
    const gn2 = new THREE.Mesh(gnGeo, materialInox);
    gn2.position.set(-0.15, 0.38, 0.1);
    scene.add(gn2);

    // TÁBUA DE CORTE PROFISSIONAL EM CIMA DA BANCADA
    const boardGeo = new THREE.BoxGeometry(1.1, 0.06, 0.75);
    const board = new THREE.Mesh(boardGeo, materialTabua);
    board.position.set(-0.75, 1.19, 0.15);
    scene.add(board);
    disposables.push(boardGeo);

    // FACA DO CHEF (Lâmina em Inox, Cabo Preto)
    const bladeGeo = new THREE.BoxGeometry(0.5, 0.01, 0.08);
    const blade = new THREE.Mesh(bladeGeo, materialInox);
    blade.position.set(-0.7, 1.23, 0.15);
    blade.rotation.y = 0.25;
    scene.add(blade);
    disposables.push(bladeGeo);

    // LINHA DE COCCÃO: FOGÃO INDUSTRIAL & CHAPA (AO FUNDO)
    const stoveBaseGeo = new THREE.BoxGeometry(3.6, 1.05, 1.1);
    const stoveBase = new THREE.Mesh(stoveBaseGeo, materialInoxEscuro);
    stoveBase.position.set(0, 0.52, -2.5);
    scene.add(stoveBase);
    disposables.push(stoveBaseGeo);

    const stoveTopGeo = new THREE.BoxGeometry(3.65, 0.08, 1.15);
    const stoveTop = new THREE.Mesh(stoveTopGeo, materialInox);
    stoveTop.position.set(0, 1.09, -2.5);
    scene.add(stoveTop);
    disposables.push(stoveTopGeo);

    // Grelhas dos Queimadores e Chamas Ativas
    const burnerGeo = new THREE.TorusGeometry(0.18, 0.03, 8, 20);
    burnerGeo.rotateX(Math.PI / 2);
    disposables.push(burnerGeo);

    const flameGroup = new THREE.Group();
    const flameRingGeo = new THREE.RingGeometry(0.12, 0.16, 16);
    flameRingGeo.rotateX(-Math.PI / 2);
    disposables.push(flameRingGeo);

    const burnerPositions = [
      [-1.1, -2.5],
      [-0.4, -2.5],
      [0.4, -2.5],
      [1.1, -2.5]
    ];

    burnerPositions.forEach((pos, idx) => {
      const burner = new THREE.Mesh(burnerGeo, materialInoxEscuro);
      burner.position.set(pos[0], 1.14, pos[1]);
      scene.add(burner);

      // Chamas de fogão profissional nos queimadores
      const flameInner = new THREE.Mesh(flameRingGeo, materialChamaAzul);
      flameInner.position.set(pos[0], 1.15, pos[1]);
      flameGroup.add(flameInner);

      const flameOuter = new THREE.Mesh(flameRingGeo, materialChama);
      flameOuter.position.set(pos[0], 1.16, pos[1]);
      flameOuter.scale.set(1.15, 1.15, 1.15);
      flameGroup.add(flameOuter);
    });
    scene.add(flameGroup);

    // FRIGIDEIRA / SAUTÉ PAN NO QUEIMADOR
    const panBodyGeo = new THREE.CylinderGeometry(0.28, 0.22, 0.12, 20);
    const panBody = new THREE.Mesh(panBodyGeo, materialInoxEscuro);
    panBody.position.set(-0.4, 1.21, -2.5);
    scene.add(panBody);
    disposables.push(panBodyGeo);

    const panHandleGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.45, 8);
    panHandleGeo.rotateZ(Math.PI / 2);
    const panHandle = new THREE.Mesh(panHandleGeo, materialInox);
    panHandle.position.set(-0.1, 1.24, -2.5);
    scene.add(panHandle);
    disposables.push(panHandleGeo);

    // COIFA INDUSTRIAL SUSPENSA (EXHAUST HOOD)
    const hoodGeo = new THREE.ConeGeometry(2.3, 0.9, 4);
    hoodGeo.rotateY(Math.PI / 4);
    const hood = new THREE.Mesh(hoodGeo, materialInox);
    hood.position.set(0, 3.2, -2.5);
    scene.add(hood);
    disposables.push(hoodGeo);

    // Duto de Exaustão superior
    const ductGeo = new THREE.CylinderGeometry(0.35, 0.35, 1.4, 16);
    const duct = new THREE.Mesh(ductGeo, materialInox);
    duct.position.set(0, 4.3, -2.5);
    scene.add(duct);
    disposables.push(ductGeo);

    // VAPOR / PARTÍCULAS LEVES DE COCÇÃO
    const steamCount = 35;
    const steamGeo = new THREE.BufferGeometry();
    const steamPositions = new Float32Array(steamCount * 3);
    const steamVelocities = [];

    for (let i = 0; i < steamCount; i++) {
      steamPositions[i * 3] = -0.4 + (Math.random() - 0.5) * 0.25;
      steamPositions[i * 3 + 1] = 1.3 + Math.random() * 0.9;
      steamPositions[i * 3 + 2] = -2.5 + (Math.random() - 0.5) * 0.25;
      steamVelocities.push({
        y: 0.008 + Math.random() * 0.012,
        wobble: Math.random() * Math.PI * 2
      });
    }
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
    disposables.push(steamGeo);

    const steamMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.09,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending
    });
    const steamParticles = new THREE.Points(steamGeo, steamMat);
    scene.add(steamParticles);

    // DISPLAY DIGITAL DE TEMPERATURA NOVO NA PAREDE (74.5°C PCC Conforme)
    const displayBoxGeo = new THREE.BoxGeometry(0.55, 0.28, 0.06);
    const displayBox = new THREE.Mesh(displayBoxGeo, materialInoxEscuro);
    displayBox.position.set(1.6, 2.1, -3.42);
    scene.add(displayBox);
    disposables.push(displayBoxGeo);

    const screenGeo = new THREE.PlaneGeometry(0.48, 0.22);
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x10b981 }); // Verde esmeralda brilhante
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(1.6, 2.1, -3.38);
    scene.add(screen);
    disposables.push(screenGeo);

    // 5. ILUMINAÇÃO DE ALTO PADRÃO
    // Luz ambiente suave
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    // Spot Direcional Principal do Teto
    const mainLight = new THREE.DirectionalLight(0xfff5eb, 1.8);
    mainLight.position.set(3, 7, 4);
    scene.add(mainLight);

    // Luz de Preenchimento Fria (Aço Inox)
    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.6);
    fillLight.position.set(-4, 5, 2);
    scene.add(fillLight);

    // Ponto de Luz Âmbar Quente no Fogão
    const stoveLight = new THREE.PointLight(0xf59e0b, 1.5, 4.5);
    stoveLight.position.set(0, 1.4, -2.3);
    scene.add(stoveLight);

    // Ponto de Luz Verde sutil do display
    const ledLight = new THREE.PointLight(0x10b981, 0.8, 2.5);
    ledLight.position.set(1.6, 2.1, -3.2);
    scene.add(ledLight);

    // 6. Loop de Animação e Interação com Parallax Suave
    let animationFrameId;
    let clock = new THREE.Clock();
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const handleMouseMove = (e) => {
      const { clientX, clientY } = e;
      const winW = window.innerWidth;
      const winH = window.innerHeight;
      mouseX = (clientX / winW - 0.5) * 0.8;
      mouseY = (clientY / winH - 0.5) * 0.5;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Suave lerp do mouse no ângulo da câmera
      targetX += (mouseX - targetX) * 0.05;
      targetY += (mouseY - targetY) * 0.05;

      // Movimento orbital fluido e sutil da câmera (breathing loop)
      camera.position.x = 1.5 + Math.sin(elapsedTime * 0.25) * 0.25 + targetX;
      camera.position.y = 2.7 + Math.cos(elapsedTime * 0.2) * 0.15 - targetY;
      camera.lookAt(0, 1.3, -0.6);

      // Efeito de pulsação suave da chama do fogão
      const flameScale = 1 + Math.sin(elapsedTime * 9) * 0.08;
      flameGroup.scale.set(1, flameScale, 1);
      stoveLight.intensity = 1.3 + Math.sin(elapsedTime * 12) * 0.3;

      // Animação das partículas de vapor da frigideira
      const posAttr = steamGeo.attributes.position;
      const arr = posAttr.array;
      for (let i = 0; i < steamCount; i++) {
        arr[i * 3 + 1] += steamVelocities[i].y;
        arr[i * 3] += Math.sin(elapsedTime * 2 + steamVelocities[i].wobble) * 0.002;

        // Reset ao atingir a coifa
        if (arr[i * 3 + 1] > 2.8) {
          arr[i * 3 + 1] = 1.25;
          arr[i * 3] = -0.4 + (Math.random() - 0.5) * 0.2;
        }
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };
    animate();

    // 7. Redimensionamento Responsivo
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth || window.innerWidth;
      const newHeight = container.clientHeight || window.innerHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', handleResize);

    // 8. Limpeza de Memória (Zero Memory Leaks)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);

      disposables.forEach(geo => geo.dispose());
      [
        materialInox, 
        materialInoxEscuro, 
        materialTabua, 
        materialChama, 
        materialChamaAzul, 
        materialPiso, 
        materialParedeAzulejo,
        steamMat,
        screenMat
      ].forEach(mat => mat.dispose());

      renderer.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div 
      ref={mountRef} 
      className={`relative w-full h-full overflow-hidden select-none pointer-events-none ${className}`}
    />
  );
}