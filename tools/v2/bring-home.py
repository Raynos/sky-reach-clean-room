"""Cut the V2 workshop takes to the in-engine score. See docs/look/release/FILM.md."""
import argparse
import json
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("sources", type=Path, help="take.mjs capture directories")
    cli.add_argument("audio", type=Path, help="bring-home.wav from music.mjs --reel")
    cli.add_argument("output", type=Path, help="H.264 .mp4 master")
    cli.add_argument("--web", type=Path, help="optional second .mp4, compressed for the journal")
    args = cli.parse_args()
    edit = json.loads(Path(__file__).with_suffix(".json").read_text())
    fps = edit["fps"]
    with TemporaryDirectory(prefix="sky-reach-cut-") as folder:
        staging = Path(folder)
        frame = beat = 0
        for shot, start, duration in edit["shots"]:
            # Accumulate beats, then round the cut point once to avoid drift.
            beat += duration
            end = round(beat * fps * 60 / edit["bpm"])
            print(f"{frame:3}–{end - 1:3}  {shot:14} {start:4}–{start + end - frame - 1}", flush=True)
            for i in range(end - frame):
                source = args.sources / shot / "d-film" / f"{start + i:04}.jpg"
                (staging / f"{frame + i:04}.jpg").symlink_to(source.resolve(strict=True))
            frame = end
        if beat != edit["beats"] or frame != 30 * fps:
            raise ValueError("Expected a 30 second cut")
        base = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-framerate", str(fps), "-i", str(staging / "%04d.jpg"), "-i", str(args.audio),
                "-c:v", "libx264", "-threads", "4", "-pix_fmt", "yuv420p", "-profile:v", "high",
                "-af", "afade=t=in:d=0.08,afade=t=out:st=29.2:d=0.8", "-c:a", "aac",
                "-metadata", "title=Sky Reach  ·  Bring them home", "-movflags", "+faststart"]

        def scale(size):
            return ["-vf", f"scale={size}:flags=lanczos:in_range=full:out_range=tv,setsar=1"]

        run(base + scale("1440:900") + ["-preset", "slow", "-crf", "20", "-maxrate", "11500k",
                                        "-bufsize", "21000k", "-b:a", "192k",
                                        str(args.output)], check=True)
        if args.web:
            web = base + scale("1024:640") + ["-preset", "slow", "-b:v", "2870k", "-b:a", "150k",
                                               "-passlogfile", str(staging / "rate")]
            run(web + ["-pass", "1", "-an", "-f", "null", "-"], check=True)
            run(web + ["-pass", "2", str(args.web)], check=True)


if __name__ == "__main__":
    main()
