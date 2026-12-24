// 執行：node test/engine.test.js（不需要安裝任何東西，約幾秒）
'use strict';
const assert = require('assert');
const E = require('../js/engine.js');
const pct = (x) => (x * 100).toFixed(2) + '%';
let passed = 0;
function test(name, fn) { const note = fn(); passed++; console.log('ok  ' + name + (note ? '\n      ' + note : '')); }
const near = (a, b, tol, msg) => assert(Math.abs(a - b) <= tol, `${msg || ''} 實測 ${a}，預期 ${b} ± ${tol}`);

test('拉普拉斯雜訊：平均、變異數、分布形狀（KS）', () => {
  const rng = E.makeRng(1), n = 400000, b = 2, xs = new Float64Array(n);
  let s = 0, s2 = 0;
  for (let i = 0; i < n; i++) { const x = E.laplace(b, rng); xs[i] = x; s += x; s2 += x * x; }
  const mean = s / n, v = s2 / n - mean * mean;
  xs.sort();
  let ks = 0;
  for (let i = 0; i < n; i++) { const F = E.laplaceCdf(xs[i], b); ks = Math.max(ks, Math.abs(F - i / n), Math.abs((i + 1) / n - F)); }
  near(mean, 0, 0.02); near(v, 8, 0.15); assert(ks < 1.63 / Math.sqrt(n));
  return `n=${n}, b=2：平均 ${mean.toFixed(4)}（理論 0）、變異數 ${v.toFixed(3)}（理論 8）、KS ${ks.toFixed(5)}（1% 臨界 ${(1.63 / Math.sqrt(n)).toFixed(5)}）`;
});

test('單次計數的 eps-DP 不等式：鄰近資料集的輸出機率比不超過 e^eps', () => {
  const eps = 0.5, n = 1000000, rng = E.makeRng(2), h = [new Map(), new Map()];
  for (let d = 0; d < 2; d++) for (let i = 0; i < n; i++) {
    const k = Math.max(-6, Math.min(8, Math.floor(E.noisyCount(d, eps, rng)))); h[d].set(k, (h[d].get(k) || 0) + 1);
  }
  let worst = 0;
  for (const [k, c] of h[0]) worst = Math.max(worst, c / h[1].get(k), h[1].get(k) / c);
  assert(worst < Math.exp(eps) * 1.03);
  return `eps=0.5：最大機率比 ${worst.toFixed(3)}，上限 e^0.5 = ${Math.exp(eps).toFixed(3)}（含抽樣誤差）`;
});

test('平均的敏感度是 (上限-下限)/n，超出範圍的值會被夾住', () => {
  const rng = E.makeRng(3), vals = [0, 0, 0, 0, 0, 0, 0, 9999], n = 200000;
  let s = 0, a = 0;
  for (let i = 0; i < n; i++) { const x = E.boundedMean(vals, 0, 40, 1, rng); s += x; a += Math.abs(x - 5); }
  near(s / n, 5, 0.06); near(a / n, 5, 0.06);
  return `中心 ${(s / n).toFixed(3)}（夾住後 5）、平均絕對雜訊 ${(a / n).toFixed(3)}（理論 40/8/1 = 5）`;
});

test('隱私預算：相加、用完就拒絕、不受浮點誤差影響', () => {
  const b = E.makeBudget(1);
  for (let i = 0; i < 10; i++) assert(b.spend(0.1));
  assert.strictEqual(b.used, 1); assert.strictEqual(b.spend(0.1), false); assert.strictEqual(b.used, 1);
  const c = E.makeBudget(1);
  assert(c.spend(0.5)); assert(c.spend(0.2)); assert(!c.spend(0.5)); assert(c.spend(0.2)); assert(c.spend(0.1)); assert.strictEqual(c.left, 0);
  return '10 次 0.1 剛好花完 1.0，第 11 次被拒；0.5+0.2 後要 0.5 被拒，要 0.2+0.1 可以';
});

test('第一案：每個犯人都抓得到，小團體一律拒答', () => {
  const seen = new Set();
  for (let s = 0; s < 500; s++) {
    const g = E.newPuddingCase(E.makeRng(s)); seen.add(g.thief);
    for (let k = 0; k < E.MIN_GROUP; k++) assert(g.ask(E.IDS.slice(0, k)).refused);
    assert.strictEqual(g.ask(E.IDS).count, 1);
    const found = E.IDS.filter((id) => g.ask(E.IDS.filter((x) => x !== id)).count === 0);
    assert.deepStrictEqual(found, [g.thief]);
  }
  assert.strictEqual(seen.size, 8);
  return '500 局全破，8 位住戶都當過犯人；全問一輪最多 8 次相減';
});

test('第二案：單一線索剩 4 人、兩個剩 2 人、三個剩 1 人', () => {
  const secrets = 'abcdefgh'.split('');
  for (let s = 0; s < 500; s++) {
    const g = E.newSurveyCase(E.makeRng(s), secrets);
    for (const row of g.rows) assert.deepStrictEqual(E.matchRow(row), [row.owner]);
    assert.strictEqual(g.rows.find((r) => r.target).owner, g.singer);
  }
  const keys = ['high', 'pet', 'sugar'];
  for (const r of E.RESIDENTS) {
    for (const k of keys) assert.strictEqual(E.RESIDENTS.filter((x) => x[k] === r[k]).length, 4);
    for (const k of keys) assert.strictEqual(E.RESIDENTS.filter((x) => keys.every((q) => q === k || x[q] === r[q])).length, 2);
  }
  return '500 局、每局 8 列都唯一對回本人';
});

test('第三案：只看一位小數的平均就能還原兩個人的數字，而且答案唯一', () => {
  for (let s = 0; s < 2000; s++) {
    const g = E.newDollCase(E.makeRng(s));
    const S8 = E.totalFrom(g.before), S9 = E.totalFrom(g.moved);
    const fitA = [], fitB = [];
    for (let x = 0; x <= E.DOLL_CAP; x++) {
      if (E.round1((S8 + x) / 9) === g.moved.avg) fitA.push(x);
      if (E.round1((S9 - x) / 8) === g.left.avg) fitB.push(x);
    }
    assert.deepStrictEqual(fitA, [g.dolls.jian]); assert.deepStrictEqual(fitB, [g.dolls.meng]);
  }
  return '2000 局全部唯一解';
});

test('第四案：加噪後，同一招只剩理論上的猜中率', () => {
  const rng = E.makeRng(4); let hit = 0, n = 0, neg = 0;
  for (let i = 0; i < 60000; i++) {
    const g = E.newFartCase(rng);
    for (const id of g.suspects) { const a = g.ask(id); if ((a.diff > 0.5) === g.did[id]) hit++; if (a.diff < 0) neg++; n++; }
  }
  near(hit / n, E.diffAttackRate(E.FART_EPS), 0.004);
  return `${n} 次：猜中 ${pct(hit / n)}（理論 ${pct(E.diffAttackRate(E.FART_EPS))}，亂猜 50%）；相減得到負數 ${pct(neg / n)}`;
});

test('第五案上：一直問再平均，雜訊真的會消失', () => {
  const rng = E.makeRng(5), out = [];
  for (const k of [1, 10, 50, 200, 400]) {
    let hit = 0; const T = 4000;
    for (let i = 0; i < T; i++) {
      const g = E.newSpamCase(rng, 2); let s = 0;
      for (let j = 0; j < k; j++) s += g.ask(E.SPAM_EPS);
      if ((s / k > 2.5) === g.guilty) hit++;
    }
    out.push([k, hit / T]);
  }
  assert(out[0][1] < 0.65 && out[3][1] > 0.985 && out[4][1] > 0.997);
  return out.map(([k, r]) => `${k} 次 ${pct(r)}`).join('、');
});

test('第五案下：總額度 1，怎麼拆都超不過上限', () => {
  const rng = E.makeRng(6), out = [], cap = E.attackCap(1);
  for (const [k, eps] of [[1, 1], [2, 0.5], [5, 0.2], [10, 0.1]]) {
    const r = E.simulateGossips(eps, k, 200000, rng); assert(r < cap); out.push(`${k}×${eps} ${pct(r)}`);
  }
  near(E.simulateGossips(1, 1, 200000, rng), E.singleAttackRate(1), 0.005);
  return `${out.join('、')}；一次押滿理論 ${pct(E.singleAttackRate(1))}；任何攻擊上限 ${pct(cap)}`;
});

test('第六案：兩關都有解，太清楚或太模糊都會失敗', () => {
  const rng = E.makeRng(7), grid = []; for (let v = 0; v <= 100; v++) grid.push(0.02 * Math.pow(250, v / 100));
  const l1 = grid.filter((e) => E.judge(0, e, 1, rng).ok);
  const l2 = {}; for (const k of [3, 4, 5, 6]) l2[k] = grid.filter((e) => E.judge(1, e, k, rng).ok);
  assert(l1.length >= 8 && l2[3].length >= 3);
  assert(!E.judge(0, 0.05, 1, rng).usefulOk); assert(!E.judge(0, 3, 1, rng).gossipOk); assert(!E.judge(1, l1[0], 30, rng).gossipOk);
  const show = (a) => a.length ? `${a.length} 格 eps ${a[0].toFixed(2)}–${a[a.length - 1].toFixed(2)}` : '無解';
  return `第一關 ${show(l1)}；第二關 ` + Object.keys(l2).map((k) => `問 ${k} 次：${show(l2[k])}`).join('、');
});

console.log(`\n${passed} 項全部通過`);
