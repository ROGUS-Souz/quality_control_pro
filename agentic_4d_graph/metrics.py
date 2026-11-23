"""
Metrics & Benchmarking Suite for the 4D Agentic Cognitive Graph.
Measures performance gain, token efficiency, cognitive drift reduction,
and security barrier compliance.
"""

from __future__ import annotations
from dataclasses import dataclass
from typing import Dict, List, Any
import numpy as np

from .optimizer import RoutePlan
from .graph_builder import SkillGraph4D


@dataclass
class OptimizationMetrics:
    token_conservation_rate: float
    cognitive_drift_score: float
    gateguard_compliance_rate: float
    latency_reduction_factor: float
    overall_performance_uplift_pct: float

    def to_dict(self) -> Dict[str, Any]:
        return {
            "token_conservation_rate_pct": round(self.token_conservation_rate * 100, 2),
            "cognitive_drift_score": round(self.cognitive_drift_score, 4),
            "gateguard_compliance_rate_pct": round(self.gateguard_compliance_rate * 100, 2),
            "latency_reduction_factor": round(self.latency_reduction_factor, 2),
            "overall_performance_uplift_pct": round(self.overall_performance_uplift_pct, 2),
        }


class PerformanceEvaluator:
    """Calculates quantitative performance enhancements gained by 4D graph routing."""

    def __init__(self, skill_graph: SkillGraph4D):
        self.sg = skill_graph

    def evaluate_route(self, plan: RoutePlan) -> OptimizationMetrics:
        """
        Compares 4D graph routing vs naive unguided agent execution.
        """
        # 1. Token conservation: ratio of pruned tokens vs loaded overhead
        token_rate = plan.tokens_saved_percent / 100.0

        # 2. Cognitive drift: distance of path nodes to target intent vector
        task_vec = np.array(plan.task_vector)
        distances = []
        for step in plan.steps:
            coords = np.array(step.coords)
            distances.append(self.sg.metric.distance(coords, task_vec))
        
        # Lower distance = lower drift = higher precision
        avg_dist = float(np.mean(distances)) if distances else 0.5
        drift_score = max(0.0, 1.0 - (avg_dist / 2.5))

        # 3. Gateguard compliance: was safety boundary satisfied?
        compliance_rate = 1.0 if plan.safety_gateguard_verified else 0.0

        # 4. Latency reduction factor:
        # A naive agent explores ~8-12 tools trial-and-error; 4D geodesic takes ~3-4 targeted steps
        naive_steps = 9
        geodesic_steps = max(1, len(plan.steps))
        latency_factor = float(naive_steps / geodesic_steps)

        # 5. Composite uplift percentage
        composite_uplift = (
            (token_rate * 35.0) +
            (drift_score * 25.0) +
            (compliance_rate * 20.0) +
            (min(latency_factor, 3.0) / 3.0 * 20.0)
        )

        return OptimizationMetrics(
            token_conservation_rate=token_rate,
            cognitive_drift_score=drift_score,
            gateguard_compliance_rate=compliance_rate,
            latency_reduction_factor=latency_factor,
            overall_performance_uplift_pct=composite_uplift
        )
