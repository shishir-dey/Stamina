"""Extract library data only. Never execute workbook formulas or follow links."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import sys
from openpyxl import load_workbook

sheet = load_workbook(sys.argv[1], data_only=True)['All Exercises']
exercises = []
for row in sheet.iter_rows(min_row=2):
    i, name, base, variation, part, muscle, secondary, movement, _, equipment, media, _ = (c.value for c in row)
    link = row[11].hyperlink
    assert i == len(exercises) + 1
    entry = dict(id=int(i), name=name, part=part, muscle=muscle, secondary=secondary or '', equipment=equipment, movement=movement)
    if link:
        target=urlsplit(link.target)
        assert target.scheme=='https' and target.netloc=='pump-app.s3.eu-west-2.amazonaws.com'
        entry['media'] = link.target
    exercises.append(entry)
Path('app/exercises.json').write_text(json.dumps(exercises, ensure_ascii=False,indent=2)+'\n')
