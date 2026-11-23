"""
Graph Builder: Ingests skills, tools, and subagents from the system,
workspace, and ECC ecosystem, computing 4D coordinates and building
a weighted directed Riemannian hyper-graph.
"""

from __future__ import annotations
import os
import re
from pathlib import Path
from typing import Dict, List, Optional, Tuple, Any
import numpy as np
import networkx as nx

from .core import Dimension4D, Node4D, NodeType, MetricTensor4D


class SkillGraph4D:
    """Manages the 4D graph of agentic capabilities."""

    def __init__(self, metric_tensor: Optional[MetricTensor4D] = None):
        self.metric = metric_tensor or MetricTensor4D()
        self.graph = nx.DiGraph()
        self.nodes_map: Dict[str, Node4D] = {}

    def add_node(self, node: Node4D) -> None:
        """Adds a 4D node to the graph."""
        self.nodes_map[node.id] = node
        self.graph.add_node(
            node.id,
            data=node,
            d1=node.d1_abstraction,
            d2=node.d2_domain,
            d3=node.d3_autonomy,
            d4=node.d4_criticality,
            node_type=node.node_type.value,
            category=node.category
        )

    def get_node(self, node_id: str) -> Optional[Node4D]:
        return self.nodes_map.get(node_id)

    def all_nodes(self) -> List[Node4D]:
        return list(self.nodes_map.values())

    def build_native_capabilities(self) -> None:
        """Injects native agent tools and subagents."""
        native_tools = [
            Node4D(
                id="tool:read_file",
                name="Read File",
                description="Atomic file reading and inspection within the workspace.",
                node_type=NodeType.NATIVE_TOOL,
                coords=[0.10, 0.50, 0.05, 0.05],
                category="io_atomic",
                tokens_overhead=100,
                execution_latency_ms=15.0,
                tags=["read", "file", "inspect", "atomic"]
            ),
            Node4D(
                id="tool:write_file",
                name="Write File",
                description="Atomic file creation or full overwrite.",
                node_type=NodeType.NATIVE_TOOL,
                coords=[0.20, 0.50, 0.10, 0.65],
                category="io_mutation",
                tokens_overhead=150,
                execution_latency_ms=25.0,
                tags=["write", "file", "create", "mutation"]
            ),
            Node4D(
                id="tool:edit_file",
                name="Edit File",
                description="Targeted drop-in string replacement in existing files.",
                node_type=NodeType.NATIVE_TOOL,
                coords=[0.30, 0.50, 0.10, 0.55],
                category="io_mutation",
                tokens_overhead=120,
                execution_latency_ms=20.0,
                tags=["edit", "patch", "refactor"]
            ),
            Node4D(
                id="tool:run_command",
                name="Run Command",
                description="Execute shell commands in Windows PowerShell.",
                node_type=NodeType.NATIVE_TOOL,
                coords=[0.25, 0.20, 0.20, 0.75],
                category="systems_and_data",
                tokens_overhead=200,
                execution_latency_ms=500.0,
                tags=["shell", "terminal", "powershell", "exec", "mutation"]
            ),
            Node4D(
                id="tool:search_web",
                name="Search Web",
                description="Query the web for real-time external documentation and knowledge.",
                node_type=NodeType.NATIVE_TOOL,
                coords=[0.20, 0.50, 0.15, 0.05],
                category="research",
                tokens_overhead=150,
                execution_latency_ms=800.0,
                tags=["web", "search", "docs", "retrieval"]
            ),
            Node4D(
                id="tool:invoke_subagent",
                name="Invoke Subagent",
                description="Launch a background subagent with isolated context and specialized prompt.",
                node_type=NodeType.NATIVE_TOOL,
                coords=[0.75, 0.50, 0.70, 0.40],
                category="architecture_and_orchestration",
                tokens_overhead=500,
                execution_latency_ms=2500.0,
                tags=["subagent", "delegation", "isolation", "parallel"]
            ),
            Node4D(
                id="tool:run_workflow",
                name="Run Workflow",
                description="Execute programmatic multi-agent Python orchestration pipelines.",
                node_type=NodeType.NATIVE_TOOL,
                coords=[0.85, 0.45, 0.85, 0.50],
                category="architecture_and_orchestration",
                tokens_overhead=600,
                execution_latency_ms=4000.0,
                tags=["workflow", "pipeline", "fan_out", "orchestration"]
            ),
            Node4D(
                id="tool:swarm",
                name="Swarm Management",
                description="Coordinate multi-agent swarms over a shared board with autonomous monitoring.",
                node_type=NodeType.NATIVE_TOOL,
                coords=[0.95, 0.50, 0.95, 0.60],
                category="architecture_and_orchestration",
                tokens_overhead=1000,
                execution_latency_ms=6000.0,
                tags=["swarm", "multi_agent", "board", "collaborative"]
            ),
            Node4D(
                id="tool:schedule",
                name="Schedule Automation",
                description="Schedule one-shot timers or recurring cron triggers for autonomous tasks.",
                node_type=NodeType.NATIVE_TOOL,
                coords=[0.60, 0.35, 0.90, 0.45],
                category="architecture_and_orchestration",
                tokens_overhead=250,
                execution_latency_ms=100.0,
                tags=["cron", "schedule", "timer", "daemon"]
            ),
        ]

        for tool in native_tools:
            self.add_node(tool)

        # Add Subagents
        subagents = [
            Node4D(
                id="subagent:research",
                name="Research Subagent",
                description="Read-only research subagent for deep repository surveys and documentation extraction.",
                node_type=NodeType.SUBAGENT,
                coords=[0.65, 0.50, 0.65, 0.05],
                category="research",
                tokens_overhead=400,
                execution_latency_ms=3000.0,
                tags=["research", "read_only", "exploration"]
            ),
            Node4D(
                id="subagent:firestore_rules_author",
                name="Firestore Rules Author Subagent",
                description="Specialist subagent for Cloud Firestore security rules with strict verification.",
                node_type=NodeType.SUBAGENT,
                coords=[0.80, 0.15, 0.65, 0.95],
                category="security_and_compliance",
                tokens_overhead=600,
                execution_latency_ms=3500.0,
                tags=["security", "firestore", "rules", "auth", "critical"]
            ),
            Node4D(
                id="subagent:image_generator",
                name="Image Generator Subagent",
                description="Generates or edits visual design mockups, logos, and UI imagery.",
                node_type=NodeType.SUBAGENT,
                coords=[0.45, 0.95, 0.40, 0.15],
                category="design_and_creative",
                tokens_overhead=350,
                execution_latency_ms=4000.0,
                tags=["image", "design", "creative", "visual"]
            ),
            Node4D(
                id="subagent:flutter_a11y_agent",
                name="Flutter A11y Audit Subagent",
                description="Audits Flutter UI code for accessibility (WCAG) compliance.",
                node_type=NodeType.SUBAGENT,
                coords=[0.60, 0.70, 0.60, 0.35],
                category="design_and_creative",
                tokens_overhead=450,
                execution_latency_ms=3000.0,
                tags=["a11y", "accessibility", "audit", "flutter", "ui"]
            ),
            Node4D(
                id="gateguard:security_barrier",
                name="ECC Gateguard Security Barrier",
                description="Mandatory verification filter and secret/syntax sanitizer before high-risk mutations.",
                node_type=NodeType.GATEGUARD_BARRIER,
                coords=[0.70, 0.20, 0.10, 0.98],
                category="security_and_compliance",
                tokens_overhead=180,
                execution_latency_ms=50.0,
                tags=["gateguard", "security", "sanitizer", "barrier", "verification"]
            )
        ]

        for subagent in subagents:
            self.add_node(subagent)

    def load_workspace_skills(self, skills_dir: Path) -> int:
        """Parses workspace custom skills from .agents/skills."""
        if not skills_dir.exists() or not skills_dir.is_dir():
            return 0

        count = 0
        for skill_folder in skills_dir.iterdir():
            if not skill_folder.is_dir():
                continue
            skill_md = skill_folder / "SKILL.md"
            if not skill_md.exists():
                continue

            node = self._parse_skill_file(skill_md, NodeType.WORKSPACE_SKILL, skill_folder.name)
            if node:
                self.add_node(node)
                count += 1
        return count

    def load_ecc_skills(self, ecc_skills_dir: Path, max_skills: Optional[int] = None) -> int:
        """Parses ECC skills from ECC/skills."""
        if not ecc_skills_dir.exists() or not ecc_skills_dir.is_dir():
            return 0

        count = 0
        for skill_folder in sorted(ecc_skills_dir.iterdir()):
            if not skill_folder.is_dir():
                continue
            skill_md = skill_folder / "SKILL.md"
            if not skill_md.exists():
                continue

            node = self._parse_skill_file(skill_md, NodeType.ECC_SKILL, skill_folder.name)
            if node:
                self.add_node(node)
                count += 1
                if max_skills and count >= max_skills:
                    break
        return count

    def _parse_skill_file(self, file_path: Path, node_type: NodeType, folder_name: str) -> Optional[Node4D]:
        """Reads frontmatter and content from SKILL.md and computes 4D coordinates."""
        try:
            content = file_path.read_text(encoding="utf-8", errors="ignore")
        except Exception:
            return None

        # Parse YAML frontmatter if present
        name = folder_name
        description = ""
        tags: List[str] = [folder_name]

        match = re.search(r"^---\s*\n(.*?)\n---\s*\n(.*)$", content, re.DOTALL)
        body = content
        if match:
            fm = match.group(1)
            body = match.group(2)
            for line in fm.splitlines():
                if line.startswith("name:"):
                    name = line.replace("name:", "").strip()
                elif line.startswith("description:"):
                    description = line.replace("description:", "").strip()

        if not description:
            # Fallback to first non-heading paragraph
            for line in body.splitlines():
                line = line.strip()
                if line and not line.startswith("#"):
                    description = line[:300]
                    break

        coords = self.compute_coordinates(name, description, body)

        # Categorize
        if coords[3] >= 0.70:
            category = "security_and_compliance"
        elif coords[1] >= 0.65:
            category = "design_and_creative"
        elif coords[1] <= 0.35:
            category = "systems_and_data"
        elif coords[0] >= 0.70:
            category = "architecture_and_orchestration"
        else:
            category = "engineering_and_dev"

        return Node4D(
            id=f"skill:{name}",
            name=name,
            description=description[:350],
            node_type=node_type,
            coords=coords,
            category=category,
            tokens_overhead=max(150, min(800, len(content.split()) // 3)),
            execution_latency_ms=120.0,
            tags=tags,
            metadata={"path": str(file_path)}
        )

    def compute_coordinates(self, name: str, description: str, body: str) -> np.ndarray:
        """
        Computes 4D vector [D1, D2, D3, D4] using semantic keyword weights.
        D1: Abstraction (0.0 atomic -> 1.0 meta-architecture)
        D2: Domain (0.0 hard system/DB -> 1.0 aesthetic/UX)
        D3: Autonomy (0.0 reflex -> 1.0 swarm/loop)
        D4: Criticality (0.0 read-only -> 1.0 high-risk mutation/auth)
        """
        text = f"{name} {description} {body[:1500]}".lower()

        # D1: Abstraction
        d1 = 0.50
        if any(k in text for k in ["architecture", "harness", "framework", "metacognitive", "protocol", "topology", "systemic", "ecosystem"]):
            d1 += 0.35
        elif any(k in text for k in ["pattern", "contract", "pipeline", "strategy", "orchestration", "decomposition", "audit"]):
            d1 += 0.20
        elif any(k in text for k in ["atomic", "regex", "syntax", "lint", "cli", "format", "single file", "snippet"]):
            d1 -= 0.30

        # D2: Domain (Hard system = 0.0 <-> Creative/UI = 1.0)
        d2 = 0.50
        creative_keywords = ["design", "ui", "ux", "visual", "taste", "aesthetic", "typography", "css", "color", "animation", "motion", "creative", "branding", "layout", "frontend"]
        system_keywords = ["sql", "database", "bigquery", "postgres", "infra", "docker", "cbt", "kernel", "protocol", "c++", "rust", "low-level", "ffi", "grpc", "migration", "backend", "schema", "auth", "security", "server"]
        
        c_count = sum(text.count(k) for k in creative_keywords)
        s_count = sum(text.count(k) for k in system_keywords)
        if c_count + s_count > 0:
            ratio = c_count / (c_count + s_count)
            d2 = 0.10 + 0.80 * ratio

        # D3: Autonomy Horizon
        d3 = 0.40
        if any(k in text for k in ["swarm", "multi-agent", "autonomous", "loop", "cron", "daemon", "continuous", "scheduled"]):
            d3 += 0.45
        elif any(k in text for k in ["workflow", "pipeline", "subagent", "delegat", "background"]):
            d3 += 0.25
        elif any(k in text for k in ["single-shot", "instant", "immediate", "reflex", "read-only", "atomic"]):
            d3 -= 0.25

        # D4: Criticality & Risk
        d4 = 0.35
        if any(k in text for k in ["security", "hardening", "gateguard", "auth", "permission", "credential", "secret", "owasp", "vulnerability", "x402", "production", "migration"]):
            d4 += 0.50
        elif any(k in text for k in ["deploy", "mutation", "delete", "write", "migrate", "alter table", "push"]):
            d4 += 0.30
        elif any(k in text for k in ["read-only", "inspect", "view", "survey", "browse", "docs", "lint", "analysis"]):
            d4 -= 0.25

        coords = np.array([d1, d2, d3, d4], dtype=np.float64)
        return np.clip(coords, 0.05, 0.95)

    def build_edges(self, max_degree: int = 15) -> int:
        """
        Constructs directed edges between compatible capabilities.
        Connects intra-category nodes densely, penalizes cross-domain jumps,
        and adds direct Gateway edges from fundamental tools (read_file, run_command)
        to category anchors.
        """
        nodes = list(self.nodes_map.values())
        edge_count = 0

        # Gateway anchors for each primary category
        anchors = {
            "systems_and_data": [n for n in nodes if n.category == "systems_and_data" or n.d2_domain <= 0.30],
            "design_and_creative": [n for n in nodes if n.category == "design_and_creative" or n.d2_domain >= 0.70],
            "architecture_and_orchestration": [n for n in nodes if n.category == "architecture_and_orchestration" or n.d1_abstraction >= 0.75],
            "security_and_compliance": [n for n in nodes if n.category == "security_and_compliance" or n.d4_criticality >= 0.75],
            "engineering_and_dev": [n for n in nodes if n.category == "engineering_and_dev"]
        }

        # 1. Connect basic tools to anchors in every category
        entry_tools = ["tool:read_file", "tool:search_web", "tool:run_command"]
        for et_id in entry_tools:
            et = self.get_node(et_id)
            if not et:
                continue
            for cat, cat_nodes in anchors.items():
                for anchor in cat_nodes[:4]:
                    dist = self.metric.distance(et.coords, anchor.coords)
                    self.graph.add_edge(et.id, anchor.id, weight=dist)
                    edge_count += 1

        # 2. General node connections with domain compatibility
        for u in nodes:
            scored_candidates: List[Tuple[float, Node4D]] = []

            for v in nodes:
                if u.id == v.id:
                    continue

                dist = self.metric.distance(u.coords, v.coords)

                # Cross-domain jump penalty (e.g. jumping from DB to UI design without purpose)
                domain_diff = abs(u.d2_domain - v.d2_domain)
                cross_domain_penalty = 0.0
                if domain_diff > 0.40:
                    cross_domain_penalty = domain_diff * 3.0

                # Risk jump barrier: jumping from low D4 to high D4 requires passing security guard
                risk_penalty = 0.0
                if v.d4_criticality > 0.65 and u.d4_criticality < 0.40 and "gateguard" not in u.id and "security" not in u.id:
                    risk_penalty = 4.0

                # Same category affinity bonus
                affinity_bonus = 0.3 if u.category == v.category else 0.0

                total_weight = max(0.01, dist + cross_domain_penalty + risk_penalty - affinity_bonus)
                scored_candidates.append((total_weight, v))

            scored_candidates.sort(key=lambda x: x[0])
            for weight, target in scored_candidates[:max_degree]:
                if not self.graph.has_edge(u.id, target.id):
                    self.graph.add_edge(u.id, target.id, weight=weight)
                    edge_count += 1

        return edge_count
