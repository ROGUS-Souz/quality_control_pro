"""
Agentic 4D Cognitive Optimization Graph (4D-ACOG)
==================================================
A 4-dimensional hyper-topological skill and capability routing framework
designed to optimize autonomous AI agent decision-making, token efficiency,
and safety boundaries.
"""

from .core import Dimension4D, Node4D, MetricTensor4D, HyperManifold4D
from .graph_builder import SkillGraph4D
from .optimizer import GeodesicOptimizer, RoutePlan, PlanStep

__version__ = "1.0.0"
__all__ = [
    "Dimension4D",
    "Node4D",
    "MetricTensor4D",
    "HyperManifold4D",
    "SkillGraph4D",
    "GeodesicOptimizer",
    "RoutePlan",
    "PlanStep"
]
