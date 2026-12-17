"""In-memory RDF-inspired Semantic Knowledge Graph Engine powered by NetworkX.

Implements:
- Directed multi-graph storage for O-RAN topology, TMF921 Intents, rAppAgents, and ConfigActions.
- 3 deterministic semantic conflict inference rules producing CONFLICTS_WITH edges.
- 2-hop subgraph JSON export for real-time NOC visualization.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from typing import Any, Dict, List, Optional, Set, Tuple
import networkx as nx


@dataclass
class ConflictInference:
    """Structured record of an inferred semantic conflict."""

    id: str
    rule_id: str
    rule_name: str
    severity: str  # CRITICAL | HIGH | MEDIUM
    source_id: str
    target_id: str
    source_label: str
    target_label: str
    affected_cells: List[str]
    affected_intents: List[str]
    sla_risk_usd: float
    reason: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class GraphEngine:
    """In-memory directed multi-graph and deterministic conflict inference engine."""

    def __init__(self) -> None:
        self.graph: nx.MultiDiGraph = nx.MultiDiGraph()
        self.conflicts: List[ConflictInference] = []

    # ------------------------------------------------------------------
    # Graph Mutation Helpers
    # ------------------------------------------------------------------

    def upsert_node(
        self, node_id: str, node_type: str, label: str, **attrs: Any
    ) -> None:
        """Create or update a typed node in the Knowledge Graph."""
        payload = {"node_type": node_type, "label": label, **attrs}
        if self.graph.has_node(node_id):
            self.graph.nodes[node_id].update(payload)
        else:
            self.graph.add_node(node_id, **payload)

    def upsert_edge(
        self, source: str, target: str, relation: str, **attrs: Any
    ) -> None:
        """Create or update a directed typed edge keyed by relation name."""
        if not (self.graph.has_node(source) and self.graph.has_node(target)):
            return
        # Key edges by (relation, rule_id) when present so multiple rules can annotate safely
        rule_id = attrs.get("rule_id")
        edge_key = f"{relation}:{rule_id}" if rule_id else relation
        if self.graph.has_edge(source, target, key=edge_key):
            self.graph.edges[source, target, edge_key].update(
                {"relation": relation, **attrs}
            )
        else:
            self.graph.add_edge(source, target, key=edge_key, relation=relation, **attrs)

    def remove_edges_by_relation(self, relation: str) -> None:
        """Remove all edges matching a given relation type."""
        to_remove = [
            (u, v, k)
            for u, v, k, data in self.graph.edges(keys=True, data=True)
            if data.get("relation") == relation
        ]
        for u, v, k in to_remove:
            self.graph.remove_edge(u, v, key=k)

    def clear_proposed_actions(self) -> None:
        """Remove transient ConfigAction nodes and inferred CONFLICTS_WITH edges."""
        self.remove_edges_by_relation("CONFLICTS_WITH")
        action_nodes = [
            n
            for n, data in self.graph.nodes(data=True)
            if data.get("node_type") == "ConfigAction"
        ]
        for n in action_nodes:
            self.graph.remove_node(n)
        self.conflicts = []

    # ------------------------------------------------------------------
    # Topology & Ontology Population
    # ------------------------------------------------------------------

    def load_base_ontology(
        self,
        zones: List[Dict[str, Any]],
        customers: List[Dict[str, Any]],
        slices: List[Dict[str, Any]],
        intents: List[Dict[str, Any]],
        cells: List[Dict[str, Any]],
        rapps: List[Dict[str, Any]],
    ) -> None:
        """Populate static/semi-static topology, TMF921 Intents, and rApp agents."""
        self.graph.clear()
        self.conflicts = []

        for z in zones:
            self.upsert_node(
                z["id"],
                "GeoZone",
                z["name"],
                zone_type=z["zone_type"],
                priority_tier=z["priority_tier"],
            )

        for cust in customers:
            self.upsert_node(
                cust["id"],
                "EnterpriseCustomer",
                cust["name"],
                tier=cust["tier"],
            )

        for sl in slices:
            self.upsert_node(
                sl["id"],
                "NetworkSlice",
                sl["name"],
                slice_type=sl["slice_type"],
                target_latency_ms=sl["target_latency_ms"],
                min_throughput_mbps=sl["min_throughput_mbps"],
                sla_penalty_usd_per_min=sl["sla_penalty_usd_per_min"],
                critical=sl.get("critical", False),
            )
            self.upsert_edge(sl["id"], sl["customer_id"], "OWNED_BY")

        for intent in intents:
            self.upsert_node(
                intent["id"],
                "Intent",
                intent["name"],
                target_metric=intent["target_metric"],
                threshold_value=intent["threshold_value"],
                priority_weight=intent["priority_weight"],
                description=intent.get("description", ""),
            )
            if intent.get("slice_id"):
                self.upsert_edge(intent["id"], intent["slice_id"], "APPLIES_TO_SLICE")
            if intent.get("zone_id"):
                self.upsert_edge(intent["id"], intent["zone_id"], "APPLIES_TO_ZONE")

        for cell in cells:
            self.upsert_node(
                cell["id"],
                "CellSite",
                cell["name"],
                zone_id=cell["zone_id"],
                pci=cell["pci"],
                prb_load_pct=cell["prb_load_pct"],
                tx_power_dbm=cell["tx_power_dbm"],
                tilt_deg=cell["tilt_deg"],
                sinr_db=cell["sinr_db"],
                latency_ms=cell["latency_ms"],
                energy_watts=cell["energy_watts"],
                sleep_state=cell["sleep_state"],
                active_users=cell["active_users"],
            )
            self.upsert_edge(cell["id"], cell["zone_id"], "LOCATED_IN")
            for slice_id in cell.get("slices", []):
                self.upsert_edge(cell["id"], slice_id, "SERVES_SLICE")

        for cell in cells:
            for nb_id in cell.get("neighbors", []):
                self.upsert_edge(cell["id"], nb_id, "HAS_NEIGHBOR")

        for rapp in rapps:
            self.upsert_node(
                rapp["id"],
                "rAppAgent",
                rapp["name"],
                objective=rapp["objective"],
                vendor=rapp.get("vendor", "Ericsson"),
            )

    def update_cell_telemetry(self, cell: Dict[str, Any]) -> None:
        """Update dynamic RF and load telemetry on a CellSite node."""
        self.upsert_node(
            cell["id"],
            "CellSite",
            cell["name"],
            zone_id=cell["zone_id"],
            pci=cell["pci"],
            prb_load_pct=cell["prb_load_pct"],
            tx_power_dbm=cell["tx_power_dbm"],
            tilt_deg=cell["tilt_deg"],
            sinr_db=cell["sinr_db"],
            latency_ms=cell["latency_ms"],
            energy_watts=cell["energy_watts"],
            sleep_state=cell["sleep_state"],
            active_users=cell["active_users"],
        )

    def register_proposed_action(self, action: Dict[str, Any]) -> None:
        """Insert a ConfigAction node and wire it to its rAppAgent and target CellSites."""
        action_id = action["id"]
        label = f"{action['action_type']} ({action['target_cell_id']})"
        self.upsert_node(
            action_id,
            "ConfigAction",
            label,
            agent_id=action["agent_id"],
            agent_name=action["agent_name"],
            action_type=action["action_type"],
            target_cell_id=action["target_cell_id"],
            secondary_cell_id=action.get("secondary_cell_id"),
            delta_value=action.get("delta_value", 0.0),
            energy_delta_watts=action.get("energy_delta_watts", 0.0),
            sla_risk_usd_per_min=action.get("sla_risk_usd_per_min", 0.0),
            status=action.get("status", "PROPOSED"),
        )
        self.upsert_edge(action["agent_id"], action_id, "PROPOSES_ACTION")
        self.upsert_edge(action_id, action["target_cell_id"], "TARGETS_CELL")
        if action.get("secondary_cell_id"):
            self.upsert_edge(action_id, action["secondary_cell_id"], "SECONDARY_CELL")

    # ------------------------------------------------------------------
    # Topology Lookup Helpers for Inference
    # ------------------------------------------------------------------

    def _get_cell_slices(self, cell_id: str) -> List[Tuple[str, Dict[str, Any]]]:
        slices: List[Tuple[str, Dict[str, Any]]] = []
        if not self.graph.has_node(cell_id):
            return slices
        for _, target, data in self.graph.out_edges(cell_id, data=True):
            if data.get("relation") == "SERVES_SLICE":
                slices.append((target, dict(self.graph.nodes[target])))
        return slices

    def _get_slice_intents(self, slice_id: str) -> List[Tuple[str, Dict[str, Any]]]:
        intents: List[Tuple[str, Dict[str, Any]]] = []
        if not self.graph.has_node(slice_id):
            return intents
        for source, _, data in self.graph.in_edges(slice_id, data=True):
            if data.get("relation") == "APPLIES_TO_SLICE":
                intents.append((source, dict(self.graph.nodes[source])))
        return intents

    def _get_zone_intents(self, zone_id: str) -> List[Tuple[str, Dict[str, Any]]]:
        intents: List[Tuple[str, Dict[str, Any]]] = []
        if not self.graph.has_node(zone_id):
            return intents
        for source, _, data in self.graph.in_edges(zone_id, data=True):
            if data.get("relation") == "APPLIES_TO_ZONE":
                intents.append((source, dict(self.graph.nodes[source])))
        return intents

    def _get_neighbors(self, cell_id: str) -> List[str]:
        if not self.graph.has_node(cell_id):
            return []
        return sorted(
            {
                target
                for _, target, data in self.graph.out_edges(cell_id, data=True)
                if data.get("relation") == "HAS_NEIGHBOR"
            }
        )

    def _get_proposed_actions(self) -> List[Tuple[str, Dict[str, Any]]]:
        return [
            (n, dict(data))
            for n, data in self.graph.nodes(data=True)
            if data.get("node_type") == "ConfigAction"
        ]

    # ------------------------------------------------------------------
    # Deterministic Semantic Conflict Inference Rules
    # ------------------------------------------------------------------

    def run_conflict_inference(self) -> List[ConflictInference]:
        """Evaluate the 3 deterministic ontology rules and assert CONFLICTS_WITH edges."""
        self.remove_edges_by_relation("CONFLICTS_WITH")
        self.conflicts = []
        seen_keys: Set[Tuple[str, str, str]] = set()

        actions = self._get_proposed_actions()
        actions_by_cell: Dict[str, List[Tuple[str, Dict[str, Any]]]] = {}
        for aid, adata in actions:
            actions_by_cell.setdefault(adata["target_cell_id"], []).append((aid, adata))

        def record_conflict(
            rule_id: str,
            rule_name: str,
            severity: str,
            src_id: str,
            tgt_id: str,
            affected_cells: List[str],
            affected_intents: List[str],
            sla_risk_usd: float,
            reason: str,
        ) -> None:
            pair = tuple(sorted([src_id, tgt_id]))
            dedup_key = (rule_id, pair[0], pair[1])
            if dedup_key in seen_keys:
                return
            seen_keys.add(dedup_key)

            src_label = self.graph.nodes[src_id].get("label", src_id)
            tgt_label = self.graph.nodes[tgt_id].get("label", tgt_id)

            self.upsert_edge(
                src_id,
                tgt_id,
                "CONFLICTS_WITH",
                rule_id=rule_id,
                rule_name=rule_name,
                severity=severity,
                sla_risk_usd=round(sla_risk_usd, 2),
                reason=reason,
                is_conflict=True,
            )

            conflict = ConflictInference(
                id=f"CONF-{len(self.conflicts) + 1:03d}",
                rule_id=rule_id,
                rule_name=rule_name,
                severity=severity,
                source_id=src_id,
                target_id=tgt_id,
                source_label=src_label,
                target_label=tgt_label,
                affected_cells=sorted(set(affected_cells)),
                affected_intents=sorted(set(affected_intents)),
                sla_risk_usd=round(sla_risk_usd, 2),
                reason=reason,
            )
            self.conflicts.append(conflict)

        # --------------------------------------------------------------
        # RULE R1: TX Sleep / Power Reduction vs. Critical Slice SLA or Neighbor Offload
        # --------------------------------------------------------------
        for aid, adata in actions:
            if adata["action_type"] not in {"CELL_SLEEP", "POWER_REDUCTION"}:
                continue

            cid = adata["target_cell_id"]
            cell_node = dict(self.graph.nodes[cid])
            cell_slices = self._get_cell_slices(cid)

            # R1a: Target cell serves a critical slice protected by a TMF921 Intent
            for sl_id, sl_data in cell_slices:
                is_critical_slice = (
                    sl_data.get("critical", False)
                    or sl_data.get("slice_type") == "URLLC"
                    or (
                        sl_data.get("sla_penalty_usd_per_min", 0.0) >= 350.0
                        and cell_node.get("prb_load_pct", 0.0) >= 20.0
                    )
                )
                if not is_critical_slice:
                    continue

                intents = self._get_slice_intents(sl_id)
                for intent_id, intent_data in intents:
                    penalty = max(
                        sl_data.get("sla_penalty_usd_per_min", 0.0),
                        adata.get("sla_risk_usd_per_min", 0.0),
                    )
                    record_conflict(
                        rule_id="R1_TX_SLEEP_VS_COVERAGE_SLA",
                        rule_name="Energy Sleep vs. Critical TMF921 Slice SLA",
                        severity="CRITICAL" if sl_data.get("slice_type") == "URLLC" else "HIGH",
                        src_id=aid,
                        tgt_id=intent_id,
                        affected_cells=[cid],
                        affected_intents=[intent_id],
                        sla_risk_usd=penalty,
                        reason=(
                            f"{adata['agent_name']} proposes {adata['action_type']} on {cid} "
                            f"({cell_node.get('label')}), which serves protected slice {sl_id} "
                            f"bound to TMF921 {intent_data.get('label')} (${penalty:.0f}/min SLA risk)."
                        ),
                    )

            # R1c: Direct Parameter Collision on same CellSite (e.g., CELL_SLEEP vs POWER_BOOST)
            for other_aid, other_adata in actions_by_cell.get(cid, []):
                if other_aid == aid:
                    continue
                if other_adata["action_type"] in {"POWER_BOOST", "TILT_UP", "HANDOVER_OFFLOAD"}:
                    penalty = max(
                        adata.get("sla_risk_usd_per_min", 0.0),
                        other_adata.get("sla_risk_usd_per_min", 0.0),
                        300.0,
                    )
                    record_conflict(
                        rule_id="R1_TX_SLEEP_VS_COVERAGE_SLA",
                        rule_name="Direct Same-Cell Parameter Collision",
                        severity="CRITICAL",
                        src_id=aid,
                        tgt_id=other_aid,
                        affected_cells=[cid],
                        affected_intents=[],
                        sla_risk_usd=penalty,
                        reason=(
                            f"Direct parameter collision on {cid}: {adata['agent_name']} proposes "
                            f"{adata['action_type']} while {other_adata['agent_name']} proposes "
                            f"{other_adata['action_type']}."
                        ),
                    )

            # R1b: Neighbor cell needs coverage boost or handover offload while target cell sleeps
            for nb_id in self._get_neighbors(cid):
                nb_node = dict(self.graph.nodes[nb_id])
                nb_actions = actions_by_cell.get(nb_id, [])
                for nb_aid, nb_adata in nb_actions:
                    if nb_adata["action_type"] in {"POWER_BOOST", "TILT_UP", "HANDOVER_OFFLOAD"}:
                        penalty = max(
                            adata.get("sla_risk_usd_per_min", 0.0),
                            nb_adata.get("sla_risk_usd_per_min", 0.0),
                            320.0 if nb_node.get("prb_load_pct", 0.0) >= 75.0 else 180.0,
                        )
                        record_conflict(
                            rule_id="R1_TX_SLEEP_VS_COVERAGE_SLA",
                            rule_name="Energy Sleep vs. Neighbor Congestion Relief",
                            severity="HIGH",
                            src_id=aid,
                            tgt_id=nb_aid,
                            affected_cells=[cid, nb_id],
                            affected_intents=[],
                            sla_risk_usd=penalty,
                            reason=(
                                f"{adata['action_type']} on {cid} removes neighbor handover capacity "
                                f"required by {nb_adata['agent_name']}'s {nb_adata['action_type']} on "
                                f"congested neighbor {nb_id} ({nb_node.get('prb_load_pct', 0):.0f}% PRB)."
                            ),
                        )

        # --------------------------------------------------------------
        # RULE R2: Inter-Cell Power Boost / Tilt Up Interference (Co-Channel SINR Drop)
        # --------------------------------------------------------------
        for aid, adata in actions:
            if adata["action_type"] not in {"POWER_BOOST", "TILT_UP"}:
                continue

            cid = adata["target_cell_id"]
            for nb_id in self._get_neighbors(cid):
                nb_node = dict(self.graph.nodes[nb_id])

                # R2a: Competing power boost / tilt up on adjacent neighbor cell
                for nb_aid, nb_adata in actions_by_cell.get(nb_id, []):
                    if nb_aid == aid:
                        continue
                    if nb_adata["action_type"] in {"POWER_BOOST", "TILT_UP"}:
                        penalty = max(
                            adata.get("sla_risk_usd_per_min", 0.0),
                            nb_adata.get("sla_risk_usd_per_min", 0.0),
                            280.0,
                        )
                        record_conflict(
                            rule_id="R2_INTER_CELL_PCI_INTERFERENCE",
                            rule_name="Adjacent Power/Tilt Interference",
                            severity="HIGH",
                            src_id=aid,
                            tgt_id=nb_aid,
                            affected_cells=[cid, nb_id],
                            affected_intents=[],
                            sla_risk_usd=penalty,
                            reason=(
                                f"Simultaneous {adata['action_type']} on {cid} and {nb_adata['action_type']} "
                                f"on adjacent {nb_id} causes co-channel SINR degradation and pilot pollution."
                            ),
                        )

                # R2b: Boosted cell spills interference into neighbor serving URLLC / VIP Intent
                for sl_id, sl_data in self._get_cell_slices(nb_id):
                    if sl_data.get("slice_type") == "URLLC" or (
                        sl_data.get("critical") and nb_node.get("sinr_db", 20.0) < 16.0
                    ):
                        for intent_id, intent_data in self._get_slice_intents(sl_id):
                            penalty = sl_data.get("sla_penalty_usd_per_min", 500.0) * 0.65
                            record_conflict(
                                rule_id="R2_INTER_CELL_PCI_INTERFERENCE",
                                rule_name="Inter-Cell Interference vs. Neighbor URLLC/VIP Intent",
                                severity="CRITICAL" if sl_data.get("slice_type") == "URLLC" else "HIGH",
                                src_id=aid,
                                tgt_id=intent_id,
                                affected_cells=[cid, nb_id],
                                affected_intents=[intent_id],
                                sla_risk_usd=penalty,
                                reason=(
                                    f"{adata['action_type']} on {cid} injects adjacent-channel interference "
                                    f"into {nb_id} ({nb_node.get('sinr_db', 0):.1f} dB SINR), threatening "
                                    f"{intent_data.get('label')} on slice {sl_id}."
                                ),
                            )

        # --------------------------------------------------------------
        # RULE R3: Mobility Load Balancing (MLB) Handover Ping-Pong Loop
        # --------------------------------------------------------------
        for aid, adata in actions:
            if adata["action_type"] not in {"HANDOVER_OFFLOAD", "TILT_DOWN"}:
                continue

            src_cell = adata["target_cell_id"]
            dst_cell = adata.get("secondary_cell_id")
            if not dst_cell:
                continue

            for dst_aid, dst_adata in actions_by_cell.get(dst_cell, []):
                if dst_aid == aid:
                    continue
                if dst_adata["action_type"] in {
                    "CELL_SLEEP",
                    "POWER_REDUCTION",
                    "TILT_UP",
                    "HANDOVER_OFFLOAD",
                }:
                    # Particularly severe if EnergySaver sleeps the offload destination
                    # or another agent bounces UEs right back.
                    dst_node = dict(self.graph.nodes[dst_cell])
                    dst_slices = self._get_cell_slices(dst_cell)
                    max_slice_penalty = max(
                        (s[1].get("sla_penalty_usd_per_min", 0.0) for s in dst_slices),
                        default=250.0,
                    )
                    penalty = max(
                        adata.get("sla_risk_usd_per_min", 0.0),
                        dst_adata.get("sla_risk_usd_per_min", 0.0),
                        max_slice_penalty * 0.75,
                    )
                    record_conflict(
                        rule_id="R3_MLB_HANDOVER_PINGPONG",
                        rule_name="Handover Offload Ping-Pong Collision",
                        severity="CRITICAL"
                        if dst_adata["action_type"] == "CELL_SLEEP"
                        else "HIGH",
                        src_id=aid,
                        tgt_id=dst_aid,
                        affected_cells=[src_cell, dst_cell],
                        affected_intents=[],
                        sla_risk_usd=penalty,
                        reason=(
                            f"{adata['agent_name']} offloads UEs from {src_cell} -> {dst_cell} "
                            f"({dst_node.get('label')}), directly colliding with {dst_adata['agent_name']}'s "
                            f"{dst_adata['action_type']} on {dst_cell} (SON ping-pong & RLF spike)."
                        ),
                    )

        return self.conflicts

    # ------------------------------------------------------------------
    # 2-Hop Subgraph JSON Export
    # ------------------------------------------------------------------

    def export_2hop_subgraph(
        self, focus_node_id: Optional[str] = None, hops: int = 2
    ) -> Dict[str, Any]:
        """Export a 2-hop subgraph around a focus node (or around active conflict/action nodes)."""
        undirected = self.graph.to_undirected()
        selected_nodes: Set[str] = set()

        if focus_node_id and self.graph.has_node(focus_node_id):
            ego = nx.ego_graph(undirected, focus_node_id, radius=hops)
            selected_nodes.update(ego.nodes())
        else:
            # Build union of 2-hop neighborhoods seeded at conflict endpoints & ConfigActions
            seeds: Set[str] = set()
            for c in self.conflicts:
                seeds.add(c.source_id)
                seeds.add(c.target_id)
            if not seeds:
                seeds = {
                    n
                    for n, data in self.graph.nodes(data=True)
                    if data.get("node_type") in {"ConfigAction", "Intent"}
                }
            if not seeds:
                seeds = set(list(self.graph.nodes())[:4])

            for seed in seeds:
                if self.graph.has_node(seed):
                    ego = nx.ego_graph(undirected, seed, radius=hops)
                    selected_nodes.update(ego.nodes())

            # Ensure all ConfigAction and rAppAgent nodes remain visible for operational clarity
            for n, data in self.graph.nodes(data=True):
                if data.get("node_type") in {"ConfigAction", "rAppAgent"}:
                    selected_nodes.add(n)

        nodes_out: List[Dict[str, Any]] = []
        for nid in sorted(selected_nodes):
            ndata = dict(self.graph.nodes[nid])
            has_conflict = any(
                c.source_id == nid or c.target_id == nid for c in self.conflicts
            )
            nodes_out.append(
                {
                    "id": nid,
                    "label": ndata.get("label", nid),
                    "node_type": ndata.get("node_type", "Unknown"),
                    "in_conflict": has_conflict,
                    "properties": {
                        k: v
                        for k, v in ndata.items()
                        if k not in {"label", "node_type"}
                    },
                }
            )

        edges_out: List[Dict[str, Any]] = []
        for idx, (u, v, k, edata) in enumerate(
            self.graph.edges(keys=True, data=True)
        ):
            if u in selected_nodes and v in selected_nodes:
                relation = edata.get("relation", str(k))
                is_conflict = relation == "CONFLICTS_WITH"
                edges_out.append(
                    {
                        "id": f"e-{idx}-{u}-{v}-{k}",
                        "source": u,
                        "target": v,
                        "relation": relation,
                        "is_conflict": is_conflict,
                        "rule_id": edata.get("rule_id"),
                        "severity": edata.get("severity"),
                        "reason": edata.get("reason"),
                        "sla_risk_usd": edata.get("sla_risk_usd"),
                    }
                )

        return {
            "nodes": nodes_out,
            "edges": edges_out,
            "stats": {
                "node_count": len(nodes_out),
                "edge_count": len(edges_out),
                "conflict_edges": sum(1 for e in edges_out if e["is_conflict"]),
                "focus_node_id": focus_node_id,
                "hops": hops,
            },
        }
