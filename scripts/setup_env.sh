#!/usr/bin/env bash
# Setup reproduzível do ambiente de produção de vídeos 3D/híbridos (TH---YOUTUBE)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "=== 1. Criando/atualizando .venv Python ==="
if [ ! -d ".venv" ]; then
  python3 -m venv .venv
fi
.venv/bin/python -m pip install --upgrade pip

echo "=== 2. Instalando dependências Python (rea-video, OCR, ASR, Playwright, yt-dlp, FFmpeg user-space, PyTorch CPU) ==="
.venv/bin/python -m pip install "rea-video[ocr] @ git+https://github.com/JuneYaooo/rea-video"
if .venv/bin/python -m pip show opencv-python >/dev/null 2>&1; then
  .venv/bin/python -m pip uninstall -y opencv-python
  .venv/bin/python -m pip install --force-reinstall --no-deps "opencv-python-headless>=4.8,<5"
fi

PW_VER="$(python3 -c "import importlib.metadata; print(importlib.metadata.version('playwright'))" 2>/dev/null || echo "")"
if [ -n "$PW_VER" ]; then
  .venv/bin/python -m pip install "playwright==${PW_VER}"
else
  .venv/bin/python -m pip install playwright
  .venv/bin/playwright install chromium
fi

.venv/bin/python -m pip install scipy yt-dlp yt-dlp-ejs static-ffmpeg sherpa-onnx
.venv/bin/python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/bin/python -m pip install transformers

echo "=== 3. Provisionando ffmpeg/ffprobe dentro de .venv/bin ==="
.venv/bin/python - <<'EOF'
import pathlib
from static_ffmpeg.run import get_or_fetch_platform_executables_else_raise

ffmpeg_path, ffprobe_path = get_or_fetch_platform_executables_else_raise()
venv_bin = pathlib.Path(".venv/bin").resolve()
for name, src in [("ffmpeg", ffmpeg_path), ("ffprobe", ffprobe_path)]:
    dst = venv_bin / name
    if dst.exists() or dst.is_symlink():
        dst.unlink()
    dst.symlink_to(src)
EOF

echo "=== 4. Instalando Three.js nos projetos ==="
if [ -f "project/mineiros_9x16/package.json" ]; then
  (cd project/mineiros_9x16 && npm install --no-audit --no-fund)
fi

echo "=== Pronto! Ative com: source .venv/bin/activate ==="
