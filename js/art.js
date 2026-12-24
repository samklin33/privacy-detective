/* 所有插畫都是這裡用程式畫的 SVG，沒有外部圖片。 */
(function () {
  'use strict';
  const INK = '#241712';
  const st = (w) => `stroke="${INK}" stroke-width="${w || 3}" stroke-linejoin="round" stroke-linecap="round"`;
  const c = (x, y, r, f, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${st(w)}/>`;
  const e = (x, y, rx, ry, f, w) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${st(w)}/>`;
  const p = (d, f, w) => `<path d="${d}" fill="${f || 'none'}" ${st(w)}/>`;
  const r = (x, y, w, h, f, rx, sw) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 0}" fill="${f}" ${st(sw)}/>`;
  const raw = (x, y, w, h, f, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 0}" fill="${f}"/>`;
  const dot = (x, y, q, f) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f || INK}"/>`;
  const txt = (x, y, s, size, f, extra) => `<text x="${x}" y="${y}" font-size="${size}" fill="${f || INK}" text-anchor="middle" font-weight="900" ${extra || ''}>${s}</text>`;

  /* ---------- 表情 ---------- */
  function eyes(mood, x1, x2, y) {
    const both = (f) => f(x1, -1) + f(x2, 1);
    if (mood === 'shock') return both((x) => c(x, y, 7, '#fff', 2.5) + dot(x, y, 2.2));
    if (mood === 'guilty') return both((x) => c(x, y, 6, '#fff', 2.5) + dot(x + 3, y + 1, 2.8)) + `<path d="M${x2 + 14} ${y - 14}q7 10 0 13q-7 -3 0 -13z" fill="#7CC7E8" ${st(2)}/>`;
    if (mood === 'angry') return both((x, s) => p(`M${x - 7 * s * -1} ${y - 9}L${x + 6 * s * -1} ${y - 4}`, 'none', 3.5) + dot(x, y + 1, 3.4));
    if (mood === 'happy') return both((x) => p(`M${x - 6} ${y + 2}q6 -9 12 0`));
    if (mood === 'flat') return both((x) => p(`M${x - 5} ${y}h10`));
    if (mood === 'dead') return both((x) => p(`M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10`));
    return `<g class="blink">${both((x) => dot(x, y, 3.4))}</g>`;
  }
  function mouth(mood, x, y, lip) {
    const f = lip || INK;
    if (mood === 'shock') return e(x, y + 3, 6, 8, '#8E1F1B', 2.5);
    if (mood === 'guilty') return p(`M${x - 9} ${y + 1}q3 -5 6 0t6 0t6 0`, 'none', 3);
    if (mood === 'angry') return p(`M${x - 9} ${y + 5}q9 -10 18 0z`, '#8E1F1B', 2.5);
    if (mood === 'happy') return p(`M${x - 10} ${y - 2}q10 16 20 0z`, '#8E1F1B', 2.5);
    if (mood === 'flat' || mood === 'dead') return p(`M${x - 6} ${y + 1}h12`);
    return lip ? p(`M${x - 7} ${y}q3.500 -5 7 -1q3.500 -4 7 1q-7 8 -14 0z`, f, 2) : p(`M${x - 6} ${y}q6 5 12 0`);
  }
  const skinA = '#F4C59A', skinB = '#E3A873', skinC = '#F9DCC4';
  const nose = (x, y) => p(`M${x} ${y}q5 6 -1 7`, 'none', 2.5);
  const ears = (x1, x2, y, s) => c(x1, y, 5.5, s, 2.5) + c(x2, y, 5.5, s, 2.5);

  /* ---------- 人物：120 x 120 的半身像 ---------- */
  const PEOPLE = {
    jin(m) {
      const curls = [[33, 60], [30, 44], [36, 29], [49, 20], [64, 18], [78, 24], [87, 37], [90, 53], [85, 67]];
      const spots = [[34, 104], [48, 112], [60, 106], [74, 113], [88, 105], [26, 114], [96, 115]];
      return curls.map((q) => c(q[0], q[1], 13, '#7A2A1E')).join('') +
        p('M14 122q4 -30 32 -31h28q28 1 32 31z', '#F0A93B') +
        spots.map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="3.600" fill="#7A3B12" ${st(2)}/>`).join('') +
        p('M50 80h20v12q-10 9 -20 0z', skinA) + e(60, 58, 23, 25, skinA) +
        [[46, 34], [58, 30], [71, 34]].map((q) => c(q[0], q[1], 9.500, '#7A2A1E')).join('') +
        `<path d="M43 52q7 -8 14 0M64 52q7 -8 14 0" fill="#3FA7A0" stroke="#3FA7A0" stroke-width="5"/>` +
        eyes(m, 50, 71, 57) + nose(60, 60) + mouth(m, 60, 74, '#D42B26') + dot(75, 71, 1.8) +
        c(36, 72, 5, '#2C9C72', 2.5) + c(84, 72, 5, '#2C9C72', 2.5) +
        [44, 52, 60, 68, 76].map((x, i) => c(x, 94 + [0, 3, 4, 3, 0][i], 4, '#FFF6E0', 2)).join('');
    },
    jie(m) {
      return p('M16 122q2 -30 30 -32h28q28 2 30 32z', '#2F8F5B') + p('M46 90l14 14l14 -14', '#257347') +
        p('M52 98v14M68 98v14', 'none', 2.5) + p('M52 78h16v12q-8 6 -16 0z', skinC) + e(60, 56, 22, 25, skinC) +
        p('M36 56q-6 -34 22 -36l-4 -8l12 8l8 -7l0 10q16 8 10 33l-8 -14l-6 6l-6 -10l-8 10l-6 -8l-6 10z', '#2A2A38') +
        eyes(m, 51, 70, 59) + p('M46 67q5 4 10 0M65 67q5 4 10 0', 'none', 2) + nose(60, 62) + mouth(m, 60, 74) +
        `<path d="M34 54q0 -42 26 -42t26 42" fill="none" stroke="${INK}" stroke-width="10"/><path d="M34 54q0 -42 26 -42t26 42" fill="none" stroke="#E23B2E" stroke-width="5"/>` +
        r(26, 48, 13, 23, '#E23B2E', 6) + r(81, 48, 13, 23, '#E23B2E', 6) + p('M32 70q2 14 17 9', 'none', 3) + dot(50, 79, 3);
    },
    lin(m) {
      return p('M16 122q2 -30 30 -32h28q28 2 30 32z', '#8A5A34') + p('M46 90l14 30l14 -30z', '#FFF6E0') +
        p('M60 96l-13 -7v14zM60 96l13 -7v14z', '#D7352B') + c(60, 96, 3.5, '#D7352B', 2.5) +
        ears(37, 83, 58, skinA) + p('M39 50q-2 -28 21 -28t21 28v12q-1 23 -21 23t-21 -23z', skinA) +
        c(37, 46, 8, '#EFEDE6') + c(83, 46, 8, '#EFEDE6') + p('M38 32q14 -16 42 -4q-18 -1 -40 7z', '#EFEDE6', 2.5) +
        r(41, 47, 17, 15, '#DDF0EE', 3) + r(63, 47, 17, 15, '#DDF0EE', 3) + p('M58 53h5') +
        eyes(m === 'shock' ? 'idle' : m, 50, 71, 55) + p('M42 41l13 2M79 41l-13 2', 'none', 3.5) + nose(60, 62) + mouth(m, 60, 76);
    },
    mina(m) {
      return c(60, 13, 11, '#5A3420') + p('M26 122q2 -24 24 -28h20q22 4 24 28z', skinB) + p('M40 122l4 -27q16 12 32 0l4 27z', '#EF5A45') +
        p('M52 74h16v22q-8 7 -16 0z', skinB) + ears(38, 82, 57, skinB) + e(60, 53, 22, 26, skinB) +
        p('M38 50q-2 -30 22 -30t22 30q-8 -16 -22 -16t-22 16z', '#5A3420') +
        `<path d="M39 41q21 -16 42 0" fill="none" stroke="${INK}" stroke-width="11"/><path d="M39 41q21 -16 42 0" fill="none" stroke="#25A79A" stroke-width="6"/>` +
        eyes(m, 51, 70, 56) + p('M44 52l-4 -3M77 52l4 -3', 'none', 2.5) + nose(60, 58) + mouth(m, 60, 71, '#D9584A') +
        `<circle cx="37" cy="71" r="7" fill="none" ${st(3)}/><circle cx="83" cy="71" r="7" fill="none" ${st(3)}/>`;
    },
    tu(m) {
      return p('M12 122q2 -28 32 -32h32q30 4 32 32z', skinB) + p('M36 122l6 -31q18 22 36 0l6 31z', '#FFFDF5') +
        ears(35, 85, 56, skinB) + p('M37 52q0 -32 23 -32t23 32v10q0 25 -23 25t-23 -25z', skinB) +
        p('M52 21q-4 -8 -9 -8M60 20v-10M68 21q4 -8 9 -7', 'none', 2.5) + `<path d="M46 28q6 -5 12 -4" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>` +
        p('M42 46q8 -9 15 -1l-2 4q-6 -4 -12 1zM63 45q8 -8 15 1l-1 4q-6 -5 -12 -1z', '#F3F1EA', 2.5) + eyes(m === 'angry' ? 'idle' : m, 50, 70, 56) +
        nose(60, 60) + mouth(m, 60, 74) + [[45, 74], [49, 79], [72, 79], [76, 74], [55, 83], [66, 83]].map((q) => dot(q[0], q[1], 1.2)).join('') +
        p('M38 88q-10 4 -10 32h14q0 -20 8 -28zM82 88q10 4 10 32h-14q0 -20 -8 -28z', '#FFF6E0') + p('M29 108h13M78 108h13', 'none', 4).replace(INK, '#D7352B');
    },
    zuo(m) {
      return p('M34 40q-8 40 2 46h48q10 -6 2 -46z', '#1E1A22') + p('M18 122q2 -26 28 -31h28q26 5 28 31z', '#2B2730') + r(46, 78, 28, 18, '#2B2730', 6) +
        e(60, 55, 22, 25, skinC) + p('M38 52q2 -20 22 -20t22 20l-8 -8h-28z', '#1E1A22') +
        p('M28 32q0 -24 34 -22q34 2 30 18q-2 8 -32 6q-22 -2 -32 -2z', '#D7352B') + p('M62 10l4 -8', 'none', 4) +
        `<circle cx="50" cy="56" r="10" fill="#FFF9E8" ${st(3.5)}/><circle cx="71" cy="56" r="10" fill="#FFF9E8" ${st(3.5)}/>` + eyes(m === 'shock' ? 'idle' : m, 50, 71, 56) +
        nose(60, 61) + p('M60 72q-6 -5 -13 1q-3 0 -3 -4M60 72q6 -5 13 1q3 0 3 -4', 'none', 2.5) + mouth(m, 60, 76);
    },
    meng(m) {
      return p('M-2 122q-2 -34 30 -38h64q32 4 30 38z', skinB) + p('M18 122q0 -30 18 -39q24 14 48 0q18 9 18 39z', '#F59AB0') +
        c(60, 108, 9, '#FFF9EF', 2.5) + p('M55 101q-5 -14 0 -14q4 2 3 13M62 100q1 -13 5 -13q4 3 -1 14', '#FFF9EF', 2.5) + dot(57, 107, 1.5) + dot(63, 107, 1.5) +
        p('M46 70h28v16q-14 10 -28 0z', skinB) + ears(39, 81, 52, skinB) + p('M41 44q0 -24 19 -24t19 24v18q-3 15 -19 15t-19 -15z', skinB) +
        p('M40 44q-1 -27 20 -27t20 27q-4 -13 -20 -13t-20 13z', '#33241C') + p('M44 45l12 2M76 45l-12 2', 'none', 5) + eyes(m === 'angry' ? 'idle' : m, 51, 70, 53) +
        nose(60, 55) + mouth(m, 60, 67);
    },
    ye(m) {
      return p('M32 40q-12 60 -4 82h64q8 -22 -4 -82q-4 -28 -28 -28t-28 28z', '#17151C') + p('M22 122q4 -26 26 -30h24q22 4 26 30z', '#5B5563') +
        p('M53 78h14v13q-7 6 -14 0z', '#EFE7E2') + e(60, 56, 20, 25, '#EFE7E2') + eyes(m, 51, 70, 58) + `<path d="M64 67q6 4 12 0" fill="none" stroke="#9A86A0" stroke-width="3"/>` + mouth(m === 'idle' ? 'flat' : m, 61, 73) +
        p('M38 62q-4 -44 24 -44q22 0 21 42q-6 -20 -17 -28q0 26 -10 46q-14 2 -18 -16z', '#17151C') +
        p('M72 28l-10 -6l2 9l-5 5l13 -1l13 1l-5 -5l2 -9z', '#F5C518', 2.5) + p('M60 100l3 6h6l-5 4l2 6l-6 -4l-6 4l2 -6l-5 -4h6z', '#F5C518', 2);
    },
    jian(m) {
      return p('M20 122q2 -28 28 -31h24q26 3 28 31z', '#E5D8BF') + p('M46 91q14 12 28 0', 'none') + p('M52 76h16v15q-8 6 -16 0z', skinC) +
        e(60, 56, 22, 26, skinC) + p('M34 58q-4 -44 26 -44t26 44h-6l-2 -14h-36l-2 14z', '#D3A95B') + eyes(m === 'idle' ? 'flat' : m, 51, 70, 57) + nose(60, 59) + mouth(m === 'idle' ? 'flat' : m, 60, 73);
    },
    // 旺伯：open 0..1 控制嘴巴大小
    wang(m, open) {
      const big = open == null ? null : open;
      const mo = big == null ? mouth(m, 60, 79) : `<ellipse class="bigmouth" cx="60" cy="${80 + big * 6}" rx="${5 + big * 17}" ry="${1.5 + big * 17}" fill="#8E1F1B" ${st(3)}/>` +
        (big > 0.35 ? `<ellipse cx="60" cy="${84 + big * 16}" rx="${big * 10}" ry="${big * 6}" fill="#EF7A72"/>` : '');
      return p('M12 122q2 -28 34 -32h28q32 4 34 32z', '#2F6FA3') + p('M46 90l14 12l14 -12', '#FFF6E0') + p('M57 100h6l4 22h-14z', '#241712', 2) + r(80, 102, 15, 9, '#F5C518', 1, 2.5) +
        ears(34, 86, 58, skinB) + (big != null ? p(`M36 50h48v18q0 ${28 + big * 14} -24 ${28 + big * 14}t-24 -${28 + big * 14}z`, skinB) : p('M36 50h48v14q-2 26 -24 26t-24 -26z', skinB)) +
        c(38, 46, 5, '#C9C4BA', 2) + c(82, 46, 5, '#C9C4BA', 2) + eyes(m, 49, 71, 56) + p('M42 48q6 -5 12 -1M66 47q6 -4 12 1', 'none', 4) + e(60, 65, 7, 5.5, '#D98F62', 2.5) + mo +
        (big != null && big > 0.5 ? '' : p('M60 73q-9 -6 -17 3q9 4 17 0q8 4 17 0q-8 -9 -17 -3z', '#C9C4BA', 2.5)) +
        p('M32 44q-2 -28 28 -28t28 28z', '#2F6FA3') + p('M28 44q32 -10 64 0q-4 8 -32 7t-32 -7z', '#1D4C73') + c(60, 31, 6, '#F5C518', 2.5);
    }
  };
  function person(id, mood, open) { return PEOPLE[id](mood || 'idle', open); }
  const portrait = (id, mood, cls) => `<svg class="${cls || 'face'}" viewBox="0 0 120 120" aria-hidden="true">${person(id, mood)}</svg>`;

  /* ---------- 貓 ---------- */
  function cat() {
    return `<g class="cat">${p('M52 60q24 -4 18 -28q-2 -8 5 -8', 'none', 9)}<path d="M52 60q24 -4 18 -28q-2 -8 5 -8" fill="none" stroke="#F08A24" stroke-width="4" stroke-linecap="round"/>` +
      p('M14 64q-4 -30 20 -32q26 2 22 32z', '#F08A24') + p('M12 14l-2 -14l11 7h12l11 -7l-2 14q4 22 -15 23q-19 -1 -15 -23z', '#F08A24') +
      p('M24 7v7M28 6v9M32 7v7', 'none', 2) + `<g class="blink">${dot(20, 19, 2.6)}${dot(35, 19, 2.6)}</g>` + p('M25 25l2.500 2l2.500 -2M27.500 27v3', 'none', 2) + p('M13 25l-9 -2M13 29l-9 2M42 25l9 -2M42 29l9 2', 'none', 1.6) + '</g>';
  }

  /* ---------- 線索小圖 ---------- */
  function petIcon(kind) {
    return kind === 'cat'
      ? `<g>${p('M5 13l-1 -11l8 5h8l8 -5l-1 11q2 15 -11 15t-11 -15z', '#F08A24', 2.2)}${dot(12, 16, 1.7)}${dot(20, 16, 1.7)}${p('M14 21l2 1.500l2 -1.500', 'none', 1.6)}</g>`
      : `<g>${p('M6 18q0 -13 12 -13q9 0 9 9q0 13 -13 14q-8 0 -8 -10z', '#4FA3D1', 2.2)}${p('M26 11l6 3l-6 3z', '#F5C518', 2)}${dot(21, 11, 1.8)}${p('M10 17q6 6 11 0', 'none', 2)}${p('M7 22l-6 4', 'none', 2.5)}</g>`;
  }
  function cupIcon(kind) {
    const full = kind === 'full';
    return `<g>${p('M17 9l3 -9', 'none', 3)}${p('M6 9h20l-3 20h-14z', full ? '#C98343' : '#E4F1DF', 2.2)}${p('M4 9h24', 'none', 3)}` +
      (full ? [[12, 24], [16, 26], [20, 24], [14, 21], [18, 21]].map((q) => dot(q[0], q[1], 1.8)).join('') : p('M13 17q6 -4 6 2q-4 4 -6 -2z', '#4E9B57', 1.5)) + '</g>';
  }
  const icon = (kind, cls) => `<svg class="${cls || 'ico'}" viewBox="-1 -2 35 33" aria-hidden="true">${kind === 'cat' || kind === 'bird' ? petIcon(kind) : cupIcon(kind)}</svg>`;

  /* ---------- 房間小物 ---------- */
  const ROOMS = {
    meng: ['#F7D9D0', () => r(14, 12, 28, 34, '#FFF6E0', 0, 2.5) + txt(28, 27, '不', 11, '#D7352B') + txt(28, 40, '痛', 11, '#D7352B') + p('M118 54h36', 'none', 5) + r(112, 42, 8, 24, '#3A3A3A', 2) + r(150, 42, 8, 24, '#3A3A3A', 2)],
    ye: ['#6F6A8A', () => c(26, 26, 13, '#F5E9A8', 2.5) + dot(22, 23, 2.5, '#DCCB7A') + dot(30, 31, 2, '#DCCB7A') + r(128, 32, 10, 32, '#F2EFE6', 2) + p('M133 32q-6 -8 0 -14q6 6 0 14z', '#F59A23', 2.5)],
    tu: ['#CFE0B4', () => r(12, 12, 32, 38, '#fff', 0, 2.5) + raw(13.500, 13.500, 29, 9, '#D7352B') + txt(28, 45, '24', 20, '#1C7A4A') + p('M140 6v8', 'none', 2.5) + p('M124 32q0 -18 16 -18t16 18v20h-32z', '#FFF6E0', 2.5) + p('M132 18v34M140 14v38M148 18v34', 'none', 1.8)],
    zuo: ['#F5D06A', () => r(10, 12, 36, 32, '#FFFDF5', 0, 3.5) + c(23, 28, 7, '#D7352B', 0.1) + raw(28, 18, 12, 12, '#2F6FA3') + p('M14 40l10 -5l14 4', 'none', 2.5) + p('M132 70l8 -46l8 46M128 34h24v18h-24z', '#FFF6E0', 2.5)],
    lin: ['#C9DCD6', () => r(8, 10, 38, 60, '#8A5A34', 0, 2.5) + [0, 1, 2, 3, 4].map((i) => raw(11 + i * 6.6, 16 + (i % 2) * 4, 5, 22 - (i % 2) * 4, ['#D7352B', '#F5C518', '#2F6FA3', '#1C7A4A', '#FFF6E0'][i])).join('') + p('M8 39h38') + [0, 1, 2, 3].map((i) => raw(12 + i * 8, 46, 6, 22, ['#FFF6E0', '#2F6FA3', '#D7352B', '#F5C518'][i])).join('') + p('M130 70v-34M118 38q12 -26 24 0z', '#F08A24', 2.5)],
    mina: ['#F6C7A2', () => p('M22 70l-3 -20h22l-3 20z', '#D7683A', 2.5) + p('M30 50q-24 -8 -18 -28q16 4 18 28q-2 -28 10 -34q10 16 -10 34q4 -14 18 -14q0 12 -18 14', '#3E9B5E', 2.5) + e(140, 60, 15, 10, '#25A79A', 2.5) + p('M133 60q7 -6 14 0', 'none', 2)],
    jin: ['#F2B8B0', () => r(14, 36, 30, 28, '#3FA36B', 5, 2.5) + p('M16 36q13 -14 26 0z', '#DDE3E0', 2.5) + c(29, 26, 3, '#241712', 1) + c(29, 52, 4, '#F5C518', 2) + r(126, 10, 26, 46, '#D7352B', 0, 2.5) + txt(139, 30, '發', 17, '#F5C518') + txt(139, 50, '財', 17, '#F5C518')],
    jie: ['#8FB8C9', () => r(8, 28, 40, 28, '#241712', 3, 2.5) + raw(11, 31, 34, 22, '#58E0B0') + p('M18 48l6 -10l5 6l6 -9l6 13', 'none', 2.5) + p('M28 56v12M18 69h20', 'none', 3) + r(128, 40, 22, 26, '#D7352B', 2, 2.5) + txt(139, 58, '泡麵', 10, '#fff')]
  };

  /* ---------- 公寓外觀 ---------- */
  const GX = [22, 204], W = 174, H = 72, PITCH = 84, TOP = 62;
  function grille(x, y, w, h, kind) { // 每戶不同的鐵窗花
    let d = '';
    const n = kind % 4, y0 = y + h - 20;
    for (let i = 0; i <= 8; i++) d += `M${x + i * w / 8} ${y0}v20`;
    if (n === 0) for (let i = 0; i < 4; i++) d += `M${x + (i + .5) * w / 4 - 8} ${y0 + 10}a8 8 0 1 0 16 0a8 8 0 1 0 -16 0`;
    if (n === 1) for (let i = 0; i < 8; i++) d += `M${x + i * w / 8} ${y0}l${w / 8} 20`;
    if (n === 2) for (let i = 0; i < 8; i++) d += `M${x + i * w / 8} ${y0 + 10}q${w / 16} -14 ${w / 8} 0`;
    if (n === 3) for (let i = 0; i < 4; i++) d += `M${x + i * w / 4} ${y0 + 10}l${w / 8} -10l${w / 8} 10l-${w / 8} 10z`;
    return `<path d="${d}M${x} ${y0}h${w}" fill="none" stroke="#F3EEDC" stroke-width="2.200" pointer-events="none"/>`;
  }
  function building(residents, opt) {
    opt = opt || {};
    let o = `<svg class="building" viewBox="0 -18 400 502" role="group" aria-label="八卦公寓的剖面圖">`;
    o += `<defs><pattern id="tile" width="16" height="10" patternUnits="userSpaceOnUse"><rect width="16" height="10" fill="#3F9C83"/><path d="M0 .5h16M.5 0v5M8.500 5v5M0 5.500h16" stroke="#348771" stroke-width="1"/></pattern></defs>`;
    o += `<circle cx="200" cy="96" r="112" fill="#F08A24"/>`;
    // 屋頂
    o += r(52, 14, 40, 34, '#C9D2D4', 8) + p('M52 24h40M52 36h40', 'none', 2) + p('M58 48v10M86 48v10', 'none', 4);
    o += r(100, 20, 34, 28, '#C9D2D4', 8) + p('M100 30h34', 'none', 2) + p('M106 48v10M128 48v10', 'none', 4);
    o += p('M176 56v-46M160 14h32M164 22h24M168 30h16', 'none', 3);
    o += p('M212 26q50 12 108 0M212 16v42M320 16v42', 'none', 3) + p('M228 29l4 26h18l4 -23zM230 29l-9 9l6 5M254 32l8 9l-6 5', '#fff', 2.5) + p('M270 32h24l3 24h-11l-3 -14l-3 14h-12z', '#D7352B', 2.5) + p('M300 30h12v14h-12z', '#F5C518', 2.5);
    o += `<g transform="translate(326 -8) scale(.95)" class="rooftop-cat">${cat()}</g>`;
    // 牆
    o += `<rect x="10" y="58" width="380" height="416" fill="url(#tile)" ${st(4)}/>` + r(4, 52, 392, 12, '#E9DFC2', 2);
    residents.forEach((q, i) => {
      const x = GX[i % 2], y = TOP + 10 + Math.floor(i / 2) * PITCH, room = ROOMS[q.id];
      o += `<g class="win on" data-id="${q.id}" tabindex="0" role="button" aria-pressed="true" aria-label="${q.room} ${q.name}">`;
      o += `<clipPath id="cp-${q.id}"><rect x="${x}" y="${y}" width="${W}" height="${H}"/></clipPath>`;
      o += `<g clip-path="url(#cp-${q.id})"><rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${room[0]}"/><g transform="translate(${x + 3} ${y + 2})">${room[1]()}</g>` + grille(x + 2, y, W - 4, H - 1, i) +
        `<g class="who" style="animation-delay:-${(i * 0.7).toFixed(1)}s"><g class="who-art" transform="translate(${x + 40} ${y - 1}) scale(.78)">${person(q.id)}</g></g>` +
        `<rect class="dark" x="${x}" y="${y}" width="${W}" height="${H}" fill="#14202B"/>` +
        `<g class="glow">${dot(x + 81, y + 43, 4.200, '#FFF3B0')}${dot(x + 96, y + 43, 4.200, '#FFF3B0')}</g></g>`;
      if (opt.clues) o += `<g class="clue" transform="translate(${x + W - 72} ${y + 4})"><rect width="68" height="34" rx="6" fill="#FFF6E0" ${st(2)}/><g transform="translate(3 3) scale(.88)">${petIcon(q.pet)}</g><g transform="translate(36 4) scale(.88)">${cupIcon(q.sugar)}</g></g>`;
      o += `<rect class="frame" x="${x}" y="${y}" width="${W}" height="${H}" fill="none" ${st(4)}/>`;
      o += `<rect class="ring" x="${x - 3}" y="${y - 3}" width="${W + 6}" height="${H + 6}" fill="none" stroke="#D7352B" stroke-width="6" rx="2"/>`;
      o += `<g class="plate" transform="translate(${x - 4} ${y + H - 9})"><rect width="76" height="19" rx="2" fill="#FFF6E0" ${st(2.500)}/><text x="38" y="14.500" text-anchor="middle" font-size="13.500" font-weight="900" fill="${INK}">${q.room} ${q.name}</text></g>`;
      o += `<rect x="${x - 6}" y="${y - 6}" width="${W + 12}" height="${H + 20}" fill="transparent"/></g>`;
    });
    // 一樓
    o += `<rect x="10" y="408" width="380" height="68" fill="#E9DFC2" ${st(4)}/>`;
    o += r(22, 418, 98, 40, '#F7D98B') + `<g transform="translate(48 414) scale(.37)">${person('wang')}</g>` + `<rect x="22" y="444" width="98" height="16" fill="#8A5A34" ${st(3)}/>` + txt(71, 456.500, '管理室', 12, '#FFF6E0');
    o += r(150, 414, 78, 62, '#B5402F') + p('M189 414v62') + dot(183, 446, 3, '#F5C518') + dot(195, 446, 3, '#F5C518') + r(138, 416, 9, 46, '#D7352B', 0, 2) + r(231, 416, 9, 46, '#D7352B', 0, 2) + r(160, 398, 58, 17, '#F5C518', 2, 3) + txt(189, 411.500, '八卦公寓', 12.500);
    o += `<g class="fridge">` + r(258, 412, 40, 64, '#DDEDEB', 5) + p('M258 434h40M264 421v7M264 442v12', 'none', 3) + r(275, 417, 17, 12, '#FFF27A', 0, 1.5) + txt(283.500, 426.500, '勿偷', 7.500, '#D7352B') + '</g>';
    o += `<g transform="translate(312 424)">` + p('M10 36h34l10 -26h-8M44 36l8 -14', 'none', 5) + p('M6 32q0 -12 14 -12h16v14h-28z', '#F5C518') + p('M14 14h22q4 0 4 6h-28z', '#241712') + p('M46 8l12 26', '#F5C518', 7) + c(15, 42, 9, '#3A3A3A') + c(57, 42, 9, '#3A3A3A') + dot(15, 42, 3, '#ddd') + dot(57, 42, 3, '#ddd') + '</g>';
    return o + '</svg>';
  }

  /* ---------- 第三案：娃娃淹沒的房間 ---------- */
  function doll(i) {
    const col = ['#F08A24', '#F59AB0', '#8BC48A', '#F5C518', '#7DB7D8', '#C98343'][(i * 7) % 6], k = i % 3;
    const ear = k === 0 ? c(-11, -11, 6, col, 2.5) + c(11, -11, 6, col, 2.5) : k === 1 ? p('M-11 -8q-6 -24 2 -24q7 4 4 20M11 -8q6 -24 -2 -24q-7 4 -4 20', col, 2.5) : p('M-15 -4l-1 -16l12 6M15 -4l1 -16l-12 6', col, 2.5);
    return ear + c(0, 0, 15, col, 2.5) + e(0, 5, 6, 4.500, '#FFF6E0', 1.8) + dot(-6, -3, 2) + dot(6, -3, 2) + dot(0, 3.500, 1.8);
  }
  function dollRoom(who) {
    const roof = who === 'jian';
    let o = `<svg class="scene" viewBox="0 0 400 330" role="img" aria-label="${roof ? '頂樓加蓋，阿簡的極簡小屋' : '5A，阿猛的房間'}">`;
    o += `<rect x="14" y="50" width="372" height="268" fill="${roof ? '#EFE6D2' : '#F7C9C9'}" ${st(4)}/>`;
    o += roof ? p('M2 54l22 -36h352l22 36z', '#D7352B', 4) + Array.from({ length: 17 }, (_, i) => p(`M${34 + i * 21} 18l${(i - 8) * 1.300} 36`, 'none', 2)).join('') : r(4, 34, 392, 18, '#E9DFC2', 2, 4);
    o += roof
      ? r(38, 76, 66, 82, '#FFFDF5', 0, 3) + txt(71, 112, '少', 26) + txt(71, 142, '即是多', 15) + r(296, 76, 66, 52, '#BFE0EA', 0, 3) + p('M329 76v52', 'none', 2.5) + txt(330, 154, '（牆）', 13, '#A3967B')
      : r(34, 74, 74, 72, '#FFF6E0', 0, 3) + txt(71, 104, '鋼鐵', 22, '#D7352B') + txt(71, 132, '男子漢', 18, '#D7352B') + p('M296 116h66', 'none', 7) + r(288, 94, 14, 44, '#3A3A3A', 3) + r(356, 94, 14, 44, '#3A3A3A', 3);
    o += `<g class="who"><g id="dollWho" transform="translate(103 92) scale(1.620)">${person(who)}</g></g>`;
    o += `<path d="M14 288h372" ${st(3)}/><rect x="16" y="289" width="368" height="27" fill="${roof ? '#C9AE82' : '#D98C8C'}"/><g id="dolls">`;
    for (let i = 0; i < 40; i++) {
      const row = Math.floor(i / 10), k = i % 10, order = [4, 5, 3, 6, 2, 7, 1, 8, 0, 9][k];
      const x = 34 + order * 37 + (row % 2 ? 9 : -2) + ((i * 13) % 7) - 3, y = 298 - row * 31 + ((i * 5) % 7) - 3;
      o += `<g class="doll" transform="translate(${x} ${y}) rotate(${((i * 29) % 41) - 20}) scale(1.220)"><g>${doll(i)}</g></g>`;
    }
    return o + `</g></svg>`;
  }

  /* ---------- 第四案：電梯 ---------- */
  function elevator(who, mood, others) {
    let o = `<svg class="scene" viewBox="0 0 400 330" role="img" aria-label="電梯裡，大家捏著鼻子">`;
    o += raw(0, 0, 400, 330, '#C8553D') + Array.from({ length: 6 }, (_, i) => `<path d="M0 ${i * 58 + 20}h400" stroke="#B0452F" stroke-width="3"/>`).join('');
    o += r(40, 44, 320, 282, '#8C979B', 3, 5) + r(62, 62, 276, 264, '#DDE4E2', 0, 4) + raw(66, 66, 268, 30, '#F4F7F3') + p('M62 230h276', 'none', 7).replace(INK, '#8C979B');
    o += r(150, 8, 100, 30, '#241712', 4) + txt(200, 31, '▼ 臭', 20, '#FF6A3D');
    o += r(280, 104, 40, 56, '#FFF6E0', 0, 2.5) + txt(300, 126, '限乘', 13) + txt(300, 148, '８人', 14, '#D7352B');
    o += `<g transform="translate(46 150) scale(1.050)"><g class="who">${person(others[0], 'angry')}</g></g><g transform="translate(232 150) scale(1.050)"><g class="who" style="animation-delay:-1.300s">${person(others[1], 'dead')}</g></g>`;
    o += `<g transform="translate(112 118) scale(1.480)"><g class="who" style="animation-delay:-.600s">${person(who, mood)}</g></g>`;
    const cloud = (x, y, s, d) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="gas" style="animation-delay:${d}s"><path d="M-30 10q-14 -14 4 -20q2 -18 20 -12q14 -12 24 4q18 2 10 18q4 16 -16 12q-12 10 -22 0q-16 6 -20 -2z" fill="#A9C23F" ${st(2.500)}/><path d="M-12 0q6 -8 10 0t10 0" fill="none" ${st(2.500)}/></g></g>`;
    o += cloud(96, 290, 1.500, 0) + cloud(206, 304, 1.700, -1.200) + cloud(316, 288, 1.400, -2.100) + cloud(150, 262, .800, -3) + cloud(264, 256, .900, -.600);
    return o + '</svg>';
  }

  /* ---------- 第五案：管理室與答案堆 ---------- */
  function booth(mood, sub) {
    let o = `<svg class="scene" viewBox="0 0 400 372" role="img" aria-label="管理室，旺伯與答案統計">`;
    o += raw(0, 0, 400, 156, '#F7D98B') + Array.from({ length: 13 }, (_, i) => raw(i * 32, 0, 16, 156, '#F3CC6A')).join('');
    o += r(18, 18, 74, 52, '#fff', 0, 3) + txt(55, 40, '禁止', 17, '#D7352B') + txt(55, 60, '講八卦', 17, '#D7352B');
    o += `<g id="wangArt" transform="translate(112 14) scale(1.180)">${person('wang', mood)}</g>`;
    o += `<g id="boothBubble" transform="translate(324 70) scale(1.12)"></g><g id="crew" transform="translate(6 82)"></g>`;
    o += r(-4, 146, 408, 14, '#8A5A34', 0, 4) + raw(0, 158, 400, 214, '#22523F') + `<g id="chart"></g>`;
    return o + '</svg>';
  }

  /* ---------- 第六案：大嘴巴與八卦團 ---------- */
  function bigMouth(open, words, fuzz) {
    const mood = open > 0.7 ? 'happy' : open < 0.2 ? 'flat' : 'idle';
    let o = raw(0, 0, 400, 208, '#F08A24');
    for (let i = 0; i < 18; i++) { const a = i * 20 * Math.PI / 180, b = a + 0.17; o += `<path d="M130 116L${130 + 420 * Math.cos(a)} ${116 + 420 * Math.sin(a)}L${130 + 420 * Math.cos(b)} ${116 + 420 * Math.sin(b)}z" fill="#F5A53A"/>`; }
    o += `<g transform="translate(18 2) scale(1.800)">${person('wang', mood, open)}</g>`;
    o += p('M246 34h140v88h-112l-30 26l6 -26h-4z', '#FFF6E0', 4) + txt(316, 60, '想團購布丁的有', 14.500) + txt(316, 94, words, 30, '#D7352B') + txt(316, 113, fuzz, 10.5, '#6B5442');
    return `<g>${o}</g>`;
  }
  function crowd(states) { // 100 個八卦客
    const cols = ['#7A2A1E', '#241712', '#8A5A34', '#EFEDE6', '#5A3420'];
    let o = raw(0, 206, 400, 166, '#2E7D68') + p('M0 206h400', 'none', 4);
    for (let i = 0; i < 100; i++) {
      const x = 14.500 + (i % 20) * 19.500, y = 236 + Math.floor(i / 20) * 28, s = states ? states[i] : null;
      const h = cols[(i * 3) % 5];
      o += `<g transform="translate(${x} ${y})" class="gossip ${s === null ? 'wait' : ''}" style="animation-delay:-${(i * .37 % 2).toFixed(2)}s">` +
        `<circle r="9" fill="${h}" ${st(1.500)}/><circle cy="1.500" r="6.500" fill="${s === null ? '#F4C59A' : s ? '#FF5A46' : '#D5DEE0'}" ${st(1.500)}/>` +
        (s ? `<path d="M-3.500 0l1.500 -1.500l1.500 1.500M1 0l1.500 -1.500l1.500 1.500M-3 3.500q3 4 6 0z" fill="#8E1F1B" ${st(1.200)}/>` : s === false ? `<path d="M-4 -1h3M1 -1h3M-2 4h4" ${st(1.200)}/>` : `${dot(-2.500, 0, 1.100)}${dot(2.500, 0, 1.100)}`) + '</g>';
    }
    return o;
  }
  const pudding = `<g>${p('M18 66q4 -44 14 -46h36q10 2 14 46z', '#F8CF5A', 3.5)}${p('M29 26q2 -10 21 -10t21 10q2 12 -5 12t-6 -6q-3 14 -9 6t-10 0t-8 -4q-4 0 -4 -8z', '#8A3F1C', 3.5)}${e(50, 68, 44, 7, '#fff', 3.5)}<g class="blink">${dot(41, 48, 3)}${dot(59, 48, 3)}</g>${p('M45 55q5 4 10 0', 'none', 2.5)}</g>`;

  window.Art = { person, portrait, icon, building, dollRoom, elevator, booth, bigMouth, crowd, cat, pudding, txt, INK };
})();
