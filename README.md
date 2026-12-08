# TH — YouTube | Estúdio 3D & Vídeo Híbrido Narrado

Pipeline completo e reutilizável para **engenharia reversa cinematográfica** e **produção de vídeos animados 3D/híbridos narrados em PT-BR** (`9:16` Shorts/Reels ou `16:9` YouTube) dentro do Google Antigravity.

![Folha de Contato QA — Brilhante: A Fundação de Mineiros (GO)](docs/mineiros_final_qa_sheet.jpg)

## Primeiro Vídeo Produzido: *Brilhante — A Fundação de Mineiros (GO)* (`9:16`)

- **Estilo de Referência:** Engenharia reversa de *Brilhante* (2021) — *cel-shading* de livro ilustrado, contornos em nanquim roxo-carvão, aquarela pastel, ícones flutuantes desenhados a giz e iluminação poética.
- **Conteúdo:** História verificada (IBGE) da fundação de **Mineiros, Goiás** — chegada das famílias **Carrijo de Rezende** em `1873`, descoberta de diamantes no **Rio Verde**, **Córrego Moita Redonda / Vila do Cedro**, **Igreja Matriz do Divino Espírito Santo**, marcos de `24/05/1905` e `31/10/1938`, **Morro da Pedra Aparada** e os cupinzeiros bioluminescentes do **Parque Nacional das Emas**.
- **Formato:** `1080×1920` (`9:16`), `24 fps`, `03:05`, narração automática em PT-BR (**Gemini TTS**) + trilha acústica original (`80 BPM`) com *sidechain ducking* e legendas sincronizadas.
- **Download do Vídeo MP4:** Disponível na aba **[Releases](../../releases)** deste repositório (`mineiros_fundacao_9x16_web.mp4` 1080p otimizado e `mineiros_fundacao_9x16.mp4` Master CRF 18).

---

## Estrutura do Repositório

- [`GEMINI.md`](GEMINI.md) — Instruções permanentes para manter este workspace sempre pronto para novos vídeos nesse molde.
- [`SKILLS_PIPELINE_MAP.md`](SKILLS_PIPELINE_MAP.md) — Roteamento das **18 skills** instaladas em `.agent/skills/` (`threejs-*`, `watch`, `rea-video`, `shot-director`, `still-to-film`, `webapp-testing`).
- [`PRODUCTION_BREAKDOWN.md`](PRODUCTION_BREAKDOWN.md) — Guia mestre de engenharia reversa, roteiro PT-BR e *shot list* técnica de 6 camadas.
- [`project/mineiros_9x16/`](project/mineiros_9x16/) — Template completo em **Three.js `r186`** + gerador de narração/trilha (`scripts/generate_narration.py`) + auditor visual e renderizador retomável (`scripts/audit_and_render.py`) + servidor de preview (`scripts/preview_server.mjs`).
- [`scripts/setup_env.sh`](scripts/setup_env.sh) — Setup reproduzível do ambiente (`.venv`, Playwright, FFmpeg, `rea-video`, `yt-dlp`, Three.js).

## Como Gerar um Novo Vídeo nesse Molde

1. Execute `bash scripts/setup_env.sh` (caso seja uma nova VM) e garanta `GEMINI_API_KEY` configurada como **Environment variable (`raw_secret`)**.
2. Peça ao agente no chat: *"Crie um novo vídeo no molde de `project/mineiros_9x16` sobre [SEU TEMA] no formato [9:16 ou 16:9]"*.
3. O agente seguirá automaticamente o fluxo de [`GEMINI.md`](GEMINI.md): Roteiro + *Shot List* → Narração PT-BR + Trilha → Cenas 3D Three.js → Auditoria Visual Playwright → Render MP4 + Release no GitHub.
