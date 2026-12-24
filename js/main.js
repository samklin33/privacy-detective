(function () {
  'use strict';
  const E = window.Engine, A = window.Art, T = window.TEXT;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const app = $('#app'), overlay = $('#overlay');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const seedArg = /[?&]seed=(\d+)/.exec(location.search);
  const rng = seedArg ? E.makeRng(+seedArg[1]) : Math.random;
  const NAME = { jian: '阿簡', wang: '旺伯' };
  E.RESIDENTS.forEach((r) => { NAME[r.id] = r.name; });
  const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace('-', '−');

  /* ---------- 進度（沙箱裡可能不能存，存不了就算了） ---------- */
  const KEY = 'gossip-detective-v1';
  let done = {};
  try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { done = {}; }
  function markDone(i) { done[i] = 1; try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (_) { /* 不存 */ } }

  /* ---------- 音效：預設關閉，點了才建立 ---------- */
  let ac = null, soundOn = false;
  function tone(freq, t, len, type, vol, to) {
    if (!soundOn || !ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + len);
    g.gain.setValueAtTime(vol || 0.05, s); g.gain.exponentialRampToValueAtTime(0.0001, s + len);
    o.connect(g).connect(ac.destination); o.start(s); o.stop(s + len);
  }
  const sfx = {
    tap: () => tone(520, 0, 0.06), ask: () => { tone(300, 0, 0.08); tone(420, 0.08, 0.1); }, no: () => tone(170, 0, 0.3, 'sawtooth', 0.05, 90),
    pop: () => tone(500 + rng2() * 500, 0, 0.05, 'triangle', 0.05), fart: () => { tone(120, 0, 0.5, 'sawtooth', 0.08, 55); tone(95, 0.12, 0.5, 'square', 0.03, 48); },
    win: () => [523, 659, 784, 1047].forEach((q, i) => tone(q, i * 0.1, 0.22, 'square', 0.05))
  };
  const rng2 = Math.random; // 只給裝飾用，不吃遊戲亂數
  $('#soundBtn').addEventListener('click', () => {
    soundOn = !soundOn;
    if (soundOn) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (_) { soundOn = false; } }
    $('#soundBtn').textContent = '聲音：' + (soundOn ? '開' : '關'); $('#soundBtn').setAttribute('aria-pressed', soundOn); sfx.win();
  });

  /* ---------- 共用畫面 ---------- */
  let cleanup = null, timer = null;
  function leave() { if (cleanup) cleanup(); cleanup = null; clearInterval(timer); closeOverlay(); }
  function layout(i, stage, hideSay) {
    leave();
    document.body.className = 'in-case case-' + (i + 1);
    $('#caseName').textContent = T.cases[i].no + '　' + T.cases[i].name;
    app.innerHTML = `<section class="stage" id="stage">${stage}</section>
      <section class="dock" id="dock"><div class="say" ${hideSay ? 'hidden' : ''}>${A.portrait('wang', 'idle', 'say-face')}<p class="bubble" id="bubble" aria-live="polite"></p></div><div class="actions" id="actions"></div></section>
      <section class="notes" id="notes"></section>`;
    window.scrollTo(0, 0);
  }
  function say(text, who, mood) {
    const b = $('#bubble'); if (!b) return;
    b.innerHTML = text; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    $('.say-face').outerHTML = who === 'cat' ? `<svg class="say-face" viewBox="-14 -6 92 78" aria-hidden="true">${A.cat()}</svg>` : A.portrait(who || 'wang', mood || 'idle', 'say-face');
  }
  const actions = (html) => { $('#actions').innerHTML = html; };
  const notes = (html) => { $('#notes').innerHTML = html; };
  const on = (sel, fn, el) => { const n = $(sel, el); if (n) n.addEventListener('click', fn); };
  function setMood(g, id, mood) { const a = $(g); if (a) a.innerHTML = A.person(id, mood); }

  let lastFocus = null;
  function openOverlay(html, cls) {
    lastFocus = document.activeElement;
    overlay.className = cls || ''; overlay.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`; overlay.hidden = false;
    document.body.classList.add('locked'); overlay.scrollTop = 0; $('.sheet', overlay).focus({ preventScroll: true });
  }
  function closeOverlay() {
    if (overlay.hidden) return;
    overlay.hidden = true; overlay.innerHTML = ''; document.body.classList.remove('locked');
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  overlay.addEventListener('click', (ev) => { if (ev.target === overlay && overlay.classList.contains('closable')) closeOverlay(); });
  document.addEventListener('keydown', (ev) => {
    if (overlay.hidden) return;
    if (ev.key === 'Escape' && overlay.classList.contains('closable')) closeOverlay();
    if (ev.key === 'Tab') {
      const f = $$('button, a[href], summary', overlay); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (ev.shiftKey && (document.activeElement === first || document.activeElement.classList.contains('sheet'))) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    }
  });

  // 破案頭版
  function frontPage(i, o) {
    markDone(i); sfx.win();
    const last = i === 5;
    openOverlay(`<article class="paper">
      <div class="paper-top"><span>第 ${i + 1} 期</span><strong>八卦週報</strong><span>售價<br>一個布丁</span></div>
      <h2 class="headline">${o.headline}</h2>
      <div class="paper-art"><div class="burst"></div>${o.art || A.portrait(o.face, o.mood || 'guilty', 'paper-face')}<span class="flash">${o.flash || '獨家'}</span></div>
      <p class="quote">${o.quote}</p>
      <div class="trick"><b>${o.trick}</b><p>${o.lesson}</p></div>
      ${o.extra ? `<p class="stat">${o.extra}</p>` : ''}
      <div class="row">${o.more ? `<button type="button" class="btn ghost" id="fpMore">${o.more}</button>` : ''}<button type="button" class="btn" id="fpNext">${last ? '回公寓大門' : '下一案：' + T.cases[i + 1].name}</button></div>
    </article>`, 'front');
    on('#fpNext', () => { closeOverlay(); last ? home() : CASES[i + 1](); });
    on('#fpMore', closeOverlay);
  }

  /* ---------- 首頁 ---------- */
  function home() {
    leave();
    document.body.className = 'at-home';
    $('#caseName').textContent = '';
    const next = [0, 1, 2, 3, 4, 5].find((i) => !done[i]);
    app.innerHTML = `<section class="stage" id="stage">${A.building(E.RESIDENTS)}</section>
      <section class="cover">
        <h1><span>八卦</span><span>偵探社</span></h1>
        <div class="notice"><svg viewBox="0 0 100 78" aria-hidden="true">${A.pudding}</svg><p><b>公告</b>誰偷吃冰箱裡的布丁？<br>上面有寫名字！<em>寫了三次！</em></p></div>
        <p class="pitch">管理室只肯說「幾個」，不肯說「是誰」。<br>沒關係，我們會算。</p>
        <button type="button" class="btn big" id="startBtn">${next === undefined ? '再抓一次布丁賊' : next === 0 ? '接案！' : '繼續：' + T.cases[next].name}</button>
        <ol class="toc">${T.cases.map((q, i) => `<li><button type="button" data-case="${i}">${A.portrait(q.face, done[i] ? 'guilty' : 'idle')}<span><b>${q.name}</b><small>${q.tease}</small></span>${done[i] ? '<i class="stamp">破案</i>' : ''}</button></li>`).join('')}</ol>
        <p class="tiny">住戶、大樓、布丁都是虛構的。</p>
      </section>`;
    window.scrollTo(0, 0);
    on('#startBtn', () => { sfx.tap(); CASES[next === undefined ? 0 : next](); });
    $$('[data-case]').forEach((b) => b.addEventListener('click', () => { sfx.tap(); CASES[+b.dataset.case](); }));
    $$('.win').forEach((w) => { w.setAttribute('aria-label', '開關燈：' + w.getAttribute('aria-label')); bindWin(w, () => { toggleWin(w); sfx.tap(); }); });
  }
  function bindWin(w, fn) {
    w.addEventListener('click', fn);
    w.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fn(); } });
  }
  function toggleWin(w, force) {
    const lit = force === undefined ? !w.classList.contains('on') : force;
    w.classList.toggle('on', lit); w.setAttribute('aria-pressed', lit); return lit;
  }
  function winMood(id, mood) { const a = $(`.win[data-id="${id}"] .who-art`); if (a) a.innerHTML = A.person(id, mood); }

  /* ---------- 第一案 ---------- */
  function case1() {
    const g = E.newPuddingCase(rng), slips = []; let mode = 'ask', refusals = 0, hints = 0, misses = 0, solved = false;
    layout(0, A.building(E.RESIDENTS));
    say('我是管理員，嘴巴很緊。我不能說<b>是誰</b>，只能說<b>有幾個</b>。');
    const group = () => $$('.win.on').map((w) => w.dataset.id);
    function draw() {
      const n = group().length;
      document.body.classList.toggle('accusing', mode === 'accuse');
      actions(mode === 'ask'
        ? `<p class="how">點窗戶開關燈，<b>亮燈的</b>就是你要問的人。</p><button type="button" class="btn" id="ask">亮燈的 ${n} 戶，有幾個偷吃？</button><div class="row"><button type="button" class="btn red" id="acc">我知道是誰了</button><button type="button" class="btn ghost" id="hint">問貓</button></div>`
        : `<p class="how alarm">直接點犯人的窗戶！</p><button type="button" class="btn ghost" id="back">等等，我再想想</button>`);
      on('#ask', ask); on('#acc', () => { mode = 'accuse'; sfx.ask(); draw(); }); on('#back', () => { mode = 'ask'; draw(); }); on('#hint', hint);
    }
    function ask() {
      if (solved) return;
      const ids = group(), a = g.ask(ids);
      if (a.refused) { sfx.no(); say(ids.length ? E.pick(rng2, T.refuse) : '整棟燈都關了，你是要問鬼喔？', 'wang', 'angry'); refusals++; return; }
      sfx.ask(); slips.unshift({ ids, count: a.count });
      say(a.count ? `這 ${a.n} 戶裡面，有 <b class="num">1</b> 個。我什麼都沒說喔。` : `這 ${a.n} 戶裡面，<b class="num">0</b> 個。清清白白。`);
      slipView();
    }
    function slipView() {
      const hit = slips.length > 1 && slips[0].count !== slips[1].count && Math.abs(slips[0].ids.length - slips[1].ids.length) === 1 &&
        slips[0].ids.concat(slips[1].ids).filter((x) => !(slips[0].ids.includes(x) && slips[1].ids.includes(x))).length === 1;
      notes(`<h2>小抄</h2>${hit ? '<p class="aha">咦，這兩張只差一戶，數字卻變了……</p>' : ''}<div class="slips">${slips.slice(0, 8).map((s, k) => `<div class="slip ${k < 2 && hit ? 'hot' : ''}"><div class="mini">${E.IDS.map((id) => `<i class="${s.ids.includes(id) ? 'lit' : ''}"></i>`).join('')}</div><b>${s.count}</b><small>個</small></div>`).join('')}</div>`);
    }
    function hint() {
      const h = ['喵。先問全棟，再關掉一戶的燈，問第二次。', '喵。兩次數字一減，少掉的那個人就露餡了。', '喵。數字變成 0 的時候，看看你剛剛關了誰的燈。一次關三戶比較快。'];
      say(h[Math.min(hints++, 2)], 'cat');
    }
    $$('.win').forEach((w) => bindWin(w, () => {
      if (solved) return; const id = w.dataset.id;
      if (mode === 'ask') { toggleWin(w); sfx.tap(); draw(); return; }
      mode = 'ask'; draw();
      if (id === g.thief) {
        solved = true; toggleWin(w, true); winMood(id, 'guilty'); w.classList.add('caught'); say('我什麼都沒說喔！是你自己算的！', 'wang', 'shock');
        const [h, q] = T.pudding[id];
        frontPage(0, { headline: h, face: id, flash: '抓到了', quote: `「${q}」`, trick: '相減就露餡', lesson: '兩個「無害」的數字一相減，一個人的秘密就掉出來。行話叫差分攻擊。', extra: `你問了 ${slips.length} 次${misses ? `，冤枉了 ${misses} 個人` : ''}${refusals ? `，被旺伯打槍 ${refusals} 次` : ''}。` });
      } else { misses++; sfx.no(); toggleWin(w, true); winMood(id, 'angry'); setTimeout(() => winMood(id), 2200); say(T.wrong[id], id, 'angry'); }
    }));
    cleanup = () => document.body.classList.remove('accusing');
    draw(); notes('');
  }

  /* ---------- 第二案 ---------- */
  function case2() {
    const g = E.newSurveyCase(rng, T.secrets), peeked = new Set(), solvedRows = new Set(); let cur = g.rows.findIndex((r) => r.target), misses = 0, armed = null;
    layout(1, A.building(E.RESIDENTS, { clues: true }));
    say('大家在抱怨半夜有人唱歌。問卷給你看沒關係，<b>名字我都塗掉了</b>，安啦。');
    const tags = (r) => `<span class="tag">${r.high ? '4、5 樓' : '2、3 樓'}</span><span class="tag">${A.icon(r.pet)}${r.pet === 'cat' ? '養貓' : '養鳥'}</span><span class="tag">${A.icon(r.sugar)}${r.sugar === 'full' ? '全糖' : '無糖'}</span>`;
    function draw() {
      const r = g.rows[cur], ok = solvedRows.has(cur);
      actions(`<div class="survey ${ok ? 'ok' : ''}"><div class="blackout">姓名：<i>${ok ? NAME[r.owner] : '　　　　'}</i></div><p>${r.secret}</p><div class="tags">${tags(r)}</div></div>
        ${armed ? `<button type="button" class="btn red" id="yes">就是${NAME[armed]}！</button>` : `<p class="how">${ok ? '下面還有別人的，再挑一張。' : '點窗戶偷看限動，找出三樣都符合的人。'}</p>`}`);
      on('#yes', accuse);
      const others = g.rows.map((q, i) => i).filter((i) => !g.rows[i].target);
      const open = [...solvedRows].some((i) => g.rows[i].target);
      notes(open ? `<h2>順便扒別人（${solvedRows.size}／8）</h2><div class="cards">${others.map((i) => `<button type="button" data-row="${i}" class="${i === cur ? 'cur' : ''}"><b>${solvedRows.has(i) ? NAME[g.rows[i].owner] : '■■■'}</b><span>${g.rows[i].secret}</span></button>`).join('')}</div><button type="button" class="btn" id="go3">下一案：${T.cases[2].name}</button>` : '<h2>小抄</h2><p class="hintline">一個線索很多人符合。疊到第三個呢？</p>');
      $$('[data-row]').forEach((b) => b.addEventListener('click', () => { cur = +b.dataset.row; armed = null; sfx.tap(); ring(null); draw(); if (window.innerWidth < 900) window.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); }));
      on('#go3', case3);
    }
    const ring = (id) => $$('.win').forEach((w) => w.classList.toggle('picked', w.dataset.id === id));
    function accuse() {
      const id = armed, row = g.rows[cur]; armed = null; ring(null);
      if (E.matchRow(row).includes(id)) {
        solvedRows.add(cur); winMood(id, 'shock'); sfx.win();
        if (row.target) {
          say('可是……我明明把名字塗掉了啊？', 'wang', 'shock');
          const [h, q] = T.sing[id];
          frontPage(1, { headline: h, face: id, mood: 'shock', flash: '塗掉也沒用', quote: `「${q}」`, trick: '塗掉名字沒有用', lesson: '樓層、寵物、甜度，單看都很普通。疊在一起，全棟只剩一個人。行話叫連結攻擊。', extra: misses ? `途中冤枉了 ${misses} 個人。` : '一次就中，你很適合住這棟。', more: '再扒其他 7 個' });
        } else if (solvedRows.size === 8) say('八個全被你扒光。這棟沒有人敢倒垃圾了。', 'wang', 'dead');
        else say(`原來${NAME[id]}會……好，我需要坐一下。`, 'wang', 'shock');
      } else { misses++; sfx.no(); say(T.wrong[id], id, 'angry'); }
      draw();
    }
    $$('.win').forEach((w) => bindWin(w, () => {
      const id = w.dataset.id; sfx.tap(); peeked.add(id); w.classList.add('peeked'); say(`<small>${NAME[id]}的限動</small>${T.clue[id]}`, id, 'happy');
      if (!solvedRows.has(cur)) { armed = id; ring(id); } draw();
    }));
    draw();
  }

  /* ---------- 第三案 ---------- */
  function case3() {
    const g = E.newDollCase(rng); let round = 0, tries = 0;
    const R = [
      { who: 'jian', a: g.before, b: g.moved, la: '阿簡搬來前', lb: '阿簡搬來後', answer: g.dolls.jian, sum: (x) => (E.totalFrom(g.before) + x) / 9,
        intro: '頂樓搬來一位極簡網紅，說他家<b>只有一張椅子</b>。我只公布全棟的平均，很安全吧？', q: '阿簡家到底有幾隻娃娃？' },
      { who: 'meng', a: g.moved, b: g.left, la: '阿猛出門前', lb: '阿猛出門後', answer: g.dolls.meng, sum: (x) => (E.totalFrom(g.moved) - x) / 8,
        intro: '阿猛帶著行李去健身集訓一個月，這個月先不算他。咦，平均怎麼<b>掉下去</b>了？', q: '阿猛帶走了幾隻娃娃？' }
    ];
    function start() {
      const q = R[round];
      layout(2, A.dollRoom(q.who)); say(q.intro); let v = 0;
      const max = Math.max(q.a.avg, q.b.avg, q.sum(0), q.sum(40)) * 1.08;
      actions(`<p class="how"><b>每戶平均幾隻絨毛娃娃</b>（一戶最多登記 40 隻）</p>
        <div class="avgs"><div><small>${q.la}・${q.a.n} 戶</small><b>${q.a.avg.toFixed(1)}</b></div><i></i><div class="now"><small>${q.lb}・${q.b.n} 戶</small><b>${q.b.avg.toFixed(1)}</b></div></div>
        <label class="q" for="dollR">${q.q}<output id="dollN">0</output></label>
        <div class="stepper"><button type="button" id="minus" aria-label="少一隻">−</button><input type="range" id="dollR" min="0" max="40" value="0"><button type="button" id="plus" aria-label="多一隻">＋</button></div>
        <div class="gauge"><i id="gBar"></i><u style="left:${q.b.avg / max * 100}%"></u></div><p class="how" id="gTxt"></p>
        <button type="button" class="btn red" id="sure">就是這個數字</button>`);
      notes('');
      const inp = $('#dollR');
      const upd = () => {
        const nv = +inp.value; if (nv !== v) sfx.pop(); v = nv; $('#dollN').textContent = v; const y = q.sum(v), hit = E.round1(y) === q.b.avg;
        $$('.doll').forEach((d, i) => d.classList.toggle('in', i < v));
        $('#gBar').style.width = Math.min(100, y / max * 100) + '%'; $('.gauge').classList.toggle('hit', hit);
        $('#gTxt').innerHTML = hit ? `平均會是 ${E.round1(y).toFixed(1)}。<b>跟公告一模一樣！</b>` : `如果是 ${v} 隻，平均會是 ${E.round1(y).toFixed(1)}，公告卻是 ${q.b.avg.toFixed(1)}。`;
        setMood('#dollWho', q.who, v > 24 ? 'shock' : v > 8 ? 'guilty' : 'idle');
      };
      inp.addEventListener('input', upd); on('#minus', () => { inp.value = +inp.value - 1; upd(); }); on('#plus', () => { inp.value = +inp.value + 1; upd(); });
      on('#sure', () => {
        tries++;
        if (v !== q.answer) { sfx.no(); say(v < q.answer ? '（牆後面傳來毛茸茸的聲音……好像不只）' : '沒那麼多啦，再多房子會浮起來。', q.who, 'angry'); return; }
        if (round === 0) { sfx.win(); say(`${v} 隻？！他說那叫<b>極簡的極多</b>。`, 'jian', 'shock'); actions(`<p class="how">你剛剛只看了兩個平均，就數出別人家的娃娃。</p><button type="button" class="btn" id="r2">等等，阿猛好像也怪怪的</button>`); on('#r2', () => { round = 1; start(); }); }
        else frontPage(2, { headline: '硬漢行李箱裡全是娃娃', face: 'meng', mood: 'shock', flash: g.dolls.meng + ' 隻', quote: `「牠們會怕黑。」頂樓的阿簡則有 ${g.dolls.jian} 隻，堅稱那是家具。`, trick: '平均會出賣人', lesson: '只要前後差一個人，兩個平均一比，就等於把那個人的數字唸出來。', extra: tries > 2 ? `你數了 ${tries} 次才數對。` : '兩題都一次數對。' });
      });
      upd();
    }
    start();
  }

  /* ---------- 第四案 ---------- */
  function case4() {
    const g = E.newFartCase(rng), log = []; let i = 0;
    const ghost = E.boundedMean(g.suspects.map(() => 0).concat([0, 0, 0]), 0, E.DOLL_CAP, 1, rng);
    const scene = (id, mood) => { const o = E.IDS.filter((x) => x !== id); $('#stage').innerHTML = A.elevator(id, mood, [o[(i * 2 + 1) % 7], o[(i * 2 + 4) % 7]]); };
    layout(3, A.elevator(g.suspects[0], 'idle', E.IDS.filter((x) => x !== g.suspects[0]).slice(2, 4)));
    say(`你們太會算了！從今天起，我每個答案都<b>故意講歪一點</b>。像現在全棟平均有 ${f1(ghost)} 隻狗，其實一隻都沒有。哈！`, 'wang', 'happy');
    actions(`<p class="how">剛剛電梯裡有人放屁，可能不只一個。用第一案那招，審 5 個人。</p><button type="button" class="btn" id="go">開審</button>`); notes(''); sfx.fart();
    on('#go', suspect);
    const board = () => notes(`<h2>戰績</h2><div class="score">${g.suspects.map((id, k) => `<div class="${log[k] === undefined ? '' : log[k] ? 'good' : 'bad'}">${A.portrait(id, log[k] === undefined ? 'idle' : log[k] ? 'guilty' : 'angry')}<b>${log[k] === undefined ? '？' : log[k] ? '猜對' : '猜錯'}</b></div>`).join('')}</div>`);
    function suspect() {
      const id = g.suspects[i]; scene(id, 'idle'); board(); say(T.alibi[id], id, 'guilty');
      actions(`<p class="how">第 ${i + 1} 位：<b>${NAME[id]}</b></p><button type="button" class="btn" id="ask4">問旺伯兩次，然後相減</button>`);
      on('#ask4', () => {
        const a = g.ask(id), d = E.round1(E.round1(a.all) - E.round1(a.without)); sfx.fart();
        const joke = d < -1 ? '倒吸了回去？' : d < 0 ? '是負的？' : d > 2 ? '一個人放這麼多？' : d > 0.5 ? '好像有……吧？' : '這樣算有還是沒有？';
        say(`全棟 <b>${f1(a.all)}</b> 個人放。扣掉${NAME[id]}，<b>${f1(a.without)}</b> 個。我有講喔，準不準不知道。`, 'wang', 'happy');
        actions(`<div class="sum"><span><small>全棟</small>${f1(a.all)}</span><i>減</i><span><small>扣掉${NAME[id]}</small>${f1(a.without)}</span><i>是</i><span class="res"><small>${NAME[id]}放了</small>${f1(d)} 個屁</span></div><p class="how">${joke}</p><div class="row"><button type="button" class="btn red" id="y">就是${NAME[id]}</button><button type="button" class="btn" id="n">放過${NAME[id]}</button></div>`);
        const vote = (v) => {
          const did = g.did[id], ok = v === did; log[i] = ok; ok ? sfx.win() : sfx.no(); scene(id, did ? 'guilty' : v ? 'angry' : 'happy'); board();
          say(did ? (v ? '好啦，是我。憋很久了。' : '嘿嘿，其實就是我。') : (v ? T.wrong[id].replace('布丁可以亂吃', '屁可以亂放') : '謝謝你相信我。真的不是我。'), id, did ? 'guilty' : v ? 'angry' : 'happy');
          i++; actions(`<p class="verdict ${ok ? 'good' : 'bad'}">${ok ? '猜對了' : '猜錯了'}</p><button type="button" class="btn" id="nx">${i < 5 ? '下一位' : '看總成績'}</button>`); on('#nx', i < 5 ? suspect : finish);
        };
        on('#y', () => vote(true)); on('#n', () => vote(false));
      });
    }
    function finish() {
      let hit = 0; for (let k = 0; k < 1000; k++) { const q = E.newFartCase(rng), id = q.suspects[0]; if ((q.ask(id).diff > 0.5) === q.did[id]) hit++; }
      const s = log.filter(Boolean).length;
      frontPage(3, { headline: '電梯毒氣案陷入膠著', face: g.suspects[4], mood: 'dead', flash: `猜對 ${s}／5`, quote: s >= 4 ? '「你很準。」旺伯說：「不然你再來一次？」' : '「我每個字都是真的亂講的。」旺伯表示。', trick: '故意講歪一點', lesson: '答案加上隨機雜訊，相減就只剩一堆胡話。那一點點亂，讓電梯裡每個人都有得賴。',
        extra: `另外派 1000 個偵探用同一招，猜對 ${hit} 個。丟銅板大約 500 個。` });
    }
    board();
  }

  /* ---------- 第五案 ---------- */
  function chartSvg(xs, avg, base, opt) { // xs: [{x, w}]
    const lo = -3.5, hi = 8.5, L = 14, W = 372, X = (x) => L + (x - lo) / (hi - lo) * W, bot = 340, H = 122; let o = '';
    const bins = new Array(24).fill(0); xs.forEach((q) => { bins[Math.max(0, Math.min(23, Math.floor((q.x - lo) * 2)))] += 1; });
    const top = Math.max(8, ...bins), bw = W / 24;
    bins.forEach((n, i) => {
      const x = L + i * bw;
      if (top <= 8 && opt.beans) return;
      if (n) o += `<rect x="${x + 1}" y="${bot - n / top * H}" width="${bw - 2}" height="${n / top * H}" fill="#FFF6E0" opacity=".85"/>`;
    });
    if (top <= 8 && opt.beans) { const seen = {}; xs.forEach((q) => { const i = Math.max(0, Math.min(23, Math.floor((q.x - lo) * 2))); const k = seen[i] = (seen[i] || 0) + 1; o += `<circle cx="${L + (i + .5) * bw}" cy="${bot - 8 - (k - 1) * 14.5}" r="${q.r || 6.500}" fill="#FFF6E0" stroke="${A.INK}" stroke-width="2"/>`; }); }
    o += `<path d="M${L} ${bot}h${W}" stroke="#FFF6E0" stroke-width="3"/>`;
    for (let k = -3; k <= 8; k++) { const key = k === base || k === base + 1; o += A.txt(X(k), 366, String(k).replace('-', '−'), key ? 20 : 12, key ? '#F5C518' : '#9CC2B0'); }
    o += A.txt(X(base) - 26, 183, '清白', 16, '#8FE0B8') + A.txt(X(base + 1) + 26, 183, '有罪', 16, '#FF8A76') + `<path d="M${X(base + .5)} 170V${bot}" stroke="#F5C518" stroke-width="2" stroke-dasharray="5 6"/>`;
    if (avg !== null) { const a = X(Math.max(lo, Math.min(hi, avg))); o += `<path d="M${a} 200V${bot}" stroke="#E23B2E" stroke-width="5"/><path d="M${a} ${bot}l-6 8h12z" fill="#E23B2E" stroke="${A.INK}" stroke-width="2"/><rect x="${a - 27}" y="190" width="54" height="24" rx="4" fill="#E23B2E" stroke="${A.INK}" stroke-width="2.500"/>` + A.txt(a, 207.500, avg.toFixed(2).replace('-', '−'), 15, '#fff'); }
    return o;
  }
  const latest = (x) => `<path d="M-64 -30h104v52h-104v-14l-18 -8l18 -10z" fill="#FFF6E0" stroke="${A.INK}" stroke-width="3" stroke-linejoin="round"/>` + A.txt(-12, -12, '大概', 13) + A.txt(-12, 13, f1(x) + ' 個', 22, '#D7352B');

  function case5() {
    let g, xs, sum, n, rate, wrongs = 0, who = 'lin';
    layout(4, A.booth('idle'));
    say('公共藍白拖不見了。其他七戶你都查過，<b>有 2 個</b>穿走。所以全棟答案不是 2 就是 3，就差<b>林老師</b>。');
    function fresh() { g = E.newSpamCase(rng, 2); xs = []; sum = 0; n = 0; rate = 0; clearInterval(timer); draw(); view(); }
    function mood() { return n > 300 ? 'dead' : n > 100 ? 'shock' : n > 25 ? 'angry' : 'idle'; }
    let shown = '';
    function view() {
      $('#chart').innerHTML = chartSvg(xs, n ? sum / n : null, 2, { beans: true });
      if (n) $('#boothBubble').innerHTML = latest(xs[xs.length - 1].x);
      if (mood() !== shown) { shown = mood(); setMood('#wangArt', 'wang', shown); }
      $('#cnt').textContent = n; $('#leak').textContent = (n * E.SPAM_EPS).toFixed(1);
      $('#leakBar').style.width = Math.min(100, Math.log10(1 + n * E.SPAM_EPS) / 2.5 * 100) + '%';
      const hire = $('#hire'); hire.hidden = n < 5 || rate >= 40; hire.textContent = rate ? '揪全里的阿姨一起問' : '雇工讀生幫忙問';
    }
    function ask(k) { for (let j = 0; j < k; j++) { const x = g.ask(E.SPAM_EPS); xs.push({ x }); sum += x; n++; } sfx.pop(); view(); if (n >= 600) { clearInterval(timer); rate = 99; view(); $('#more').disabled = true; $('#more').textContent = '旺伯已經沒有聲音了'; } }
    function draw() {
      actions(`<button type="button" class="btn mash" id="more">全棟有幾個穿走？再問一次！</button><button type="button" class="btn ghost" id="hire" hidden></button>
        <div class="leak"><span>問了 <b id="cnt">0</b> 次</span><span>旺伯說溜嘴 ε = <b id="leak">0</b></span><i><u id="leakBar"></u></i></div>
        <div class="row"><button type="button" class="btn red" id="g">林老師有罪</button><button type="button" class="btn" id="c">林老師清白</button></div>`);
      notes('<h2>小抄</h2><p class="hintline">旺伯每次亂講的方向都不一樣。紅針是到目前為止的平均。太離譜的數字都疊在最邊邊。</p>');
      on('#more', () => { if (n < 600) ask(1); });
      on('#hire', () => { rate = rate ? 40 : 8; clearInterval(timer); timer = setInterval(() => ask(rate / 8), 125); $('#crew').innerHTML = ['jie', 'jin', 'mina'].slice(0, rate === 8 ? 1 : 3).map((id, k) => `<g transform="translate(${k * 32} ${k % 2 * 4}) scale(.55)">${A.person(id, 'happy')}</g>`).join(''); view(); });
      on('#g', () => guess(true)); on('#c', () => guess(false)); $('#crew').innerHTML = ''; $('#boothBubble').innerHTML = '';
    }
    function guess(v) {
      if (!n) { say('一次都沒問就要判？你是哪裡來的法官。', 'wang', 'angry'); return; }
      clearInterval(timer);
      if (v !== g.guilty) { wrongs++; sfx.no(); const k = n; fresh(); say(`判錯了！才問 ${k} 次就急著下結論。拖鞋又被換過，重來。<b>多問一點</b>。`, 'lin', 'angry'); return; }
      sfx.win(); say(v ? '那雙拖鞋……合腳。我會寫悔過書。' : '老師穿的是自己的皮鞋。請向我道歉，用毛筆。', 'lin', v ? 'guilty' : 'happy');
      const k = n; actions(`<p class="verdict good">判對了，問了 ${k} 次</p><p class="how">${k < 60 ? '不過才問這麼幾次，有點靠運氣。' : '亂講的部分互相抵銷，真話就浮出來了。'}</p><button type="button" class="btn" id="p2">旺伯好像要出新招</button>`); on('#p2', part2);
    }
    fresh();

    function part2() {
      clearInterval(timer); g = E.newSpamCase(rng, 2); const B = E.makeBudget(1), ans = []; let over = false; who = 'zuo';
      layout(4, A.booth('happy'));
      say('我想通了。每題換一張<b>說溜嘴集點卡</b>，十格用完我就<b>閉嘴</b>。這次輪到佐佐，一樣不是 2 就是 3。', 'wang', 'happy');
      const vw = () => { let w = 0, s = 0; ans.forEach((a) => { w += a.eps * a.eps; s += a.x * a.eps * a.eps; }); $('#chart').innerHTML = chartSvg(ans.map((a) => ({ x: a.x, r: 3.5 + a.eps * 9 })), ans.length ? s / w : null, 2, { beans: true }); if (ans.length) $('#boothBubble').innerHTML = latest(ans[ans.length - 1].x); };
      function dr() {
        const used = Math.round(B.used * 10), left = 10 - used;
        actions(`<div class="card" role="img" aria-label="集點卡已用 ${used} 格，共 10 格">${Array.from({ length: 10 }, (_, k) => `<i class="${k < used ? 'used' : ''}"></i>`).join('')}</div>
          ${left ? '<p class="how">要旺伯講多清楚？越清楚，扣越多格。</p>' : '<p class="how alarm">十格用完。旺伯拉下鐵門，下班了。</p>'}
          <div class="row four">${[[1, '含滷蛋'], [2, '小小聲'], [5, '正常講'], [10, '大聲公']].map(([k, t]) => `<button type="button" class="btn small" data-eps="${k}" ${k > left ? 'disabled' : ''}>${t}<small>${k} 格</small></button>`).join('')}</div>
          <div class="row"><button type="button" class="btn red" id="g">佐佐有罪</button><button type="button" class="btn" id="c">佐佐清白</button></div>`);
        $$('[data-eps]').forEach((b) => b.addEventListener('click', () => { const eps = b.dataset.eps / 10; if (over || !B.spend(eps)) return; ans.push({ x: g.ask(eps), eps }); sfx.ask(); vw(); if (B.left === 0) { setMood('#wangArt', 'wang', 'flat'); say('……（用手比了一個拉鍊）', 'wang', 'flat'); } dr(); }));
        on('#g', () => fin(true)); on('#c', () => fin(false));
      }
      function fin(v) {
        if (over) return; if (!ans.length) { say('先問啦，卡片又不會咬人。', 'wang', 'angry'); return; }
        over = true; const ok = v === g.guilty; let hit = 0;
        for (let k = 0; k < 1000; k++) { const t = rng() < 0.5; if (E.guessPlusOne([{ x: E.noisyCount(t ? 1 : 0, 1, rng), eps: 1 }], 0, rng) === t) hit++; }
        frontPage(4, { headline: ok ? '佐佐案猜中，多半靠運氣' : '佐佐案誤判，偵探社道歉', face: ok && g.guilty ? 'zuo' : 'wang', mood: ok && g.guilty ? 'guilty' : 'happy', flash: '額滿', quote: g.guilty ? '「那不是藍白拖，是現成物。」佐佐說。' : '「我怎麼可能穿藍白拖。」佐佐說。', trick: '講完就閉嘴',
          lesson: '一直問，亂講會互相抵銷。所以每個答案都要扣點，扣完就不答。行話叫隱私預算。', extra: `1000 個偵探把十格一次押滿，猜中 ${hit} 個。再聰明的問法，長期也不會超過 731 個。` });
      }
      dr(); vw(); notes('<h2>小抄</h2><p class="hintline">可以一次押滿，也可以拆開慢慢問。拆開會比較準嗎？圈圈越大，講得越清楚。</p>');
    }
  }

  /* ---------- 第六案 ---------- */
  const epsAt = (v) => 0.02 * Math.pow(250, v / 100);
  function case6() {
    let lv = 0, v = 90, k = 1, tries = 0, states = null, busy = false;
    layout(5, `<svg class="scene" viewBox="0 0 400 372" role="img" aria-label="旺伯的大嘴巴和一百個八卦客"><g id="mouth"></g><g id="crowd">${A.crowd(null)}</g></svg>`);
    say('我喉嚨壞了，換你管。社區 200 戶要團購布丁，要公布人數，但<b>不能讓八卦團猜出誰有訂</b>。旋鈕給你。', 'wang', 'dead');
    const words = (e) => e > 2 ? '清楚到像廣播' : e > 0.8 ? '有點大嘴巴' : e > 0.4 ? '話中有話' : e > 0.15 ? '含含糊糊' : '像含著滷蛋';
    function draw() {
      const L = E.LEVELS[lv];
      actions(`<div class="goals"><span>布丁店：誤差 10 戶內要有 <b>90%</b></span><span>你：八卦猜中 <b>60%</b> 以下${L.minAsks > 1 ? `，至少答 <b>${L.minAsks}</b> 次` : ''}</span></div>
        <label class="q" for="eps">大嘴巴旋鈕 <em id="epsW"></em><output id="epsN"></output></label>
        <div class="stepper"><button type="button" id="em" aria-label="講模糊一點">−</button><input type="range" id="eps" min="0" max="100" value="${v}"><button type="button" id="ep" aria-label="講清楚一點">＋</button></div>
        ${lv ? `<label class="q" for="kk">同一題最多回答<output id="kN"></output></label><div class="stepper"><button type="button" id="km" aria-label="少答一次">−</button><input type="range" id="kk" min="1" max="30" value="${k}"><button type="button" id="kp" aria-label="多答一次">＋</button></div>` : ''}
        <button type="button" class="btn" id="run">開門，放八卦團進來</button>`);
      const s = $('#eps'), q = $('#kk');
      const upd = (keep) => {
        v = +s.value; if (q) k = +q.value; const e = epsAt(v); $('#epsN').textContent = 'ε = ' + e.toFixed(2); $('#epsW').textContent = words(e); if (q) $('#kN').textContent = k + ' 次';
        const open = v / 100, x = Math.round(E.TOWN.truth + (keep ? 0 : E.laplace(1 / e, rng2)));
        $('#mouth').innerHTML = A.bigMouth(open, '大概 ' + String(x).replace('-', '−'), '（真的是 120，別說出去）');
        if (states && !keep) { states = null; $('#crowd').innerHTML = A.crowd(null); notes(''); }
      };
      s.addEventListener('input', () => { sfx.pop(); upd(); }); if (q) q.addEventListener('input', () => { sfx.pop(); upd(); });
      const step = (id, el, d) => on(id, () => { el.value = +el.value + d; sfx.pop(); upd(); });
      step('#em', s, -1); step('#ep', s, 1); if (q) { step('#km', q, -1); step('#kp', q, 1); }
      on('#run', run); upd();
    }
    function run() {
      if (busy) return; busy = true; tries++; const e = epsAt(v), res = E.judge(lv, e, k, rng), hit = Math.round(res.gossip * 100);
      states = E.shuffle(rng2, Array.from({ length: 100 }, (_, i) => i < hit)); $('#crowd').innerHTML = A.crowd(states); sfx.ask();
      const pc = (x) => (x * 100).toFixed(1) + '%', minOk = k >= E.LEVELS[lv].minAsks;
      notes(`<h2>結果</h2><div class="meters"><div class="${res.usefulOk ? 'good' : 'bad'}"><span>數字夠準</span><i><u style="width:${res.useful * 100}%"></u><s style="left:90%"></s></i><b>${pc(res.useful)}</b></div><div class="${res.gossipOk ? 'good' : 'bad'}"><span>八卦猜中</span><i><u style="width:${res.gossip * 100}%"></u><s style="left:60%"></s></i><b>${pc(res.gossip)}</b></div></div><p class="hintline">派出 20000 位八卦客，一張臉代表 200 位，紅臉的猜中了。每位都已經知道其他 199 戶的答案，亂猜也有 50%。${lv ? `總共說溜嘴 ${k} × ${e.toFixed(2)} = ${res.totalEps.toFixed(2)}。` : ''}</p>`);
      busy = false;
      if (res.ok) {
        if (lv === 0) { sfx.win(); say('漂亮！布丁訂得剛好，八卦團只能瞎猜。……咦，她們帶便當來了。', 'wang', 'happy'); actions('<p class="how">她們決定：同一題，問到你煩為止。</p><button type="button" class="btn" id="lv2">來啊</button>'); on('#lv2', () => { lv = 1; k = 30; states = null; $('#crowd').innerHTML = A.crowd(null); notes(''); say('你一題答 30 次，她們就平均 30 次。<b>除了講模糊，還要學會閉嘴。</b>', 'wang', 'shock'); draw(); }); return; }
        frontPage(5, { headline: '管委會嘴巴剛剛好', art: `<svg class="paper-face" viewBox="0 0 120 120" aria-hidden="true">${A.person('wang', 'happy')}</svg>`, mood: 'happy', flash: '全劇終', quote: '「布丁訂了 120 個，剩下的我不能說。」', trick: '不多嘴，也不裝啞巴', lesson: '完全不講，數字沒用；講太清楚，有人露餡。差分隱私不是讓人猜不到，是讓「有沒有你」差別不大，而且差多少算得出來。', extra: `你調了 ${tries} 次。最後的設定：ε = ${e.toFixed(2)}，答 ${k} 次。`, more: '打開真相面板' });
        on('#fpMore', truth); return;
      }
      sfx.no();
      const got = `<small>數字夠準 ${pc(res.useful)}，八卦猜中 ${pc(res.gossip)}</small>`;
      if (!minOk) say('只答這麼少次，住戶會來拍桌。<b>至少答 3 次</b>。' + got, 'wang', 'angry');
      else if (!res.usefulOk) say('布丁店打來罵人，說數字太離譜。<b>講清楚一點</b>。' + got, 'wang', 'angry');
      else say((lv && k > 4 ? '八卦團笑得很大聲。<b>你回答太多次了</b>。' : '八卦團笑得很大聲。<b>再模糊一點點</b>。') + got, 'jin', 'happy');
    }
    draw(); notes('');
  }

  /* ---------- 給想知道真相的人 ---------- */
  function truth() {
    const p = (x) => (x * 100).toFixed(1) + '%';
    openOverlay(`<article class="truth"><button type="button" class="btn small close" id="tClose">關上</button><h2>給想知道真相的人</h2>
      <p>不看這頁也能玩。這裡是遊戲背後真正的規則。</p>
      <h3>差一戶</h3><p>兩份資料只差一戶，就叫「鄰近資料集」。在計數題裡，一戶的答案由「有」改成「沒有」，或一戶加入、離開，人數最多差 1，所以敏感度是 1。</p>
      <h3>旺伯怎麼亂講</h3><p>拉普拉斯機制：回報的數字 = 真正的人數 + Lap(1/ε) 的隨機雜訊。ε 越大，雜訊越小，嘴巴越大。</p>
      <h3>保證了什麼</h3><p>對任何鄰近的 D 和 D′，以及任何一組可能的輸出 S：</p><p class="formula">Pr[M(D) ∈ S] ≤ e<sup>ε</sup> · Pr[M(D′) ∈ S]</p><p>也就是說，不管有沒有你，看到同一個答案的機率都差不多。就算對方已經知道其他所有人的答案，這句話還是成立。</p>
      <h3>猜中率的上限</h3><p>如果對方本來是五五波，總共花掉 ε 之後，不管多聰明，猜中率最多 e<sup>ε</sup> / (1 + e<sup>ε</sup>)。ε = 1 時是 ${p(E.attackCap(1))}。第五案把 ε = 1 一次押在一個計數上，實際能猜中 ${p(E.singleAttackRate(1))}。</p><p>第四案的相減法，兩次各用 ε = 0.5，理論猜中率 ${p(E.diffAttackRate(0.5))}。</p>
      <h3>說溜嘴要加總</h3><p>基本組合定理：同一份資料回答很多次，ε 直接相加。集點卡一格 0.1，十格就是 1。第四案和第五案上半場，旺伯沒有記帳，所以問 200 次就漏了 ε = 100，保證等於沒有。</p>
      <h3>平均要先說好上限</h3><p>一個人的數字如果沒有上限，雜訊加多少都不夠。第四案旺伯亂報的狗平均，規定每戶算 0 到 40 隻，戶數 n 公開而且固定，「差一戶」指其中一戶換一個數字，敏感度是 40/n。如果連戶數都要保密，就要改成總和、人數分開加雜訊，各花一份 ε。第三案的娃娃平均完全沒加雜訊，所以沒有任何保證。</p>
      <h3>沒有保證什麼</h3><ul><li>不保證猜不中。亂猜本來就有一半會中。</li><li>不保證大家不會從整體趨勢猜到你。全棟都愛布丁，你大概也愛。</li><li>這裡保護的是「一戶」。一群人一起行動，保護會變弱，k 戶是 kε。</li><li>旺伯自己看得到原始資料。你得先相信旺伯。</li><li>人少的時候，隱私和準確很難兼得。第六案有 200 戶，所以比較好調。</li></ul>
      <h3>遊戲偷懶的地方</h3><p>雜訊用瀏覽器的 Math.random 和一般浮點數算，玩遊戲夠了，真的系統不能這樣做，浮點數的尾數可能洩密。畫面上的數字四捨五入，那是加完雜訊才做的，不影響保證。八卦團用的是概似比判斷，是這種題目裡最準的猜法。</p>
    </article>`, 'closable');
    on('#tClose', closeOverlay);
  }

  const CASES = [case1, case2, case3, case4, case5, case6];
  $('#homeBtn').addEventListener('click', home);
  $('#truthBtn').addEventListener('click', truth);
  home();
})();
