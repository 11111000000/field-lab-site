// Страница приложения: читает состояние, рисует список, отдаёт изменения.
//
// Здесь только DOM: правила живут в tasks.js, чтобы их можно было проверить
// без браузера.

import {
  addTask,
  countTasks,
  createState,
  exportTasks,
  filterTasks,
  loadTasks,
  removeTask,
  saveTasks,
  toggleTask,
} from './tasks.js';

const elements = {
  form: document.querySelector('#task-form'),
  input: document.querySelector('#task-input'),
  filter: document.querySelector('#filter'),
  export: document.querySelector('#export'),
  summary: document.querySelector('#summary'),
  list: document.querySelector('#task-list'),
  empty: document.querySelector('#empty'),
};

let state = { ...createState(), tasks: loadTasks(window.localStorage) };

function persist() {
  saveTasks(window.localStorage, state.tasks);
}

function render() {
  const visible = filterTasks(state.tasks, state.filter);
  const counts = countTasks(state.tasks);

  elements.list.replaceChildren(
    ...visible.map((task) => {
      const item = document.createElement('li');
      item.className = task.done ? 'task-item done' : 'task-item';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = task.done;
      checkbox.setAttribute('aria-label', `Выполнено: ${task.text}`);
      checkbox.addEventListener('change', () => {
        state = toggleTask(state, task.id);
        persist();
        render();
      });

      const text = document.createElement('span');
      text.className = 'task-text';
      text.textContent = task.text;

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-task';
      remove.textContent = '✕';
      remove.setAttribute('aria-label', `Удалить: ${task.text}`);
      remove.addEventListener('click', () => {
        state = removeTask(state, task.id);
        persist();
        render();
      });

      item.append(checkbox, text, remove);
      return item;
    }),
  );

  elements.summary.textContent = `${counts.open} открыто, ${counts.done} выполнено, всего ${counts.total}`;
  elements.empty.hidden = state.tasks.length > 0;

  for (const button of elements.filter.querySelectorAll('.filter-button')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === state.filter));
  }
}

elements.form.addEventListener('submit', (event) => {
  event.preventDefault();
  state = addTask(state, elements.input.value);
  elements.input.value = '';
  persist();
  render();
  elements.input.focus();
});

elements.filter.addEventListener('click', (event) => {
  const button = event.target.closest('.filter-button');
  if (!button) return;
  state = { ...state, filter: button.dataset.filter };
  render();
});

elements.export.addEventListener('click', () => {
  const blob = new Blob([exportTasks(state.tasks)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tasks.json';
  link.click();
  URL.revokeObjectURL(url);
});

render();
