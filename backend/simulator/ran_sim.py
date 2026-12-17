"""O-RAN 10-Cell 5G Cluster Simulator.

Simulates 10 realistic 5G NR cell sectors across Downtown, Stadium, Hospital,
and Residential GeoZones, supporting scenario switching and both uncoordinated
(Ping-Pong) and coordinated (Ontology) action execution physics.
"""

from __future__ import annotations

import copy
import math
import random
from dataclasses import dataclass
from typing import Any, Dict, List


SCENARIOS: Dict[str, Dict[str, Any]] = {
    "normal_ops": {
        "id": "normal_ops",
        "name": "Normal Urban Ops",
        "description": "Balanced daytime load; Residential cells eligible for safe green sleep.",
    },
    "stadium_spike": {
        "id": "stadium_spike",
        "name": "Stadium Event Surge",
        "description": "55k fan traffic spike at Apex Arena colliding with Hospital URLLC & Energy Saver.",
    },
    "night_energy_save": {
        "id": "night_energy_save",
        "name": "Night Energy Save",
        "description": "Off-peak deep sleep optimization while preserving 24/7 Hospital URLLC coverage.",
    },
    "hospital_emergency": {
        "id": "hospital_emergency",
        "name": "Hospital Emergency",
        "description": "High-priority ambulance & EMR URLLC surge requiring zero adjacent interference.",
    },
}


ZONES: List[Dict[str, Any]] = [
    {"id": "ZONE-STADIUM", "name": "Apex Stadium Zone", "zone_type": "Stadium", "priority_tier": 2},
    {"id": "ZONE-HOSPITAL", "name": "Metro Hospital Zone", "zone_type": "Hospital", "priority_tier": 1},
    {"id": "ZONE-DOWNTOWN", "name": "FinCore Downtown Zone", "zone_type": "Downtown", "priority_tier": 2},
    {"id": "ZONE-RESIDENTIAL", "name": "Oakwood Residential", "zone_type": "Residential", "priority_tier": 3},
]

CUSTOMERS: List[Dict[str, Any]] = [
    {"id": "CUST-METRO-HOSP", "name": "Metro General Hospital", "tier": "Platinum"},
    {"id": "CUST-APEX-ARENA", "name": "Apex Arena & Broadcast", "tier": "Gold"},
    {"id": "CUST-FINCORE", "name": "FinCore Financial Group", "tier": "Gold"},
    {"id": "CUST-CITY-HOME", "name": "CityNet Consumer", "tier": "Standard"},
]

SLICES: List[Dict[str, Any]] = [
    {
        "id": "SLICE-URLLC-HOSP",
        "name": "URLLC-Hospital-EMR",
        "slice_type": "URLLC",
        "customer_id": "CUST-METRO-HOSP",
        "target_latency_ms": 5.0,
        "min_throughput_mbps": 120.0,
        "sla_penalty_usd_per_min": 1200.0,
        "critical": True,
    },
    {
        "id": "SLICE-EMBB-STADIUM",
        "name": "eMBB-Stadium-VIP",
        "slice_type": "eMBB-VIP",
        "customer_id": "CUST-APEX-ARENA",
        "target_latency_ms": 15.0,
        "min_throughput_mbps": 350.0,
        "sla_penalty_usd_per_min": 550.0,
        "critical": True,
    },
    {
        "id": "SLICE-EMBB-DOWNTOWN",
        "name": "eMBB-Downtown-Corp",
        "slice_type": "eMBB",
        "customer_id": "CUST-FINCORE",
        "target_latency_ms": 20.0,
        "min_throughput_mbps": 200.0,
        "sla_penalty_usd_per_min": 380.0,
        "critical": False,
    },
    {
        "id": "SLICE-EMBB-RESIDENTIAL",
        "name": "eMBB-Residential",
        "slice_type": "eMBB",
        "customer_id": "CUST-CITY-HOME",
        "target_latency_ms": 35.0,
        "min_throughput_mbps": 80.0,
        "sla_penalty_usd_per_min": 60.0,
        "critical": False,
    },
]

INTENTS: List[Dict[str, Any]] = [
    {
        "id": "INTENT-HOSPITAL-URLLC",
        "name": "Intent: Hospital Zero-Drop URLLC",
        "slice_id": "SLICE-URLLC-HOSP",
        "zone_id": "ZONE-HOSPITAL",
        "target_metric": "latency_ms",
        "threshold_value": 5.0,
        "priority_weight": 1.0,
        "description": "Guarantee <=5ms latency and >=99.999% availability for Metro General Hospital ER.",
    },
    {
        "id": "INTENT-STADIUM-VIP",
        "name": "Intent: Stadium VIP Broadcast",
        "slice_id": "SLICE-EMBB-STADIUM",
        "zone_id": "ZONE-STADIUM",
        "target_metric": "throughput_mbps",
        "threshold_value": 350.0,
        "priority_weight": 0.85,
        "description": "Sustain >=350 Mbps and prevent congestion drops during live events.",
    },
    {
        "id": "INTENT-DOWNTOWN-CORP",
        "name": "Intent: FinCore Trading SLA",
        "slice_id": "SLICE-EMBB-DOWNTOWN",
        "zone_id": "ZONE-DOWNTOWN",
        "target_metric": "latency_ms",
        "threshold_value": 20.0,
        "priority_weight": 0.72,
        "description": "Protect enterprise fiber-backup & FinTech low-latency links.",
    },
    {
        "id": "INTENT-GREEN-ENERGY",
        "name": "Intent: Cluster Net-Zero Power",
        "slice_id": None,
        "zone_id": "ZONE-RESIDENTIAL",
        "target_metric": "energy_watts",
        "threshold_value": 15.0,
        "priority_weight": 0.45,
        "description": "Minimize RAN energy consumption where slice SLA risk is zero.",
    },
]


BASE_CELLS: List[Dict[str, Any]] = [
    # Stadium Zone (top-left cluster)
    {
        "id": "CELL-01",
        "name": "STADIUM-NORTH-SEC1",
        "zone_id": "ZONE-STADIUM",
        "zone": "Stadium",
        "x": 22,
        "y": 24,
        "pci": 101,
        "frequency_band": "3.5 GHz (n78)",
        "neighbors": ["CELL-02", "CELL-03", "CELL-05", "CELL-06"],
        "slices": ["SLICE-EMBB-STADIUM"],
        "baseline_power_watts": 1350.0,
    },
    {
        "id": "CELL-02",
        "name": "STADIUM-SOUTH-SEC2",
        "zone_id": "ZONE-STADIUM",
        "zone": "Stadium",
        "x": 28,
        "y": 42,
        "pci": 102,
        "frequency_band": "3.5 GHz (n78)",
        "neighbors": ["CELL-01", "CELL-03", "CELL-04", "CELL-05"],
        "slices": ["SLICE-EMBB-STADIUM"],
        "baseline_power_watts": 1350.0,
    },
    {
        "id": "CELL-03",
        "name": "STADIUM-CONCOURSE-SEC3",
        "zone_id": "ZONE-STADIUM",
        "zone": "Stadium",
        "x": 14,
        "y": 38,
        "pci": 103,
        "frequency_band": "3.7 GHz (n77)",
        "neighbors": ["CELL-01", "CELL-02", "CELL-09"],
        "slices": ["SLICE-EMBB-STADIUM"],
        "baseline_power_watts": 1250.0,
    },
    # Hospital Zone (center-left / bridge)
    {
        "id": "CELL-04",
        "name": "HOSPITAL-ER-SEC1",
        "zone_id": "ZONE-HOSPITAL",
        "zone": "Hospital",
        "x": 45,
        "y": 54,
        "pci": 201,
        "frequency_band": "3.5 GHz (n78)",
        "neighbors": ["CELL-02", "CELL-05", "CELL-07", "CELL-09"],
        "slices": ["SLICE-URLLC-HOSP"],
        "baseline_power_watts": 1200.0,
    },
    {
        "id": "CELL-05",
        "name": "HOSPITAL-WEST-SEC2",
        "zone_id": "ZONE-HOSPITAL",
        "zone": "Hospital",
        "x": 44,
        "y": 32,
        "pci": 202,
        "frequency_band": "3.5 GHz (n78)",
        "neighbors": ["CELL-01", "CELL-02", "CELL-04", "CELL-06", "CELL-08"],
        "slices": ["SLICE-URLLC-HOSP", "SLICE-EMBB-DOWNTOWN"],
        "baseline_power_watts": 1220.0,
    },
    # Downtown Zone (right)
    {
        "id": "CELL-06",
        "name": "DOWNTOWN-FINCORE-SEC1",
        "zone_id": "ZONE-DOWNTOWN",
        "zone": "Downtown",
        "x": 70,
        "y": 24,
        "pci": 301,
        "frequency_band": "3.5 GHz (n78)",
        "neighbors": ["CELL-01", "CELL-05", "CELL-07", "CELL-08"],
        "slices": ["SLICE-EMBB-DOWNTOWN"],
        "baseline_power_watts": 1400.0,
    },
    {
        "id": "CELL-07",
        "name": "DOWNTOWN-PLAZA-SEC2",
        "zone_id": "ZONE-DOWNTOWN",
        "zone": "Downtown",
        "x": 78,
        "y": 46,
        "pci": 302,
        "frequency_band": "3.7 GHz (n77)",
        "neighbors": ["CELL-04", "CELL-06", "CELL-08", "CELL-10"],
        "slices": ["SLICE-EMBB-DOWNTOWN"],
        "baseline_power_watts": 1320.0,
    },
    {
        "id": "CELL-08",
        "name": "DOWNTOWN-TRANSIT-SEC3",
        "zone_id": "ZONE-DOWNTOWN",
        "zone": "Downtown",
        "x": 62,
        "y": 42,
        "pci": 303,
        "frequency_band": "2.6 GHz (n41)",
        "neighbors": ["CELL-05", "CELL-06", "CELL-07"],
        "slices": ["SLICE-EMBB-DOWNTOWN"],
        "baseline_power_watts": 1280.0,
    },
    # Residential Zone (bottom)
    {
        "id": "CELL-09",
        "name": "RESIDENTIAL-OAK-SEC1",
        "zone_id": "ZONE-RESIDENTIAL",
        "zone": "Residential",
        "x": 32,
        "y": 76,
        "pci": 401,
        "frequency_band": "2.6 GHz (n41)",
        "neighbors": ["CELL-03", "CELL-04", "CELL-10"],
        "slices": ["SLICE-EMBB-RESIDENTIAL"],
        "baseline_power_watts": 1100.0,
    },
    {
        "id": "CELL-10",
        "name": "RESIDENTIAL-PARK-SEC2",
        "zone_id": "ZONE-RESIDENTIAL",
        "zone": "Residential",
        "x": 66,
        "y": 78,
        "pci": 402,
        "frequency_band": "2.6 GHz (n41)",
        "neighbors": ["CELL-07", "CELL-09"],
        "slices": ["SLICE-EMBB-RESIDENTIAL"],
        "baseline_power_watts": 1100.0,
    },
]


# Scenario baseline targets: (prb_load_pct, active_users, tx_power_dbm, tilt_deg, sinr_db, latency_ms)
SCENARIO_PROFILES: Dict[str, Dict[str, Dict[str, float]]] = {
    "normal_ops": {
        "CELL-01": {"prb": 48.0, "users": 140, "tx": 43.0, "tilt": 6.0, "sinr": 18.5, "lat": 11.0},
        "CELL-02": {"prb": 44.0, "users": 125, "tx": 43.0, "tilt": 6.0, "sinr": 19.0, "lat": 10.5},
        "CELL-03": {"prb": 38.0, "users": 95, "tx": 42.0, "tilt": 6.5, "sinr": 19.2, "lat": 11.2},
        "CELL-04": {"prb": 36.0, "users": 68, "tx": 43.0, "tilt": 5.0, "sinr": 21.0, "lat": 3.4},
        "CELL-05": {"prb": 42.0, "users": 110, "tx": 43.0, "tilt": 5.5, "sinr": 19.8, "lat": 4.1},
        "CELL-06": {"prb": 58.0, "users": 210, "tx": 44.0, "tilt": 6.0, "sinr": 17.5, "lat": 12.8},
        "CELL-07": {"prb": 52.0, "users": 185, "tx": 43.0, "tilt": 6.0, "sinr": 18.0, "lat": 13.5},
        "CELL-08": {"prb": 55.0, "users": 195, "tx": 43.0, "tilt": 6.0, "sinr": 17.8, "lat": 13.0},
        "CELL-09": {"prb": 29.0, "users": 60, "tx": 41.0, "tilt": 7.0, "sinr": 20.5, "lat": 18.0},
        "CELL-10": {"prb": 22.0, "users": 42, "tx": 41.0, "tilt": 7.0, "sinr": 21.2, "lat": 17.5},
    },
    "stadium_spike": {
        "CELL-01": {"prb": 92.0, "users": 680, "tx": 44.0, "tilt": 6.0, "sinr": 11.2, "lat": 24.0},
        "CELL-02": {"prb": 89.0, "users": 620, "tx": 44.0, "tilt": 6.0, "sinr": 11.8, "lat": 22.5},
        "CELL-03": {"prb": 78.0, "users": 460, "tx": 43.0, "tilt": 6.5, "sinr": 13.5, "lat": 18.0},
        "CELL-04": {"prb": 31.0, "users": 58, "tx": 43.0, "tilt": 5.0, "sinr": 14.2, "lat": 4.2},
        "CELL-05": {"prb": 37.0, "users": 84, "tx": 42.0, "tilt": 5.5, "sinr": 15.0, "lat": 4.6},
        "CELL-06": {"prb": 64.0, "users": 240, "tx": 43.5, "tilt": 6.0, "sinr": 16.5, "lat": 14.0},
        "CELL-07": {"prb": 51.0, "users": 170, "tx": 43.0, "tilt": 6.0, "sinr": 17.8, "lat": 13.5},
        "CELL-08": {"prb": 69.0, "users": 275, "tx": 43.0, "tilt": 6.0, "sinr": 15.4, "lat": 15.2},
        "CELL-09": {"prb": 24.0, "users": 45, "tx": 41.0, "tilt": 7.0, "sinr": 20.0, "lat": 18.5},
        "CELL-10": {"prb": 16.0, "users": 28, "tx": 41.0, "tilt": 7.0, "sinr": 21.8, "lat": 17.0},
    },
    "night_energy_save": {
        "CELL-01": {"prb": 14.0, "users": 22, "tx": 42.0, "tilt": 6.0, "sinr": 22.0, "lat": 9.5},
        "CELL-02": {"prb": 12.0, "users": 18, "tx": 42.0, "tilt": 6.0, "sinr": 22.4, "lat": 9.2},
        "CELL-03": {"prb": 11.0, "users": 15, "tx": 41.0, "tilt": 6.5, "sinr": 22.5, "lat": 9.8},
        "CELL-04": {"prb": 28.0, "users": 52, "tx": 43.0, "tilt": 5.0, "sinr": 20.5, "lat": 3.5},
        "CELL-05": {"prb": 19.0, "users": 30, "tx": 42.0, "tilt": 5.5, "sinr": 21.2, "lat": 4.0},
        "CELL-06": {"prb": 34.0, "users": 75, "tx": 43.0, "tilt": 6.0, "sinr": 19.5, "lat": 11.0},
        "CELL-07": {"prb": 15.0, "users": 24, "tx": 41.0, "tilt": 6.0, "sinr": 21.8, "lat": 11.5},
        "CELL-08": {"prb": 17.0, "users": 28, "tx": 41.0, "tilt": 6.0, "sinr": 21.0, "lat": 11.2},
        "CELL-09": {"prb": 13.0, "users": 20, "tx": 40.0, "tilt": 7.0, "sinr": 22.0, "lat": 14.0},
        "CELL-10": {"prb": 9.0, "users": 12, "tx": 40.0, "tilt": 7.0, "sinr": 23.0, "lat": 13.5},
    },
    "hospital_emergency": {
        "CELL-01": {"prb": 54.0, "users": 160, "tx": 43.0, "tilt": 6.0, "sinr": 17.2, "lat": 12.0},
        "CELL-02": {"prb": 76.0, "users": 340, "tx": 44.0, "tilt": 6.0, "sinr": 13.8, "lat": 16.5},
        "CELL-03": {"prb": 39.0, "users": 105, "tx": 42.0, "tilt": 6.5, "sinr": 18.5, "lat": 11.8},
        "CELL-04": {"prb": 84.0, "users": 210, "tx": 44.5, "tilt": 4.5, "sinr": 12.4, "lat": 5.4},
        "CELL-05": {"prb": 41.0, "users": 98, "tx": 43.0, "tilt": 5.5, "sinr": 14.5, "lat": 4.8},
        "CELL-06": {"prb": 62.0, "users": 230, "tx": 43.0, "tilt": 6.0, "sinr": 16.2, "lat": 14.2},
        "CELL-07": {"prb": 77.0, "users": 310, "tx": 43.5, "tilt": 6.0, "sinr": 14.0, "lat": 17.0},
        "CELL-08": {"prb": 81.0, "users": 350, "tx": 43.5, "tilt": 6.0, "sinr": 13.4, "lat": 17.8},
        "CELL-09": {"prb": 26.0, "users": 48, "tx": 41.0, "tilt": 7.0, "sinr": 19.5, "lat": 16.0},
        "CELL-10": {"prb": 18.0, "users": 31, "tx": 41.0, "tilt": 7.0, "sinr": 21.0, "lat": 15.5},
    },
}


class RANSimulator:
    """Stateful 10-cell 5G cluster simulator with Ping-Pong vs. Ontology execution physics."""

    def __init__(self, initial_scenario: str = "stadium_spike", seed: int = 42) -> None:
        self._rng = random.Random(seed)
        self.scenario_id: str = initial_scenario if initial_scenario in SCENARIOS else "stadium_spike"
        self.tick: int = 0
        self.cells: Dict[str, Dict[str, Any]] = {}
        self.last_action_history: Dict[str, str] = {}
        self.reset_scenario(self.scenario_id)

    def reset_scenario(self, scenario_id: str) -> None:
        """Reset all 10 cell sectors to the baseline profile of the requested scenario."""
        if scenario_id not in SCENARIOS:
            raise ValueError(f"Unknown scenario '{scenario_id}'. Valid: {list(SCENARIOS.keys())}")
        self.scenario_id = scenario_id
        self.tick = 0
        self.last_action_history = {}
        profile = SCENARIO_PROFILES[scenario_id]
        self.cells = {}

        for base in BASE_CELLS:
            cell = copy.deepcopy(base)
            p = profile[cell["id"]]
            cell["prb_load_pct"] = p["prb"]
            cell["active_users"] = int(p["users"])
            cell["tx_power_dbm"] = p["tx"]
            cell["tilt_deg"] = p["tilt"]
            cell["sinr_db"] = p["sinr"]
            cell["latency_ms"] = p["lat"]
            cell["sleep_state"] = False
            cell["throughput_mbps"] = self._compute_throughput(cell)
            cell["energy_watts"] = self._compute_energy_watts(cell)
            cell["status"] = self._derive_cell_status(cell)
            self.cells[cell["id"]] = cell

    def _compute_throughput(self, cell: Dict[str, Any]) -> float:
        if cell["sleep_state"]:
            return 0.0
        sinr_factor = max(0.25, min(1.35, cell["sinr_db"] / 16.0))
        load_efficiency = max(0.45, 1.0 - max(0.0, cell["prb_load_pct"] - 78.0) * 0.015)
        raw = 420.0 * sinr_factor * load_efficiency
        return round(max(45.0, raw), 1)

    def _compute_energy_watts(self, cell: Dict[str, Any]) -> float:
        base_w = cell["baseline_power_watts"]
        if cell["sleep_state"]:
            return round(base_w * 0.14, 1)  # deep sleep standby ~14%
        power_scale = 1.0 + (cell["tx_power_dbm"] - 43.0) * 0.08
        load_scale = 0.55 + 0.45 * (cell["prb_load_pct"] / 100.0)
        return round(max(220.0, base_w * power_scale * load_scale), 1)

    def _derive_cell_status(self, cell: Dict[str, Any], in_conflict: bool = False) -> str:
        if in_conflict:
            return "conflict"
        if cell["sleep_state"]:
            return "sleeping"
        if cell["prb_load_pct"] >= 80.0:
            return "congested"
        if "SLICE-URLLC-HOSP" in cell["slices"]:
            return "protected"
        return "nominal"

    def step_telemetry_drift(self) -> None:
        """Advance one simulation tick with realistic RF/traffic micro-variations."""
        self.tick += 1
        profile = SCENARIO_PROFILES[self.scenario_id]
        for cid, cell in self.cells.items():
            target = profile[cid]
            if cell["sleep_state"]:
                # Gently keep sleeping cell ready to wake if traffic surges
                cell["prb_load_pct"] = round(max(0.0, target["prb"] * 0.3), 1)
                cell["energy_watts"] = self._compute_energy_watts(cell)
                cell["throughput_mbps"] = 0.0
                continue

            # Mean-revert gently toward scenario target + small stochastic jitter
            jitter_prb = self._rng.uniform(-1.8, 1.8)
            cell["prb_load_pct"] = round(
                max(5.0, min(98.0, cell["prb_load_pct"] * 0.72 + target["prb"] * 0.28 + jitter_prb)),
                1,
            )
            cell["active_users"] = max(
                5, int(target["users"] * (cell["prb_load_pct"] / max(1.0, target["prb"])))
            )
            cell["tx_power_dbm"] = round(
                max(36.0, min(47.0, cell["tx_power_dbm"] * 0.75 + target["tx"] * 0.25)),
                1,
            )
            cell["tilt_deg"] = round(
                max(2.0, min(12.0, cell["tilt_deg"] * 0.75 + target["tilt"] * 0.25)),
                1,
            )
            jitter_sinr = self._rng.uniform(-0.35, 0.35)
            cell["sinr_db"] = round(
                max(4.0, min(26.0, cell["sinr_db"] * 0.7 + target["sinr"] * 0.3 + jitter_sinr)),
                1,
            )
            cell["latency_ms"] = round(
                max(
                    2.5,
                    target["lat"]
                    + max(0.0, cell["prb_load_pct"] - 75.0) * 0.28
                    + max(0.0, 14.0 - cell["sinr_db"]) * 0.45,
                ),
                1,
            )
            cell["throughput_mbps"] = self._compute_throughput(cell)
            cell["energy_watts"] = self._compute_energy_watts(cell)
            cell["status"] = self._derive_cell_status(cell)

    def apply_actions(
        self,
        actions: List[Dict[str, Any]],
        coordinator_enabled: bool,
        conflicted_cell_ids: List[str],
    ) -> int:
        """Apply approved (or uncoordinated) ConfigActions to cells; returns ping-pong event count."""
        ping_pong_events = 0
        conflicted_set = set(conflicted_cell_ids)

        for action in actions:
            decision = action.get("decision", "PROPOSED")
            if coordinator_enabled and decision not in {"APPROVED", "MODIFIED"}:
                continue

            cid = action["target_cell_id"]
            if cid not in self.cells:
                continue
            cell = self.cells[cid]
            atype = action["action_type"]

            # Detect Ping-Pong oscillation if Coordinator is OFF
            prev = self.last_action_history.get(cid)
            if not coordinator_enabled and prev and prev != atype:
                ping_pong_events += 1
            self.last_action_history[cid] = atype

            if atype == "CELL_SLEEP":
                if not coordinator_enabled and "SLICE-URLLC-HOSP" in cell["slices"]:
                    # Uncoordinated sleep on Hospital ER causes immediate emergency wake-up bounce!
                    cell["sleep_state"] = (self.tick % 2 == 1)
                    cell["latency_ms"] = round(cell["latency_ms"] + 18.5, 1)
                    cell["sinr_db"] = round(max(5.5, cell["sinr_db"] - 4.2), 1)
                    ping_pong_events += 1
                else:
                    cell["sleep_state"] = True
            elif atype == "POWER_REDUCTION":
                cell["sleep_state"] = False
                cell["tx_power_dbm"] = round(max(36.0, cell["tx_power_dbm"] - 3.5), 1)
                if not coordinator_enabled and cid in conflicted_set:
                    cell["sinr_db"] = round(max(6.0, cell["sinr_db"] - 2.5), 1)
            elif atype == "POWER_BOOST":
                cell["sleep_state"] = False
                cell["tx_power_dbm"] = round(min(47.0, cell["tx_power_dbm"] + 3.0), 1)
                if not coordinator_enabled and cid in conflicted_set:
                    # Co-channel interference hurts neighbor SINR!
                    for nb_id in cell["neighbors"]:
                        nb = self.cells[nb_id]
                        nb["sinr_db"] = round(max(5.0, nb["sinr_db"] - 3.1), 1)
                        nb["latency_ms"] = round(nb["latency_ms"] + 3.8, 1)
            elif atype == "TILT_UP":
                cell["sleep_state"] = False
                cell["tilt_deg"] = round(max(2.0, cell["tilt_deg"] - 2.0), 1)
            elif atype == "TILT_DOWN":
                cell["sleep_state"] = False
                cell["tilt_deg"] = round(min(12.0, cell["tilt_deg"] + 2.0), 1)
            elif atype == "HANDOVER_OFFLOAD":
                dst_id = action.get("secondary_cell_id")
                if dst_id and dst_id in self.cells:
                    dst = self.cells[dst_id]
                    if not dst["sleep_state"]:
                        shift = min(9.0, max(3.0, (cell["prb_load_pct"] - dst["prb_load_pct"]) * 0.2))
                        cell["prb_load_pct"] = round(max(10.0, cell["prb_load_pct"] - shift), 1)
                        dst["prb_load_pct"] = round(min(92.0, dst["prb_load_pct"] + shift * 0.75), 1)
                    elif not coordinator_enabled:
                        # Offloading into a sleeping cell triggers RLF & handover ping-pong!
                        cell["latency_ms"] = round(cell["latency_ms"] + 9.0, 1)
                        ping_pong_events += 1

            cell["throughput_mbps"] = self._compute_throughput(cell)
            cell["energy_watts"] = self._compute_energy_watts(cell)

        # Update final visual cell status
        for cid, cell in self.cells.items():
            in_conflict = (not coordinator_enabled) and (cid in conflicted_set)
            cell["status"] = self._derive_cell_status(cell, in_conflict=in_conflict)

        return ping_pong_events

    def get_cells_list(self) -> List[Dict[str, Any]]:
        return [copy.deepcopy(self.cells[cid]) for cid in sorted(self.cells.keys())]

    def get_cluster_power_stats(self) -> Dict[str, float]:
        baseline = sum(c["baseline_power_watts"] for c in self.cells.values())
        current = sum(c["energy_watts"] for c in self.cells.values())
        saved_pct = max(0.0, ((baseline - current) / baseline) * 100.0) if baseline > 0 else 0.0
        return {
            "baseline_power_watts": round(baseline, 1),
            "cluster_power_watts": round(current, 1),
            "energy_saved_pct": round(saved_pct, 1),
        }
