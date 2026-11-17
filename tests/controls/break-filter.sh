#!/bin/sh
# Отрицательный control для claim'а the-filter-export-and-storage-follow-the-state.
#
# Ломает фильтр «выполненные»: он перестаёт отсекать открытые задачи.
# Проверка падает настоящим утверждением, а не ошибкой загрузки модуля.
set -eu

python3 - <<'PY'
import pathlib

path = pathlib.Path('src/tasks.js')
source = path.read_text()
old = 'tasks.filter((task) => task.done)'
new = 'tasks'

if old not in source:
    raise SystemExit('the anchor of the control is gone: ' + old)

path.write_text(source.replace(old, new, 1))
PY
