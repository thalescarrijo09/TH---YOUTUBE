#!/usr/bin/env python3
"""Phase 4 Visual QA Audit & Phase 5 Resumable Per-Scene 9:16 Video Renderer
using Playwright (webapp-testing) + FFmpeg.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import math
import subprocess
import sys
import time
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
AUDIT_DIR = ROOT / "audit"
CHUNKS_DIR = ROOT / "render_chunks"
OUT_VIDEO = ROOT.parent.parent / "out" / "mineiros_fundacao_9x16.mp4"


def launch_browser(p, width: int, height: int, scale: int = 1):
    browser = p.chromium.launch(
        headless=True,
        args=[
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-webgl",
            "--enable-unsafe-swiftshader",
            "--ignore-gpu-blocklist",
            "--no-sandbox",
        ],
    )
    context = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=scale,
    )
    page = context.new_page()
    return browser, context, page


def run_audit(url: str) -> None:
    AUDIT_DIR.mkdir(parents=True, exist_ok=True)
    timeline = json.loads((ROOT / "timeline.json").read_text(encoding="utf-8"))
    console_errors: list[str] = []
    page_errors: list[str] = []

    with sync_playwright() as p:
        browser, context, page = launch_browser(p, 540, 960, scale=2)
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))

        page.goto(url, wait_until="networkidle")
        page.wait_for_function("() => window.__READY === true || Boolean(window.__INIT_ERROR)", timeout=20000)
        init_err = page.evaluate("() => window.__INIT_ERROR || null")
        if init_err:
            raise RuntimeError(f"Scene init error: {init_err}")

        thumbs = []
        for sc in timeline["scenes"]:
            sample_t = sc["start"] + sc["duration"] * (0.45 if sc["id"] != "S06" else 0.38)
            page.evaluate("(t) => window.__renderAt(t)", sample_t)
            out_png = AUDIT_DIR / f"{sc['id']}.png"
            page.screenshot(path=str(out_png), type="png")
            thumbs.append((sc["id"], sc["title"], sample_t, out_png))
            print(f"  Captured {sc['id']} @ {sample_t:6.2f}s -> {out_png.name}")

        browser.close()

    cols, rows = 4, 3
    tw, th = 360, 640
    sheet = Image.new("RGB", (cols * tw, rows * th), (15, 13, 24))
    draw = ImageDraw.Draw(sheet)
    for idx, (sid, title, sample_t, png_path) in enumerate(thumbs[: cols * rows]):
        im = Image.open(png_path).convert("RGB").resize((tw, th), Image.LANCZOS)
        r, c = divmod(idx, cols)
        x0, y0 = c * tw, r * th
        sheet.paste(im, (x0, y0))
        draw.rectangle([x0, y0, x0 + tw, y0 + 28], fill=(14, 12, 26))
        draw.text((x0 + 8, y0 + 7), f"{sid} ({sample_t:.1f}s) {title[:28]}", fill=(255, 224, 130))

    sheet_path = AUDIT_DIR / "contact_sheet_12scenes.jpg"
    sheet.save(sheet_path, quality=92)
    print(f"\nAudit complete: {sheet_path} | Console errors: {len(console_errors)} | Page errors: {len(page_errors)}")
    if console_errors or page_errors:
        sys.exit(1)


def render_scene_chunk(
    sc: dict,
    url: str,
    capture_fps: int,
    out_fps: int,
    cap_w: int,
    cap_h: int,
    out_w: int,
    out_h: int,
) -> Path:
    sid = sc["id"]
    chunk_path = CHUNKS_DIR / f"{sid}.mp4"
    tmp_path = CHUNKS_DIR / f"{sid}.tmp.mp4"
    if chunk_path.exists() and chunk_path.stat().st_size > 10_000:
        print(f"  [{sid}] already rendered ({chunk_path.stat().st_size/1024:.0f} KB), skipping", flush=True)
        return chunk_path

    start_s = float(sc["start"])
    dur_s = float(sc["duration"])
    n_frames = max(1, int(round(dur_s * capture_fps)))
    ff_cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-framerate", str(capture_fps),
        "-i", "-",
        "-vf", f"scale={out_w}:{out_h}:flags=lanczos,fps={out_fps}",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-t", f"{dur_s:.3f}",
        str(tmp_path),
    ]
    ff = subprocess.Popen(ff_cmd, stdin=subprocess.PIPE)
    t0 = time.time()
    try:
        with sync_playwright() as p:
            browser, context, page = launch_browser(p, cap_w, cap_h, scale=1)
            page.goto(url, wait_until="networkidle")
            page.wait_for_function("() => window.__READY === true || Boolean(window.__INIT_ERROR)", timeout=25000)
            for i in range(n_frames):
                ts = start_s + (i + 0.5) / float(capture_fps)
                page.evaluate("(t) => window.__renderAt(t)", ts)
                jpg_bytes = page.screenshot(type="jpeg", quality=92)
                ff.stdin.write(jpg_bytes)
            browser.close()
    finally:
        if ff.stdin:
            ff.stdin.close()
        ret = ff.wait()
        if ret != 0:
            raise RuntimeError(f"{sid} ffmpeg exited with {ret}")

    tmp_path.rename(chunk_path)
    dt = time.time() - t0
    print(f"  [{sid}] DONE {n_frames} frames ({dur_s:.2f}s) in {dt:.1f}s ({n_frames/dt:.2f} fps) -> {chunk_path.name}", flush=True)
    return chunk_path


def run_render_batch(
    url: str,
    scene_ids: list[str] | None,
    cap_w: int,
    cap_h: int,
    out_w: int,
    out_h: int,
    capture_fps: int,
    out_fps: int,
    workers: int,
) -> None:
    CHUNKS_DIR.mkdir(parents=True, exist_ok=True)
    timeline = json.loads((ROOT / "timeline.json").read_text(encoding="utf-8"))
    targets = [sc for sc in timeline["scenes"] if not scene_ids or sc["id"] in scene_ids]
    print(f"Rendering {len(targets)} scenes ({[s['id'] for s in targets]}) @ {cap_w}x{cap_h}->{out_w}x{out_h}, {capture_fps}->{out_fps}fps, {workers} workers...", flush=True)
    t0 = time.time()
    with concurrent.futures.ProcessPoolExecutor(max_workers=workers) as ex:
        futs = [
            ex.submit(render_scene_chunk, sc, url, capture_fps, out_fps, cap_w, cap_h, out_w, out_h)
            for sc in targets
        ]
        for f in futs:
            f.result()
    print(f"Batch complete in {time.time() - t0:.1f}s")


def run_mux() -> None:
    OUT_VIDEO.parent.mkdir(parents=True, exist_ok=True)
    timeline = json.loads((ROOT / "timeline.json").read_text(encoding="utf-8"))
    master_audio = ROOT / "audio" / "master_mix.wav"
    chunks = []
    for sc in timeline["scenes"]:
        p = CHUNKS_DIR / f"{sc['id']}.mp4"
        if not p.exists():
            raise FileNotFoundError(f"Missing scene chunk: {p}")
        chunks.append(p)

    concat_list = CHUNKS_DIR / "concat.txt"
    concat_list.write_text("\n".join(f"file '{p.resolve()}'" for p in chunks) + "\n", encoding="utf-8")

    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-f", "concat", "-safe", "0", "-i", str(concat_list),
            "-i", str(master_audio),
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "copy",
            "-c:a", "aac", "-b:a", "192k",
            "-movflags", "+faststart",
            "-shortest",
            str(OUT_VIDEO),
        ],
        check=True,
    )
    print(f"FINAL MUX DONE -> {OUT_VIDEO} ({OUT_VIDEO.stat().st_size / (1024*1024):.2f} MB)")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["audit", "render", "mux"], required=True)
    ap.add_argument("--url", default="http://127.0.0.1:4178/?capture=1&fast=1")
    ap.add_argument("--scenes", default="", help="Comma-separated scene IDs (e.g. S01,S02,S03)")
    ap.add_argument("--cap-width", type=int, default=450)
    ap.add_argument("--cap-height", type=int, default=800)
    ap.add_argument("--out-width", type=int, default=1080)
    ap.add_argument("--out-height", type=int, default=1920)
    ap.add_argument("--capture-fps", type=int, default=10)
    ap.add_argument("--out-fps", type=int, default=24)
    ap.add_argument("--workers", type=int, default=2)
    args = ap.parse_args()

    if args.mode == "audit":
        run_audit(args.url)
    elif args.mode == "render":
        sids = [s.strip() for s in args.scenes.split(",") if s.strip()] or None
        run_render_batch(
            args.url, sids, args.cap_width, args.cap_height,
            args.out_width, args.out_height, args.capture_fps, args.out_fps, args.workers,
        )
    else:
        run_mux()


if __name__ == "__main__":
    main()
