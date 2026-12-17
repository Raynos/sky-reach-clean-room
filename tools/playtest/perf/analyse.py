import gzip, json, sys
from pathlib import Path
from collections import Counter

root = Path(sys.argv[1] if len(sys.argv) > 1 else 'perf-out')
if not root.is_dir():
    raise SystemExit(f'No capture directory at {root}')

def portable_round(xs):
    return [round(x,2) for x in xs]

def quantiles(xs):
    if not xs:
        return []
    a=sorted(xs)
    return portable_round([a[round((len(a)-1)*q)] for q in [0.5,0.95,0.99,1]])

def results(data, left, right):
    w=data['meta']['width']
    raw=data['frames']
    rows=[raw[i:i+w] for i in range(0,len(raw),w)]
    keep=[(i,r) for i,r in enumerate(rows) if left<=r[0]<right]
    def values(f):return [f(r) for _,r in keep]
    if not keep:
        return {}
    worst=[]
    for i,r in sorted(keep,key=lambda v:-v[1][1])[:12]:
        prev=rows[max(0,i-1)]
        ev=sorted(data['meta']['events'],key=lambda m: min(abs(m['t']-prev[0]),abs(m['t']-r[0])))[:3]
        worst.append({'at':round((r[0]-left)/1000,3),'interval':round(r[1],2),'previousCpu':round(prev[2],2),
            'previousSubmit':round(prev[3],2),'cpu':round(r[2],2),'submit':round(r[3],2),
            'lastProgramCount':prev[11],'programs':r[11],'pos':portable_round(r[12:15]),
            'events':[[x['kind'],round(x['t']-r[0],1),x.get('data','')] for x in ev]})
    return {'n':len(keep),'seconds':round((keep[-1][1][0]-keep[0][1][0])/1000,3),'gaps':quantiles(values(lambda r:r[1])),
        'cpu':quantiles(values(lambda r:r[2])),'submit':quantiles(values(lambda r:r[3])),
        'other':quantiles(values(lambda r:r[2]-r[3])),'fps':round(len(keep)*1000/max(1,keep[-1][1][0]-keep[0][1][0]),2),
        'draw':quantiles(values(lambda r:r[4])),'triangles':quantiles(values(lambda r:r[5])),
        'frameSizes':dict(Counter(f'{r[6]} x {r[7]} @ {r[8]:g}' for _,r in keep)),
        'states':dict(Counter(data['meta']['states'][int(r[9])] for _,r in keep)),
        'geoRange':[int(min(values(lambda r:r[10]))),int(max(values(lambda r:r[10])))],
        'programRange':[int(min(values(lambda r:r[11]))),int(max(values(lambda r:r[11])))],
        'longest':worst}

scenes = {
    'street': ('street-start', 'street-end'),
    'inn': ('inn-start', 'inn-end'),
    'launch': ('launch-start', 'launch-end'),
    'fight': ('fight-start', 'fight-end'),
}
summary = {}
for doc in sorted([*root.glob('stages-*/*.json'), *root.glob('stages-*/*.json.gz')]):
    scene = doc.name.split('.')[0]
    if scene not in scenes:
        continue
    layout = doc.parent.name.rsplit('-', 1)[1]
    if f'{layout}/{scene}' in summary:
        raise SystemExit(f'Duplicate layout and scene at {doc}. Use one run per directory.')
    data = json.loads(gzip.decompress(doc.read_bytes()) if doc.suffix == '.gz' else doc.read_text())
    events = data['meta']['events']
    begin, end = scenes[scene]
    start = next(e['t'] for e in events if e['kind'] == begin)
    finish = next(e['t'] for e in events if e['kind'] == end)
    if scene == 'launch':
        start = next(e['t'] for e in events if e['kind']=='state' and e['t']>=start and '|sailing|' in e['data']['tag'])
        finish = next((e['t'] for e in events if e['kind']=='state' and e['t']>start and '|berth|' in e['data']['tag']),finish)
    report=results(data,start,finish)
    gpu = [p['ms'] for p in data['meta']['gpuTimers'] if start <= p['t'] < finish]
    report['gpu'] = quantiles(gpu)
    report['gpu_n'] = len(gpu)
    report['renderer'] = data['meta']['gpu']
    report['diagnostics'] = data.get('diagnostics', [])
    if scene in ('street','inn'):
        notes=[e['data'] for e in events if e['kind'].startswith(scene+'-')]
        report['loaded'] = [data['loaded'] for data in notes]
        report['visible'] = [len(data['visible']) for data in notes]
        report['inView'] = [len(data['inView']) for data in notes]
        report['notes'] = notes
    else:
        report['notes'] = [e['data'] for e in events if e['kind'].startswith(scene+'-')]
    summary[f'{layout}/{scene}'] = report
    print(f'{layout}/{scene}',*(f'{k}={report[k]}' for k in [
        'n','seconds','gaps','cpu','submit','gpu','gpu_n','draw','triangles','frameSizes','states']))
    print('   ', report.get('visible'), report.get('inView'), report['diagnostics'])
if not summary:
    raise SystemExit('No scene data found')
(root/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
