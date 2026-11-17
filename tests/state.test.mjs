// Состояние: фильтры, выгрузка и хранилище.
//
// Проверяется правило: фильтр показывает то, что просят, выгрузка читается
// обратно, а испорченное хранилище не роняет страницу.

import { strict as assert } from 'node:assert';
import test from 'node:test';

import {
  countTasks,
  createState,
  exportTasks,
  filterTasks,
  loadTasks,
  saveTasks,
  STORAGE_KEY,
  toggleTask,
} from '../src/tasks.js';

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem(key) {
      return key in data ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    },
    removeItem(key) {
      delete data[key];
    },
    read(key) {
      return data[key];
    },
  };
}

// Две задачи: одна открытая, одна выполненная.
const twoTasks = () => ({
  ...createState({ now: () => '2026-11-17T00:00:00.000Z' }),
  tasks: [
    { id: 'task-1', text: 'одна', done: false, createdAt: '2026-11-17T00:00:00.000Z' },
    { id: 'task-2', text: 'две', done: true, createdAt: '2026-11-17T00:00:00.000Z' },
  ],
});

test('фильтр «все» показывает весь список', () => {
  const state = twoTasks();
  assert.equal(filterTasks(state.tasks, 'all').length, 2);
});

test('фильтр «открытые» убирает выполненные', () => {
  const state = twoTasks();
  const open = filterTasks(state.tasks, 'open');
  assert.equal(open.length, 1);
  assert.equal(open[0].done, false);
});

test('фильтр «выполненные» оставляет только выполненные', () => {
  const state = twoTasks();
  const done = filterTasks(state.tasks, 'done');
  assert.equal(done.length, 1);
  assert.equal(done[0].done, true);
});

test('неизвестный фильтр показывает весь список', () => {
  const state = twoTasks();
  assert.equal(filterTasks(state.tasks, 'such-filter').length, 2);
});

test('новый список начинает с фильтра «все»', () => {
  const state = createState();
  assert.equal(state.filter, 'all');
  assert.equal(filterTasks(state.tasks, state.filter).length, 0);
});

test('выгрузка читается как JSON со списком задач', () => {
  const state = twoTasks();
  const parsed = JSON.parse(exportTasks(state.tasks));
  assert.ok(Array.isArray(parsed));
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].text, 'одна');
});

test('выгрузка пустого списка — пустой массив', () => {
  assert.deepEqual(JSON.parse(exportTasks([])), []);
});

test('сохранение кладёт список в хранилище под своим ключом', () => {
  const storage = fakeStorage();
  const state = twoTasks();
  saveTasks(storage, state.tasks);
  const raw = storage.read(STORAGE_KEY);
  assert.ok(raw);
  assert.equal(JSON.parse(raw).length, 2);
});

test('список переживает перезапуск страницы', () => {
  const storage = fakeStorage();
  const state = twoTasks();
  saveTasks(storage, state.tasks);
  const restored = loadTasks(storage);
  assert.equal(restored.length, 2);
  assert.equal(restored[0].text, 'одна');
  assert.equal(restored[1].done, true);
});

test('испорченное хранилище даёт пустой список, а не ошибку', () => {
  const storage = fakeStorage({ [STORAGE_KEY]: '{это не json' });
  assert.deepEqual(loadTasks(storage), []);
});

test('хранилище с не-массивом даёт пустой список', () => {
  const storage = fakeStorage({ [STORAGE_KEY]: '{"tasks": []}' });
  assert.deepEqual(loadTasks(storage), []);
});

test('пустое хранилище даёт пустой список', () => {
  assert.deepEqual(loadTasks(fakeStorage()), []);
});

test('счётчики после восстановления считают по восстановленному списку', () => {
  const storage = fakeStorage();
  const state = twoTasks();
  saveTasks(storage, state.tasks);
  assert.deepEqual(countTasks(loadTasks(storage)), { open: 1, done: 1, total: 2 });
});
