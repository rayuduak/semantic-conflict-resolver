"""Verification tests for the Autonomous RAN Semantic Conflict Resolver backend."""

from __future__ import annotations

from pathlib import Path
import pytest
from fastapi.testclient import TestClient

from backend.main import app, orchestrator


def test_schema_ttl_contains_core_classes_and_conflicts_with() -> None:
    ttl_path = Path(__file__).resolve().parents[1] / "ontology" / "schema.ttl"
    assert ttl_path.exists(), "schema.ttl must exist"
    content = ttl_path.read_text(encoding="utf-8")
    for token in [
        "ran:CellSite",
        "ran:GeoZone",
        "ran:NetworkSlice",
        "ran:EnterpriseCustomer",
        "tmf921:Intent",
        "ran:rAppAgent",
        "ran:ConfigAction",
        "ran:CONFLICTS_WITH",
    ]:
        assert token in content, f"Missing ontology term {token} in schema.ttl"


def test_stadium_spike_triggers_all_three_conflict_rules() -> None:
    orchestrator.coordinator_enabled = True
    snapshot = orchestrator.switch_scenario("stadium_spike")

    assert len(snapshot["cells"]) == 10
    zones = {c["zone"] for c in snapshot["cells"]}
    assert zones == {"Stadium", "Hospital", "Downtown", "Residential"}

    conflicts = snapshot["conflicts"]
    assert len(conflicts) >= 3, f"Expected >=3 conflicts in stadium_spike, got {len(conflicts)}"

    rule_ids = {c["rule_id"] for c in conflicts}
    assert "R1_TX_SLEEP_VS_COVERAGE_SLA" in rule_ids
    assert "R2_INTER_CELL_PCI_INTERFERENCE" in rule_ids
    assert "R3_MLB_HANDOVER_PINGPONG" in rule_ids

    # Knowledge graph must contain pulsing CONFLICTS_WITH edges
    kg_edges = snapshot["knowledge_graph"]["edges"]
    conflict_edges = [e for e in kg_edges if e["is_conflict"]]
    assert len(conflict_edges) == len(conflicts)

    # Coordinator ON must reject CELL-04 Hospital sleep and approve safe CELL-10 sleep
    actions_by_id = {a["id"]: a for a in snapshot["proposed_actions"]}
    assert actions_by_id["ACT-ENERGY-CELL-04"]["decision"] == "REJECTED"
    assert actions_by_id["ACT-ENERGY-CELL-10"]["decision"] == "APPROVED"

    assert snapshot["kpis"]["conflicts_prevented"] > 0
    assert snapshot["kpis"]["sla_breaches_avoided_usd"] > 0.0
    assert snapshot["kpis"]["energy_saved_pct"] > 0.0


def test_coordinator_off_triggers_ping_pong_penalties() -> None:
    orchestrator.switch_scenario("stadium_spike")
    snapshot = orchestrator.toggle_coordinator(enabled=False)

    assert snapshot["coordinator_enabled"] is False
    assert snapshot["mode"] == "PING_PONG"
    assert all(
        a["decision"] == "EXECUTED_UNCOORDINATED"
        for a in snapshot["proposed_actions"]
    )
    assert snapshot["kpis"]["ping_pong_events"] > 0
    assert snapshot["kpis"]["sla_penalties_incurred_usd"] > 0.0


def test_two_hop_subgraph_export() -> None:
    orchestrator.switch_scenario("stadium_spike")
    sub = orchestrator.graph_engine.export_2hop_subgraph(
        focus_node_id="CELL-04", hops=2
    )
    node_ids = {n["id"] for n in sub["nodes"]}
    assert "CELL-04" in node_ids
    assert "SLICE-URLLC-HOSP" in node_ids
    assert "INTENT-HOSPITAL-URLLC" in node_ids
    assert sub["stats"]["hops"] == 2


def test_fastapi_endpoints_cors_and_websocket() -> None:
    with TestClient(app) as client:
        res = client.get("/health", headers={"Origin": "http://localhost:5173"})
        assert res.status_code == 200
        assert res.headers.get("access-control-allow-origin") == "*"

        res_sc = client.post("/api/scenario", json={"scenario": "stadium_spike"})
        assert res_sc.status_code == 200
        data = res_sc.json()
        assert data["scenario"]["id"] == "stadium_spike"
        assert len(data["conflicts"]) >= 3

        res_tog = client.post("/api/coordinator/toggle", json={"enabled": False})
        assert res_tog.status_code == 200
        assert res_tog.json()["coordinator_enabled"] is False

        res_tog_on = client.post("/api/coordinator/toggle", json={"enabled": True})
        assert res_tog_on.status_code == 200
        assert res_tog_on.json()["coordinator_enabled"] is True

        res_ttl = client.get("/api/ontology/ttl")
        assert res_ttl.status_code == 200
        assert "ran:CONFLICTS_WITH" in res_ttl.text

        res_schema = client.get("/api/ontology/schema")
        assert res_schema.status_code == 200
        assert "ran:CONFLICTS_WITH" in res_schema.text

        res_sub = client.get("/api/graph/subgraph/CELL-04")
        assert res_sub.status_code == 200
        assert any(n["id"] == "CELL-04" for n in res_sub.json()["nodes"])

        res_norm = client.post("/api/scenario/normal")
        assert res_norm.status_code == 200
        assert res_norm.json()["scenario"]["id"] == "normal_ops"

        # Restore stadium_spike before checking websocket stream
        client.post("/api/scenario/stadium_spike")

        with client.websocket_connect("/ws/telemetry") as ws:
            msg = ws.receive_json()
            assert msg["scenario"]["id"] == "stadium_spike"
            assert "cells" in msg and len(msg["cells"]) == 10
            assert "knowledge_graph" in msg
            assert "kpis" in msg
