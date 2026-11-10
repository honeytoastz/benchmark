"""Read the benchmark sheet without shifting scores when optional columns change."""
import csv
import io
import math


def parse_benchmark_csv(text):
    rows = list(csv.reader(io.StringIO(text.lstrip('\ufeff'))))
    if len(rows) < 4 or rows[2][:5] != ['Brand', 'Series', 'Model', 'Specification', 'Years']:
        raise ValueError('Unrecognized benchmark CSV headers')
    groups, columns, group = {}, {}, ''
    for index, label in enumerate(rows[1]):
        if label.strip():
            group = label.strip()
        groups.setdefault(group, []).append(index)
    definitions = {
        'Time Spy': [('Score', 'timeSpy'), ('Graphic Score', 'tsGfx')],
        'Time Spy Extreme': [('Score', 'tsExtreme'), ('Graphic Score', 'tsExtremeGfx')],
        'Fire Strike Extreme': [('Score', 'fsExt'), ('Graphic Score', 'fsExtGfx'), ('Physics Score', 'fsExtPhys')],
        'Fire Strike Ultra': [('Score', 'fsUltra'), ('Graphic Score', 'fsUltraGfx'), ('Physics Score', 'fsUltraPhys')],
        'Steel Nomad': [('Score', 'steelNomad')],
        'Cinebench R23': [('Single Core', 'cbR23S'), ('Multi Core', 'cbR23M')],
        'Cinebench R24': [('Single Core', 'cbR24S'), ('Multi Core', 'cbR24M')],
        'Cinebench R26': [('Single Core', 'cbR26S'), ('Single Threads', 'cbR26ST'), ('Multi Threads', 'cbR26MT'), ('GPU', 'cbR26GPU')],
        'PCMark 10 / Extended': [('Score', 'pcmark'), ('Essentials', 'pcEss'), ('Productivity', 'pcProd'), ('Content Creator', 'pcCC'), ('Gaming', 'pcGaming')],
        'CPU Temp (°C)': [('Idle', 'cpuIdle'), ('Full Load', 'cpuLoad')],
        'GPU Temp (°C)': [('Idle', 'gpuIdle'), ('Full Load', 'gpuLoad')],
    }
    for name, fields in definitions.items():
        if name == 'Cinebench R26' and name not in groups:
            continue
        for label, key in fields:
            matches = [i for i in groups.get(name, []) if rows[2][i].strip() == label]
            if len(matches) != 1:
                raise ValueError(f'Missing or ambiguous column: {name} / {label}')
            columns[key] = matches[0]
    battery = [i for i in groups.get('Battery Test', []) if rows[2][i].strip()]
    if len(battery) != 2:
        raise ValueError('Expected exactly two Battery Test columns')
    columns.update(zip(['battery', 'standby'], battery))
    entries, issues, seen = [], [], set()
    brand = series = ''
    for line, row in enumerate(rows[3:], 4):
        if len(row) > 0 and row[0].strip():
            brand, series = row[0].strip(), ''
        if len(row) > 1 and row[1].strip():
            series = row[1].strip()
        if len(row) < 3 or not row[2].strip():
            if any(value.strip() for value in row[3:]):
                raise ValueError(f'Row {line}: values without a model')
            continue
        if len(row) != len(rows[2]):
            raise ValueError(f'Row {line}: column count differs from header')
        model, spec, year = (value.strip() for value in row[2:5])
        if not brand or not spec or not year.isdigit():
            raise ValueError(f'Row {line}: incomplete configuration identity')
        identity = (brand, model, spec, year)
        if identity in seen:
            raise ValueError(f'Row {line}: duplicate configuration')
        seen.add(identity)
        entry = dict(id=len(entries), brand=brand, series=series, model=model, spec=spec, year=int(year))
        for key, index in columns.items():
            value = row[index].strip()
            if value in ('', '-', '—'):
                entry[key] = None
                continue
            try:
                parsed = float(value.replace(',', ''))
                if not math.isfinite(parsed) or parsed < 0:
                    raise ValueError()
                entry[key] = int(parsed) if parsed.is_integer() else parsed
            except ValueError:
                # Preserve explicitly listed dual readings without inventing a score.
                if key in ('cpuIdle', 'cpuLoad', 'gpuIdle', 'gpuLoad') and all(part.strip().replace('.', '', 1).isdigit() for part in value.split('/')) and len(value.split('/')) == 2:
                    entry[key] = value
                    issues.append(dict(row=line, model=model, field=key, value=value))
                else:
                    raise ValueError(f'Row {line}: invalid {key} value {value!r}')
        entries.append(entry)
    if not entries:
        raise ValueError('CSV contains no configurations')
    return entries, columns, issues
