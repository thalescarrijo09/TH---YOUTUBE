# GEMINI.md — Estúdio Autônomo de Vídeos 3D / Híbridos Narrados (`TH---YOUTUBE`)

Este repositório está configurado como um **estúdio completo de engenharia reversa e produção de vídeos 3D/híbridos narrados** (formato `9:16` Shorts/Reels ou `16:9` YouTube) no estilo *storybook cel-shaded* em **Three.js + Gemini TTS + Playwright + FFmpeg**.

## 1. Mapa de Skills (18 Skills Instaladas em `.agent/skills/`)

Leia [`SKILLS_PIPELINE_MAP.md`](SKILLS_PIPELINE_MAP.md) antes de iniciar qualquer novo vídeo. Resumo de roteamento obrigatório:

- **Fase 2 — Engenharia Reversa & Roteiro (`.md`):** `watch` + `rea-video` + `shot-director`
- **Fase 3 — Prototipagem 3D, Narração & Direção:** `threejs-*` (13 sub-skills) + `shot-director` + `still-to-film` + `webapp-testing`
- **Fase 4 — Auditoria Visual Quadro a Quadro:** `watch` + `webapp-testing` (inspecionar `contact_sheet_12scenes.jpg` e corrigir exposição/bloom/enquadramento antes do render final)
- **Fase 5 — Render Final & QA:** `threejs-*` + `audit_and_render.py` (blocos retomáveis por cena `S01`..`S12` + mux FFmpeg + `volumedetect` + `flash_check.py`)

## 2. Ativação Rápida do Ambiente

Se o ambiente `.venv` ainda não existir nesta VM, execute uma única vez:

```bash
bash scripts/setup_env.sh
```

Antes de rodar comandos CLI (`rea-video`, `watch`, `yt-dlp`, `ffmpeg`, `playwright`), sempre inclua `.venv/bin` no `PATH`:

```bash
export PATH="$PWD/.venv/bin:$PATH"
```

## 3. Credencial Necessária (Modo Gemini / TTS / VLM)

- Variável de ambiente direta (**Environment variable / `raw_secret`**): `GEMINI_API_KEY`
  - **Importante:** Deve ser salva como **Environment variable (`raw_secret`)**, e **não** como Network secret `Bearer`, pois `watch`, `rea-video` e o gerador de narração enviam a chave no cabeçalho `x-goog-api-key`.
  - Modelo padrão de narração PT-BR: `gemini-2.5-flash-preview-tts` (voz `Enceladus`).
  - Modelo padrão de análise de vídeo no `watch`: `WATCH_GEMINI_MODEL=gemini-3.5-flash-lite` (ou `gemini-3.7-flash` quando disponível).

## 4. Molde Padrão para Criar um Novo Vídeo

Use [`project/mineiros_9x16/`](project/mineiros_9x16/) como **template oficial** para qualquer novo vídeo:

1. **Referência + Pesquisa:** Analise o vídeo de referência com `watch --engine gemini`, pesquise fatos reais do novo tema e crie `PRODUCTION_BREAKDOWN.md` (roteiro PT-BR + *shot list* de 6 camadas + paleta hex).
2. **Duplicar Template:** Copie `project/mineiros_9x16/` para `project/<novo_tema>/`, edite `SCENES` em `scripts/generate_narration.py` e rode-o para gerar a narração PT-BR (Gemini TTS), a trilha original (`80 BPM`) com *sidechain ducking* e o `timeline.json`.
3. **Adaptar Cenas 3D:** Atualize `main.js` e `index.html` preservando o pipeline *cel-shaded* (`MeshToonMaterial` 4 tons + contorno nanquim `#261f34` + *bokeh* circular `SOFT_PARTICLE_TEX` + `UnrealBloomPass` com `threshold >= 0.95` + *safe zones* `9:16`).
4. **Auditoria Visual (Fase 4):** Rode `audit_and_render.py --mode audit` via `with_server.py`, inspecione a folha de contato (`audit/contact_sheet_12scenes.jpg`) e corrija qualquer defeito visual antes do render.
5. **Render Retomável & Preview (Fase 5):** Renderize em lotes por cena (`--mode render --scenes S01,S02,...`), faça `--mode mux`, valide com `ffprobe` + `volumedetect` + `flash_check.py`, e disponibilize via `scripts/preview_server.mjs` (daemon) e/ou GitHub Release.
