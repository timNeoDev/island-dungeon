// Проверка правил: node test.js
const assert = require('assert');
const G = require('./core.js');

let seed = 1;
const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

// Лестница всегда достижима, ничего не стоит в стене или друг на друге.
for (let i = 0; i < 2000; i++) {
  const f = G.makeFloor(1 + (i % 40), rand);
  const start = f.py * G.W + f.px, stairs = f.sy * G.W + f.sx;
  assert(G.reachable(f.walls, start, stairs), 'лестница недостижима');
  const used = [start, stairs, ...f.monsters.concat(f.items).map(e => e.y * G.W + e.x)];
  assert.strictEqual(new Set(used).size, used.length, 'объекты наложились');
  assert(used.every(c => !f.walls.includes(c)), 'объект в стене');
}

// Остров: посадка, сбор, ожидание.
const s = G.newState();
assert(G.plant(s, 0, 'berry', 0));
assert(!G.harvest(s, 0, 59000, false));
assert(G.harvest(s, 0, 60000, false));
assert.strictEqual(s.food, 6);
assert(!G.plant(s, 0, 'pumpkin', 0), 'тыква должна быть закрыта');
assert(!G.upgrade(s, 'sword'), 'без ресурсов улучшать нельзя');

// Рыбалка и задания.
const f = G.newState();
assert(G.cast(f, 0, rand) && !G.reel(f, 1000, rand) && G.reel(f, 20000, rand));
assert.strictEqual(f.stats.fish, 1);
assert(!G.claim(f, 2), 'задание не выполнено');
f.stats.fish = 3;
assert(G.claim(f, 2));
assert.strictEqual(new Set(f.quests.map(q => q.type)).size, 3);

// Уход домой запоминает этаж.
const d = G.newState();
G.enter(d, 1, rand);
d.run.floor = 8; d.run.monsters = [];
assert(G.escape(d));
assert.strictEqual(d.checkpoint, 8);
assert(G.enter(d, 8, rand));
assert.strictEqual(G.restore({ v: 1, best: 7, checkpoint: 6 }).checkpoint, 8);
assert.strictEqual(G.restore({ v: 1, best: 7, checkpoint: 6, floorFix: true }).checkpoint, 6);

// Случайные ходы: состояние не ломается и переживает сохранение.
let t = G.newState(), deepest = 0;
for (let i = 0; i < 200000; i++) {
  if (!t.run) assert(G.enter(t, 1, rand));
  if (rand() < 0.05) G.eat(t);
  else G.step(t, ...[[1, 0], [-1, 0], [0, 1], [0, -1], [0, -1]][Math.floor(rand() * 5)], rand);
  if (t.run) assert(t.hp > 0);
  if (i % 1000 === 0) t = JSON.parse(JSON.stringify(t));
  deepest = Math.max(deepest, t.best);
}
for (const k of ['wood', 'stone', 'iron', 'gold', 'food']) assert(t[k] >= 0 && Number.isInteger(t[k]), k);
console.log('OK, случайный бот дошёл до этажа', deepest);
