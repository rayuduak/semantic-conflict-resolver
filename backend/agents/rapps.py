"""Competing O-RAN rApp Agents (EnergySaver, CoverageOptimizer, LoadBalancer).

Each rApp operates autonomously toward a local RAN objective without global
semantic visibility into competing agents or TMF921 enterprise intents.
"""

from __future__ import annotations

from typing import Any, Dict, List


RAPP_DEFINITIONS: List[Dict[str, Any]] = [
    {
        "id": "RAPP-ENERGY",
        "name": "EnergySaver-rApp",
        "objective": "Minimize cluster power draw via carrier sleep & TX reduction",
        "vendor": "Ericsson rApp Studio",
    },
    {
        "id": "RAPP-COVERAGE",
        "name": "CoverageOptimizer-rApp",
        "objective": "Eliminate congestion & cell-edge SINR holes via TX power boost",
        "vendor": "Ericsson rApp Studio",
    },
    {
        "id": "RAPP-LOADBAL",
        "name": "LoadBalancer-rApp",
        "objective": "Rebalance PRB utilization across Xn neighbors via CIO offload",
        "vendor": "3rd-Party O-RAN rApp",
    },
]


class EnergySaverRApp:
    """Proposes CELL_SLEEP or POWER_REDUCTION on under-utilized cells (<45% PRB)."""

    agent_id = "RAPP-ENERGY"
    agent_name = "EnergySaver-rApp"

    def propose_actions(
        self,
        cells: Dict[str, Dict[str, Any]],
        slices_by_id: Dict[str, Dict[str, Any]],
        max_actions: int = 3,
    ) -> List[Dict[str, Any]]:
        candidates: List[Dict[str, Any]] = []
        # Sort by lowest PRB load first (classic greedy energy optimizer)
        sorted_cells = sorted(
            cells.values(), key=lambda c: (c["prb_load_pct"], c["id"])
        )

        for cell in sorted_cells:
            if cell["sleep_state"] or cell["prb_load_pct"] >= 45.0:
                continue

            slice_objects = [
                slices_by_id[s] for s in cell.get("slices", []) if s in slices_by_id
            ]
            max_slice_penalty = max(
                (s["sla_penalty_usd_per_min"] for s in slice_objects), default=50.0
            )
            has_critical = any(s.get("critical", False) for s in slice_objects)
            has_idle_neighbor = any(
                not cells.get(nb, {}).get("sleep_state", True)
                and cells.get(nb, {}).get("prb_load_pct", 100.0) < 60.0
                for nb in cell.get("neighbors", [])
            )

            if cell["prb_load_pct"] < 34.0:
                watts_saved = round(cell["energy_watts"] * 0.82, 1)
                # Energy value includes tariff + peak demand + carbon credit ($0.55 per kW-min equiv)
                energy_gain_usd = round((watts_saved / 1000.0) * 0.55, 2)
                if has_critical:
                    sla_risk = max_slice_penalty
                elif has_idle_neighbor:
                    # Non-critical residential/idle traffic cleanly shifts to adjacent sector
                    sla_risk = round(0.04 * (cell["prb_load_pct"] / 20.0), 2)
                else:
                    sla_risk = round(max_slice_penalty * (cell["prb_load_pct"] / 100.0), 2)
                candidates.append(
                    {
                        "id": f"ACT-ENERGY-{cell['id']}",
                        "agent_id": self.agent_id,
                        "agent_name": self.agent_name,
                        "action_type": "CELL_SLEEP",
                        "target_cell_id": cell["id"],
                        "secondary_cell_id": None,
                        "delta_value": -100.0,
                        "energy_delta_watts": -watts_saved,
                        "energy_gain_usd_per_min": energy_gain_usd,
                        "throughput_gain_usd_per_min": 0.0,
                        "sla_risk_usd_per_min": round(sla_risk, 2),
                        "status": "PROPOSED",
                        "rationale": (
                            f"PRB load at {cell['prb_load_pct']}% (<34% threshold); "
                            f"deep sleep saves {watts_saved:.0f}W (${energy_gain_usd:.2f}/min)."
                        ),
                    }
                )
            else:
                watts_saved = round(cell["energy_watts"] * 0.24, 1)
                energy_gain_usd = round((watts_saved / 1000.0) * 0.55, 2)
                sla_risk = round(max_slice_penalty * 0.45, 2)
                candidates.append(
                    {
                        "id": f"ACT-ENERGY-{cell['id']}",
                        "agent_id": self.agent_id,
                        "agent_name": self.agent_name,
                        "action_type": "POWER_REDUCTION",
                        "target_cell_id": cell["id"],
                        "secondary_cell_id": None,
                        "delta_value": -3.5,
                        "energy_delta_watts": -watts_saved,
                        "energy_gain_usd_per_min": energy_gain_usd,
                        "throughput_gain_usd_per_min": 0.0,
                        "sla_risk_usd_per_min": sla_risk,
                        "status": "PROPOSED",
                        "rationale": (
                            f"PRB load at {cell['prb_load_pct']}% (<45% threshold); "
                            f"-3.5 dBm TX trim saves {watts_saved:.0f}W."
                        ),
                    }
                )

            if len(candidates) >= max_actions:
                break

        return candidates


class CoverageOptimizerRApp:
    """Proposes POWER_BOOST on high-load or low-SINR cells (>=75% PRB or <13 dB SINR)."""

    agent_id = "RAPP-COVERAGE"
    agent_name = "CoverageOptimizer-rApp"

    def propose_actions(
        self,
        cells: Dict[str, Dict[str, Any]],
        slices_by_id: Dict[str, Dict[str, Any]],
        max_actions: int = 2,
    ) -> List[Dict[str, Any]]:
        candidates: List[Dict[str, Any]] = []
        sorted_cells = sorted(
            cells.values(), key=lambda c: (-c["prb_load_pct"], c["sinr_db"], c["id"])
        )

        for cell in sorted_cells:
            if cell["sleep_state"]:
                continue
            if cell["prb_load_pct"] < 75.0 and cell["sinr_db"] >= 13.0:
                continue

            watts_cost = round(cell["baseline_power_watts"] * 0.14, 1)
            energy_gain_usd = round(-(watts_cost / 1000.0) * 0.55, 2)
            # Value of relieving congestion on cell's primary slice
            slice_val = max(
                (slices_by_id[s]["sla_penalty_usd_per_min"] * 0.35 for s in cell["slices"] if s in slices_by_id),
                default=90.0,
            )

            candidates.append(
                {
                    "id": f"ACT-COV-{cell['id']}",
                    "agent_id": self.agent_id,
                    "agent_name": self.agent_name,
                    "action_type": "POWER_BOOST",
                    "target_cell_id": cell["id"],
                    "secondary_cell_id": None,
                    "delta_value": 3.0,
                    "energy_delta_watts": watts_cost,
                    "energy_gain_usd_per_min": energy_gain_usd,
                    "throughput_gain_usd_per_min": round(slice_val, 2),
                    "sla_risk_usd_per_min": 40.0,
                    "status": "PROPOSED",
                    "rationale": (
                        f"Cell congestion ({cell['prb_load_pct']}% PRB, {cell['sinr_db']} dB SINR); "
                        f"+3.0 dBm TX boost adds +{watts_cost:.0f}W for coverage gain."
                    ),
                }
            )
            if len(candidates) >= max_actions:
                break

        return candidates


class LoadBalancerRApp:
    """Proposes HANDOVER_OFFLOAD from overloaded cells to lighter Xn neighbors."""

    agent_id = "RAPP-LOADBAL"
    agent_name = "LoadBalancer-rApp"

    def propose_actions(
        self,
        cells: Dict[str, Dict[str, Any]],
        slices_by_id: Dict[str, Dict[str, Any]],
        max_actions: int = 2,
    ) -> List[Dict[str, Any]]:
        candidates: List[Dict[str, Any]] = []
        sorted_cells = sorted(cells.values(), key=lambda c: (-c["prb_load_pct"], c["id"]))

        for cell in sorted_cells:
            if cell["sleep_state"] or cell["prb_load_pct"] < 72.0:
                continue

            best_nb = None
            best_delta = 25.0
            for nb_id in cell.get("neighbors", []):
                nb = cells.get(nb_id)
                if not nb or nb["sleep_state"]:
                    continue
                delta = cell["prb_load_pct"] - nb["prb_load_pct"]
                if delta > best_delta:
                    best_delta = delta
                    best_nb = nb

            if not best_nb:
                continue

            slice_val = max(
                (slices_by_id[s]["sla_penalty_usd_per_min"] * 0.42 for s in cell["slices"] if s in slices_by_id),
                default=110.0,
            )

            candidates.append(
                {
                    "id": f"ACT-LB-{cell['id']}",
                    "agent_id": self.agent_id,
                    "agent_name": self.agent_name,
                    "action_type": "HANDOVER_OFFLOAD",
                    "target_cell_id": cell["id"],
                    "secondary_cell_id": best_nb["id"],
                    "delta_value": 3.0,
                    "energy_delta_watts": 0.0,
                    "energy_gain_usd_per_min": 0.0,
                    "throughput_gain_usd_per_min": round(slice_val, 2),
                    "sla_risk_usd_per_min": 15.0,
                    "status": "PROPOSED",
                    "rationale": (
                        f"PRB imbalance {cell['prb_load_pct']}% vs neighbor {best_nb['id']} "
                        f"({best_nb['prb_load_pct']}%); CIO +3 dB offloads traffic."
                    ),
                }
            )
            if len(candidates) >= max_actions:
                break

        return candidates


def collect_all_proposals(
    cells: Dict[str, Dict[str, Any]],
    slices_by_id: Dict[str, Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Gather proposed ConfigActions from all 3 competing rApp agents."""
    energy_app = EnergySaverRApp()
    cov_app = CoverageOptimizerRApp()
    lb_app = LoadBalancerRApp()

    proposals: List[Dict[str, Any]] = []
    proposals.extend(energy_app.propose_actions(cells, slices_by_id))
    proposals.extend(cov_app.propose_actions(cells, slices_by_id))
    proposals.extend(lb_app.propose_actions(cells, slices_by_id))
    return proposals
