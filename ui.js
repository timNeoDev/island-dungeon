(function () {
  'use strict';
  const G = window.Game;
  const KEY = 'island-dungeon';
  const $ = id => document.getElementById(id);

  let s = load();
  let tab = 'farm';
  let crop = 'berry';
  let leftHand = localStorage.getItem(KEY + '-left') === '1';

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && saved.v === 1) return G.restore(saved);
    } catch (e) { /* испорченное сохранение: начинаем заново */ }
    return G.newState();
  }
  const save = () => localStorage.setItem(KEY, JSON.stringify(s));

  const img = window.sprite;
  const ICON = Object.fromEntries(['wood', 'stone', 'iron', 'gold', 'food', 'heart', 'sword', 'shield'].map(k => [k, img(k)]));
  const MOB = { 'Крыса': 'rat', 'Мышь': 'bat', 'Паук': 'spider', 'Скелет': 'skeleton', 'Призрак': 'ghost', 'Огр': 'ogre', 'Страж': 'dragon',
    'Волк': 'wolf', 'Слизень': 'slime', 'Бес': 'imp', 'Голем': 'golem' };
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  let syncedAt = 0, netError = '';

  // Отправляем свой результат и забираем таблицу. Без сети тихо пробуем позже.
  async function sync(force) {
    if (!window.Net.enabled || !s.name || !navigator.onLine || (!force && Date.now() - syncedAt < 30000)) return;
    syncedAt = Date.now();
    try {
      const ghost = s.ghostOut;
      const board = await window.Net.sync(s, today());
      if (s.ghostOut === ghost) s.ghostOut = null;
      s.board = board;
      s.ghosts = board.ghosts;
      netError = '';
      save();
    } catch (e) {
      netError = 'Таблица не отвечает, попробую позже.';
    }
    if (tab === 'friends' && !s.run) render();
  }
  const price = c => Object.entries(c).filter(([, v]) => v).map(([k, v]) => `${v}${ICON[k]}`).join(' ');
  const left = ms => {
    const sec = Math.ceil(ms / 1000);
    return sec >= 60 ? `${Math.ceil(sec / 60)} мин` : `${sec} с`;
  };

  function el(tag, props = {}, ...kids) {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  }
  const chip = (html, cls = 'chip') => el('span', { className: cls, innerHTML: html });
  const btn = (html, onclick, extra = {}) => el('button', { innerHTML: html, onclick, ...extra });

  function act(fn) {
    return () => { const was = !!s.run; fn(); save(); render(); if (was && !s.run) sync(true); };
  }

  function renderTop() {
    const r = s.run;
    const parts = r
      ? [`${ICON.heart}${s.hp}/${G.maxHp(s)}`, `${ICON.sword}${G.attack(s)}`, `${ICON.shield}${G.defense(s)}`, `${ICON.food}${G.foodLeft(s)}`,
         (r.daily ? 'Карта дня · ' : '') + `Этаж ${r.floor}`, 'Сумка: ' + (price(r.loot) || 'пусто')]
      : ['wood', 'stone', 'iron', 'gold', 'food'].map(k => `${ICON[k]}${s[k]}`);
    $('top').replaceChildren(...parts.map(t => chip(t)));
  }

  // Картинка острова: дом растёт вместе с уровнем, поплавок виден во время рыбалки.
  function scene() {
    const home = 44 + Math.min(s.house, 8) * 5;
    const bite = s.fishing && Date.now() >= s.fishing.ready;
    const box = el('div', { className: 'scene', innerHTML:
      `<i class="sun"></i><i class="cloud c1"></i><i class="cloud c2"></i>
       <div class="land"></div>
       <div class="on tree">${img('tree')}</div>
       <div class="on home" style="width:${home}px">${img('house')}</div>
       <div class="on hero">${img('hero')}</div>
       <div class="on rock">${img('rock')}</div>
       <div class="sea"></div>
       ${s.fishing ? `<i class="float${bite ? ' bite' : ''}"></i>` : ''}
       <b>Рекорд: этаж ${s.best}</b>` });
    // Экран перерисовывается каждую секунду, поэтому анимации продолжаем с текущего момента.
    box.style.setProperty('--t', `-${(Date.now() % 3600000) / 1000}s`);
    return box;
  }

  function farmView() {
    const now = Date.now();
    const plots = el('div', { className: 'plots' }, ...s.plots.map((p, i) => {
      if (!p) return btn('<span class="plus">+</span><small>посадить</small>', act(() => G.plant(s, i, crop, Date.now())), { className: 'plot' });
      const ready = now >= p.ready;
      return btn(`${img(ready ? p.crop : 'sprout')}<small>${ready ? 'собрать' : left(p.ready - now)}</small>`,
        act(() => G.harvest(s, i, Date.now(), false)), { className: 'plot' + (ready ? ' ready' : '') });
    }));

    const seeds = el('div', { className: 'row three' }, ...Object.entries(G.CROPS).map(([id, c]) => {
      const locked = s.best < c.floor;
      return btn(`${img(id)}${c.name}<small>${locked ? 'с этажа ' + c.floor : left(c.sec * 1000) + ' · еда ' + c.food}</small>`,
        () => { crop = id; render(); }, { disabled: locked, className: crop === id ? 'on' : '' });
    }));

    const work = el('div', { className: 'row' }, ...[['wood', 'tree', 'Рубить', s.nextWood], ['stone', 'rock', 'Долбить', s.nextStone]].map(([k, pic, name, next]) =>
      btn(`${img(pic)}${name}<small>${now < next ? left(next - now) : '+' + (2 + s.house) + ICON[k]}</small>`,
        act(() => G.gather(s, k, Date.now())), { disabled: now < next })));

    const bite = s.fishing && now >= s.fishing.ready;
    const fish = !s.fishing
      ? btn(`${img('fish')}Закинуть удочку`, act(() => G.cast(s, Date.now())), { className: 'water' })
      : btn(`${img('fish')}${bite ? 'Клюёт! Подсечь' : 'Ждём поклёвку…'}`, act(() => G.reel(s, Date.now())), { className: 'water' + (bite ? ' bite' : ''), disabled: !bite });

    const sellable = s.plots.map((p, i) => i).filter(i => s.plots[i] && now >= s.plots[i].ready);
    const sell = btn(`${ICON.gold}Продать урожай (${sellable.length})`,
      act(() => sellable.forEach(i => G.harvest(s, i, Date.now(), true))), { disabled: !sellable.length, className: 'primary' });

    return el('div', { className: 'scroll' }, scene(), plots, seeds, sell, fish, work);
  }

  function buildView() {
    const items = [
      ['sword', 'sword', 'Меч', `урон ${G.attack(s)} → ${G.attack(s) + 2}`],
      ['armor', 'shield', 'Броня', `защита ${s.armor} → ${s.armor + 1}`],
      ['house', 'house', 'Дом', `здоровье ${G.maxHp(s)} → ${G.maxHp(s) + 8}, больше дерева и камня`],
      ['plot', 'sprout', 'Новая грядка', `${s.plots.length} из 18`],
    ];
    return el('div', { className: 'scroll' }, ...items.map(([id, pic, name, info]) => {
      const max = id === 'plot' && s.plots.length >= 18;
      const cost = G.COSTS[id](s);
      return btn(`${img(pic)}<span><b>${name}</b><small>${info}</small><small class="cost">${max ? 'максимум' : price(cost)}</small></span>`,
        act(() => { if (G.upgrade(s, id)) s.log = `${name}: улучшено.`; }), { className: 'card', disabled: max || !G.canPay(s, cost) });
    }));
  }

  function questsView() {
    return el('div', { className: 'scroll' }, ...s.quests.map((q, i) => {
      const done = G.progress(s, q), full = done >= q.goal;
      return btn(`${img('scroll')}<span><b>${G.QUESTS[q.type].text}</b><i class="bar"><i style="width:${done / q.goal * 100}%"></i></i>
        <small>${done} из ${q.goal} · награда ${q.reward}${ICON.gold}${full ? ' · забрать!' : ''}</small></span>`,
        act(() => G.claim(s, i)), { className: 'card' + (full ? ' done' : ''), disabled: !full });
    }));
  }

  function diveView() {
    const floors = [...new Set([1, s.checkpoint])];
    const played = s.daily && s.daily.day === today();
    return el('div', { className: 'scroll' },
      btn(`${img('crown')}Карта дня<small>${played ? 'сегодня пройдено до этажа ' + s.daily.floor : 'одна попытка, у всех одна и та же'}</small>`,
        act(() => G.enterDaily(s, today())), { className: 'water', disabled: !!played }),
      el('p', { className: 'note', textContent: 'Свайпай или жми стрелки. Монстры ходят только после тебя. Уйти с добычей можно, когда рядом никого. Если умрёшь, потеряешь половину.' }),
      ...floors.map(f => btn(`${img('ladder')}Спуститься на этаж ${f}`, act(() => G.enter(s, f)), { className: 'primary' })),
      btn(`Кнопки движения: ${leftHand ? 'слева' : 'справа'}<small>переключить под свою руку</small>`, () => {
        leftHand = !leftHand;
        localStorage.setItem(KEY + '-left', leftHand ? '1' : '0');
        render();
      }));
  }

  function friendsView() {
    const box = el('div', { className: 'scroll' });
    const note = text => el('p', { className: 'note', textContent: text });
    if (!window.Net.enabled) {
      box.append(note('Таблица друзей ещё не подключена.'));
      return box;
    }
    const table = (title, rows) => {
      box.append(el('h3', { textContent: title }));
      if (!rows || !rows.length) box.append(note('Пока пусто.'));
      else rows.forEach((r, i) => box.append(el('div', { className: 'rank' + (r.name === s.name ? ' me' : '') },
        el('b', { textContent: i + 1 }), el('span', { textContent: r.name }),
        el('small', { textContent: `этаж ${r.floor} · монстры ${r.kills}${r.fish === undefined ? '' : ' · рыба ' + r.fish}` }))));
    };
    if (s.name) {
      table('Карта дня', s.board && s.board.day === today() ? s.board.daily : []);
      table('За всё время', s.board && s.board.top);
      if (netError || !navigator.onLine) box.append(note(netError || 'Нет сети: показана последняя загруженная таблица.'));
    }
    const input = el('input', { value: s.name, maxLength: 16, placeholder: 'Твой ник' });
    box.append(el('div', { className: 'row' }, input, btn(s.name ? 'Сменить ник' : 'Войти в таблицу', () => {
      const name = input.value.trim().slice(0, 16);
      input.blur();
      if (!name) return;
      s.name = name;
      s.id = s.id || window.Net.newId();
      save(); render(); sync(true);
    }, { className: 'primary' })));
    return box;
  }

  let last = { hp: 0, mobs: new Map(), floor: 0 };
  function boardView() {
    const r = s.run;
    const view = $('view');
    const board = el('div', { id: 'board', className: 'z' + G.zoneOf(r.floor) });
    const size = Math.max(24, Math.floor(Math.min(view.clientWidth / G.W, view.clientHeight / G.H)) - 3);
    board.style.gridTemplateColumns = `repeat(${G.W}, ${size}px)`;
    const same = last.floor === r.floor;
    const mobs = new Map();
    for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) {
      const c = el('div', { className: 'cell' + ((x + y) % 2 ? ' alt' : '') });
      const m = r.monsters.find(e => e.x === x && e.y === y);
      const it = r.items.find(e => e.x === x && e.y === y);
      if (r.walls.includes(y * G.W + x)) c.classList.add('wall');
      else if (x === r.px && y === r.py) {
        c.innerHTML = img('hero');
        if (same && s.hp < last.hp) { c.classList.add('hit'); c.append(el('em', { textContent: s.hp - last.hp })); }
      } else if (m) {
        c.innerHTML = img(MOB[m.name] || 'rat');
        c.append(el('small', { textContent: m.hp }));
        // Монстр мог не двигаться после удара, поэтому сравниваем по клетке и имени.
        const key = `${m.name}:${x}:${y}`, before = last.mobs.get(key);
        mobs.set(key, m.hp);
        if (same && before > m.hp) { c.classList.add('hit'); c.append(el('em', { textContent: m.hp - before })); }
      } else if (it) c.innerHTML = ICON[it.type];
      else if (x === r.sx && y === r.sy) { c.innerHTML = img('ladder'); c.classList.add('exit'); }
      else {
        const g = (r.ghosts || []).find(e => e.x === x && e.y === y);
        if (g) { c.innerHTML = img('ghost'); c.classList.add('friend'); c.append(el('u', { textContent: g.name })); }
      }
      board.append(c);
    }
    last = { hp: s.hp, mobs, floor: r.floor };
    return board;
  }

  function move(dx, dy) {
    if (!s.run) return;
    if (G.step(s, dx, dy)) { save(); render(); if (!s.run) sync(true); }
  }

  function renderControls() {
    if (!s.run) {
      $('controls').replaceChildren(el('div', { className: 'tabs' }, ...[['farm', img('tree') + 'Остров'], ['build', img('house') + 'Стройка'], ['quests', img('scroll') + 'Дела'], ['friends', img('crown') + 'Друзья'], ['dive', img('ladder') + 'Вглубь']]
        .map(([id, name]) => btn(name, () => { tab = id; render(); if (id === 'friends') sync(); }, { className: tab === id ? 'on' : '' }))));
      return;
    }
    if (s.run.choice) {
      $('controls').replaceChildren(...s.run.choice.map(id =>
        btn(`${G.RELICS[id].name}<small>${G.RELICS[id].text}</small>`, act(() => G.pick(s, id)), { className: 'water' })));
      return;
    }
    const gap = () => el('span');
    const pad = el('div', { className: 'pad' },
      gap(), btn('▲', () => move(0, -1)), gap(),
      btn('◀', () => move(-1, 0)), btn('Ждать', () => move(0, 0), { className: 'wait' }), btn('▶', () => move(1, 0)),
      gap(), btn('▼', () => move(0, 1)), gap());
    const actions = el('div', { className: 'actions' },
      btn(`${ICON.food} Есть`, act(() => G.eat(s)), { disabled: G.foodLeft(s) < 1 || s.hp >= G.maxHp(s) }),
      btn(G.canEscape(s) ? 'Домой' : 'Монстр рядом', act(() => G.escape(s)), { disabled: !G.canEscape(s), className: 'primary' }));
    $('controls').replaceChildren(el('div', { className: 'dungeon-controls' + (leftHand ? ' left' : '') }, actions, pad));
  }

  function render() {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return; // не закрываем клавиатуру
    const oldScroll = $('view').querySelector('.scroll');
    const pos = oldScroll && oldScroll.dataset.tab === tab ? oldScroll.scrollTop : null;
    renderTop();
    $('log').textContent = s.log;
    renderControls();
    $('view').replaceChildren();
    document.body.classList.toggle('deep', !!s.run);
    const views = { farm: farmView, build: buildView, quests: questsView, friends: friendsView, dive: diveView };
    const node = s.run ? boardView() : views[tab]();
    node.dataset.tab = tab;
    $('view').append(node);
    if (pos !== null) node.scrollTop = pos;
  }

  let start = null;
  $('view').addEventListener('pointerdown', e => { start = [e.clientX, e.clientY]; });
  $('view').addEventListener('pointerup', e => {
    if (!start || !s.run) return;
    const dx = e.clientX - start[0], dy = e.clientY - start[1];
    start = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) move(Math.sign(dx), 0); else move(0, Math.sign(dy));
  });
  window.addEventListener('keydown', e => {
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (d) move(...d);
  });
  window.addEventListener('resize', render);
  // Обновляем таймеры на острове раз в секунду, не трогая экран во время касания.
  let touching = false;
  window.addEventListener('pointerdown', () => { touching = true; });
  window.addEventListener('pointerup', () => { touching = false; });
  window.addEventListener('pointercancel', () => { touching = false; });
  let scrolled = 0;
  $('view').addEventListener('scroll', () => { scrolled = Date.now(); }, true);
  setInterval(() => { if (!touching && Date.now() - scrolled > 1200 && !s.run && tab === 'farm') render(); }, 1000);

  window.addEventListener('online', () => sync(true));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });

  render();
  sync(true);
  if ('serviceWorker' in navigator) {
    // Приехала новая версия: перезагружаемся сами (прогресс уже сохранён).
    const updating = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) location.reload(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  }
})();
