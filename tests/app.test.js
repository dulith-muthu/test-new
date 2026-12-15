const test = require("node:test");
const assert = require("node:assert/strict");
const {
  STORAGE_KEY,
  createInitialState,
  updateCount,
  toggleTheme,
  addTask,
  toggleTask,
  removeTask,
  clearCompleted,
  loadState,
} = require("../app.js");
const { createServer, resolveSafePath } = require("../server.js");

test("updateCount increments, decrements, and resets", () => {
  let state = createInitialState();
  state = updateCount(state, 1);
  state = updateCount(state, 2);
  assert.equal(state.count, 3);
  state = updateCount(state, -1);
  assert.equal(state.count, 2);
  state = updateCount(state, null);
  assert.equal(state.count, 0);
});

test("toggleTheme switches between light and dark", () => {
  let state = createInitialState();
  assert.equal(state.theme, "light");
  state = toggleTheme(state);
  assert.equal(state.theme, "dark");
  state = toggleTheme(state);
  assert.equal(state.theme, "light");
});

test("task lifecycle: add, toggle, clearCompleted, remove", () => {
  let state = createInitialState();
  state = addTask(state, "   ");
  assert.equal(state.tasks.length, 0);

  state = addTask(state, "Write tests", "t1");
  state = addTask(state, "Push to GitHub", "t2");
  assert.equal(state.tasks.length, 2);

  state = toggleTask(state, "t1");
  assert.equal(state.tasks[0].completed, true);
  assert.equal(state.tasks[1].completed, false);

  state = clearCompleted(state);
  assert.equal(state.tasks.length, 1);
  assert.equal(state.tasks[0].id, "t2");

  state = removeTask(state, "t2");
  assert.equal(state.tasks.length, 0);
});

test("loadState handles valid and invalid storage payloads", () => {
  const validStorage = {
    getItem: (key) =>
      key === STORAGE_KEY
        ? JSON.stringify({ count: 5, theme: "dark", tasks: [{ id: "1", title: "Hi", completed: false }] })
        : null,
  };
  const loaded = loadState(validStorage);
  assert.equal(loaded.count, 5);
  assert.equal(loaded.theme, "dark");
  assert.equal(loaded.tasks.length, 1);

  const brokenStorage = {
    getItem: () => "{not-json",
  };
  assert.deepEqual(loadState(brokenStorage), createInitialState());
});

test("resolveSafePath blocks path traversal", () => {
  assert.equal(resolveSafePath("/../../etc/passwd"), null);
  assert.ok(resolveSafePath("/").endsWith("index.html"));
});

test("HTTP server serves index.html and 404s on missing routes", async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const homeRes = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(homeRes.status, 200);
    const html = await homeRes.text();
    assert.match(html, /<title>Test Web App<\/title>/);

    const missingRes = await fetch(`http://127.0.0.1:${port}/does-not-exist.txt`);
    assert.equal(missingRes.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
