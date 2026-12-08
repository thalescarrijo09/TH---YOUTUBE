# Skills Pipeline Map — 3D & Cinematic Video Reverse-Engineering / Hybrid Production

This routing map binds the installed Antigravity skills in [`.agent/skills/`](file:///home/antigravity/thalescarrijo09/TH---YOUTUBE/.agent/skills) to each stage of the 3D & cinematic video reverse-engineering and hybrid-production pipeline.

## Runtime Activation

Before executing CLI-backed skills (`watch`, `rea-video`, `still-to-film`, `webapp-testing`), activate the workspace virtual environment so `.venv/bin` (`python`, `rea-video`, `yt-dlp`, `ffmpeg`, `ffprobe`, `playwright`) is on `PATH`:

```bash
source .venv/bin/activate
```

---

## Pipeline Phase Routing

| Pipeline Phase | Active Skills | Invocation Trigger & Primary Role |
|---|---|---|
| **Phase 2 — Reverse Engineering & `.md` Breakdown** | `watch`, `rea-video`, `shot-director` | Inspect reference video frame-by-frame (`watch`), generate shot-level production forensics & `VIDEO.md` / `report.md` breakdown (`rea-video`), and translate observed camera work into formal shot grammar (`shot-director`). |
| **Phase 3 — 3D Prototyping & Scene Direction** | `threejs-*` (13 sub-skills), `shot-director`, `still-to-film` *(companion)*, `webapp-testing` | Direct camera blocking, lens, and timing (`shot-director`), architect 3D WebGL/WebGPU/R3F scenes, lighting, materials, and shaders (`threejs-*`), optionally stage 2.5D depth-parallax plates (`still-to-film`), and verify interactive renders headlessly (`webapp-testing`). |
| **Phase 4 — Critical Frame-by-Frame & Visual Audit** | `watch`, `webapp-testing` | Capture live DOM/WebGL frames and console errors (`webapp-testing`) and perform frame-by-frame visual & timing comparison audits on rendered outputs (`watch`). |
| **Phase 5 — 3D Base of Hybrid Production** | `threejs-*` (13 sub-skills), `still-to-film` *(companion)* | Build production-grade 3D hybrid base passes, asset pipelines, PBR lighting/post-processing, and performance budgets (`threejs-*`), with optional film finishing & QA scripts (`still-to-film`). |

---

## Installed Skill Inventory (`.agent/skills/`)

### 1. Three.js Suite (`CloudAI-X/threejs-skills` — 13 Unpacked Sub-Skills)
Active Stages: **Phase 3 (Prototyping)** & **Phase 5 (3D Hybrid Base)**

| Skill | Path | Trigger Scope |
|---|---|---|
| `threejs-fundamentals` | `.agent/skills/threejs-fundamentals/SKILL.md` | Scene, camera, renderer, coordinates, resize, render loop, disposal |
| `threejs-lighting` | `.agent/skills/threejs-lighting/SKILL.md` | Physical lights, shadows, HDR IBL, light probes |
| `threejs-materials` | `.agent/skills/threejs-materials/SKILL.md` | PBR/Standard/Physical/Toon/Node materials & blending |
| `threejs-geometry` | `.agent/skills/threejs-geometry/SKILL.md` | Procedural meshes, BufferGeometry, instancing, curves |
| `threejs-textures` | `.agent/skills/threejs-textures/SKILL.md` | Color spaces, UVs, KTX2/HDR textures, render targets |
| `threejs-shaders` | `.agent/skills/threejs-shaders/SKILL.md` | Custom GLSL shaders & WebGPU/TSL node materials |
| `threejs-postprocessing` | `.agent/skills/threejs-postprocessing/SKILL.md` | EffectComposer passes, bloom, DoF, AO, color grading |
| `threejs-animation` | `.agent/skills/threejs-animation/SKILL.md` | Keyframe tracks, skeletal animation, morph targets |
| `threejs-interaction` | `.agent/skills/threejs-interaction/SKILL.md` | Raycasting, OrbitControls/camera controls, gizmos |
| `threejs-loaders` | `.agent/skills/threejs-loaders/SKILL.md` | glTF/Draco/meshopt/KTX2/HDR/EXR asset loading |
| `threejs-asset-pipeline` | `.agent/skills/threejs-asset-pipeline/SKILL.md` | Asset compression, optimization, export pipelines |
| `threejs-performance` | `.agent/skills/threejs-performance/SKILL.md` | Draw-call reduction, LOD, GPU compute, profiling |
| `threejs-react-three-fiber` | `.agent/skills/threejs-react-three-fiber/SKILL.md` | React Three Fiber & drei component architecture |

### 2. Watch (`bradautomates/claude-video`)
Active Stages: **Phase 2 (Reverse Engineering)** & **Phase 4 (Critical Audit)**
- Path: `.agent/skills/watch/SKILL.md`
- Entrypoint: `.venv/bin/python .agent/skills/watch/scripts/watch.py "<video-or-url>" --question "<question>"`
- Preflight: `.venv/bin/python .agent/skills/watch/scripts/setup.py --json`

### 3. REA Video (`JuneYaooo/rea-video`)
Active Stages: **Phase 2 (Production Breakdown `.md` Guide Creation)**
- Path: `.agent/skills/rea-video/SKILL.md`
- Entrypoint: `.venv/bin/rea-video decompose <video> -o out/<name>` → `.venv/bin/rea-video summary out/<name>/breakdown.json` → `.venv/bin/rea-video review` / `apply-review`

### 4. Shot Director & Companion Still-to-Film (`AustinZ21/cinematic-skills` — 2 Unpacked Sub-Skills)
Active Stages: **Phase 2 (Analysis)** & **Phase 3 (Scene Direction)** *(+ optional Phase 5 finishing)*
- `shot-director`: `.agent/skills/shot-director/SKILL.md` — 6-layer shot specs, 22 camera moves, time/space grammar, review checklists.
- `still-to-film`: `.agent/skills/still-to-film/SKILL.md` — Companion 2.5D WebGL depth-parallax plates, masks, contact sheets, flash QA, and FFmpeg film finishing.

### 5. Webapp Testing (`anthropics/skills` — `skills/webapp-testing`)
Active Stages: **Phase 3 (Prototype Verification)** & **Phase 4 (Critical Audit)**
- Path: `.agent/skills/webapp-testing/SKILL.md`
- Entrypoint: `.venv/bin/python .agent/skills/webapp-testing/scripts/with_server.py --server "<cmd>" --port <port> -- .venv/bin/python <playwright_audit.py>`
