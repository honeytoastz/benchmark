import csv
import hashlib
import json
import re
import unittest
from pathlib import Path
from benchmark_csv import parse_benchmark_csv


class MigrationTests(unittest.TestCase):
    def test_every_source_cell_matches_json_and_html(self):
        raw = Path('benchmark-source.csv').read_text('utf-8-sig')
        data, _, issues = parse_benchmark_csv(raw)
        self.assertEqual(len(data), 72)
        self.assertEqual(data, json.loads(Path('data.json').read_text('utf-8')))
        html = Path('index.html').read_text('utf-8')
        self.assertEqual(data, json.loads(re.search(r'const D=(\[.*?\]);', html, re.S)[1]))
        # Independent fixed positions from the supplied 39-column CSV headers.
        keys = ['timeSpy','tsGfx','tsExtreme','tsExtremeGfx','fsExt','fsExtGfx','fsExtPhys','fsUltra','fsUltraGfx','fsUltraPhys','steelNomad','cbR23S','cbR23M','cbR24S','cbR24M','cbR26S','cbR26ST','cbR26MT','cbR26GPU','battery','standby','pcmark','pcEss','pcProd','pcCC','pcGaming','cpuIdle','cpuLoad','gpuIdle','gpuLoad']
        positions = [5,6,7,8,9,10,11,12,13,14,15,17,18,19,20,21,22,23,24,26,27,29,30,31,32,33,35,36,37,38]
        rows = list(csv.reader(raw.splitlines()))
        source_rows = [r for r in rows[3:] if r[2].strip()]
        for index, (entry, row) in enumerate(zip(data, source_rows)):
            self.assertEqual(entry['id'], index)
            self.assertEqual(entry['model'], row[2].strip())
            self.assertEqual(entry['spec'], row[3].strip())
            self.assertEqual(entry['year'], int(row[4]))
            for key, col in zip(keys, positions):
                cell = row[col].strip()
                expected = None if cell in ('', '-', '—') else cell if '/' in cell else float(cell.replace(',', ''))
                self.assertEqual(entry[key], expected, f'{entry["model"]}: {key}')
        self.assertEqual(issues, [dict(row=85, model='HyperX Omen 15', field='cpuLoad', value='73 / 85')])
        self.assertEqual(sum(d[k] is None for d in data for k in keys), 476)
        self.assertEqual(data[0]['battery'], 4.24)
        self.assertEqual(data[0]['pcmark'], 11019)
        self.assertEqual(data[0]['cpuLoad'], 105)
        self.assertNotIn('Dark Studio Demo', html)
        self.assertNotIn('benchmark-interactive-demo.html', html)
        report = json.loads(Path('benchmark-migration-report.json').read_text())
        self.assertEqual(report['sha256'], hashlib.sha256(Path('benchmark-source.csv').read_bytes()).hexdigest())

    def test_invalid_headers_and_values_fail_before_writing(self):
        text = Path('benchmark-source.csv').read_text('utf-8-sig')
        with self.assertRaises(ValueError):
            parse_benchmark_csv(text.replace('Graphic Score', 'Unknown Column', 1))
        with self.assertRaises(ValueError):
            parse_benchmark_csv(text.replace('22,882', 'invalid-score', 1))

    def test_old_csv_layout_still_parses(self):
        entries, _, _ = parse_benchmark_csv(Path('Laptop Benchmark - Laptop Benchmark(5).csv').read_text('utf-8-sig'))
        self.assertEqual(entries[0]['battery'], 4.24)
        self.assertEqual(entries[0]['pcmark'], 11019)
        self.assertEqual(entries[0]['cpuLoad'], 105)


if __name__ == '__main__':
    unittest.main()
