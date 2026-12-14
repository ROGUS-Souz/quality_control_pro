"""
CLI interface for the 4D Agentic Cognitive Graph.
"""

from __future__ import annotations
import argparse
import json
import sys
from pathlib import Path
from rich.console import Console
from rich.table import Table
from rich.panel import Panel

from .core import MetricTensor4D
from .graph_builder import SkillGraph4D
from .optimizer import GeodesicOptimizer
from .metrics import PerformanceEvaluator


def init_default_graph(workspace_root: Optional[Path] = None) -> SkillGraph4D:
    """Initializes and populates the 4D graph from workspace and ECC."""
    if workspace_root is None:
        workspace_root = Path(__file__).resolve().parent.parent

    sg = SkillGraph4D()
    # 1. Native tools & subagents
    sg.build_native_capabilities()

    # 2. Workspace skills (.agents/skills)
    workspace_skills = workspace_root / ".agents" / "skills"
    if workspace_skills.exists():
        sg.load_workspace_skills(workspace_skills)

    # 3. ECC skills (ECC/skills)
    ecc_skills = workspace_root / "ECC" / "skills"
    if ecc_skills.exists():
        sg.load_ecc_skills(ecc_skills, max_skills=150)

    # 4. Build edges
    sg.build_edges(max_degree=10)
    return sg


def cmd_stats(sg: SkillGraph4D, console: Console):
    table = Table(title="4D Agentic Cognitive Graph - Topology Statistics")
    table.add_column("Property", style="cyan")
    table.add_column("Value", style="magenta")

    table.add_row("Total Capabilities (Nodes)", str(len(sg.all_nodes())))
    table.add_row("Total Transition Geodesics (Edges)", str(sg.graph.number_of_edges()))
    
    type_counts = {}
    for n in sg.all_nodes():
        t = n.node_type.value
        type_counts[t] = type_counts.get(t, 0) + 1
    
    for t, cnt in type_counts.items():
        table.add_row(f"Node Type: {t}", str(cnt))

    console.print(table)


def cmd_route(sg: SkillGraph4D, prompt: str, console: Console, as_json: bool = False):
    optimizer = GeodesicOptimizer(sg)
    evaluator = PerformanceEvaluator(sg)
    plan = optimizer.optimize_route(prompt)
    metrics = evaluator.evaluate_route(plan)

    if as_json:
        import numpy as np
        task_vec = np.array(plan.task_vector)
        nearest_nodes = optimizer.find_nearest_nodes(task_vec, top_k=12)
        recommended_skills = [
            {
                "id": n.id,
                "name": n.name,
                "type": n.node_type.value,
                "category": n.category,
                "description": n.description,
                "distance": round(float(dist), 4),
                "path": n.metadata.get("path", "")
            }
            for dist, n in nearest_nodes
            if n.node_type.value in ("workspace_skill", "ecc_skill", "subagent")
        ][:5]

        slash_cmds = []
        if plan.task_vector[0] >= 0.70:
            slash_cmds.append("/plan")
        if plan.task_vector[2] >= 0.75:
            slash_cmds.append("/goal")
            slash_cmds.append("/teamwork")
        if plan.task_vector[0] >= 0.65 and plan.task_vector[3] >= 0.60:
            slash_cmds.append("/boost")
        if not slash_cmds:
            slash_cmds.append("/plan" if plan.task_vector[0] >= 0.55 else "/grill-me")

        result = {
            "plan": plan.to_dict(),
            "metrics": metrics.to_dict(),
            "recommended_skills": recommended_skills,
            "recommended_slash_commands": slash_cmds
        }
        print(json.dumps(result, indent=2, ensure_ascii=False))
        return

    console.print(Panel(f"[bold green]Task Prompt:[/bold green] {prompt}\n"
                        f"[bold yellow]Resolved 4D Intent Vector:[/bold yellow] "
                        f"D1(Abstraction)={plan.task_vector[0]:.2f} | "
                        f"D2(Domain)={plan.task_vector[1]:.2f} | "
                        f"D3(Autonomy)={plan.task_vector[2]:.2f} | "
                        f"D4(Criticality)={plan.task_vector[3]:.2f}",
                        title="4D Geodesic Optimizer"))

    table = Table(title="Calculated Geodesic Route (Principle of Least Cognitive Action)")
    table.add_column("Step", justify="center", style="bold")
    table.add_column("Capability Name", style="cyan")
    table.add_column("Type", style="blue")
    table.add_column("4D Coords [D1,D2,D3,D4]", style="yellow")
    table.add_column("Action", style="green")
    table.add_column("Rationale", style="dim")
    table.add_column("Barrier?", justify="center", style="red")

    for s in plan.steps:
        coords_str = f"[{s.coords[0]:.2f}, {s.coords[1]:.2f}, {s.coords[2]:.2f}, {s.coords[3]:.2f}]"
        barrier_mark = "[bold red]YES[/bold red]" if s.is_safety_barrier else "NO"
        table.add_row(str(s.step_number), s.node_name, s.node_type, coords_str, s.action_type, s.rationale, barrier_mark)

    console.print(table)

    m_table = Table(title="Performance & Efficiency Metrics")
    m_table.add_column("Metric", style="cyan")
    m_table.add_column("Value", style="green")
    m_table.add_row("Token Savings vs Unpruned Context", f"{plan.tokens_saved_percent:.1f}%")
    m_table.add_row("Cognitive Coherence Score", f"{plan.cognitive_coherence:.4f}")
    m_table.add_row("Cognitive Drift Resistance", f"{metrics.cognitive_drift_score:.2f}")
    m_table.add_row("Latency Reduction Factor", f"{metrics.latency_reduction_factor:.2f}x faster")
    m_table.add_row("Zero-Trust Gateguard Compliance", "100% (ENFORCED)" if plan.safety_gateguard_verified else "N/A")
    m_table.add_row("Overall Agentic Performance Uplift", f"+{metrics.overall_performance_uplift_pct:.1f}%")
    console.print(m_table)


def cmd_export_json(sg: SkillGraph4D, output_path: Path):
    data = {
        "nodes": [n.to_dict() for n in sg.all_nodes()],
        "edges": [
            {
                "source": u,
                "target": v,
                "weight": round(float(attrs.get("weight", 1.0)), 4)
            }
            for u, v, attrs in sg.graph.edges(data=True)
        ]
    }
    output_path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Exported {len(data['nodes'])} nodes and {len(data['edges'])} edges to {output_path}")


def main():
    parser = argparse.ArgumentParser(description="4D Agentic Cognitive Graph CLI")
    subparsers = parser.add_subparsers(dest="command")

    # stats
    subparsers.add_parser("stats", help="Display graph topology statistics")

    # route
    route_parser = subparsers.add_parser("route", help="Compute optimal geodesic route for a task prompt")
    route_parser.add_argument("prompt", type=str, help="User request or agent task description")
    route_parser.add_argument("--json", action="store_true", help="Output raw JSON")

    # export-json
    export_parser = subparsers.add_parser("export-json", help="Export graph nodes and edges to JSON")
    export_parser.add_argument("--output", type=str, default="4d_graph_data.json", help="Output file path")

    args = parser.parse_args()
    console = Console()

    sg = init_default_graph()

    if args.command == "stats":
        cmd_stats(sg, console)
    elif args.command == "route":
        cmd_route(sg, args.prompt, console, as_json=args.json)
    elif args.command == "export-json":
        cmd_export_json(sg, Path(args.output))
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
