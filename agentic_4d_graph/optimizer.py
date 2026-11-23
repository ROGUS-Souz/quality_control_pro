"""
Geodesic Optimizer for the 4D Agentic Cognitive Graph.
Performs minimal action pathfinding (Principle of Least Cognitive Action),
dynamic Gateguard barrier injection, token budgeting, and execution planning.
"""

from __future__ import annotations
import math
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple, Any
import numpy as np
import networkx as nx

from .core import Dimension4D, Node4D, NodeType, MetricTensor4D
from .graph_builder import SkillGraph4D


@dataclass
class PlanStep:
    step_number: int
    node_id: str
    node_name: str
    node_type: str
    coords: List[float]
    action_type: str
    rationale: str
    tokens_cost: int
    is_safety_barrier: bool = False


@dataclass
class RoutePlan:
    task_prompt: str
    task_vector: List[float]
    steps: List[PlanStep]
    total_tokens_overhead: int
    naive_tokens_overhead: int
    tokens_saved_percent: float
    cognitive_coherence: float
    safety_gateguard_verified: bool
    summary: str

    def to_dict(self) -> Dict[str, Any]:
        return {
            "task_prompt": self.task_prompt,
            "task_vector": [round(c, 4) for c in self.task_vector],
            "total_tokens_overhead": self.total_tokens_overhead,
            "naive_tokens_overhead": self.naive_tokens_overhead,
            "tokens_saved_percent": round(self.tokens_saved_percent, 2),
            "cognitive_coherence": round(self.cognitive_coherence, 4),
            "safety_gateguard_verified": self.safety_gateguard_verified,
            "summary": self.summary,
            "steps": [
                {
                    "step": s.step_number,
                    "id": s.node_id,
                    "name": s.node_name,
                    "type": s.node_type,
                    "coords": [round(c, 4) for c in s.coords],
                    "action": s.action_type,
                    "rationale": s.rationale,
                    "tokens": s.tokens_cost,
                    "is_safety_barrier": s.is_safety_barrier
                }
                for s in self.steps
            ]
        }


class GeodesicOptimizer:
    """Computes optimal trajectories on the 4D capability manifold."""

    def __init__(self, skill_graph: SkillGraph4D):
        self.sg = skill_graph
        self.metric = skill_graph.metric

    def vectorize_task(self, prompt: str) -> np.ndarray:
        """
        Extracts 4D intent coordinate T = [D1, D2, D3, D4] from a task prompt.
        """
        p = prompt.lower()

        # D1: Abstraction Level
        d1 = 0.50
        if any(w in p for w in ["arquitetura", "architecture", "harness", "sistema", "decomposição", "planejamento", "topologia", "swarm"]):
            d1 += 0.35
        elif any(w in p for w in ["refatorar", "refactor", "componente", "módulo", "api", "design system"]):
            d1 += 0.15
        elif any(w in p for w in ["corrigir bug", "fix", "regex", "lint", "comando", "teste unitário", "atomic"]):
            d1 -= 0.30

        # D2: Domain (0.0 hard systems/db <-> 1.0 UI/design/creative)
        d2 = 0.50
        design_words = ["design", "ui", "ux", "visual", "css", "layout", "estética", "animação", "landing", "estilo", "marca", "brand", "front"]
        system_words = ["sql", "banco", "database", "postgres", "bigquery", "infra", "deploy", "terminal", "docker", "segurança", "auth", "api", "tabela", "regras", "rules", "firestore"]
        
        d_score = sum(p.count(w) for w in design_words)
        s_score = sum(p.count(w) for w in system_words)
        if d_score + s_score > 0:
            d2 = 0.10 + 0.80 * (d_score / (d_score + s_score))

        # D3: Autonomy Horizon (0.0 reflex <-> 1.0 autonomous loop/swarm)
        d3 = 0.35
        if any(w in p for w in ["autônomo", "autonomous", "loop", "cron", "swarm", "em segundo plano", "background", "pipeline contínuo"]):
            d3 += 0.50
        elif any(w in p for w in ["workflow", "subagent", "delegar", "pipeline"]):
            d3 += 0.25
        elif any(w in p for w in ["apenas leia", "rápido", "imediato", "consulte"]):
            d3 -= 0.20

        # D4: Criticality & Risk (0.0 read-only <-> 1.0 high-risk mutation/security)
        d4 = 0.30
        if any(w in p for w in ["segurança", "security", "vulnerabilidade", "credencial", "auth", "regras", "rules", "produção", "deletar", "drop", "migrar", "migração"]):
            d4 += 0.55
        elif any(w in p for w in ["escrever", "modificar", "alterar", "instalar", "deploy", "executar"]):
            d4 += 0.25
        elif any(w in p for w in ["analisar", "pesquisar", "ler", "verificar", "consultar", "read-only"]):
            d4 -= 0.20

        return np.clip(np.array([d1, d2, d3, d4], dtype=np.float64), 0.05, 0.95)

    def find_nearest_nodes(self, target_coords: np.ndarray, top_k: int = 5, category: Optional[str] = None) -> List[Tuple[float, Node4D]]:
        """Finds k nearest nodes to target coords using Riemannian metric."""
        candidates = []
        for node in self.sg.all_nodes():
            if category and node.category != category:
                continue
            dist = self.metric.distance(node.coords, target_coords)
            candidates.append((dist, node))
        candidates.sort(key=lambda x: x[0])
        return candidates[:top_k]

    def optimize_route(self, prompt: str) -> RoutePlan:
        """
        Calculates the Geodesic (minimal action) route on the 4D graph.
        Applies Gateguard zero-trust barrier if criticality exceeds 0.60.
        """
        task_vector = self.vectorize_task(prompt)
        target_domain = float(task_vector[1])
        target_criticality = float(task_vector[3])

        # Step 1: Pick optimal entry tool
        if target_domain <= 0.30:
            start_node_id = "tool:read_file"
        elif target_domain >= 0.70:
            start_node_id = "tool:read_file"
        else:
            start_node_id = "tool:read_file"

        # Step 2: Target destination candidates
        nearest = self.find_nearest_nodes(task_vector, top_k=3)
        goal_node = nearest[0][1]

        # Step 3: Compute shortest path on Riemannian graph
        def heuristic(u_id: str, v_id: str) -> float:
            u_node = self.sg.get_node(u_id)
            v_node = self.sg.get_node(v_id)
            if not u_node or not v_node:
                return 0.0
            return self.metric.distance(u_node.coords, v_node.coords)

        try:
            raw_path = nx.astar_path(
                self.sg.graph,
                source=start_node_id,
                target=goal_node.id,
                heuristic=heuristic,
                weight="weight"
            )
        except (nx.NetworkXNoPath, nx.NodeNotFound):
            raw_path = [start_node_id, goal_node.id]

        # Step 4: Gateguard Security Verification Barrier Injection
        needs_security_barrier = (target_criticality >= 0.60) or any(
            self.sg.get_node(nid).d4_criticality >= 0.70 for nid in raw_path if self.sg.get_node(nid)
        )
        barrier_node_id = "gateguard:security_barrier"

        final_node_ids: List[str] = []
        barrier_inserted = False

        for nid in raw_path:
            node = self.sg.get_node(nid)
            if not node:
                continue

            if needs_security_barrier and not barrier_inserted and node.d4_criticality >= 0.60:
                if barrier_node_id in self.sg.nodes_map and nid != barrier_node_id:
                    final_node_ids.append(barrier_node_id)
                    barrier_inserted = True

            final_node_ids.append(nid)

        if needs_security_barrier and not barrier_inserted and barrier_node_id in self.sg.nodes_map:
            final_node_ids.insert(-1 if len(final_node_ids) > 1 else 0, barrier_node_id)
            barrier_inserted = True

        # Build Plan Steps
        steps: List[PlanStep] = []
        total_tokens = 0
        total_naive_tokens = sum(n.tokens_overhead for n in self.sg.all_nodes()[:25])

        for idx, nid in enumerate(final_node_ids, start=1):
            node = self.sg.get_node(nid)
            if not node:
                continue

            is_barrier = (node.node_type == NodeType.GATEGUARD_BARRIER)
            if is_barrier:
                action = "VERIFY_GATEGUARD"
                rationale = "Zero-Trust security validation, secret scanning, and parameter containment."
            elif node.node_type == NodeType.NATIVE_TOOL:
                action = "INVOKE_TOOL"
                rationale = f"Atomic tool execution in subspace D=[{node.d1_abstraction:.2f}, {node.d2_domain:.2f}, {node.d3_autonomy:.2f}, {node.d4_criticality:.2f}]."
            elif node.node_type == NodeType.SUBAGENT:
                action = "DELEGATE_SUBAGENT"
                rationale = "Context-isolated subagent execution with specialized domain prompt."
            else:
                action = "ACTIVATE_SKILL"
                rationale = f"Domain guidance activation: {node.description[:120]}..."

            steps.append(PlanStep(
                step_number=idx,
                node_id=node.id,
                node_name=node.name,
                node_type=node.node_type.value,
                coords=[float(c) for c in node.coords],
                action_type=action,
                rationale=rationale,
                tokens_cost=node.tokens_overhead,
                is_safety_barrier=is_barrier
            ))
            total_tokens += node.tokens_overhead

        # Cognitive coherence: inverse of path standard deviation
        path_coords = [self.sg.get_node(s.node_id).coords for s in steps if self.sg.get_node(s.node_id)]
        if len(path_coords) > 1:
            step_distances = [self.metric.distance(path_coords[i], path_coords[i+1]) for i in range(len(path_coords)-1)]
            coherence = float(1.0 / (1.0 + np.std(step_distances)))
        else:
            coherence = 1.0

        tokens_saved_pct = max(0.0, (1.0 - (total_tokens / max(1, total_naive_tokens))) * 100.0)

        summary = (
            f"4D Geodesic Route resolved with {len(steps)} steps. "
            f"Target Vector: Abstraction={task_vector[0]:.2f}, Domain={task_vector[1]:.2f}, "
            f"Autonomy={task_vector[2]:.2f}, Criticality={task_vector[3]:.2f}. "
            f"Token savings: {tokens_saved_pct:.1f}% vs flat unpruned context. "
            f"Gateguard Status: {'ENFORCED' if barrier_inserted else 'PASSED'}."
        )

        return RoutePlan(
            task_prompt=prompt,
            task_vector=[float(c) for c in task_vector],
            steps=steps,
            total_tokens_overhead=total_tokens,
            naive_tokens_overhead=total_naive_tokens,
            tokens_saved_percent=tokens_saved_pct,
            cognitive_coherence=coherence,
            safety_gateguard_verified=barrier_inserted or (target_criticality < 0.60),
            summary=summary
        )
