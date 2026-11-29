# SMART METRO AI — Orchestration Config

## Roles
- **Claude** — Manager, Architect, Reviewer. Plans, reviews, integrates, tests.
- **Codex** — Implementation Agent. Writes code per task briefs.

## Codex Invocation
```bash
codex exec --approve-for-me -m o4-mini -C ~/Desktop/hackthon_1-codex "<task brief>"
```
- Model: `o4-mini` (fast, efficient, cheap)
- Worktree: `~/Desktop/hackthon_1-codex` (branch: `codex/workspace`)
- After review: merge into `main` from `~/Desktop/hackthon_1`

## Project Structure
```
hackthon_1/
├── backend/              # Python: FastAPI + CV
│   ├── app/
│   │   ├── main.py       # FastAPI entry
│   │   ├── api/          # REST + WebSocket routes
│   │   ├── cv/           # Computer vision module
│   │   ├── tracking/     # Multi-object tracking
│   │   ├── counting/     # Line crossing & occupancy
│   │   ├── door/         # Door approach detection
│   │   ├── prediction/   # Alighting prediction
│   │   ├── models/       # Pydantic schemas
│   │   └── config.py     # Settings
│   ├── tests/
│   ├── requirements.txt
│   └── pyproject.toml
├── frontend/             # React + TypeScript + Vite
│   ├── src/
│   │   ├── components/   # Shared UI
│   │   ├── pages/        # Routes
│   │   ├── hooks/        # WebSocket, data
│   │   ├── types/        # Shared TS types
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
├── shared/               # Data contracts (JSON schemas)
├── scripts/              # Dev helpers
├── docs/                 # Architecture docs
├── CLAUDE.md
└── README.md
```

## Rules
1. Working code > plans. Build and test.
2. Codex gets small, concrete tasks with file lists and acceptance criteria.
3. Review every diff before merging.
4. Never fake AI results or claim metro integration.
5. Label predictions EXPERIMENTAL.
6. Use lightweight YOLO model (yolov8n or yolo11n).
7. Privacy: no face recognition, no PII, anonymous track IDs only.
8. If blocked, continue with simulation path.

## Milestones
0. Repo audit & architecture → COMPLETED
1. Working camera AI (detect + track)
2. Entry/exit counting
3. Door movement detection
4. Backend & WebSocket
5. Station monitor display
6. Experimental alighting prediction
7. Integration & demo
