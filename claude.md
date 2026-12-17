# Project: Autonomous RAN Semantic Conflict Resolver (Ericsson POC)

## Role & Context
You are building a near-working, executive-ready interactive demo for Ericsson architects.
The project demonstrates real-time semantic conflict resolution between competing O-RAN rApp agents using a TM Forum TMF921 Intent & Topology Knowledge Graph.

## Tech Stack Constraints
- Backend: Python 3.11+, FastAPI, Uvicorn, NetworkX (zero external DB dependencies required to run).
- Frontend: React 18, Vite, Tailwind CSS, React Flow (`reactflow`), Lucide Icons.
- Aesthetic: Clean dark-mode Telecom NOC / SMO Command Center (Navy Blue `#0B192C`, Slate `#1E293B`, Ericsson Blue `#0082F0`, Amber `#F59E0B`, Conflict Red `#EF4444`, Optimal Green `#10B981`).

## Core Deliverables
1. `backend/ontology/schema.ttl`: Formal W3C Turtle RDF/OWL definition of CellSite, GeoZone, NetworkSlice, EnterpriseCustomer, TMF921 Intent, rAppAgent, ConfigAction, and CONFLICTS_WITH.
2. `backend/ontology/graph_engine.py`: In-memory directed multi-graph supporting node/edge updates, 3 deterministic conflict inference rules, and 2-hop subgraph JSON export.
3. `backend/agents/rapps.py` & `coordinator.py`: 3 competing rApps + 1 CoordinatorAgent computing exact utility trade-offs (energy saved vs. SLA penalty risk).
4. `backend/main.py`: FastAPI + WebSocket `/ws/telemetry` streaming every 2 seconds, plus POST endpoints to switch scenarios and toggle Coordinator ON/OFF.
5. `frontend/src/App.jsx`: Single-screen 4-panel dashboard:
   - Top Bar: Scenario buttons + prominent `Conflict Resolution: OFF (Ping-Pong) / ON (Ontology)` toggle.
   - Left Panel: Interactive 10-cell 5G cluster map.
   - Center Panel: Live Knowledge Graph highlighting inferred `CONFLICTS_WITH` edges in pulsing red.
   - Right Panel: Coordinator Agent reasoning trace + 3 KPI cards (Conflicts Prevented, Energy Saved %, SLA Breaches Avoided $).
