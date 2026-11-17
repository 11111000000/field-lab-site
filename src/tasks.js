// Логика списка задач.
//
// Модуль ничего не знает о странице: хранилище в него передают снаружи.
// Поэтому поведение списка проверяется без браузера, а страница только
// показывает то, что вернула логика.

export const STORAGE_KEY = 'field-lab-site.tasks';

export const FILTERS = ['all', 'open', 'done'];

// Состояние — это список задач и часы. Часы внедряются, чтобы время в
// задаче не зависело от реальных часов машины.
export function createState({ now = () => new Date().toISOString() } = {}) {
  return { tasks: [], now };
}

export function addTask(state, text) {
  const clean = String(text ?? '').trim();
  if (!clean) return state;
  const task = { id: nextId(state), text: clean, done: false, createdAt: state.now() };
  return { ...state, tasks: [...state.tasks, task] };
}

export function toggleTask(state, id) {
  return {
    ...state,
    tasks: state.tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
  };
}

export function removeTask(state, id) {
  return { ...state, tasks: state.tasks.filter((task) => task.id !== id) };
}

export function filterTasks(tasks, filter) {
  if (filter === 'open') return tasks.filter((task) => !task.done);
  if (filter === 'done') return tasks.filter((task) => task.done);
  return tasks;
}

export function countTasks(tasks) {
  const open = tasks.filter((task) => !task.done).length;
  const done = tasks.length - open;
  return { open, done, total: tasks.length };
}

export function exportTasks(tasks) {
  return JSON.stringify(tasks, null, 2);
}

export function saveTasks(storage, tasks) {
  storage.setItem(STORAGE_KEY, exportTasks(tasks));
}

// Испорченное хранилище не должно ронять страницу: список просто пуст.
export function loadTasks(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function nextId(state) {
  return `task-${state.tasks.length + 1}`;
}
