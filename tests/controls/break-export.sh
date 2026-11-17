#!/bin/sh
# Отрицательный control для claim'а the-page-offers-the-controls-and-is-served.
#
# Убирает кнопку выгрузки из разметки: страница больше не предлагает выгрузку.
# Проверка падает настоящим утверждением, а не ошибкой разбора страницы.
set -eu

python3 - <<'PY'
import pathlib

path = pathlib.Path('index.html')
source = path.read_text()
old = 'id="export"'
new = 'id="export-removed"'

if old not in source:
    raise SystemExit('the anchor of the control is gone: ' + old)

path.write_text(source.replace(old, new, 1))
PY
