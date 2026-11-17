// Страница: разметка, связь со скриптом и раздача по HTTP.
//
// Проверяется то, что видно снаружи: страница отдаётся сервером, в ней есть
// поле ввода, кнопки фильтров, список и кнопка выгрузки, а скрипт страницы
// подключён как модуль.

import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

let server;
let origin;

before(async () => {
  server = createServer((request, response) => {
    const requested = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const relative = normalize(requested === '/' ? '/index.html' : requested).replace(/^(\.\.[/\\])+/, '');
    const file = join(root, relative);
    if (!file.startsWith(root)) {
      response.writeHead(403).end('forbidden');
      return;
    }
    readFile(file).then(
      (body) => {
        response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
        response.end(body);
      },
      () => {
        response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        response.end('not found');
      },
    );
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

const html = () => readFile(join(root, 'index.html'), 'utf8');

test('страница отдаётся сервером как HTML', async () => {
  const response = await fetch(`${origin}/`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') ?? '', /text\/html/);
});

test('в странице есть поле ввода и форма', async () => {
  const page = await html();
  assert.match(page, /id="task-form"/);
  assert.match(page, /id="task-input"/);
});

test('в странице есть список и место под сводку', async () => {
  const page = await html();
  assert.match(page, /id="task-list"/);
  assert.match(page, /id="summary"/);
});

test('в странице есть все три фильтра', async () => {
  const page = await html();
  for (const filter of ['all', 'open', 'done']) {
    assert.match(page, new RegExp(`data-filter="${filter}"`));
  }
});

test('в странице есть кнопка выгрузки', async () => {
  const page = await html();
  assert.match(page, /id="export"/);
});

test('скрипт страницы подключён как модуль', async () => {
  const page = await html();
  assert.match(page, /<script type="module" src="src\/app\.js">/);
});

test('стили страницы подключены и не пусты', async () => {
  const page = await html();
  assert.match(page, /href="styles\.css"/);
  const styles = await readFile(join(root, 'styles.css'), 'utf8');
  assert.ok(styles.trim().length > 0);
});

test('сервер отдаёт модуль логики', async () => {
  const response = await fetch(`${origin}/src/tasks.js`);
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.match(body, /export function addTask/);
});

test('сервер отдаёт стили', async () => {
  const response = await fetch(`${origin}/styles.css`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') ?? '', /text\/css/);
});

test('сервер отдаёт ту же страницу, что лежит на диске', async () => {
  const response = await fetch(`${origin}/`);
  assert.equal(await response.text(), await html());
});

test('отсутствующий файл даёт 404', async () => {
  const response = await fetch(`${origin}/src/nothing-here.js`);
  assert.equal(response.status, 404);
});

test('скрипт страницы использует правила из модуля логики', async () => {
  const script = await readFile(join(root, 'src/app.js'), 'utf8');
  assert.match(script, /from '\.\/tasks\.js'/);
  for (const rule of ['addTask', 'toggleTask', 'filterTasks', 'saveTasks', 'loadTasks']) {
    assert.match(script, new RegExp(`\\b${rule}\\b`));
  }
});
