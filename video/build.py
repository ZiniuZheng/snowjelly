"""Assembles the Snowjelly video from the rendered clips, cards and voice tracks.

    python video/build.py            # preview: silent, subtitles burned in
    python video/build.py --final    # with voice tracks from video/audio/1..5.(m4a|wav|mp3)
    python video/build.py --final --audio audio-guide   # same, with the TTS guide track

Inputs: video/clips/*.mp4 (see capture.js), video/cards/*.png (headless Edge
screenshots of the card HTML). Output goes to video/out/.
"""
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
FFMPEG = shutil.which('ffmpeg') or os.path.expandvars(
    r'%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe'
    r'\ffmpeg-9.0.2-full_build\bin\ffmpeg.exe')
FONT = 'C\\:/Windows/Fonts/segoeui.ttf'
FPS = 30

# (kind, source, seconds, labels: [(start, end, text)])
TIMELINE = [
    ('card', 'title', 3, []),
    ('clip', 'intro', 13, [(0, 5, 'Jelly and snow, real time')]),
    ('card', 'method', 11, []),
    ('clip', 'jelly', 7, [(0, 7, 'Jelly: soft, nearly incompressible, damped')]),
    ('clip', 'snowball', 9, [(0, 6, 'Snowball, 10x slow motion'), (6, 9, 'Snowball, real time')]),
    ('clip', 'orbit', 18, [(0, 18, 'Screen-space surfaces + 2048x2048 shadow map')]),
    ('clip', 'interact', 25, [(0, 7, 'Shift+drag: move the sphere'), (8.3, 15.5, 'S: throw a snowball'),
                              (16.3, 18.4, 'J: drop jelly'), (18.4, 21, 'Jelly E slider: 30 to 10 (softer)'),
                              (21, 25, 'Shift+drag: move the sphere')]),
    ('card', 'perf', 12, []),
    ('card', 'end', 7, []),
]

# Voice segments: (speaker, start, end) in the cut; lines come from script.md.
SEGMENTS = [('Ziniu', 0, 16), ('Ruize', 16, 43), ('Ian', 43, 61), ('Michael', 61, 86), ('Ziniu', 86, 105)]


def script_lines():
    """The five spoken paragraphs from script.md, in order."""
    text = open(os.path.join(HERE, 'script.md'), encoding='utf-8').read()
    parts = re.split(r'^## \d\. .*$', text, flags=re.M)[1:6]
    return [' '.join(p.split('## Building')[0].split()) for p in parts]


def srt_time(t):
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}'


def speech_length(path):
    """Seconds from the first to the last sound in a voice track (silences at -45 dB)."""
    log = subprocess.run([FFMPEG, '-hide_banner', '-i', path, '-af', 'silencedetect=n=-45dB:d=0.3', '-f', 'null', '-'],
                         cwd=HERE, capture_output=True, text=True).stderr
    dur = re.search(r'Duration: (\d+):(\d+):([\d.]+)', log)
    total = int(dur[1]) * 3600 + int(dur[2]) * 60 + float(dur[3])
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
    lead = ends[0] if starts and starts[0] < 0.05 else 0.0
    trailing = starts and (len(starts) > len(ends) or ends[-1] > total - 0.05)
    tail = starts[-1] if trailing else total
    return tail - lead


def write_srt(path, spoken=None):
    """Splits each paragraph into short phrases, timed by word count over its speech.

    spoken: measured speech length per segment (final cut); otherwise 2.4 words/s.
    """
    out, n = [], 1
    for k, ((speaker, a, b), para) in enumerate(zip(SEGMENTS, script_lines())):
        phrases = [p.strip() for p in re.split(r'(?<=[.!?;:,])\s+', para) if p.strip()]
        # Pack phrases into subtitles of at most 11 words, breaking only between phrases.
        merged = []
        for p in phrases:
            if merged and len(merged[-1].split()) + len(p.split()) <= 11 and not merged[-1].endswith(('.', '!', '?')):
                merged[-1] += ' ' + p
            else:
                merged.append(p)
        words = sum(len(p.split()) for p in merged)
        span = spoken[k] if spoken else min((b - a) - 0.9, words / 2.4)
        t = a + 0.3
        for p in merged:
            d = span * len(p.split()) / words
            out.append(f'{n}\n{srt_time(t)} --> {srt_time(t + d - 0.05)}\n{p}\n')
            n, t = n + 1, t + d
    open(path, 'w', encoding='utf-8').write('\n'.join(out))


def esc(s):
    return s.replace('\\', '\\\\').replace(':', '\\:').replace("'", "’").replace(',', '\\,')


def main():
    final = '--final' in sys.argv
    audio_dir = sys.argv[sys.argv.index('--audio') + 1] if '--audio' in sys.argv else 'audio'
    os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
    args, chains, labels = [FFMPEG, '-y', '-v', 'error'], [], []
    for i, (kind, src, sec, marks) in enumerate(TIMELINE):
        if kind == 'card':
            args += ['-loop', '1', '-framerate', str(FPS), '-t', str(sec), '-i', f'cards/{src}.png']
        else:
            args += ['-t', str(sec), '-i', f'clips/{src}.mp4']
        f = f'[{i}:v]scale=1920:1080,fps={FPS},format=yuv420p,setsar=1'
        if kind == 'card':
            f += f',fade=in:st=0:d=0.4,fade=out:st={sec - 0.4}:d=0.4'
        for s, e, text in marks:
            f += (f",drawtext=fontfile='{FONT}':text='{esc(text)}':x=60:y=50:fontsize=40:fontcolor=white"
                  f":box=1:boxcolor=0x0b1016@0.75:boxborderw=16:enable='between(t,{s},{e})'")
        chains.append(f + f'[v{i}]')
        labels.append(f'[v{i}]')
    total = sum(t[2] for t in TIMELINE)
    if not final:
        write_srt(os.path.join(HERE, 'subs.srt'))
    graph = ';'.join(chains) + ';' + ''.join(labels) + f'concat=n={len(TIMELINE)}:v=1:a=0,'
    graph += "subtitles=subs.srt:force_style='FontName=Segoe UI,FontSize=13,Outline=1.2,Shadow=0,MarginV=22'[v]"
    audio_in = []
    if final:
        for k in range(1, 6):
            found = [f'{audio_dir}/{k}.{ext}' for ext in ('m4a', 'wav', 'mp3')
                     if os.path.exists(os.path.join(HERE, audio_dir, f'{k}.{ext}'))]
            if not found:
                sys.exit(f'missing video/{audio_dir}/{k}.m4a (or .wav/.mp3)')
            audio_in.append(found[0])
        write_srt(os.path.join(HERE, 'subs.srt'), [speech_length(p) for p in audio_in])
        base = len(TIMELINE)
        for k, path in enumerate(audio_in):
            args += ['-i', path]
            start_ms = int((SEGMENTS[k][1] + 0.3) * 1000)
            graph += (f';[{base + k}:a]aresample=48000,aformat=channel_layouts=mono,'
                      f'silenceremove=start_periods=1:start_threshold=-45dB,adelay={start_ms}[a{k}]')
        graph += ';' + ''.join(f'[a{k}]' for k in range(5)) + \
                 f'amix=inputs=5:normalize=0,loudnorm=I=-16:TP=-1.5,apad,atrim=0:{total}[a]'
    args += ['-filter_complex', graph, '-map', '[v]']
    if final:
        args += ['-map', '[a]', '-c:a', 'aac', '-b:a', '160k']
    out = ('out/snowjelly.mp4' if audio_dir == 'audio' else f'out/snowjelly-{audio_dir}.mp4') if final \
        else 'out/snowjelly-preview.mp4'
    args += ['-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', '-t', str(total), out]
    subprocess.run(args, cwd=HERE, check=True)
    print(f'wrote video/{out} ({total} s)')


if __name__ == '__main__':
    main()
