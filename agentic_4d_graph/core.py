"""
Core mathematical foundations for the 4-Dimensional Agentic Cognitive Manifold.
"""

from __future__ import annotations
import math
from dataclasses import dataclass, field
from enum import Enum
from typing import Dict, List, Tuple, Any, Optional
import numpy as np


class Dimension4D(str, Enum):
    """The four orthogonal cognitive dimensions of agentic capability."""
    ABSTRACTION = "abstraction"      # D1: 0.0 (Atomic Execution) <-> 1.0 (Metacognitive/Architecture)
    DOMAIN = "domain"                # D2: 0.0 (Hard Deterministic/DB) <-> 1.0 (Aesthetic/UX/Creative)
    AUTONOMY = "autonomy"            # D3: 0.0 (Synchronous Reflex O(1)) <-> 1.0 (Swarm/Persistent Loop)
    CRITICALITY = "criticality"      # D4: 0.0 (Read-Only/Observational) <-> 1.0 (Irreversible/Production/Security)


class NodeType(str, Enum):
    NATIVE_TOOL = "native_tool"
    SUBAGENT = "subagent"
    WORKSPACE_SKILL = "workspace_skill"
    ECC_SKILL = "ecc_skill"
    GATEGUARD_BARRIER = "gateguard_barrier"


@dataclass
class Node4D:
    """Represents an agent capability (skill, tool, subagent) embedded in 4D space."""
    id: str
    name: str
    description: str
    node_type: NodeType
    coords: np.ndarray  # shape (4,): [D1, D2, D3, D4] in [0.0, 1.0]
    category: str = "general"
    tokens_overhead: int = 250
    execution_latency_ms: float = 100.0
    tags: List[str] = field(default_factory=list)
    metadata: Dict[str, Any] = field(default_factory=dict)

    def __post_init__(self):
        if isinstance(self.coords, (list, tuple)):
            self.coords = np.array(self.coords, dtype=np.float64)
        # Clamp to unit hypercube [0.0, 1.0]^4
        self.coords = np.clip(self.coords, 0.0, 1.0)

    @property
    def d1_abstraction(self) -> float:
        return float(self.coords[0])

    @property
    def d2_domain(self) -> float:
        return float(self.coords[1])

    @property
    def d3_autonomy(self) -> float:
        return float(self.coords[2])

    @property
    def d4_criticality(self) -> float:
        return float(self.coords[3])

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "node_type": self.node_type.value,
            "coords": [round(float(c), 4) for c in self.coords],
            "category": self.category,
            "tokens_overhead": self.tokens_overhead,
            "execution_latency_ms": self.execution_latency_ms,
            "tags": self.tags,
            "metadata": self.metadata,
        }


class MetricTensor4D:
    """
    Defines the Riemannian metric tensor g_ij for the 4D manifold.
    Allows anisotropic weighting of cognitive shifts across dimensions.
    """
    def __init__(self, weights: Optional[Tuple[float, float, float, float]] = None):
        # Default dimensional penalties:
        # Abstraction jump penalty = 1.2
        # Cross-domain shift penalty = 1.0
        # Autonomy transition penalty = 0.8
        # Risk/Criticality leap penalty = 2.0 (steep barrier against unverified mutation)
        if weights is None:
            self.weights = np.array([1.2, 1.0, 0.8, 2.0], dtype=np.float64)
        else:
            self.weights = np.array(weights, dtype=np.float64)
        self.g = np.diag(self.weights)

    def distance(self, p1: np.ndarray, p2: np.ndarray) -> float:
        """Computes Riemannian Mahalanobis-like geodesic distance between two 4D coordinates."""
        diff = p1 - p2
        return float(np.sqrt(np.dot(diff, np.dot(self.g, diff))))

    def euclidean(self, p1: np.ndarray, p2: np.ndarray) -> float:
        return float(np.linalg.norm(p1 - p2))

    def cosine_similarity(self, p1: np.ndarray, p2: np.ndarray) -> float:
        norm1 = np.linalg.norm(p1)
        norm2 = np.linalg.norm(p2)
        if norm1 == 0 or norm2 == 0:
            return 0.0
        return float(np.dot(p1, p2) / (norm1 * norm2))


class HyperManifold4D:
    """Manifold utilities for 4D hypercube projections, clustering and spatial queries."""

    def __init__(self, metric_tensor: Optional[MetricTensor4D] = None):
        self.metric = metric_tensor or MetricTensor4D()

    def project_to_3d(self, p: np.ndarray, slice_axis: int = 3, slice_val: Optional[float] = None) -> np.ndarray:
        """
        Projects a 4D point (x, y, z, w) into 3D.
        By default, keeps D1 (x), D2 (y), D3 (z) while using D4 (w) as intensity/color channel.
        """
        # (D1, D2, D3)
        return p[:3]

    def tesseract_stereographic_projection(self, p: np.ndarray, r: float = 2.0) -> np.ndarray:
        """
        Stereographic projection from 4D sphere/hypercube into 3D.
        Used for visualization of 4D tesseract in 3D WebGL scenes.
        """
        w = p[3]
        denom = r - w
        if abs(denom) < 1e-6:
            denom = 1e-6 if denom >= 0 else -1e-6
        factor = 1.0 / denom
        return np.array([p[0] * factor, p[1] * factor, p[2] * factor])

    def hyper_plane_slice(self, nodes: List[Node4D], axis: int, min_val: float, max_val: float) -> List[Node4D]:
        """Filters nodes falling within a hyper-slice along a given dimension."""
        return [node for node in nodes if min_val <= node.coords[axis] <= max_val]
