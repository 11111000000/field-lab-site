// Список задач: добавление, отметка выполнения, удаление, счётчики.
//
// Проверяется правило, а не реализация: тест падает, если список перестал
// расти, перестал переключаться или перестал считаться.

import { strict as assert } from 'node:assert';
import test from 'node:test';

import {
  addTask,
  countTasks,
  createState,
  removeTask,
  toggleTask,
} from '../src/tasks.js';

const stateWith = (...texts) => {
  let state = createState({ now: () => '2026-11-17T00:00:00.000Z' });
  for (const text of texts) state = addTask(state, text);
  return state;
};

test('добавление кладёт задачу в конец списка', () => {
  const state = stateWith('первая');
  assert.equal(state.tasks.length, 1);
  assert.equal(state.tasks[0]?.text, 'первая');
  assert.equal(state.tasks[0]?.done, false);
});

test('добавление отбрасывает пустой текст', () => {
  const state = stateWith('   ');
  assert.equal(state.tasks.length, 0);
});

test('добавление обрезает пробелы по краям', () => {
  const state = stateWith('  купить хлеб  ');
  assert.equal(state.tasks[0]?.text, 'купить хлеб');
});

test('задачи получают разные идентификаторы', () => {
  const state = stateWith('одна', 'две', 'три');
  const ids = state.tasks.map((task) => task.id);
  assert.equal(new Set(ids).size, 3);
});

test('отметка переключает выполнение задачи', () => {
  const state = stateWith('одна', 'две');
  const id = state.tasks[0]?.id;
  const toggled = toggleTask(state, id);
  assert.equal(toggled.tasks[0]?.done, true);
  assert.equal(toggled.tasks[1].done, false);
});

test('повторная отметка снимает выполнение', () => {
  const state = stateWith('одна');
  const id = state.tasks[0]?.id;
  const twice = toggleTask(toggleTask(state, id), id);
  assert.equal(twice.tasks[0]?.done, false);
});

test('отметка неизвестной задачи не трогает список', () => {
  const state = stateWith('одна');
  const untouched = toggleTask(state, 'task-999');
  assert.deepEqual(untouched.tasks, state.tasks);
});

test('удаление убирает задачу из списка', () => {
  const state = stateWith('одна', 'две');
  const removed = removeTask(state, state.tasks[0]?.id);
  assert.equal(removed.tasks.length, 1);
  assert.equal(removed.tasks[0]?.text, 'две');
});

test('счётчики считают открытые, выполненные и все', () => {
  const state = stateWith('одна', 'две', 'три');
  const done = toggleTask(state, state.tasks[0]?.id);
  const counts = countTasks(done.tasks);
  assert.deepEqual(counts, { open: 2, done: 1, total: 3 });
});

test('счётчики пустого списка равны нулю', () => {
  assert.deepEqual(countTasks(createState().tasks), { open: 0, done: 0, total: 0 });
});

test('идентификатор не переиспользуется после удаления', () => {
  let state = stateWith('одна', 'две');
  state = removeTask(state, state.tasks[0].id);
  state = addTask(state, 'три');
  const ids = state.tasks.map((task) => task.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('список не меняется на месте', () => {
  const state = stateWith('одна');
  const before = state.tasks;
  addTask(state, 'две');
  assert.equal(before.length, 1);
});
