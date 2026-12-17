"""FastAPI + WebSocket SMO Telemetry & Semantic Conflict Resolution Server."""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Set

from fastapi import FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel

from backend.agents.coordinator import CoordinatorAgent
from backend.agents.rapps import RAPP_DEFINITIONS, collect_all_proposals
from backend.ontology.graph_engine import ConflictInference, GraphEngine
from backend.simulator.ran_sim import (
    CUSTOMERS,
    INTENTS,
    SCENARIOS,
    SLICES,
    ZONES,
    RANSimulator,
)

TELEMETRY_INTERVAL_SEC = 2.0
SCHEMA_TTL_PATH = Path(__file__).resolve().parent / "ontology" / "schema.ttl"


class ScenarioSwitchRequest(BaseModel):
    scenario: Optional[str] = None
    scenario_id: Optional[str] = None


class CoordinatorToggleRequest(BaseModel):
    enabled: Optional[bool] = None


class SMOOrchestrator:
    """Coordinates Simulator, Ontology GraphEngine, rApps, and CoordinatorAgent."""

    def __init__(self) -> None:
        self.simulator = RANSimulator(initial_scenario="stadium_spike")
        self.graph_engine = GraphEngine()
        self.coordinator = CoordinatorAgent()
        self.coordinator_enabled: bool = True
        self.slices_by_id: Dict[str, Dict[str, Any]] = {s["id"]: s for s in SLICES}
        self.latest_proposals: List[Dict[str, Any]] = []
        self.latest_conflicts: List[ConflictInference] = []
        self._init_graph()
        self.evaluate_cycle(advance_tick=False)

    def _init_graph(self) -> None:
        self.graph_engine.load_base_ontology(
            zones=ZONES,
            customers=CUSTOMERS,
            slices=SLICES,
            intents=INTENTS,
            cells=self.simulator.get_cells_list(),
            rapps=RAPP_DEFINITIONS,
        )

    def evaluate_cycle(self, advance_tick: bool = True) -> Dict[str, Any]:
        """Run one full telemetry -> rApp proposal -> conflict inference -> resolution cycle."""
        if advance_tick:
            self.simulator.step_telemetry_drift()

        for cell in self.simulator.cells.values():
            self.graph_engine.update_cell_telemetry(cell)

        self.graph_engine.clear_proposed_actions()

        proposals = collect_all_proposals(self.simulator.cells, self.slices_by_id)
        for p in proposals:
            self.graph_engine.register_proposed_action(p)

        conflicts = self.graph_engine.run_conflict_inference()

        resolution = self.coordinator.resolve(
            tick=self.simulator.tick,
            proposals=proposals,
            conflicts=conflicts,
            coordinator_enabled=self.coordinator_enabled,
            tick_duration_sec=TELEMETRY_INTERVAL_SEC,
        )

        # Reflect final decision status onto ConfigAction nodes in Knowledge Graph
        for action in resolution["resolved_actions"]:
            self.graph_engine.upsert_node(
                action["id"],
                "ConfigAction",
                f"{action['action_type']} ({action['target_cell_id']})",
                status=action["decision"],
                decision=action["decision"],
                net_utility_usd_per_min=action["utility_breakdown"][
                    "net_utility_usd_per_min"
                ],
            )

        conflicted_cells = [
            cid for c in conflicts for cid in c.affected_cells
        ]
        self.simulator.apply_actions(
            actions=resolution["resolved_actions"],
            coordinator_enabled=self.coordinator_enabled,
            conflicted_cell_ids=conflicted_cells,
        )

        # Sync post-action cell telemetry back to graph
        for cell in self.simulator.cells.values():
            self.graph_engine.update_cell_telemetry(cell)

        self.latest_proposals = resolution["resolved_actions"]
        self.latest_conflicts = conflicts
        return self.get_snapshot()

    def switch_scenario(self, scenario_id: str) -> Dict[str, Any]:
        if scenario_id == "normal":
            scenario_id = "normal_ops"
        if scenario_id not in SCENARIOS:
            raise ValueError(f"Unknown scenario '{scenario_id}'")
        self.simulator.reset_scenario(scenario_id)
        self.coordinator.reset_metrics()
        self._init_graph()
        return self.evaluate_cycle(advance_tick=False)

    def toggle_coordinator(self, enabled: Optional[bool] = None) -> Dict[str, Any]:
        if enabled is None:
            self.coordinator_enabled = not self.coordinator_enabled
        else:
            self.coordinator_enabled = bool(enabled)
        return self.evaluate_cycle(advance_tick=False)

    def reset(self) -> Dict[str, Any]:
        return self.switch_scenario(self.simulator.scenario_id)

    def get_snapshot(self) -> Dict[str, Any]:
        power = self.simulator.get_cluster_power_stats()
        return {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "tick": self.simulator.tick,
            "scenario": SCENARIOS[self.simulator.scenario_id],
            "available_scenarios": list(SCENARIOS.values()),
            "coordinator_enabled": self.coordinator_enabled,
            "mode": "ONTOLOGY" if self.coordinator_enabled else "PING_PONG",
            "cells": self.simulator.get_cells_list(),
            "knowledge_graph": self.graph_engine.export_2hop_subgraph(),
            "conflicts": [c.to_dict() for c in self.latest_conflicts],
            "proposed_actions": self.latest_proposals,
            "reasoning_trace": self.coordinator.reasoning_trace,
            "kpis": {
                "conflicts_prevented": self.coordinator.conflicts_prevented,
                "active_conflicts": len(self.latest_conflicts),
                "ping_pong_events": self.coordinator.ping_pong_events,
                "energy_saved_pct": power["energy_saved_pct"],
                "energy_saved_kwh": self.coordinator.energy_saved_kwh,
                "sla_breaches_avoided_usd": self.coordinator.sla_breaches_avoided_usd,
                "sla_penalties_incurred_usd": self.coordinator.sla_penalties_incurred_usd,
                "cluster_power_watts": power["cluster_power_watts"],
                "baseline_power_watts": power["baseline_power_watts"],
            },
        }


orchestrator = SMOOrchestrator()
state_lock = asyncio.Lock()
ws_clients: Set[WebSocket] = set()


async def broadcast_snapshot(snapshot: Dict[str, Any]) -> None:
    if not ws_clients:
        return
    dead: List[WebSocket] = []
    for ws in list(ws_clients):
        try:
            await ws.send_json(snapshot)
        except Exception:
            dead.append(ws)
    for ws in dead:
        ws_clients.discard(ws)


async def telemetry_loop() -> None:
    while True:
        await asyncio.sleep(TELEMETRY_INTERVAL_SEC)
        async with state_lock:
            snapshot = orchestrator.evaluate_cycle(advance_tick=True)
        await broadcast_snapshot(snapshot)


@asynccontextmanager
async def lifespan(_: FastAPI):
    task = asyncio.create_task(telemetry_loop())
    try:
        yield
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="Ericsson Autonomous RAN Semantic Conflict Resolver",
    version="1.0.0",
    description="TMF921 Intent & Topology Knowledge Graph conflict resolution engine for O-RAN rApps.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "scenario": orchestrator.simulator.scenario_id,
        "coordinator_enabled": orchestrator.coordinator_enabled,
        "tick": orchestrator.simulator.tick,
    }


@app.get("/api/state")
async def get_state() -> Dict[str, Any]:
    async with state_lock:
        return orchestrator.get_snapshot()


@app.get("/api/scenarios")
async def list_scenarios() -> Dict[str, Any]:
    return {
        "active": orchestrator.simulator.scenario_id,
        "scenarios": list(SCENARIOS.values()),
    }


@app.post("/api/scenario")
async def switch_scenario_body(req: ScenarioSwitchRequest) -> Dict[str, Any]:
    target = req.scenario_id or req.scenario
    if not target:
        raise HTTPException(status_code=400, detail="Missing 'scenario' or 'scenario_id'")
    async with state_lock:
        try:
            snapshot = orchestrator.switch_scenario(target)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    await broadcast_snapshot(snapshot)
    return snapshot


@app.post("/api/scenario/{scenario_id}")
async def switch_scenario_path(scenario_id: str) -> Dict[str, Any]:
    async with state_lock:
        try:
            snapshot = orchestrator.switch_scenario(scenario_id)
        except ValueError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
    await broadcast_snapshot(snapshot)
    return snapshot


@app.post("/api/coordinator/toggle")
async def toggle_coordinator(
    req: Optional[CoordinatorToggleRequest] = None,
) -> Dict[str, Any]:
    enabled = req.enabled if req is not None else None
    async with state_lock:
        snapshot = orchestrator.toggle_coordinator(enabled=enabled)
    await broadcast_snapshot(snapshot)
    return snapshot


@app.post("/api/reset")
async def reset_simulation() -> Dict[str, Any]:
    async with state_lock:
        snapshot = orchestrator.reset()
    await broadcast_snapshot(snapshot)
    return snapshot


@app.get("/api/graph/subgraph")
async def get_subgraph(
    focus_node_id: Optional[str] = Query(default=None),
    hops: int = Query(default=2, ge=1, le=4),
) -> Dict[str, Any]:
    async with state_lock:
        return orchestrator.graph_engine.export_2hop_subgraph(
            focus_node_id=focus_node_id, hops=hops
        )


@app.get("/api/graph/subgraph/{cell_id}")
async def get_subgraph_by_cell(
    cell_id: str,
    hops: int = Query(default=2, ge=1, le=4),
) -> Dict[str, Any]:
    async with state_lock:
        if not orchestrator.graph_engine.graph.has_node(cell_id):
            raise HTTPException(status_code=404, detail=f"Node '{cell_id}' not found")
        return orchestrator.graph_engine.export_2hop_subgraph(
            focus_node_id=cell_id, hops=hops
        )


@app.get("/api/ontology/schema", response_class=PlainTextResponse)
@app.get("/api/ontology/ttl", response_class=PlainTextResponse)
async def get_ontology_ttl() -> str:
    if not SCHEMA_TTL_PATH.exists():
        raise HTTPException(status_code=404, detail="schema.ttl not found")
    return SCHEMA_TTL_PATH.read_text(encoding="utf-8")


@app.websocket("/ws/telemetry")
async def ws_telemetry(websocket: WebSocket) -> None:
    await websocket.accept()
    ws_clients.add(websocket)
    try:
        async with state_lock:
            initial = orchestrator.get_snapshot()
        await websocket.send_json(initial)
        while True:
            # Keep socket alive and allow optional client ping/commands
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_clients.discard(websocket)
    except Exception:
        ws_clients.discard(websocket)
