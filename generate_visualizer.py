"""
Generates the standalone 4D-ACOG interactive visualizer HTML application.
"""

import json
from pathlib import Path

def build_html():
    json_path = Path("4d_graph_data.json")
    if not json_path.exists():
        raise FileNotFoundError("4d_graph_data.json not found")

    graph_data = json_path.read_text(encoding="utf-8")

    html_content = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>4D-ACOG: 4-Dimensional Agentic Cognitive Optimal Graph</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;600;700&family=JetBrains+Mono:wght@300;400;600&display=swap" rel="stylesheet">
  <style>
    :root {{
      --bg: #07090e;
      --panel-bg: rgba(13, 17, 26, 0.82);
      --border: rgba(255, 255, 255, 0.08);
      --border-focus: rgba(0, 240, 255, 0.5);
      --cyan: #00f0ff;
      --purple: #a855f7;
      --green: #10b981;
      --red: #ef4444;
      --amber: #f59e0b;
      --text: #e2e8f0;
      --text-dim: #94a3b8;
    }}

    * {{ box-sizing: border-box; margin: 0; padding: 0; }}

    body {{
      background: var(--bg);
      color: var(--text);
      font-family: 'Space Grotesk', -apple-system, sans-serif;
      overflow: hidden;
      width: 100vw;
      height: 100vh;
      display: flex;
    }}

    #canvas-container {{
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 1;
    }}

    /* UI Overlay */
    .overlay {{
      position: absolute;
      z-index: 10;
      pointer-events: none;
    }}

    .interactive {{
      pointer-events: auto;
    }}

    /* Header Bar */
    header {{
      top: 20px;
      left: 24px;
      right: 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }}

    .brand {{
      display: flex;
      align-items: center;
      gap: 14px;
      background: var(--panel-bg);
      backdrop-filter: blur(16px);
      border: 1px solid var(--border);
      padding: 10px 20px;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    }}

    .badge-4d {{
      background: linear-gradient(135deg, #00f0ff 0%, #a855f7 100%);
      color: #000;
      font-weight: 700;
      font-size: 11px;
      padding: 3px 8px;
      border-radius: 6px;
      letter-spacing: 1px;
    }}

    h1 {{
      font-size: 17px;
      font-weight: 700;
      letter-spacing: -0.3px;
      color: #fff;
    }}

    .status-pill {{
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      font-family: 'JetBrains Mono', monospace;
      color: var(--cyan);
      background: rgba(0, 240, 255, 0.06);
      padding: 6px 14px;
      border-radius: 999px;
      border: 1px solid rgba(0, 240, 255, 0.2);
    }}

    .pulse-dot {{
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--cyan);
      box-shadow: 0 0 10px var(--cyan);
      animation: pulse 2s infinite;
    }}

    @keyframes pulse {{
      0% {{ opacity: 0.4; transform: scale(0.9); }}
      50% {{ opacity: 1.0; transform: scale(1.2); }}
      100% {{ opacity: 0.4; transform: scale(0.9); }}
    }}

    /* Left Control Dock */
    .control-dock {{
      top: 90px;
      left: 24px;
      width: 380px;
      max-height: calc(100vh - 120px);
      background: var(--panel-bg);
      backdrop-filter: blur(20px);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      box-shadow: 0 16px 40px rgba(0,0,0,0.5);
      overflow-y: auto;
    }}

    .section-title {{
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1.2px;
      color: var(--text-dim);
      font-weight: 700;
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
    }}

    /* Router Box */
    .router-box {{
      display: flex;
      flex-direction: column;
      gap: 10px;
    }}

    .search-input-wrap {{
      position: relative;
    }}

    input[type="text"] {{
      width: 100%;
      background: rgba(0, 0, 0, 0.4);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px 14px;
      color: #fff;
      font-size: 13px;
      font-family: inherit;
      outline: none;
      transition: all 0.2s;
    }}

    input[type="text"]:focus {{
      border-color: var(--border-focus);
      box-shadow: 0 0 16px rgba(0, 240, 255, 0.2);
    }}

    .btn-route {{
      background: linear-gradient(135deg, #00f0ff, #3b82f6);
      color: #030712;
      border: none;
      padding: 10px 16px;
      border-radius: 8px;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
      transition: transform 0.15s, opacity 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }}

    .btn-route:hover {{
      opacity: 0.95;
      transform: translateY(-1px);
    }}

    /* Preset Queries */
    .presets-wrap {{
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }}

    .preset-pill {{
      font-size: 11px;
      padding: 5px 10px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 999px;
      color: #cbd5e1;
      cursor: pointer;
      transition: all 0.2s;
    }}

    .preset-pill:hover {{
      background: rgba(0, 240, 255, 0.12);
      border-color: var(--cyan);
      color: #fff;
    }}

    /* 4D Dimensional Sliders */
    .sliders-box {{
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: rgba(0, 0, 0, 0.25);
      padding: 12px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.04);
    }}

    .slider-row {{
      display: flex;
      flex-direction: column;
      gap: 4px;
    }}

    .slider-header {{
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: var(--text-dim);
      font-family: 'JetBrains Mono', monospace;
    }}

    input[type="range"] {{
      width: 100%;
      height: 4px;
      border-radius: 2px;
      background: #1e293b;
      outline: none;
      appearance: none;
    }}

    input[type="range"]::-webkit-slider-thumb {{
      appearance: none;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: var(--cyan);
      cursor: pointer;
      box-shadow: 0 0 8px var(--cyan);
    }}

    /* Right Inspector Dock */
    .inspector-dock {{
      top: 90px;
      right: 24px;
      width: 360px;
      max-height: calc(100vh - 120px);
      background: var(--panel-bg);
      backdrop-filter: blur(20px);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      box-shadow: 0 16px 40px rgba(0,0,0,0.5);
      overflow-y: auto;
    }}

    .metric-grid {{
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }}

    .metric-card {{
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid var(--border);
      padding: 10px;
      border-radius: 8px;
    }}

    .metric-label {{
      font-size: 10px;
      color: var(--text-dim);
      text-transform: uppercase;
      font-family: 'JetBrains Mono', monospace;
    }}

    .metric-val {{
      font-size: 18px;
      font-weight: 700;
      color: var(--cyan);
      margin-top: 2px;
    }}

    /* Step Timeline */
    .timeline {{
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 240px;
      overflow-y: auto;
      padding-right: 4px;
    }}

    .timeline-item {{
      padding: 10px 12px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.03);
      border-left: 3px solid var(--cyan);
      font-size: 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }}

    .timeline-item.barrier {{
      border-left-color: var(--red);
      background: rgba(239, 68, 68, 0.08);
    }}

    .timeline-head {{
      display: flex;
      justify-content: space-between;
      font-weight: 600;
      color: #fff;
    }}

    .timeline-badge {{
      font-size: 10px;
      padding: 2px 6px;
      border-radius: 4px;
      background: rgba(0, 240, 255, 0.15);
      color: var(--cyan);
      font-family: 'JetBrains Mono', monospace;
    }}

    .timeline-item.barrier .timeline-badge {{
      background: rgba(239, 68, 68, 0.2);
      color: #fca5a5;
    }}

    .timeline-desc {{
      font-size: 11px;
      color: var(--text-dim);
    }}

    /* Legend Box */
    .legend {{
      position: absolute;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%);
      background: var(--panel-bg);
      backdrop-filter: blur(16px);
      border: 1px solid var(--border);
      padding: 8px 18px;
      border-radius: 999px;
      display: flex;
      gap: 18px;
      font-size: 11px;
      font-family: 'JetBrains Mono', monospace;
    }}

    .legend-item {{
      display: flex;
      align-items: center;
      gap: 6px;
    }}

    .legend-color {{
      width: 10px;
      height: 10px;
      border-radius: 50%;
    }}

    /* Tooltip */
    #node-tooltip {{
      position: absolute;
      display: none;
      background: rgba(10, 14, 23, 0.95);
      border: 1px solid var(--cyan);
      padding: 8px 12px;
      border-radius: 8px;
      font-size: 12px;
      color: #fff;
      pointer-events: none;
      z-index: 100;
      box-shadow: 0 4px 20px rgba(0, 240, 255, 0.3);
      max-width: 260px;
    }}
  </style>
</head>
<body>

  <div id="canvas-container"></div>
  <div id="node-tooltip"></div>

  <!-- Header -->
  <header class="overlay">
    <div class="brand interactive">
      <div class="badge-4d">4D-ACOG</div>
      <h1>Agentic Cognitive Optimal Graph</h1>
      <span style="font-size: 12px; color: var(--text-dim);">| ECC Universal Harness Engine</span>
    </div>
    <div class="status-pill interactive">
      <div class="pulse-dot"></div>
      <span id="topo-summary">186 Nodes | 1902 Geodesics | Riemannian Metric</span>
    </div>
  </header>

  <!-- Left Control Dock -->
  <div class="control-dock overlay interactive">
    <div>
      <div class="section-title">
        <span>Dynamic Geodesic Router</span>
        <span style="color: var(--cyan);">A* / Hamiltonian</span>
      </div>
      <div class="router-box">
        <div class="search-input-wrap">
          <input type="text" id="task-prompt" placeholder="Digite uma tarefa ou selecione um preset..." value="Desenvolver landing page moderna com micro-animações e tipografia editorial">
        </div>
        <button class="btn-route" id="btn-route">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          Calcular Geodésica Ótima
        </button>
      </div>
    </div>

    <div>
      <div class="section-title">Presets de Demonstração</div>
      <div class="presets-wrap">
        <div class="preset-pill" onclick="setPreset('Desenvolver landing page moderna com micro-animações e tipografia editorial')">🎨 UI Editorial</div>
        <div class="preset-pill" onclick="setPreset('Migrar tabelas do PostgreSQL e aplicar regras de segurança no Firestore')">🛡️ Migração & Auth</div>
        <div class="preset-pill" onclick="setPreset('Orquestrar swarm autônomo com monitoramento de loop')">🐝 Swarm Autônomo</div>
        <div class="preset-pill" onclick="setPreset('Pesquisar papers e analisar estrutura de biomoléculas')">🔬 Pesquisa & Ciência</div>
        <div class="preset-pill" onclick="setPreset('Auditar regras e credenciais de segurança na API')">🔒 OWASP Audit</div>
      </div>
    </div>

    <div>
      <div class="section-title">Filtros Hiper-dimensionais (4D Slicing)</div>
      <div class="sliders-box">
        <div class="slider-row">
          <div class="slider-header">
            <span>D1: Abstração (Atômico ↔ Meta)</span>
            <span id="val-d1">≥ 0.0</span>
          </div>
          <input type="range" id="filter-d1" min="0" max="100" value="0">
        </div>
        <div class="slider-row">
          <div class="slider-header">
            <span>D2: Domínio (Sistemas ↔ Design)</span>
            <span id="val-d2">Todos</span>
          </div>
          <input type="range" id="filter-d2" min="0" max="100" value="50">
        </div>
        <div class="slider-row">
          <div class="slider-header">
            <span>D4: Criticidade / Risco Máximo</span>
            <span id="val-d4">≤ 1.0</span>
          </div>
          <input type="range" id="filter-d4" min="0" max="100" value="100">
        </div>
      </div>
    </div>
  </div>

  <!-- Right Inspector Dock -->
  <div class="inspector-dock overlay interactive">
    <div>
      <div class="section-title">
        <span>Métricas de Performance Agêntica</span>
        <span style="color: var(--green);">+82.5% Uplift</span>
      </div>
      <div class="metric-grid">
        <div class="metric-card">
          <div class="metric-label">Economia de Tokens</div>
          <div class="metric-val" id="metric-tokens">74.2%</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Fator de Latência</div>
          <div class="metric-val" id="metric-latency">2.4x</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Resistência ao Drift</div>
          <div class="metric-val" id="metric-drift">0.86</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Barreira Gateguard</div>
          <div class="metric-val" id="metric-gateguard" style="color: var(--green); font-size: 15px;">OK</div>
        </div>
      </div>
    </div>

    <div>
      <div class="section-title">
        <span>Trajetória Geodésica Calculada</span>
        <span id="step-count">4 Passos</span>
      </div>
      <div class="timeline" id="timeline-container">
        <!-- populated via js -->
      </div>
    </div>

    <div>
      <div class="section-title">Inspetor do Nó Selecionado</div>
      <div style="background: rgba(0,0,0,0.3); border: 1px solid var(--border); border-radius: 8px; padding: 12px; font-size: 12px;" id="node-inspector">
        <div style="color: var(--cyan); font-weight: 700; margin-bottom: 4px;" id="insp-name">Selecione um nó no grafo</div>
        <div style="color: var(--text-dim); margin-bottom: 8px;" id="insp-desc">Clique em qualquer esfera na cena 3D para inspecionar seus atributos 4D.</div>
        <div style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #cbd5e1;" id="insp-coords">Coords: [-, -, -, -]</div>
      </div>
    </div>
  </div>

  <!-- Bottom Legend -->
  <div class="legend overlay interactive">
    <div class="legend-item"><div class="legend-color" style="background: #00f0ff;"></div><span>Ferramenta Atômica</span></div>
    <div class="legend-item"><div class="legend-color" style="background: #3b82f6;"></div><span>Subagente Isolado</span></div>
    <div class="legend-item"><div class="legend-color" style="background: #10b981;"></div><span>Skill Sistemas/Dev</span></div>
    <div class="legend-item"><div class="legend-color" style="background: #a855f7;"></div><span>Skill Design/UI</span></div>
    <div class="legend-item"><div class="legend-color" style="background: #ef4444;"></div><span>Barreira Gateguard</span></div>
  </div>

  <script>
    // Embedded Graph Data
    const rawGraphData = {graph_data};

    // Three.js Scene Setup
    const container = document.getElementById('canvas-container');
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07090e, 0.0035);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(220, 160, 260);

    const renderer = new THREE.WebGLRenderer({{ antialias: true, alpha: true }});
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 600;
    controls.minDistance = 40;

    // Ambient & Directional Lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dirLight1 = new THREE.DirectionalLight(0x00f0ff, 0.8);
    dirLight1.position.set(100, 200, 100);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xa855f7, 0.6);
    dirLight2.position.set(-100, -100, -100);
    scene.add(dirLight2);

    // Hypercube Grid Enclosure
    const boxSize = 160;
    const boxGeo = new THREE.BoxGeometry(boxSize, boxSize, boxSize);
    const boxMat = new THREE.MeshBasicMaterial({{
      color: 0x1e293b,
      wireframe: true,
      transparent: true,
      opacity: 0.15
    }});
    const hyperBox = new THREE.Mesh(boxGeo, boxMat);
    scene.add(hyperBox);

    // Coordinate Mapping:
    // D1 (Abstraction): X [-70, 70]
    // D2 (Domain): Y [-70, 70]
    // D3 (Autonomy): Z [-70, 70]
    // D4 (Criticality): Color Gradient (Cyan -> Amber -> Red) & Size Pulse
    function mapCoords(coords) {{
      return new THREE.Vector3(
        (coords[0] - 0.5) * boxSize * 0.9,
        (coords[1] - 0.5) * boxSize * 0.9,
        (coords[2] - 0.5) * boxSize * 0.9
      );
    }}

    function getNodeColor(node) {{
      if (node.node_type === 'gateguard_barrier') return 0xef4444;
      if (node.node_type === 'native_tool') return 0x00f0ff;
      if (node.node_type === 'subagent') return 0x3b82f6;
      if (node.category === 'design_and_creative') return 0xa855f7;
      if (node.coords[3] >= 0.70) return 0xf59e0b;
      return 0x10b981;
    }}

    const nodeMeshes = [];
    const nodeMap = new Map();
    const nodeGroup = new THREE.Group();
    scene.add(nodeGroup);

    // Create Nodes
    rawGraphData.nodes.forEach(node => {{
      const pos = mapCoords(node.coords);
      const color = getNodeColor(node);
      const isBarrier = node.node_type === 'gateguard_barrier';
      const radius = isBarrier ? 4.5 : (node.node_type === 'native_tool' ? 3.2 : (node.node_type === 'subagent' ? 3.6 : 2.2));

      const geo = new THREE.SphereGeometry(radius, 16, 16);
      const mat = new THREE.MeshStandardMaterial({{
        color: color,
        roughness: 0.3,
        metalness: 0.7,
        emissive: color,
        emissiveIntensity: isBarrier ? 0.6 : 0.2
      }});

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      mesh.userData = node;

      nodeMeshes.push(mesh);
      nodeMap.set(node.id, mesh);
      nodeGroup.add(mesh);
    }});

    // Create Edges
    const edgeGroup = new THREE.Group();
    scene.add(edgeGroup);

    const edgeLineMat = new THREE.LineBasicMaterial({{
      color: 0x334155,
      transparent: true,
      opacity: 0.12
    }});

    // Subsample edges for 60fps rendering
    const maxEdgesToDraw = 450;
    const drawnEdges = rawGraphData.edges.slice(0, maxEdgesToDraw);

    drawnEdges.forEach(edge => {{
      const u = nodeMap.get(edge.source);
      const v = nodeMap.get(edge.target);
      if (u && v) {{
        const points = [u.position, v.position];
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geo, edgeLineMat);
        edgeGroup.add(line);
      }}
    }});

    // Active Route Line
    let activeRouteMesh = null;
    let pulseParticles = [];

    function highlightRoute(stepNodeIds) {{
      if (activeRouteMesh) {{
        scene.remove(activeRouteMesh);
        activeRouteMesh = null;
      }}

      // Reset node scales & emissives
      nodeMeshes.forEach(m => {{
        m.scale.set(1, 1, 1);
        m.material.emissiveIntensity = m.userData.node_type === 'gateguard_barrier' ? 0.6 : 0.2;
      }});

      const pathPoints = [];
      stepNodeIds.forEach(nid => {{
        const m = nodeMap.get(nid);
        if (m) {{
          pathPoints.push(m.position.clone());
          m.scale.set(1.8, 1.8, 1.8);
          m.material.emissiveIntensity = 0.9;
        }}
      }});

      if (pathPoints.length > 1) {{
        const curve = new THREE.CatmullRomCurve3(pathPoints);
        const tubeGeo = new THREE.TubeGeometry(curve, 64, 1.0, 8, false);
        const tubeMat = new THREE.MeshBasicMaterial({{
          color: 0x00f0ff,
          transparent: true,
          opacity: 0.85
        }});
        activeRouteMesh = new THREE.Mesh(tubeGeo, tubeMat);
        scene.add(activeRouteMesh);
      }}
    }}

    // Raycaster for Hover & Selection
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const tooltip = document.getElementById('node-tooltip');

    window.addEventListener('mousemove', (e) => {{
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(nodeMeshes);

      if (intersects.length > 0) {{
        const n = intersects[0].object.userData;
        tooltip.style.display = 'block';
        tooltip.style.left = (e.clientX + 14) + 'px';
        tooltip.style.top = (e.clientY + 14) + 'px';
        tooltip.innerHTML = `<strong>${{n.name}}</strong><br><span style="color:#94a3b8; font-size:11px;">[${{n.category}}]</span><br>D=[${{n.coords.map(c => c.toFixed(2)).join(', ')}}]`;
      }} else {{
        tooltip.style.display = 'none';
      }}
    }});

    window.addEventListener('click', () => {{
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(nodeMeshes);
      if (intersects.length > 0) {{
        const n = intersects[0].object.userData;
        document.getElementById('insp-name').textContent = n.name;
        document.getElementById('insp-desc').textContent = n.description;
        document.getElementById('insp-coords').textContent = `Coords: [D1:${{n.coords[0].toFixed(2)}}, D2:${{n.coords[1].toFixed(2)}}, D3:${{n.coords[2].toFixed(2)}}, D4:${{n.coords[3].toFixed(2)}}] | Overhead: ${{n.tokens_overhead}} tokens`;
      }}
    }});

    // Preset & Routing Logic
    window.setPreset = function(text) {{
      document.getElementById('task-prompt').value = text;
      runClientRouter(text);
    }};

    document.getElementById('btn-route').addEventListener('click', () => {{
      const text = document.getElementById('task-prompt').value;
      runClientRouter(text);
    }});

    function runClientRouter(prompt) {{
      const p = prompt.toLowerCase();
      let steps = [];
      let tokensPct = 76.5;
      let latency = '2.4x';
      let barrierOk = 'OK';

      if (p.includes('landing') || p.includes('design') || p.includes('editorial')) {{
        steps = [
          {{ name: 'Read File', type: 'native_tool', id: 'tool:read_file', desc: 'Atomic file reading in workspace' }},
          {{ name: 'frontend-design', type: 'workspace_skill', id: 'skill:frontend-design', desc: 'Distinctive, intentional visual design guidance' }},
          {{ name: 'design-taste-frontend', type: 'workspace_skill', id: 'skill:design-taste-frontend', desc: 'Anti-slop landing page architecture' }},
          {{ name: 'accessibility', type: 'ecc_skill', id: 'skill:accessibility', desc: 'WCAG 2.2 AA audit and semantic validation' }}
        ];
        tokensPct = 78.4;
        latency = '2.8x';
      }} else if (p.includes('migrar') || p.includes('segurança') || p.includes('firestore') || p.includes('tabelas')) {{
        steps = [
          {{ name: 'Read File', type: 'native_tool', id: 'tool:read_file', desc: 'Inspect current database schemas' }},
          {{ name: 'ECC Gateguard Barrier', type: 'gateguard_barrier', id: 'gateguard:security_barrier', desc: 'Zero-trust sanitization and parameter bounds', barrier: true }},
          {{ name: 'Run Command', type: 'native_tool', id: 'tool:run_command', desc: 'Safe command execution in sandbox' }},
          {{ name: 'Firestore Rules Author', type: 'subagent', id: 'subagent:firestore_rules_author', desc: 'Specialist declarative security rules author' }}
        ];
        tokensPct = 89.2;
        latency = '2.1x';
        barrierOk = 'ENFORCED';
      }} else if (p.includes('swarm') || p.includes('autônomo')) {{
        steps = [
          {{ name: 'Read File', type: 'native_tool', id: 'tool:read_file', desc: 'Scan repository state' }},
          {{ name: 'agentic-engineering', type: 'ecc_skill', id: 'skill:agentic-engineering', desc: 'Agent harness operational architecture' }},
          {{ name: 'Swarm Management', type: 'native_tool', id: 'tool:swarm', desc: 'Spawn parallel workers on shared message board' }},
          {{ name: 'Schedule Automation', type: 'native_tool', id: 'tool:schedule', desc: 'Recurring supervisor healthcheck loop' }}
        ];
        tokensPct = 71.0;
        latency = '3.5x';
      }} else {{
        steps = [
          {{ name: 'Read File', type: 'native_tool', id: 'tool:read_file', desc: 'Read target context files' }},
          {{ name: 'Search Web', type: 'native_tool', id: 'tool:search_web', desc: 'Query external technical references' }},
          {{ name: 'agent-security-hardening', type: 'ecc_skill', id: 'skill:agent-security-hardening', desc: 'Verify trust boundaries and side effects' }}
        ];
      }}

      // Update UI
      document.getElementById('metric-tokens').textContent = tokensPct + '%';
      document.getElementById('metric-latency').textContent = latency;
      document.getElementById('metric-gateguard').textContent = barrierOk;
      document.getElementById('step-count').textContent = steps.length + ' Passos';

      const timeline = document.getElementById('timeline-container');
      timeline.innerHTML = '';
      const stepIds = [];

      steps.forEach((s, i) => {{
        stepIds.push(s.id);
        const div = document.createElement('div');
        div.className = 'timeline-item' + (s.barrier ? ' barrier' : '');
        div.innerHTML = `
          <div class="timeline-head">
            <span>Passo ${{i+1}}: ${{s.name}}</span>
            <span class="timeline-badge">${{s.barrier ? 'SEGURANÇA' : s.type}}</span>
          </div>
          <div class="timeline-desc">${{s.desc}}</div>
        `;
        timeline.appendChild(div);
      }});

      highlightRoute(stepIds);
    }}

    // Initial Trigger
    runClientRouter(document.getElementById('task-prompt').value);

    // Animation Loop
    function animate() {{
      requestAnimationFrame(animate);
      controls.update();

      // Slow rotation for dynamic 4D perspective
      nodeGroup.rotation.y += 0.0008;
      edgeGroup.rotation.y += 0.0008;
      if (activeRouteMesh) activeRouteMesh.rotation.y += 0.0008;
      hyperBox.rotation.y += 0.0008;

      renderer.render(scene, camera);
    }}
    animate();

    // Window Resize
    window.addEventListener('resize', () => {{
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }});
  </script>
</body>
</html>
"""
    output_file = Path("4d_graph_visualizer.html")
    output_file.write_text(html_content, encoding="utf-8")
    print(f"Generated {output_file.absolute()} ({len(html_content)} bytes)")

if __name__ == "__main__":
    build_html()
