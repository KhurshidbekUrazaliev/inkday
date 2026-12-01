"""Record the TOPIK listening scripts to public/audio/topik/<item id>.mp3.

Each line of a script is spoken by a voice for its speaker (남 man, 여 woman, 안내 announcer)
with Supertonic 3, then the lines are joined with short pauses, like a test recording.
Paired questions that share a recording (audio.clip) are recorded once.

Dev-only. Uses the same setup as scripts/make-audio.py:
    python3 -m venv .venv-audio && .venv-audio/bin/pip install supertonic soundfile numpy
    # optional, for --check: .venv-audio/bin/pip install faster-whisper
Run:
    .venv-audio/bin/python scripts/make-topik-audio.py            # only recordings that are missing
    .venv-audio/bin/python scripts/make-topik-audio.py --force    # redo all
    .venv-audio/bin/python scripts/make-topik-audio.py --check    # transcribe each recording and report mismatches
"""

import argparse
import difflib
import glob
import importlib.util
import json
import os
import re

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'audio', 'topik')
SR = 44100
VOICES = {'남': 'M1', '여': 'F1', '안내': 'F2'}
STEPS = 16
SPEED = 1.0  # TOPIK recordings are at a natural pace; the app offers a slower replay
GAP = 0.55  # seconds between lines

spec = importlib.util.spec_from_file_location('make_audio', os.path.join(ROOT, 'scripts', 'make-audio.py'))
words = importlib.util.module_from_spec(spec)
spec.loader.exec_module(words)  # reuse trim, level and encode from the word recordings


def recordings():
    """(id, script) for every recording, examples included, once per shared clip."""
    seen = {}
    files = sorted(glob.glob(os.path.join(ROOT, 'src/data/ko/topik/lessons/*.json'))) + sorted(glob.glob(os.path.join(ROOT, 'src/data/ko/topik/tests/*.json')))
    for f in files:
        with open(f, encoding='utf-8') as fh:
            data = json.load(fh)
        items = list(data.get('items', []))
        if data.get('teach', {}).get('example'):
            items.append(data['teach']['example']['item'])
        items += [i for s in data.get('sections', []) for i in s['items']]
        for item in items:
            audio = item.get('audio')
            if audio and not audio.get('clip') and item['id'] not in seen:
                seen[item['id']] = audio['script']
    return seen


def say(tts, styles, line):
    wav, _ = tts.synthesize(line['text'], styles[line['who']], lang='ko', total_steps=STEPS, speed=SPEED)
    return words.trim(np.asarray(wav, dtype=np.float32).squeeze(), SR)


def record(tts, styles, script, path):
    pause = np.zeros(int(GAP * SR), dtype=np.float32)
    parts = []
    for line in script:
        parts += [say(tts, styles, line), pause]
    words.encode(words.level(np.concatenate(parts[:-1])), SR, path)


def norm(text):
    return re.sub(r'[\s.,!?~\'"“”‘’·…○]', '', text)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--check', action='store_true', help='transcribe each recording and list differences')
    ap.add_argument('--only', nargs='*')
    args = ap.parse_args()

    from supertonic import TTS

    tts = TTS(model='supertonic-3')
    styles = {who: tts.get_voice_style(v) for who, v in VOICES.items()}
    os.makedirs(OUT, exist_ok=True)
    todo = recordings()
    if args.only:
        todo = {k: v for k, v in todo.items() if k in args.only}

    made = 0
    for n, (rid, script) in enumerate(todo.items(), 1):
        path = os.path.join(OUT, f'{rid}.mp3')
        if args.force or args.only or not os.path.exists(path):
            record(tts, styles, script, path)
            made += 1
            print(f'{n}/{len(todo)} {rid} {os.path.getsize(path) // 1024} KB', flush=True)
    print(f'{made} recorded, {len(todo)} in total')

    if args.check:
        listener = words.Listener('ko')
        off = 0
        for rid, script in todo.items():
            path = os.path.join(OUT, f'{rid}.mp3')
            ok, heard = listener.hears(path, ''.join(l['text'] for l in script))
            want = norm(''.join(l['text'] for l in script))
            got = norm(heard)
            # Whisper writes numbers as digits (오백 → 500), so compare as sequences, not position by position.
            same = difflib.SequenceMatcher(None, want, got).ratio()
            if same < 0.8:
                off += 1
                print(f'  {rid}: {round(same * 100)}% match\n    want {want}\n    heard {got}')
        print(f'{off} recordings to listen to')


if __name__ == '__main__':
    main()
