#!/bin/sh
# Отрицательный control для claim'а the-task-list-adds-and-completes-tasks.
#
# Ломает добавление задачи: список перестаёт расти. Проверка падает
# настоящим утверждением, а не ошибкой загрузки модуля.
set -eu

python3 - <<'PY'
import pathlib

path = pathlib.Path('src/tasks.js')
source = path.read_text()
old = 'tasks: [...state.tasks, task]'
new = 'tasks: state.tasks'

if old not in source:
    raise SystemExit('the anchor of the control is gone: ' + old)

path.write_text(source.replace(old, new, 1))
PY
