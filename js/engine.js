/*
 * 八卦偵探社：數學與遊戲規則。不碰畫面，瀏覽器和 Node 都能用。
 *
 * 鄰近資料集的定義（全檔通用）：兩份資料只差「一戶」。
 *   計數：一戶的答案由「有」改成「沒有」，或一戶加入／離開，人數最多差 1，敏感度 = 1。
 *   平均：見 boundedMean 的說明。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- 亂數 ---------- */
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () { // mulberry32
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ---------- 拉普拉斯機制 ---------- */
  // 尺度 b 的拉普拉斯雜訊（反函數法）。變異數 2b^2。
  function laplace(scale, rng) {
    let u;
    do { u = rng() - 0.5; } while (u === -0.5);
    return -scale * Math.sign(u) * Math.log(1 - 2 * Math.abs(u));
  }
  function laplaceCdf(x, scale) {
    return x < 0 ? 0.5 * Math.exp(x / scale) : 1 - 0.5 * Math.exp(-x / scale);
  }
  function laplaceMechanism(value, sensitivity, eps, rng) {
    if (!(eps > 0) || !(sensitivity > 0)) throw new RangeError('eps 與敏感度必須大於 0');
    return value + laplace(sensitivity / eps, rng);
  }
  // 計數，敏感度 1，單次滿足 eps-DP
  const noisyCount = (count, eps, rng) => laplaceMechanism(count, 1, eps, rng);

  // 有上下限的平均。這裡的「鄰近」是：人數 n 公開且固定，其中一戶換一個數字。
  // 每個值先夾進 [lo, hi]，所以平均最多動 (hi - lo) / n。
  // （如果連「有幾戶」都要保密，就不能這樣做，要改成分別加噪的總和與人數。）
  function boundedMean(values, lo, hi, eps, rng) {
    const n = values.length;
    const mean = values.reduce((s, v) => s + Math.min(hi, Math.max(lo, v)), 0) / n;
    return laplaceMechanism(mean, (hi - lo) / n, eps, rng);
  }

  /* ---------- 隱私預算：基本組合定理，eps 直接相加 ---------- */
  // 內部用千分之一為單位的整數記帳，避免 0.1 + 0.2 這種浮點誤差。
  function makeBudget(total) {
    const cap = Math.round(total * 1000);
    let used = 0;
    return {
      spend(eps) {
        const cost = Math.ceil(eps * 1000 - 1e-6); // 只會多算，不會少算
        if (cost <= 0) throw new RangeError('eps 必須大於 0');
        if (used + cost > cap) return false;
        used += cost;
        return true;
      },
      get used() { return used / 1000; },
      get left() { return (cap - used) / 1000; },
      get total() { return cap / 1000; }
    };
  }

  /* ---------- 理論值 ---------- */
  // 兩個獨立 Lap(1/eps) 相減後，用 0.5 當門檻判斷真差是 0 還是 1 的猜中率
  function diffAttackRate(eps) {
    const t = 0.5 * eps;
    return 1 - Math.exp(-t) * (0.5 + t / 4);
  }
  // 已知其他人的答案，只問一次，判斷 c 還是 c+1
  const singleAttackRate = (eps) => 1 - 0.5 * Math.exp(-eps / 2);
  // 任何攻擊的上限：事前五五波、總花費 eps（純 eps-DP）
  const attackCap = (eps) => 1 / (1 + Math.exp(-eps));
  // 單次回報誤差不超過 tol 的機率
  const usefulRate = (tol, eps) => 1 - Math.exp(-tol * eps);

  /* ---------- 攻擊者 ---------- */
  // 最佳判斷（概似比）：answers = [{x, eps}]，真值不是 c 就是 c+1；回傳 true 代表猜 c+1
  function guessPlusOne(answers, c, rng) {
    let llr = 0;
    for (const a of answers) llr += a.eps * (Math.abs(a.x - c) - Math.abs(a.x - c - 1));
    if (Math.abs(llr) < 1e-9) return rng() < 0.5;
    return llr > 0;
  }
  // 放 trials 個八卦客各問 k 次，回傳猜中率
  function simulateGossips(eps, k, trials, rng) {
    let hit = 0;
    for (let i = 0; i < trials; i++) {
      const truth = rng() < 0.5;
      const ans = [];
      for (let j = 0; j < k; j++) ans.push({ x: noisyCount(truth ? 1 : 0, eps, rng), eps });
      if (guessPlusOne(ans, 0, rng) === truth) hit++;
    }
    return hit / trials;
  }

  /* ---------- 住戶（虛構） ---------- */
  const RESIDENTS = [
    { id: 'meng', name: '阿猛', room: '5A', high: true, pet: 'cat', sugar: 'none' },
    { id: 'ye', name: '小夜', room: '5B', high: true, pet: 'cat', sugar: 'full' },
    { id: 'tu', name: '阿土伯', room: '4A', high: true, pet: 'bird', sugar: 'full' },
    { id: 'zuo', name: '佐佐', room: '4B', high: true, pet: 'bird', sugar: 'none' },
    { id: 'lin', name: '林老師', room: '3A', high: false, pet: 'bird', sugar: 'none' },
    { id: 'mina', name: 'Mina', room: '3B', high: false, pet: 'cat', sugar: 'none' },
    { id: 'jin', name: '金珠姨', room: '2A', high: false, pet: 'bird', sugar: 'full' },
    { id: 'jie', name: '小傑', room: '2B', high: false, pet: 'cat', sugar: 'full' }
  ];
  const IDS = RESIDENTS.map((r) => r.id);

  /* ---------- 六個案子 ---------- */
  const MIN_GROUP = 5;

  // 一：精確計數 + 最小人數限制
  function newPuddingCase(rng) {
    const thief = pick(rng, IDS);
    return {
      thief,
      ask(group) {
        if (group.length < MIN_GROUP) return { refused: true };
        return { refused: false, n: group.length, count: group.includes(thief) ? 1 : 0 };
      }
    };
  }

  // 二：匿名問卷。secrets[0] 是要找的那一個
  function newSurveyCase(rng, secrets) {
    const owners = shuffle(rng, IDS);
    const rows = owners.map((id, i) => {
      const r = RESIDENTS.find((x) => x.id === id);
      return { owner: id, secret: secrets[i], target: i === 0, high: r.high, pet: r.pet, sugar: r.sugar };
    });
    return { rows: shuffle(rng, rows), singer: owners[0] };
  }
  const matchRow = (row) => RESIDENTS
    .filter((r) => r.high === row.high && r.pet === row.pet && r.sugar === row.sugar).map((r) => r.id);

  // 三：平均。先有人搬進來，再有人離開
  const DOLL_CAP = 40;
  const round1 = (x) => Math.round(x * 10) / 10;
  function newDollCase(rng) {
    const dolls = {};
    IDS.forEach((id) => { dolls[id] = randInt(rng, 0, 5); });
    dolls.meng = randInt(rng, 15, 25);
    dolls.jian = randInt(rng, 26, 38);
    const sum = (ids) => ids.reduce((s, id) => s + dolls[id], 0);
    const all = IDS.concat('jian');
    const rest = all.filter((id) => id !== 'meng');
    return {
      dolls,
      before: { n: 8, avg: round1(sum(IDS) / 8) },
      moved: { n: 9, avg: round1(sum(all) / 9) },
      left: { n: 8, avg: round1(sum(rest) / 8) },
      values: IDS.map((id) => dolls[id]),
      valuesMoved: all.map((id) => dolls[id])
    };
  }
  // 由公告的一位小數平均還原整數總數（n <= 9 時誤差 < 0.5，必定還原得回來）
  const totalFrom = (p) => Math.round(p.avg * p.n);

  // 四：同一招差分攻擊，但每個答案都加噪
  const FART_EPS = 0.5;
  function newFartCase(rng) {
    const did = {};
    IDS.forEach((id) => { did[id] = rng() < 0.5; });
    const count = (ids) => ids.filter((id) => did[id]).length;
    return {
      did,
      suspects: shuffle(rng, IDS).slice(0, 5),
      ask(id) {
        const all = noisyCount(count(IDS), FART_EPS, rng);
        const without = noisyCount(count(IDS.filter((x) => x !== id)), FART_EPS, rng);
        return { all, without, diff: all - without };
      }
    };
  }

  // 五：其他七戶已知，嫌犯決定答案是 base 還是 base + 1
  const SPAM_EPS = 0.5;
  function newSpamCase(rng, base) {
    const guilty = rng() < 0.5;
    return { base, guilty, truth: base + (guilty ? 1 : 0), ask: (eps) => noisyCount(base + (guilty ? 1 : 0), eps, rng) };
  }

  // 六：換你當管委會
  const TOWN = { homes: 200, truth: 120, tol: 10, usefulGoal: 0.9 };
  const LEVELS = [
    { gossipGoal: 0.6, minAsks: 1 },
    { gossipGoal: 0.6, minAsks: 3 }
  ];
  function judge(level, eps, k, rng, trials) {
    const useful = usefulRate(TOWN.tol, eps);
    const gossip = simulateGossips(eps, k, trials || 20000, rng);
    const L = LEVELS[level];
    return {
      useful, gossip,
      usefulOk: useful >= TOWN.usefulGoal,
      gossipOk: gossip <= L.gossipGoal,
      totalEps: eps * k,
      ok: useful >= TOWN.usefulGoal && gossip <= L.gossipGoal && k >= L.minAsks
    };
  }

  return {
    makeRng, randInt, pick, shuffle, laplace, laplaceCdf, laplaceMechanism, noisyCount, boundedMean, makeBudget,
    diffAttackRate, singleAttackRate, attackCap, usefulRate, guessPlusOne, simulateGossips,
    RESIDENTS, IDS, MIN_GROUP, newPuddingCase, newSurveyCase, matchRow, DOLL_CAP, newDollCase, totalFrom, round1,
    FART_EPS, newFartCase, SPAM_EPS, newSpamCase, TOWN, LEVELS, judge
  };
});
