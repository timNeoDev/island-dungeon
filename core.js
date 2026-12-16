// Правила игры без DOM: работает и в браузере, и в node (для проверки).
(function (root) {
  'use strict';

  const W = 7, H = 9;

  const CROPS = {
    berry:   { name: 'Ягоды', icon: '🫐', sec: 60,   food: 1, gold: 1,  floor: 0 },
    carrot:  { name: 'Морковь', icon: '🥕', sec: 600,  food: 4, gold: 6,  floor: 3 },
    pumpkin: { name: 'Тыква', icon: '🎃', sec: 3600, food: 12, gold: 30, floor: 8 },
  };

  const MONSTERS = [
    { icon: '🐀', name: 'Крыса',   hp: 4,  atk: 2, from: 1 },
    { icon: '🦇', name: 'Мышь',    hp: 6,  atk: 3, from: 2 },
    { icon: '🕷️', name: 'Паук',    hp: 10, atk: 4, from: 4 },
    { icon: '💀', name: 'Скелет',  hp: 16, atk: 6, from: 6 },
    { icon: '👻', name: 'Призрак', hp: 22, atk: 8, from: 11 },
    { icon: '👹', name: 'Огр',     hp: 34, atk: 11, from: 16 },
  ];

  function newState() {
    return {
      v: 1, floorFix: true, wood: 0, stone: 0, iron: 0, gold: 0, food: 5,
      sword: 1, armor: 0, house: 1, hp: 20,
      plots: Array.from({ length: 6 }, () => null),
      best: 0, checkpoint: 1, run: null, log: 'Посади ягоды и спустись в подземелье.',
      nextWood: 0, nextStone: 0,
      stats: { kills: 0, floors: 0, harvest: 0, fish: 0, gather: 0 },
      quests: ['kills', 'harvest', 'fish'].map(type => makeQuest(type, 0, 0)),
      fishing: null,
    };
  }

  // ---------- задания: выполнил одно, получил следующее, посложнее ----------
  const QUESTS = {
    kills:   { text: 'Победи монстров', base: 5, add: 3 },
    floors:  { text: 'Пройди этажи', base: 3, add: 2 },
    harvest: { text: 'Собери урожай', base: 6, add: 3 },
    fish:    { text: 'Поймай рыбу', base: 3, add: 2 },
    gather:  { text: 'Поработай топором и киркой', base: 6, add: 3 },
  };
  function makeQuest(type, level, from) {
    const q = QUESTS[type];
    return { type, level, from, goal: q.base + q.add * level, reward: 25 + 20 * level };
  }
  const progress = (s, q) => Math.min(q.goal, s.stats[q.type] - q.from);
  function claim(s, i) {
    const q = s.quests[i];
    if (!q || progress(s, q) < q.goal) return false;
    s.gold += q.reward;
    // Следующий тип: первый по кругу, которого нет среди активных.
    const types = Object.keys(QUESTS), used = s.quests.map(x => x.type);
    let k = types.indexOf(q.type);
    do { k = (k + 1) % types.length; } while (used.includes(types[k]));
    s.quests[i] = makeQuest(types[k], q.level + 1, s.stats[types[k]]);
    s.log = 'Задание выполнено: +' + q.reward + ' монет.';
    return true;
  }

  // ---------- рыбалка: клюнуло и ждёт, торопиться не надо ----------
  const CATCH = [
    { name: 'Карась', food: 2, gold: 0, p: 0.55 },
    { name: 'Окунь', food: 4, gold: 3, p: 0.28 },
    { name: 'Щука', food: 7, gold: 10, p: 0.13 },
    { name: 'Сундучок', food: 0, gold: 60, p: 0.04 },
  ];
  function cast(s, now, rand = Math.random) {
    if (s.fishing || s.run) return false;
    s.fishing = { ready: now + 4000 + Math.floor(rand() * 11000) };
    s.log = 'Поплавок в воде. Жди поклёвку.';
    return true;
  }
  function reel(s, now, rand = Math.random) {
    if (!s.fishing || now < s.fishing.ready) return false;
    let roll = rand();
    const c = CATCH.find(x => (roll -= x.p) < 0) || CATCH[0];
    s.food += c.food; s.gold += c.gold; s.stats.fish += 1; s.fishing = null;
    s.log = 'Улов: ' + c.name + (c.food ? ', +' + c.food + ' еды' : '') + (c.gold ? ', +' + c.gold + ' монет' : '') + '.';
    return true;
  }

  const maxHp = s => 20 + (s.house - 1) * 8;
  const attack = s => 2 + s.sword * 2;
  const defense = s => s.armor;

  // ---------- остров ----------
  const COSTS = {
    sword: s => ({ wood: 8 * s.sword, stone: 4 * s.sword, iron: s.sword > 2 ? (s.sword - 2) * 3 : 0 }),
    armor: s => ({ stone: 10 * (s.armor + 1), iron: s.armor > 1 ? (s.armor - 1) * 4 : 0, gold: 10 * (s.armor + 1) }),
    house: s => ({ wood: 20 * s.house, stone: 12 * s.house }),
    plot:  s => ({ wood: 15 * (s.plots.length - 5), gold: 25 * (s.plots.length - 5) }),
  };
  const canPay = (s, c) => Object.entries(c).every(([k, v]) => s[k] >= v);

  function upgrade(s, what) {
    if (s.run) return false;
    if (what === 'plot' && s.plots.length >= 18) return false;
    const c = COSTS[what](s);
    if (!canPay(s, c)) return false;
    for (const [k, v] of Object.entries(c)) s[k] -= v;
    if (what === 'plot') s.plots.push(null);
    else s[what] += 1;
    if (what === 'house') s.hp = maxHp(s);
    return true;
  }

  function plant(s, i, crop, now) {
    const c = CROPS[crop];
    if (!c || s.plots[i] || s.best < c.floor) return false;
    s.plots[i] = { crop, ready: now + c.sec * 1000 };
    return true;
  }

  function harvest(s, i, now, sell) {
    const p = s.plots[i];
    if (!p || now < p.ready) return false;
    const c = CROPS[p.crop];
    if (sell) s.gold += c.gold; else s.food += c.food;
    s.plots[i] = null;
    s.stats.harvest += 1;
    return true;
  }

  // Дерево и камень: можно брать раз в 30 секунд, растут вместе с домом.
  function gather(s, kind, now) {
    const key = kind === 'wood' ? 'nextWood' : 'nextStone';
    if (now < s[key]) return false;
    s[kind] += 2 + s.house;
    s[key] = now + 30000;
    s.stats.gather += 1;
    return true;
  }

  // ---------- подземелье ----------
  const rnd = (rand, n) => Math.floor(rand() * n);
  const at = (list, x, y) => list.find(e => e.x === x && e.y === y);
  const isWall = (run, x, y) => x < 0 || y < 0 || x >= W || y >= H || run.walls.includes(y * W + x);

  function reachable(walls, from, to) {
    const seen = new Set([from]), q = [from];
    while (q.length) {
      const c = q.shift();
      if (c === to) return true;
      const x = c % W, y = Math.floor(c / W);
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        const n = ny * W + nx;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(n) || walls.includes(n)) continue;
        seen.add(n); q.push(n);
      }
    }
    return false;
  }

  function makeFloor(floor, rand) {
    const start = (H - 1) * W + rnd(rand, W);
    const stairs = rnd(rand, W);
    let walls;
    do {
      walls = [];
      for (let i = 0; i < W * H; i++) if (i !== start && i !== stairs && rand() < 0.18) walls.push(i);
    } while (!reachable(walls, start, stairs));

    // Всё важное ставим только туда, куда можно дойти.
    const free = [];
    for (let i = 0; i < W * H; i++) {
      if (i !== start && i !== stairs && !walls.includes(i) && reachable(walls, start, i)) free.push(i);
    }
    const take = minRow => {
      const pool = free.filter(i => Math.floor(i / W) <= minRow);
      const from = pool.length ? pool : free;
      if (!from.length) return null;
      const i = from[rnd(rand, from.length)];
      free.splice(free.indexOf(i), 1);
      return { x: i % W, y: Math.floor(i / W) };
    };

    const monsters = [];
    const kinds = MONSTERS.map((m, k) => k).filter(k => MONSTERS[k].from <= floor).slice(-3);
    const scale = 1 + Math.max(0, floor - 12) * 0.07;
    const count = Math.min(2 + Math.floor(floor / 3), 6);
    for (let n = 0; n < count; n++) {
      const pos = take(H - 4);
      if (!pos) break;
      const k = kinds[rnd(rand, kinds.length)], m = MONSTERS[k];
      monsters.push({ ...pos, icon: m.icon, name: m.name, hp: Math.round(m.hp * scale), atk: Math.round(m.atk * scale) });
    }
    if (floor % 5 === 0) {
      const pos = take(3);
      if (pos) monsters.push({ ...pos, icon: '🐲', name: 'Страж', boss: true, hp: 10 + floor * 5, atk: 2 + Math.floor(floor * 0.8) });
    }

    const items = [];
    const types = ['wood', 'stone', 'stone', 'gold'];
    if (floor >= 4) types.push('iron', 'iron');
    for (let n = 0; n < 4; n++) {
      const pos = take(H - 2);
      if (!pos) break;
      const type = types[rnd(rand, types.length)];
      items.push({ ...pos, type, n: 2 + rnd(rand, 3) + Math.floor(floor / 3) });
    }

    return {
      floor, walls, monsters, items,
      px: start % W, py: H - 1,
      sx: stairs % W, sy: 0,
    };
  }

  function enter(s, floor, rand = Math.random) {
    if (s.run) return false;
    if (floor !== 1 && floor !== s.checkpoint) return false;
    s.hp = maxHp(s);
    s.run = { ...makeFloor(floor, rand), loot: { wood: 0, stone: 0, iron: 0, gold: 0 } };
    s.log = `Этаж ${floor}. Доберись до лестницы.`;
    return true;
  }

  function leave(s, keep) {
    const run = s.run;
    for (const [k, v] of Object.entries(run.loot)) s[k] += Math.floor(v * keep);
    s.run = null;
    s.hp = maxHp(s);
  }

  function monstersTurn(s) {
    const run = s.run;
    for (const m of run.monsters) {
      const dx = run.px - m.x, dy = run.py - m.y;
      const dist = Math.abs(dx) + Math.abs(dy);
      if (dist === 1) {
        const dmg = Math.max(1, m.atk - defense(s));
        s.hp -= dmg;
        s.log = `${m.name} бьёт: −${dmg}`;
        continue;
      }
      if (dist > 4) continue; // дальние монстры не замечают героя
      const steps = [[Math.sign(dx), 0], [0, Math.sign(dy)]];
      if (Math.abs(dy) > Math.abs(dx)) steps.reverse();
      for (const [sx, sy] of steps) {
        if (!sx && !sy) continue;
        const x = m.x + sx, y = m.y + sy;
        if (isWall(run, x, y) || at(run.monsters, x, y) || (x === run.px && y === run.py)) continue;
        if (x === run.sx && y === run.sy) continue;
        m.x = x; m.y = y;
        break;
      }
    }
    if (s.hp <= 0) {
      leave(s, 0.5);
      s.log = 'Тебя вынесли из подземелья. Половина добычи потеряна.';
    }
  }

  // Ход: dx/dy из {-1,0,1}; 0,0 значит «подождать».
  function step(s, dx, dy, rand = Math.random) {
    const run = s.run;
    if (!run) return false;
    if (dx || dy) {
      const x = run.px + dx, y = run.py + dy;
      if (isWall(run, x, y)) return false;
      const m = at(run.monsters, x, y);
      if (m) {
        const dmg = attack(s);
        m.hp -= dmg;
        s.log = `${m.name}: −${dmg}`;
        if (m.hp <= 0) {
          run.monsters.splice(run.monsters.indexOf(m), 1);
          const g = m.boss ? run.floor * 6 : 1 + Math.floor(run.floor / 4);
          run.loot.gold += g;
          s.stats.kills += 1;
          if (m.boss) run.loot.iron += run.floor;
          s.log = `${m.name} повержен. +${g} монет`;
        }
      } else {
        run.px = x; run.py = y;
        const it = at(run.items, x, y);
        if (it) {
          run.loot[it.type] += it.n;
          run.items.splice(run.items.indexOf(it), 1);
          s.log = `Нашёл: +${it.n}`;
        }
        if (x === run.sx && y === run.sy) {
          const next = run.floor + 1;
          s.stats.floors += 1;
          s.best = Math.max(s.best, run.floor);
          if (run.floor % 5 === 0) s.checkpoint = Math.max(s.checkpoint, next);
          s.run = { ...makeFloor(next, rand), loot: run.loot };
          s.log = `Этаж ${next}`;
          return true;
        }
      }
    }
    monstersTurn(s);
    return true;
  }

  function eat(s) {
    if (s.food < 1 || s.hp >= maxHp(s)) return false;
    s.food -= 1;
    s.hp = Math.min(maxHp(s), s.hp + 6);
    s.log = 'Перекусил: +6 здоровья.';
    if (s.run) monstersTurn(s);
    return true;
  }

  // Выйти с добычей можно только пока рядом нет монстров.
  function canEscape(s) {
    const r = s.run;
    return !!r && !r.monsters.some(m => Math.abs(m.x - r.px) + Math.abs(m.y - r.py) <= 2);
  }
  function escape(s) {
    if (!canEscape(s)) return false;
    // Ушёл сам: в следующий раз можно начать с этого же этажа.
    s.checkpoint = Math.max(s.checkpoint, s.run.floor);
    leave(s, 1);
    s.log = 'Вернулся домой со всей добычей.';
    return true;
  }

  function restore(saved) {
    const s = { ...newState(), ...saved };
    if (!saved.floorFix) {
      if (s.best) s.checkpoint = Math.max(s.checkpoint, s.best + 1);
      s.floorFix = true;
    }
    return s;
  }

  const api = {
    W, H, CROPS, COSTS, restore, newState, maxHp, attack, defense, canPay,
    upgrade, QUESTS, progress, claim, cast, reel, plant, harvest, gather, enter, step, eat, canEscape, escape, makeFloor, reachable,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Game = api;
})(this);
