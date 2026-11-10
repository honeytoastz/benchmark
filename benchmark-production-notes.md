# NotebookSPEC production migration

index.html replaces the approved demo with all 72 configurations from benchmark-source.csv, copied from the CSV supplied in Downloads. data.json contains exactly the same records, including stable sequential IDs. benchmark-migration-report.json records column positions, counts and the source SHA-256 hash.

The CSV added four Cinebench R26 columns before Battery Test. Column mapping uses the two header rows, not old fixed offsets. benchmark_csv.py handles both 35-column and 39-column formats and rejects unexpected columns, invalid scores, duplicate configurations and incomplete identities before updates. daily_sync.py delegates only its CSV parser to this module; other existing local edits were excluded from this commit.

All 2,160 measurement cells were checked individually: 1,683 numeric values, 476 blanks and one dual temperature reading. Missing results remain null in JSON and blank in the UI. Row 85, HyperX Omen 15 (i7-14650HX + RTX 5060 115W), CPU Full Load is `73 / 85`: displayed verbatim, excluded from numerical ranking. Cinebench R26 labels follow the supplied headers without reinterpreting their meaning.

The approved navigation, Compare popup, six-device limit, manual pinned baseline, filtering, sorting, pagination, thermal views, carousel and reduced-motion controls are retained. Automated tests pass for the production file and both previous demos. They use a DOM stub and do not prove browser geometry or mobile rendering. Actual browser testing remains unverified.

Images are embedded for offline portability, making index.html approximately 26 MB. The existing 44 image mappings cover 60 of 72 current configurations. The 12 new model/year pairs listed in benchmark-migration-report.json show an explicit unavailable-photo state; no photo was substituted from an unverified generation. Regional colors may vary. Initial load and memory use remain unmeasured.

Recheck with:

    python benchmark_migration_test.py
    # PowerShell:
    $env:BENCHMARK_DEMO_FILE='index.html'
    node benchmark-interactive-demo.test.cjs

The previous index was saved locally in backups/index-before-production-2026-11-10.html.bak. Unrelated working-tree changes were left intact. The historical csv_to_json.js reads the older local CSV; production automatic updates use daily_sync.py with the shared validated parser.
