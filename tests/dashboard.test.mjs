// Дашборд эксперимента: самодостаточная страница честности.
//
// Проверяется то, что видно снаружи: страница существует, открывается без
// сети (никаких внешних ссылок), несёт маркеры «не измерено», содержит
// графики и связана с главной страницей сайта.

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));

test('страница дашборда существует и самодостаточна', async () => {
  const page = await readFile(join(root, 'experiment.html'), 'utf8');
  assert.match(page, /Второе контролируемое сравнение/);
  assert.doesNotMatch(page, /src="https?:|href="https?:/);
});

test('дашборд различает неизмеренное и ноль', async () => {
  const page = await readFile(join(root, 'experiment.html'), 'utf8');
  assert.match(page, /не измерено/);
  assert.match(page, /н\/и/);
  assert.match(page, /Preregistered пороги/);
});

test('дашборд содержит графики и вшитые данные', async () => {
  const page = await readFile(join(root, 'experiment.html'), 'utf8');
  assert.ok(page.match(/<svg/g).length >= 4);
  assert.match(page, /id="experiment-data"/);
});

test('снимок данных валиден и свеж', async () => {
  const status = JSON.parse(await readFile(join(root, 'experiment-status.json'), 'utf8'));
  assert.equal(status.schema_version, 1);
  assert.equal(status.comparison_id, '2026-12-03-protocol-vs-checklist-repeat');
  assert.equal(status.experiment.arms_accepted, 9);
  assert.ok(status.generated_at);
  assert.ok(status.source.lab_sha);
});

test('главная страница ссылается на дашборд', async () => {
  const index = await readFile(join(root, 'index.html'), 'utf8');
  assert.match(index, /href="experiment\.html"/);
});
