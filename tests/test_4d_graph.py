"""
Unit tests for the 4D Agentic Cognitive Optimization Graph.
"""

import numpy as np
import pytest
from pathlib import Path

from agentic_4d_graph.core import Dimension4D, Node4D, NodeType, MetricTensor4D, HyperManifold4D
from agentic_4d_graph.graph_builder import SkillGraph4D
from agentic_4d_graph.optimizer import GeodesicOptimizer
from agentic_4d_graph.metrics import PerformanceEvaluator


def test_metric_tensor_distances():
    mt = MetricTensor4D()
    p1 = np.array([0.0, 0.0, 0.0, 0.0])
    p2 = np.array([1.0, 0.0, 0.0, 0.0])
    p3 = np.array([0.0, 0.0, 0.0, 1.0])

    # Abstraction distance vs Criticality distance (Criticality has higher penalty weight 2.0 vs 1.2)
    dist_d1 = mt.distance(p1, p2)
    dist_d4 = mt.distance(p1, p3)
    assert dist_d4 > dist_d1
    assert np.isclose(dist_d1, np.sqrt(1.2))
    assert np.isclose(dist_d4, np.sqrt(2.0))


def test_node_clamping():
    node = Node4D(
        id="test:clamped",
        name="Clamped Node",
        description="Test node",
        node_type=NodeType.NATIVE_TOOL,
        coords=[1.5, -0.2, 0.5, 0.8]
    )
    assert node.d1_abstraction == 1.0
    assert node.d2_domain == 0.0
    assert node.d3_autonomy == 0.5
    assert node.d4_criticality == 0.8


def test_graph_initialization_and_topology():
    sg = SkillGraph4D()
    sg.build_native_capabilities()
    assert len(sg.all_nodes()) >= 14
    assert sg.get_node("tool:read_file") is not None
    assert sg.get_node("gateguard:security_barrier") is not None

    edge_count = sg.build_edges(max_degree=5)
    assert edge_count > 0
    assert sg.graph.number_of_nodes() == len(sg.all_nodes())


def test_geodesic_routing_and_security_barrier():
    sg = SkillGraph4D()
    sg.build_native_capabilities()
    sg.build_edges(max_degree=8)

    optimizer = GeodesicOptimizer(sg)

    # 1. Low-risk query should not require safety barrier
    plan_safe = optimizer.optimize_route("ler documentação e inspecionar código")
    assert plan_safe.task_vector[3] < 0.60
    assert plan_safe.safety_gateguard_verified is True

    # 2. High-risk destructive query must enforce Gateguard Barrier
    plan_risky = optimizer.optimize_route("dropar tabelas e reescrever regras de autorização de segurança")
    assert plan_risky.task_vector[3] >= 0.60
    barrier_steps = [s for s in plan_risky.steps if s.is_safety_barrier]
    assert len(barrier_steps) >= 1
    assert plan_risky.safety_gateguard_verified is True


def test_performance_evaluator():
    sg = SkillGraph4D()
    sg.build_native_capabilities()
    sg.build_edges(max_degree=8)

    optimizer = GeodesicOptimizer(sg)
    evaluator = PerformanceEvaluator(sg)

    plan = optimizer.optimize_route("desenhar tela com layout moderno")
    metrics = evaluator.evaluate_route(plan)

    assert metrics.token_conservation_rate > 0.50
    assert metrics.overall_performance_uplift_pct > 40.0
