"""Build a private first visit packet from verified campaign files only.

python3 tools/playtest/first-visit.py /path/to/dist /path/to/zone-review /tmp/visit.zip
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
import re


repo = Path(__file__).resolve().parents[2]
source = repo / 'docs/look/release/build'
expected = {
    'ZONE-DESCRIPTION.md': '53ae2aa6b132f8490b006c0af4e9d9d177a0cceb1e0cc72015676d20a41beb2f',
    'RUBRIC.md': '36bd060c635e66365fbeca693aa2bbd6469fbdca7234866cb12b12fec5e0879f',
    'WHAT-GOOD-LOOKS-LIKE.md': '7ae92328f93ff2561ce7da025a0e831529e8d21b48c2343fcea7cf2c2edefbb9',
}


def packet(dist, review):
    revision = (source / 'REVISION').read_bytes()
    items = {'REVISION': revision}
    guide = (repo / 'docs/reviews/BLIND-HANDOFF.md').read_text()
    if revision.decode().strip() not in guide:
        raise ValueError('Handoff and production ID differ')
    guide = guide.replace('../look/release/build/SHA256SUMS', 'SHA256SUMS')
    guide = guide.replace('../../ZONE-DESCRIPTION.md', 'ZONE-DESCRIPTION.md')
    guide = re.sub(r'\(https://github.com/[^)]+/RUBRIC.md\)', '(RUBRIC.md)', guide)
    items['START-HERE.md'] = guide.encode()
    for name, digest in expected.items():
        data = ((repo if name == 'ZONE-DESCRIPTION.md' else review) / name).read_bytes()
        if sha256(data).hexdigest() != digest:
            raise ValueError(f'Check the source version of {name}')
        items[name] = data
    # Include only assets listed under dist in the pinned production manifest.
    for row in (source / 'SHA256SUMS').read_text().splitlines():
        digest, name = row.split(maxsplit=1)
        if not name.startswith('dist/'):
            continue
        if '..' in Path(name).parts:
            raise ValueError('Unexpected path in manifest')
        data = (dist / Path(name).relative_to('dist')).read_bytes()
        if sha256(data).hexdigest() != digest:
            raise ValueError(f'Check the production build at {name}')
        items[name] = data
    if 'dist/index.html' not in items:
        raise ValueError('No title page')
    ids = re.findall(r'^\| ([GWMAUP]\d+)\s*\|', items['RUBRIC.md'].decode(), re.MULTILINE)
    if len(ids) != 56 or len(set(ids)) != 56:
        raise ValueError('Expected all 56 criteria')
    worksheet = f"""# First visit · {revision.decode().strip()}

Name, date, profile and build source

Device, browser, resolution, sound and controls

## What I tried in the first fifteen minutes

| Game time | New sight, interaction or set piece | What I expected | What happened | Capture |
|---|---|---|---|---|

## Later play and any assistance

## Criteria

| ID | Score | Strength | Weakness | Evidence |
|---|---:|---|---|---|
"""
    worksheet += ''.join(f'| {key} | ? | | | |\n' for key in ids)
    worksheet += """
## Category means, unknown counts and overall result

## Five strengths

## Ten gaps in order of impact on play

## Fix first

## Verdict
"""
    items['NOTES.md'] = worksheet.encode()
    items['SHA256SUMS'] = ''.join(f'{sha256(data).hexdigest()}  {name}\n'
                                  for name, data in sorted(items.items()) if name != 'NOTES.md').encode()
    return items


def main():
    parser = ArgumentParser(description=__doc__)
    for name in ['dist', 'review', 'output']:
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    items = packet(args.dist, args.review)
    with ZipFile(args.output, 'x') as archive:
        for path, data in sorted(items.items()):
            info = ZipInfo(path, (2026, 12, 17, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data)
    print(len(items), 'files', sha256(args.output.read_bytes()).hexdigest(), args.output)


if __name__ == '__main__':
    main()
