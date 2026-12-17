"""Pair quest-change photographs from two completed touch playthroughs.

Point --game at the exported game root, --runs at the folder containing the
pilot session directories and --out at an empty capture folder. Directory
names in --portrait and --landscape are in chronological order. Include all
parts when a pilot reconnected to the same running game.
"""
import argparse
import gzip
import json
from pathlib import Path
import re
import subprocess


def parse_stops(game):
    text = (game / 'src/game/data/quests.ts').read_text()
    stops = {'title': ('Start', 'Title screen')}
    for quest in re.finditer(r"^    id: '(mq\d\d)', title: '(.*)', kind: 'main'", text, re.M):
        block = text[quest.end():text.index('\n  },', quest.end())]
        steps = re.findall(r"^        id: '\w+', title: '(.+?)',", block, re.M)
        for i, title in enumerate(steps):
            stops[f'{quest[1]}/{i}'] = tuple(x.replace("\\'", '’') for x in (quest[2], title))
    stops['home'] = ('Homecoming', 'Back in Kitewick')
    if len(stops) != 47:
        raise ValueError('Review the story data before replacing the 45-objective index')
    return stops


def write(path, content):
    if '/Users/' in content or '/tmp/' in content:
        raise ValueError('Remove local paths before publishing')
    if path.suffix == '.gz':
        path.write_bytes(gzip.compress(content.encode(), mtime=0))
    else:
        path.write_text(content)


def collect(base, groups, layout, stops):
    frames, first, history, logs, sessions = {}, {}, [], [], []
    keep_events = {'chapter', 'boss-retry', 'blocker', 'began', 'finished', 'checkpoint-loss',
                   'resumed-live', 'ready', 'touch', 'objective'}
    fields = ('position', 'mode', 'level', 'step', 'time', 'hp', 'support', 'place', 'objective')
    for group in groups.split(','):
        if not re.fullmatch(r'[a-zA-Z0-9_-]+', group):
            raise ValueError('Use simple directory names relative to --runs')
        folder = base / group
        run = json.loads((folder / 'summary.json').read_text())
        if run['layout'] != layout or run['errors']:
            raise ValueError(f'Check {group} layout and error log')
        for change in run['changes']:
            first.setdefault(change['step'], round(change['time'], 2))
        for item in sorted(folder.glob('*.jpg')):
            frame = re.fullmatch(r'\d+-(title|home|mq\d\d-\d+)\.jpg', item.name)
            if frame:
                frames.setdefault(frame[1].replace('-', '/'), item)
        with (folder / 'trace.ndjson').open() as stream:
            for line in stream:
                event = json.loads(line)
                if event['kind'] not in keep_events:
                    continue
                event['group'] = group
                if 'state' in event:
                    state = event['state']
                    event['state'] = {key: state[key] for key in fields if key in state}
                history.append(event)
        logs.append(run)
        sessions.append([group, run['outcome'], run['durationSeconds'], run['last']['time']])

    last = logs[-1]['last']
    stats = {
        'duration': round(sum(row[2] for row in sessions), 2),
        'gameTime': round(last['time'], 2), 'steps': len(first),
        'hp': last['hp'], 'level': last['level'],
        'inputs': sum(e['kind'] == 'touch' for e in history),
        'retries': sum(e['kind'] == 'checkpoint-loss' for e in history),
        'sessions': sessions, 'firstLoad': logs[0]['firstLoad'],
    }
    first.update(title=0, home=stats['gameTime'])
    if logs[-1]['outcome'] != 'victory' or stops.keys() != frames.keys() or stops.keys() != first.keys():
        raise ValueError(f'{layout} needs a complete journey and matching quest photos')
    return stats, first, frames, logs, history


def archive(args):
    stops = parse_stops(args.game)
    rows = [dict(id=key, chapter=part, title=label) for key, (part, label) in stops.items()]
    runs = {}
    photos = {}
    for side, layout in [('p', 'portrait'), ('l', 'landscape')]:
        stats, first, frames, logs, history = collect(args.runs, getattr(args, layout), layout, stops)
        print(side, stats)
        runs[side] = stats
        for row in rows:
            row[side] = first[row['id']]
        photos[side] = (frames, logs, history)
    route = args.out / 'route'
    route.mkdir(parents=True, exist_ok=True)
    overview = dict(build=args.build, runs=runs, stops=rows)
    write(route / 'journey.js', 'window.skyRoute = ' + json.dumps(overview, ensure_ascii=False, indent=1) + '\n')
    for side, (frames, logs, history) in photos.items():
        write(args.out / f'{side}-journey.json', json.dumps(logs, ensure_ascii=False, indent=2) + '\n')
        write(args.out / f'{side}-inputs.ndjson.gz', ''.join(
            json.dumps(event, separators=(',', ':'), ensure_ascii=False) + '\n' for event in history))
        if args.skip_photos:
            continue
        for i, key in enumerate(stops):
            if args.small:
                size = ['0', '652'] if side == 'p' else ['712', '0']
            else:
                size = ['0', '956'] if side == 'p' else ['1044', '0']
            subprocess.run(['cwebp', '-quiet', '-resize', *size, '-q', '74' if args.small else '84',
                            frames[key], '-o', route / f'{side}{i:02}.webp'], check=True)
    viewer = Path(__file__).resolve().parents[2] / 'docs/look/release/route/index.html'
    if viewer.exists() and (route / 'index.html').resolve() != viewer:
        write(route / 'index.html', viewer.read_text())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for option in ['game', 'runs', 'out']:
        parser.add_argument('--' + option, type=Path, required=True)
    parser.add_argument('--portrait', default='p0')
    parser.add_argument('--landscape', default='l0')
    parser.add_argument('--build', required=True)
    parser.add_argument('--small', action='store_true', help='Reduce image size for the private journal')
    parser.add_argument('--skip-photos', action='store_true', help='Write only the timeline and logs')
    args = parser.parse_args()
    if not re.fullmatch(r'[0-9a-f]{40}', args.build):
        parser.error('--build expects the complete commit SHA')
    archive(args)
