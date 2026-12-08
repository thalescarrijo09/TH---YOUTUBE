#!/usr/bin/env python3
"""Generate PT-BR narration via Gemini TTS, synthesize an 80 BPM acoustic-style
cinematic music bed + subtle SFX, build timeline.json, and mix master_mix.mp3.
"""
from __future__ import annotations

import base64
import json
import math
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "audio"
TTS_DIR = AUDIO_DIR / "tts"
TTS_DIR.mkdir(parents=True, exist_ok=True)

MODEL = os.environ.get("MINEIROS_TTS_MODEL", "gemini-2.5-flash-preview-tts")
VOICE = os.environ.get("MINEIROS_TTS_VOICE", "Enceladus")
SR = 24000

SCENES = [
    {
        "id": "S01",
        "title": "Amanhecer na Serra dos Caiapós",
        "badge": "",
        "lead_in": 1.6,
        "tail": 1.4,
        "text": "Antes das avenidas, das praças e das luzes acesas… havia apenas o silêncio dourado do Cerrado goiano.",
    },
    {
        "id": "S02",
        "title": "A Travessia de 1873",
        "badge": "1873",
        "lead_in": 0.7,
        "tail": 1.2,
        "text": "Em meados de 1873, no alto da Serra dos Caiapós, famílias inteiras partiram do Triângulo Mineiro rumo ao desconhecido.",
    },
    {
        "id": "S03",
        "title": "Os Pioneiros Carrijo de Rezende",
        "badge": "Triângulo Mineiro → Sudoeste Goiano",
        "lead_in": 0.7,
        "tail": 1.2,
        "text": "Entre os primeiros a cruzar o sertão estavam os Carrijo de Rezende, carregando coragem, fé e o sonho de encontrar ouro e pedras preciosas.",
    },
    {
        "id": "S04",
        "title": "Noite no Sertão",
        "badge": "",
        "lead_in": 0.8,
        "tail": 1.4,
        "text": "As noites eram frias e distantes de tudo. Em volta do fogo, cada família guardava a mesma pergunta: valeria a pena ficar nesta terra?",
    },
    {
        "id": "S05",
        "title": "O Brilho no Rio Verde",
        "badge": "Rio Verde · 6 km",
        "lead_in": 0.8,
        "tail": 1.8,  # Held dramatic silence before the flash!
        "text": "A resposta veio às margens do Rio Verde, a apenas seis quilômetros de onde hoje pulsa a cidade… quando uma pequena pedra captou a luz na água.",
    },
    {
        "id": "S06",
        "title": "Diamantes no Cerrado",
        "badge": "",
        "lead_in": 1.0,
        "tail": 1.4,
        "text": "Eram diamantes. Um brilho puro no coração do Cerrado… que mudou para sempre o destino daquele lugar.",
    },
    {
        "id": "S07",
        "title": "Nasce o Povoado de Mineiros",
        "badge": "Córrego Moita Redonda · Vila do Cedro",
        "lead_in": 0.8,
        "tail": 1.2,
        "text": "A notícia correu longe. Novas famílias chegaram perto do Córrego Moita Redonda e da Vila do Cedro — e chamaram aquele lugar simplesmente de Mineiros.",
    },
    {
        "id": "S08",
        "title": "A Fé e a Lei de 1905",
        "badge": "24 de Maio de 1905 · Lei nº 257",
        "lead_in": 0.8,
        "tail": 1.3,
        "text": "Ali, a fé ergueu a primeira capela, hoje a Igreja Matriz do Divino Espírito Santo. E em vinte e quatro de maio de 1905, o povoado ganhou força própria e se desmembrou de Jataí.",
    },
    {
        "id": "S09",
        "title": "Emancipação Definitiva",
        "badge": "31 de Outubro de 1938",
        "lead_in": 0.8,
        "tail": 1.5,
        "text": "Até que, em trinta e um de outubro de 1938, veio a emancipação definitiva que a cidade celebra até hoje: nascia oficialmente o município de Mineiros.",
    },
    {
        "id": "S10",
        "title": "Terra de Águas e Luz",
        "badge": "Pedra Aparada · +100 Cachoeiras",
        "lead_in": 0.8,
        "tail": 1.3,
        "text": "Os diamantes abriram o caminho, mas a verdadeira riqueza sempre esteve viva ao redor: na Pedra Aparada, nas mais de cem cachoeiras, na força do campo e no povo mineirense.",
    },
    {
        "id": "S11",
        "title": "Parque Nacional das Emas",
        "badge": "Parque Nacional das Emas",
        "lead_in": 0.9,
        "tail": 2.4,
        "text": "E quando a noite cai sobre o Parque Nacional das Emas, até a própria terra acende em milhares de pontos de luz — lembrando que algumas histórias nascem para brilhar.",
    },
    {
        "id": "S12",
        "title": "Epílogo",
        "badge": "Mineiros — Goiás · Desde 1873",
        "lead_in": 0.0,
        "tail": 7.0,
        "text": "",
    },
]


def call_gemini_tts(text: str, out_wav: Path, key: str) -> float:
    if out_wav.exists() and out_wav.stat().st_size > 4000:
        with wave.open(str(out_wav), "rb") as wf:
            return wf.getnframes() / float(wf.getframerate())

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
    prompt = (
        "Narre em português do Brasil (sotaque neutro brasileiro), com voz calma, "
        "calorosa, acolhedora e poética de curta-metragem de animação documental, "
        "ritmo pausado e emotivo, sem pressa:\n\n"
        f"{text}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICE}}
            },
        },
    }

    last_err = None
    for attempt in range(1, 5):
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json", "x-goog-api-key": key},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                part = data["candidates"][0]["content"]["parts"][0]["inlineData"]
                pcm = base64.b64decode(part["data"])
                with wave.open(str(out_wav), "wb") as wf:
                    wf.setnchannels(1)
                    wf.setsampwidth(2)
                    wf.setframerate(SR)
                    wf.writeframes(pcm)
                return len(pcm) / (2.0 * SR)
        except (urllib.error.HTTPError, urllib.error.URLError, KeyError, TimeoutError) as exc:
            last_err = exc
            wait_s = 2.5 * attempt
            print(f"  [retry {attempt}/4] {out_wav.name}: {exc} (sleeping {wait_s}s)")
            time.sleep(wait_s)
    raise RuntimeError(f"TTS failed for {out_wav.name}: {last_err}")


def read_wav_float(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        assert wf.getframerate() == SR
        raw = wf.readframes(wf.getnframes())
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def write_wav_stereo(path: Path, stereo: np.ndarray, sr: int = 44100) -> None:
    clipped = np.clip(stereo, -0.98, 0.98)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def synth_music_and_sfx(timeline: dict, out_path: Path, sr: int = 44100) -> None:
    """Synthesize a gentle 80 BPM acoustic-guitar/harp + warm string pad score
    echoing the indie-lo-fi melancholic-to-warm emotional arc of 'Brilhante',
    plus subtle scene-locked SFX (breeze, campfire, diamond chime, church bell, sparkles).
    """
    total_dur = timeline["total_duration"]
    n_samples = int(math.ceil((total_dur + 1.5) * sr))
    left = np.zeros(n_samples, dtype=np.float64)
    right = np.zeros(n_samples, dtype=np.float64)
    rng = np.random.default_rng(1873)

    # 80 BPM -> 0.75s/beat, 3.0s/bar (4/4)
    beat_s = 0.75
    bar_s = 3.0

    # Key of D major / B minor (warm, nostalgic, luminous):
    # Progressions change subtly by emotional act
    # Frequencies in Hz
    NOTE = {
        "D2": 73.42, "E2": 82.41, "F#2": 92.50, "G2": 98.00, "A2": 110.00, "B2": 123.47,
        "C#3": 138.59, "D3": 146.83, "E3": 164.81, "F#3": 185.00, "G3": 196.00, "A3": 220.00, "B3": 246.94,
        "C#4": 277.18, "D4": 293.66, "E4": 329.63, "F#4": 369.99, "G4": 392.00, "A4": 440.00, "B4": 493.88,
        "C#5": 554.37, "D5": 587.33, "E5": 659.25, "F#5": 739.99, "A5": 880.00,
    }

    chords_melancholic = [
        (["B2", "F#3", "B3", "D4", "F#4"], ["B3", "D4", "F#4", "A4", "F#4", "D4", "E4", "D4"]),  # Bm7
        (["G2", "D3", "G3", "B3", "D4"], ["G3", "B3", "D4", "F#4", "D4", "B3", "A3", "B3"]),     # Gmaj7
        (["D2", "A2", "D3", "F#3", "A3"], ["D3", "A3", "D4", "F#4", "E4", "D4", "A3", "F#4"]),   # Dadd9
        (["A2", "E3", "A3", "C#4", "E4"], ["A3", "C#4", "E4", "A4", "E4", "C#4", "B3", "A3"]),   # A
    ]
    chords_luminous = [
        (["D2", "A2", "D3", "F#3", "A3"], ["D4", "F#4", "A4", "D5", "A4", "F#4", "E4", "F#4"]),  # D
        (["A2", "E3", "A3", "C#4", "E4"], ["A3", "E4", "A4", "C#5", "A4", "E4", "F#4", "E4"]),   # A
        (["B2", "F#3", "B3", "D4", "F#4"], ["B3", "F#4", "B4", "D5", "A4", "F#4", "D4", "E4"]),  # Bm7
        (["G2", "D3", "G3", "B3", "D4"], ["G3", "D4", "G4", "B4", "A4", "G4", "F#4", "D4"]),     # Gmaj7
    ]

    scene_map = {s["id"]: s for s in timeline["scenes"]}
    s5 = scene_map["S05"]
    s6 = scene_map["S06"]
    s8 = scene_map["S08"]
    s11 = scene_map["S11"]
    s12 = scene_map["S12"]

    def add_pluck(start_t: float, freq: float, dur: float, amp: float, pan: float = 0.0) -> None:
        i0 = int(start_t * sr)
        length = int(dur * sr)
        if i0 >= n_samples or length <= 0:
            return
        i1 = min(n_samples, i0 + length)
        t = np.arange(i1 - i0, dtype=np.float64) / sr
        # Warm nylon-guitar harmonic envelope
        attack = np.minimum(1.0, t / 0.012)
        env = attack * np.exp(-t * (2.6 + freq / 600.0))
        sig = (
            1.00 * np.sin(2 * math.pi * freq * t)
            + 0.42 * np.sin(2 * math.pi * 2.0 * freq * t) * np.exp(-t * 3.0)
            + 0.16 * np.sin(2 * math.pi * 3.0 * freq * t) * np.exp(-t * 5.0)
            + 0.05 * np.sin(2 * math.pi * 4.0 * freq * t) * np.exp(-t * 7.0)
        ) * env * amp
        gl = math.cos((pan + 1.0) * math.pi / 4.0)
        gr = math.sin((pan + 1.0) * math.pi / 4.0)
        left[i0:i1] += sig * gl
        right[i0:i1] += sig * gr

    def add_pad(start_t: float, freqs: list[float], dur: float, amp: float) -> None:
        i0 = int(start_t * sr)
        length = int(dur * sr)
        if i0 >= n_samples or length <= 0:
            return
        i1 = min(n_samples, i0 + length)
        t = np.arange(i1 - i0, dtype=np.float64) / sr
        fade_in = np.minimum(1.0, t / 0.9)
        fade_out = np.minimum(1.0, (dur - t) / 1.1)
        env = np.maximum(0.0, np.minimum(fade_in, fade_out))
        pad_l = np.zeros_like(t)
        pad_r = np.zeros_like(t)
        for idx, f in enumerate(freqs):
            det = 0.0022 if idx % 2 == 0 else -0.0022
            w1 = np.sin(2 * math.pi * f * (1 + det) * t) + 0.15 * np.sin(2 * math.pi * 2 * f * t)
            w2 = np.sin(2 * math.pi * f * (1 - det) * t) + 0.15 * np.sin(2 * math.pi * 2 * f * t)
            pad_l += w1
            pad_r += w2
        norm = amp / max(1, len(freqs))
        left[i0:i1] += pad_l * env * norm
        right[i0:i1] += pad_r * env * norm

    def add_chime(start_t: float, freqs: list[float], dur: float, amp: float) -> None:
        for k, f in enumerate(freqs):
            t0 = start_t + k * 0.09
            i0 = int(t0 * sr)
            length = int(dur * sr)
            if i0 >= n_samples:
                continue
            i1 = min(n_samples, i0 + length)
            t = np.arange(i1 - i0, dtype=np.float64) / sr
            env = np.minimum(1.0, t / 0.015) * np.exp(-t * 1.45)
            sig = (np.sin(2 * math.pi * f * t) + 0.3 * np.sin(2 * math.pi * 2.01 * f * t) * np.exp(-t * 2.5)) * env * amp
            pan = -0.35 + 0.7 * (k / max(1, len(freqs) - 1))
            left[i0:i1] += sig * math.cos((pan + 1) * math.pi / 4)
            right[i0:i1] += sig * math.sin((pan + 1) * math.pi / 4)

    # Dramatic quiet window right before diamond flash (end of S05)
    quiet_start = s5["end"] - 1.9
    quiet_end = s6["start"] + 0.2

    n_bars = int(math.ceil((s12["end"] - 1.5) / bar_s))
    for bar_idx in range(n_bars):
        bar_t = bar_idx * bar_s
        if bar_t >= s12["end"] - 2.0:
            break
        use_luminous = bar_t >= s6["start"]
        bank = chords_luminous if use_luminous else chords_melancholic
        pad_notes, arp_notes = bank[bar_idx % len(bank)]

        # Intensity envelope across film
        if bar_t < quiet_start:
            intensity = 0.85
        elif quiet_start <= bar_t < quiet_end:
            intensity = 0.14  # Held dramatic quiet!
        elif bar_t < s11["end"]:
            intensity = 1.05
        else:
            intensity = 0.55

        # Warm string pad
        add_pad(bar_t, [NOTE[n] for n in pad_notes[:4]], bar_s + 0.8, amp=0.14 * intensity)

        # Gentle 8th-note acoustic fingerpicking arpeggio
        eighth = beat_s / 2.0
        for step, note_name in enumerate(arp_notes):
            nt = bar_t + step * eighth
            if quiet_start <= nt < quiet_end:
                continue
            if nt > s12["start"] + 1.5:
                continue
            pan = -0.25 if step % 2 == 0 else 0.25
            add_pluck(nt, NOTE[note_name], dur=1.6, amp=0.13 * intensity, pan=pan)
            # Soft warm bass root on beat 1 & beat 3
            if step in (0, 4):
                add_pluck(nt, NOTE[pad_notes[0]], dur=2.2, amp=0.15 * intensity, pan=0.0)

    # Final resolving D major chord ringing out through epilogue
    add_pad(s12["start"], [NOTE["D2"], NOTE["A2"], NOTE["D3"], NOTE["F#3"], NOTE["A3"]], dur=s12["duration"] - 0.5, amp=0.16)
    add_pluck(s12["start"] + 0.2, NOTE["D3"], 4.5, 0.16, -0.1)
    add_pluck(s12["start"] + 0.35, NOTE["A3"], 4.5, 0.14, 0.1)
    add_pluck(s12["start"] + 0.5, NOTE["F#4"], 5.0, 0.15, -0.15)
    add_pluck(s12["start"] + 0.7, NOTE["D5"], 5.5, 0.14, 0.15)

    # Scene-locked tactile SFX
    # 1. Diamond discovery crystalline shimmer at S06 start
    add_chime(s6["start"] + 0.05, [NOTE["D5"], NOTE["F#5"], NOTE["A5"], NOTE["D5"] * 2], dur=3.8, amp=0.14)
    # 2. Distant warm church bell at S08 (Matriz do Divino Espírito Santo)
    add_chime(s8["start"] + 0.9, [NOTE["D4"], NOTE["A4"]], dur=4.5, amp=0.08)
    # 3. Bioluminescent Emas gentle stardust chimes in S11
    for j, f in enumerate([NOTE["A4"], NOTE["D5"], NOTE["E5"], NOTE["F#5"], NOTE["A5"]]):
        add_chime(s11["start"] + 2.5 + j * 1.8, [f], dur=2.6, amp=0.055)

    # Subtle gentle Cerrado breeze bed (very low pink-ish filtered noise)
    noise = rng.normal(0.0, 1.0, n_samples)
    # Simple moving-average lowpass for soft breeze
    kernel = np.ones(120) / 120.0
    breeze = np.convolve(noise, kernel, mode="same") * 0.025
    left += breeze
    right += np.roll(breeze, 37)

    # Master fade in/out
    t_all = np.arange(n_samples, dtype=np.float64) / sr
    fade_in = np.minimum(1.0, t_all / 1.5)
    fade_out = np.clip((total_dur - t_all) / 2.8, 0.0, 1.0)
    env = fade_in * fade_out
    stereo = np.stack([left * env, right * env], axis=1)
    # Normalize music peak gently to -6 dB before ducking
    peak = np.max(np.abs(stereo)) + 1e-9
    stereo = stereo * (0.48 / peak)
    write_wav_stereo(out_path, stereo, sr=sr)


def main() -> None:
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        sys.exit("ERROR: GEMINI_API_KEY not set")

    print(f"Generating PT-BR narration ({MODEL}, voice={VOICE})...")
    timeline_scenes = []
    cursor = 0.0

    for sc in SCENES:
        sid = sc["id"]
        text = sc["text"].strip()
        if text:
            wav_path = TTS_DIR / f"{sid}.wav"
            speech_dur = call_gemini_tts(text, wav_path, key)
            print(f"  {sid}: {speech_dur:.2f}s | {text[:55]}...")
            speech_start = cursor + sc["lead_in"]
            speech_end = speech_start + speech_dur
            scene_dur = sc["lead_in"] + speech_dur + sc["tail"]
        else:
            wav_path = None
            speech_dur = 0.0
            speech_start = cursor
            speech_end = cursor
            scene_dur = sc["tail"]

        timeline_scenes.append(
            {
                "id": sid,
                "title": sc["title"],
                "badge": sc["badge"],
                "start": round(cursor, 3),
                "end": round(cursor + scene_dur, 3),
                "duration": round(scene_dur, 3),
                "speech_start": round(speech_start, 3),
                "speech_end": round(speech_end, 3),
                "speech_duration": round(speech_dur, 3),
                "text": text,
                "wav": str(wav_path.relative_to(ROOT)) if wav_path else None,
            }
        )
        cursor += scene_dur

    timeline = {
        "title": "Brilhante: A Fundação de Mineiros (GO)",
        "aspect": "9:16",
        "width": 1080,
        "height": 1920,
        "fps": 24,
        "bpm": 80,
        "total_duration": round(cursor, 3),
        "total_frames": int(math.ceil(cursor * 24)),
        "scenes": timeline_scenes,
    }
    timeline_path = ROOT / "timeline.json"
    timeline_path.write_text(json.dumps(timeline, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nWrote {timeline_path} | Total duration: {cursor:.2f}s ({timeline['total_frames']} frames @ 24fps)")

    # Assemble single continuous narration track at 24kHz
    total_n = int(math.ceil((cursor + 1.0) * SR))
    narr = np.zeros(total_n, dtype=np.float32)
    for sc in timeline_scenes:
        if sc["wav"]:
            clip = read_wav_float(ROOT / sc["wav"])
            i0 = int(sc["speech_start"] * SR)
            i1 = min(total_n, i0 + len(clip))
            narr[i0:i1] += clip[: i1 - i0]

    narr_wav = AUDIO_DIR / "narration_full.wav"
    pcm_n = (np.clip(narr, -0.98, 0.98) * 32767.0).astype(np.int16)
    with wave.open(str(narr_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm_n.tobytes())

    # Synthesize 80 BPM acoustic-style music bed + subtle SFX
    music_wav = AUDIO_DIR / "music_bed.wav"
    print("Synthesizing 80 BPM acoustic cinematic music bed + SFX...")
    synth_music_and_sfx(timeline, music_wav, sr=44100)

    # Mix voice + ducked music via ffmpeg (loudnorm on voice, gentle sidechain ducking on music)
    master_mp3 = AUDIO_DIR / "master_mix.mp3"
    master_wav = AUDIO_DIR / "master_mix.wav"
    filter_complex = (
        "[0:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,"
        "highpass=f=75,acompressor=threshold=-18dB:ratio=2.5:attack=15:release=180,"
        "loudnorm=I=-16:TP=-1.5:LRA=9,asplit=2[voice][vkey];"
        "[1:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,"
        "volume=0.52[mus];"
        "[mus][vkey]sidechaincompress=threshold=0.025:ratio=4.5:attack=40:release=420:makeup=1[ducked];"
        "[voice][ducked]amix=inputs=2:duration=longest:dropout_transition=2:normalize=0,"
        "alimiter=limit=0.95[out]"
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(narr_wav),
            "-i", str(music_wav),
            "-filter_complex", filter_complex,
            "-map", "[out]",
            "-t", f"{cursor:.3f}",
            str(master_wav),
        ],
        check=True,
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(master_wav),
            "-codec:a", "libmp3lame", "-b:a", "192k",
            str(master_mp3),
        ],
        check=True,
    )
    print(f"Mixed master audio: {master_mp3} ({master_mp3.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
