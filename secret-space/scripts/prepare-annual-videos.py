#!/usr/bin/env python3
"""Create browser-ready copies of the twelve supplied monthly films; never alter originals."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess

SOURCES = [
    'JAN/26-Jan.mp4', 'FEB/26-FEB.mp4', 'MAR/26-MAR.mp4', 'APR/26-APR.mp4',
    'MAY/26-MAY.mp4', 'JUN/26-JUN.mp4', 'JUL/26-jul.mp4', 'AUG/26-AUG.mp4',
    'SEP/26-SEP.mp4', 'OCT/26-OCT.mp4', 'NOV/26-NOV.mp4', 'DEC/26-DEC.mp4',
]

def probe(path):
    return json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries',
        'format=duration,size:stream=codec_name,codec_type,width,height,pix_fmt', '-of', 'json', str(path),
    ]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source_root', type=Path)
    parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parents[1] / 'public/vlogs/2026')
    parser.add_argument('--jobs', type=int, default=2)
    args = parser.parse_args()
    for name in SOURCES:
        if not (args.source_root / name).is_file():
            raise SystemExit(f'Missing monthly film: {name}')
    args.output.mkdir(parents=True, exist_ok=True)

    def encode(item):
        month, relative = item
        source = args.source_root / relative
        original = probe(source)
        duration = float(original['format']['duration'])
        destination = args.output / f'{month:02}.mp4'
        temporary = args.output / f'.{month:02}.encoding.mp4'
        # A conservative per-file cap leaves ample margin below GitHub's 100 MiB hard limit.
        max_rate = min(5000, int((72 * 1024 * 1024 * 8 / duration * .94 - 128000) / 1000))
        scale = "scale=w='if(gte(iw,ih),1920,1080)':h='if(gte(iw,ih),1080,1920)':force_original_aspect_ratio=decrease:force_divisible_by=2"
        print(f'{month:02} encoding {duration:.1f}s, cap {max_rate} kbps', flush=True)
        subprocess.run([
            'ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(source),
            '-map', '0:v:0', '-map', '0:a:0?', '-vf', scale, '-fpsmax', '30',
            '-c:v', 'libx264', '-preset', 'fast', '-crf', '23', '-threads', '4',
            '-maxrate', f'{max_rate}k', '-bufsize', f'{max_rate * 2}k',
            '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level:v', '4.1',
            '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-map_metadata', '-1',
            '-movflags', '+faststart', str(temporary),
        ], check=True)
        result = probe(temporary)
        if temporary.stat().st_size >= 100 * 1024 * 1024:
            raise RuntimeError(f'{month:02} exceeds the deployment file limit')
        if abs(float(result['format']['duration']) - duration) > .15:
            raise RuntimeError(f'{month:02} duration changed unexpectedly')
        temporary.replace(destination)
        video = next(stream for stream in result['streams'] if stream['codec_type'] == 'video')
        print(f'{month:02} ready: {destination.stat().st_size / 1048576:.1f} MiB, {video["width"]}×{video["height"]}', flush=True)
        return {'month': month, 'source': relative, 'duration': duration,
                'bytes': destination.stat().st_size, 'width': video['width'], 'height': video['height']}

    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        report = list(pool.map(encode, enumerate(SOURCES, 1)))
    (args.output / 'videos.json').write_text(json.dumps({f'{i:02}': f'{i:02}.mp4' for i in range(1, 13)}, indent=2) + '\n')
    report_path = args.output.parent / '2026-preparation.json'
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(f'Total: {sum(item["bytes"] for item in report) / 1048576:.1f} MiB', flush=True)

if __name__ == '__main__':
    main()
