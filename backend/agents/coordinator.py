"""Semantic Coordinator Agent & Utility-Based Conflict Resolver.

Evaluates proposed O-RAN rApp ConfigActions against inferred CONFLICTS_WITH
edges from the TMF921 Knowledge Graph, computing exact utility trade-offs
(energy savings + throughput value - SLA penalty risk) to select the globally
optimal conflict-free action set.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Set, Tuple

from backend.ontology.graph_engine import ConflictInference


class CoordinatorAgent:
    """Computes exact utility trade-offs and resolves semantic rApp conflicts."""

    def __init__(self) -> None:
        self.conflicts_prevented: int = 0
        self.ping_pong_events: int = 0
        self.sla_breaches_avoided_usd: float = 0.0
        self.sla_penalties_incurred_usd: float = 0.0
        self.energy_saved_kwh: float = 0.0
        self.reasoning_trace: List[Dict[str, Any]] = []
        self._trace_seq: int = 0

    def reset_metrics(self) -> None:
        """Reset cumulative KPIs and reasoning trace."""
        self.conflicts_prevented = 0
        self.ping_pong_events = 0
        self.sla_breaches_avoided_usd = 0.0
        self.sla_penalties_incurred_usd = 0.0
        self.energy_saved_kwh = 0.0
        self.reasoning_trace = []
        self._trace_seq = 0

    def _append_trace(
        self,
        tick: int,
        mode: str,
        agent: str,
        severity: str,
        message: str,
        math_summary: str,
    ) -> None:
        self._trace_seq += 1
        entry = {
            "id": f"TR-{self._trace_seq:05d}",
            "tick": tick,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "mode": mode,
            "agent": agent,
            "severity": severity,
            "message": message,
            "math_summary": math_summary,
        }
        self.reasoning_trace.insert(0, entry)
        self.reasoning_trace = self.reasoning_trace[:35]

    @staticmethod
    def _compute_action_utility(
        action: Dict[str, Any],
        intent_conflicts: List[ConflictInference],
    ) -> Dict[str, float]:
        energy_gain = float(action.get("energy_gain_usd_per_min", 0.0))
        tp_gain = float(action.get("throughput_gain_usd_per_min", 0.0))
        base_risk = float(action.get("sla_risk_usd_per_min", 0.0))
        intent_penalty = sum(c.sla_risk_usd for c in intent_conflicts)
        net_utility = round(energy_gain + tp_gain - base_risk - intent_penalty, 2)
        return {
            "energy_gain_usd_per_min": round(energy_gain, 2),
            "throughput_gain_usd_per_min": round(tp_gain, 2),
            "base_sla_risk_usd_per_min": round(base_risk, 2),
            "intent_conflict_penalty_usd_per_min": round(intent_penalty, 2),
            "net_utility_usd_per_min": net_utility,
        }

    def resolve(
        self,
        tick: int,
        proposals: List[Dict[str, Any]],
        conflicts: List[ConflictInference],
        coordinator_enabled: bool,
        tick_duration_sec: float = 2.0,
    ) -> Dict[str, Any]:
        """Resolve (or pass through in Ping-Pong mode) proposed rApp actions."""
        action_ids = {a["id"] for a in proposals}

        # Partition conflicts into Intent-violation conflicts vs Action-vs-Action conflicts
        intent_conflicts_by_action: Dict[str, List[ConflictInference]] = {
            aid: [] for aid in action_ids
        }
        action_pairs: Set[Tuple[str, str]] = set()
        pair_conflicts: List[ConflictInference] = []

        for c in conflicts:
            src_is_act = c.source_id in action_ids
            tgt_is_act = c.target_id in action_ids
            if src_is_act and tgt_is_act:
                pair = tuple(sorted([c.source_id, c.target_id]))
                action_pairs.add(pair)
                pair_conflicts.append(c)
            elif src_is_act:
                intent_conflicts_by_action[c.source_id].append(c)
            elif tgt_is_act:
                intent_conflicts_by_action[c.target_id].append(c)

        # Attach utility breakdown to every action
        for action in proposals:
            aid = action["id"]
            utility = self._compute_action_utility(
                action, intent_conflicts_by_action.get(aid, [])
            )
            action["utility_breakdown"] = utility

        # ------------------------------------------------------------------
        # Mode A: Coordinator OFF (Uncoordinated Ping-Pong Execution)
        # ------------------------------------------------------------------
        if not coordinator_enabled:
            realized_penalty = 0.0
            for action in proposals:
                action["decision"] = "EXECUTED_UNCOORDINATED"
                action["status"] = "EXECUTED_UNCOORDINATED"

            for c in conflicts:
                # 2-second tick fraction of $/min SLA penalty
                tick_penalty = c.sla_risk_usd * (tick_duration_sec / 60.0)
                realized_penalty += tick_penalty
                self._append_trace(
                    tick=tick,
                    mode="PING_PONG",
                    agent="SMO-Bypass",
                    severity=c.severity,
                    message=f"UNCOORDINATED COLLISION [{c.rule_id}]: {c.reason}",
                    math_summary=(
                        f"Incurred -${tick_penalty:.2f} SLA breach this tick "
                        f"(${c.sla_risk_usd:.0f}/min rate) | Ping-Pong active"
                    ),
                )

            if not conflicts and proposals:
                self._append_trace(
                    tick=tick,
                    mode="PING_PONG",
                    agent="SMO-Bypass",
                    severity="INFO",
                    message=(
                        f"Executed {len(proposals)} uncoordinated rApp action(s); "
                        "no immediate ontology collision detected this tick."
                    ),
                    math_summary="Coordinator OFF — zero guardrails active",
                )

            self.sla_penalties_incurred_usd = round(
                self.sla_penalties_incurred_usd + realized_penalty, 2
            )
            self.ping_pong_events += len(conflicts)

            return {
                "resolved_actions": proposals,
                "approved_ids": [a["id"] for a in proposals],
                "rejected_ids": [],
                "conflicts_prevented_delta": 0,
                "sla_avoided_delta_usd": 0.0,
            }

        # ------------------------------------------------------------------
        # Mode B: Coordinator ON (Exact Utility-Optimal Conflict Resolution)
        # ------------------------------------------------------------------
        n = len(proposals)
        best_score = 0.0
        best_mask = 0

        # Exact combinatorial search over subsets (n <= 10) for conflict-free max utility
        for mask in range(1 << n):
            chosen_indices = [i for i in range(n) if (mask >> i) & 1]
            chosen_ids = {proposals[i]["id"] for i in chosen_indices}

            # Check pairwise CONFLICTS_WITH constraints
            valid = True
            for u, v in action_pairs:
                if u in chosen_ids and v in chosen_ids:
                    valid = False
                    break
            if not valid:
                continue

            # Hard guard: never approve an action that directly violates a TMF921 Intent
            # with negative net utility
            score = 0.0
            for i in chosen_indices:
                aid = proposals[i]["id"]
                net_u = proposals[i]["utility_breakdown"]["net_utility_usd_per_min"]
                if intent_conflicts_by_action.get(aid) and net_u <= 0:
                    valid = False
                    break
                score += net_u

            if not valid:
                continue

            if score > best_score:
                best_score = score
                best_mask = mask

        approved_ids: List[str] = []
        rejected_ids: List[str] = []
        watts_saved_this_tick = 0.0

        for i, action in enumerate(proposals):
            aid = action["id"]
            ub = action["utility_breakdown"]
            if (best_mask >> i) & 1:
                action["decision"] = "APPROVED"
                action["status"] = "APPROVED"
                approved_ids.append(aid)
                if action["energy_delta_watts"] < 0:
                    watts_saved_this_tick += abs(action["energy_delta_watts"])
                self._append_trace(
                    tick=tick,
                    mode="ONTOLOGY",
                    agent="CoordinatorAgent",
                    severity="OPTIMAL",
                    message=(
                        f"APPROVED {action['agent_name']} -> {action['action_type']} "
                        f"on {action['target_cell_id']}"
                        + (
                            f" -> {action['secondary_cell_id']}"
                            if action.get("secondary_cell_id")
                            else ""
                        )
                        + "."
                    ),
                    math_summary=(
                        f"Energy +${ub['energy_gain_usd_per_min']:.2f}/m "
                        f"({action['energy_delta_watts']:+.0f}W) + "
                        f"Throughput +${ub['throughput_gain_usd_per_min']:.2f}/m - "
                        f"Risk ${ub['base_sla_risk_usd_per_min']:.2f}/m = "
                        f"Net +${ub['net_utility_usd_per_min']:.2f}/m"
                    ),
                )
            else:
                action["decision"] = "REJECTED"
                action["status"] = "REJECTED"
                rejected_ids.append(aid)

                # Summarize why it was rejected (Intent violation vs higher-utility competitor)
                ic_list = intent_conflicts_by_action.get(aid, [])
                if ic_list:
                    rule_txt = ", ".join(sorted({c.rule_id for c in ic_list}))
                    reason_detail = ic_list[0].reason
                else:
                    related = [
                        c
                        for c in pair_conflicts
                        if c.source_id == aid or c.target_id == aid
                    ]
                    rule_txt = (
                        ", ".join(sorted({c.rule_id for c in related}))
                        if related
                        else "UTILITY_TRADEOFF"
                    )
                    reason_detail = (
                        related[0].reason
                        if related
                        else "Lower net utility than competing conflict-free action."
                    )

                self._append_trace(
                    tick=tick,
                    mode="ONTOLOGY",
                    agent="CoordinatorAgent",
                    severity="RESOLVED",
                    message=(
                        f"REJECTED {action['agent_name']} -> {action['action_type']} "
                        f"on {action['target_cell_id']} [{rule_txt}]: {reason_detail}"
                    ),
                    math_summary=(
                        f"Trade-off: Energy +${ub['energy_gain_usd_per_min']:.2f}/m vs. "
                        f"SLA Penalty -${ub['intent_conflict_penalty_usd_per_min'] + ub['base_sla_risk_usd_per_min']:.2f}/m "
                        f"=> Net ${ub['net_utility_usd_per_min']:.2f}/m"
                    ),
                )

        # Accumulate KPIs for prevented conflicts & avoided SLA penalties
        avoided_usd = sum(
            c.sla_risk_usd * (tick_duration_sec / 60.0) for c in conflicts
        )
        self.conflicts_prevented += len(conflicts)
        self.sla_breaches_avoided_usd = round(
            self.sla_breaches_avoided_usd + avoided_usd, 2
        )
        self.energy_saved_kwh = round(
            self.energy_saved_kwh
            + (watts_saved_this_tick / 1000.0) * (tick_duration_sec / 3600.0),
            4,
        )

        return {
            "resolved_actions": proposals,
            "approved_ids": approved_ids,
            "rejected_ids": rejected_ids,
            "conflicts_prevented_delta": len(conflicts),
            "sla_avoided_delta_usd": round(avoided_usd, 2),
        }
