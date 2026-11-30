import openpyxl, json, re, sys
wb = openpyxl.load_workbook(sys.argv[1], data_only=True)
ws = wb['Titration Data']
data = {}
for name, field, val in ws.iter_rows(min_row=2, max_col=3, values_only=True):
    if not name or not field: continue
    data.setdefault(name, {})[field] = None if val in (None, '—', '-') else str(val).strip()

def scrub(s):
    if not s: return s
    # remove child-specific weight figures
    s = re.sub(r'\s*\((?:[^()]*?)(current weight|toddler|for \d+(\.\d+)? ?kg child)[^()]*\)', '', s, flags=re.I)
    s = re.sub(r'\bfor \d+ ?lb toddler\b', 'for a ~40 lb child', s)
    return s.strip()

slug = lambda n: re.sub(r'[^a-z0-9]+', '-', n.lower()).strip('-')
out = []
for name, f in data.items():
    weeks = []
    for w in range(1, 5):
        am, pm, tot = f.get(f'Week{w}_AM'), f.get(f'Week{w}_PM'), f.get(f'Week{w}_Total')
        if am or pm or tot:
            weeks.append({'week': w, 'am': am, 'pm': pm, 'total': scrub(tot)})
    out.append({
        'id': slug(name), 'name': name,
        'product': f.get('Product'), 'serving': f.get('Serving'),
        'targetRange': scrub(f.get('Target_Range')),
        'fromMultivitamin': f.get('From_Spectrum'),
        'supplementalTarget': scrub(f.get('Supplemental_Target')),
        'titration': weeks,
        'watchFor': [f[k] for k in ('Warning1','Warning2','Warning3','Warning4') if f.get(k)],
        'tips': [f[k] for k in ('Tip1','Tip2','Tip3','Tip4') if f.get(k)],
    })
json.dump(out, open(sys.argv[2], 'w'), indent=2, ensure_ascii=False)
print(len(out), 'supplements')
for o in out: print(o['id'], '|', o['targetRange'], '|', o['supplementalTarget'])
