/* Original inline illustrations. The demo works offline without icon or font CDNs. */
const art = (() => {
  const symbols = {
    arrow: 'M4 12h16m-7-7 7 7-7 7',
    refresh: 'M20 10a8 8 0 1 0-2 8M20 4v6h-6',
    tick: 'm4 13 5 5L20 6',
    spark: 'M10 3q1 9 9 9-8 1-9 9-1-8-8-9 7 0 8-9ZM19 2v6m-3-3h6',
    bulb: 'M9 18h6m-5 3h4M8 15c0-2-3-3-3-6a7 7 0 0 1 14 0c0 3-3 4-3 6Z',
    book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    card: 'M4 5h16v14H4zM8 9h8m-8 4h5',
    print: 'M7 7V3h10v4M7 17H3V8h18v9h-4m-10-4h10v8H7z',
    next: 'm9 6 6 6-6 6',
    flag: 'M5 21V4q3-2 7 0t7 0v10q-3 2-7 0t-7 0',
    save: 'M4 4h13l3 3v13H4ZM8 4v6h8V4M8 20v-6h8v6',
    layers: 'm2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  };
  const icon = (name,size=20) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[name]}"/></svg>`;
  const star = (x,y,r) => `<path transform="translate(${x} ${y}) scale(${r})" d="M0 -10Q1 -1 9 0 1 1 0 10-1 1-9 0-1-1 0-10" fill="#f9df83"/>`;
  const note = `<g transform="translate(39 59) rotate(-9 70 42)" stroke="#122f2c" stroke-width="2.8" stroke-linejoin="round">
    <path d="M2 19 92 4 126 43 124 68 31 85 1 44Z" fill="#d6ab5d"/>
    <path d="M1 19v23l30 40 93-17V42" fill="#ffdc8e"/>
    <path d="m2 31 29 38 92-15M2 38l29 39 92-15M31 69v13" fill="none" stroke="#ae7b36" stroke-width="1.3"/>
    <path d="M1 18 92 2l32 40-93 17Z" fill="#fff2bf"/>
    <path d="m25 23 54-10m-46 19 35-7m-27 15 24-5" fill="none" stroke="#b89b65" stroke-linecap="round"/>
    <g transform="translate(64 36) rotate(-36)">
      <path d="M-6 0 15-9h83q7 9 0 18H15Z" fill="#d8f987"/>
      <path d="M15 1h80v6H15Z" fill="#9abe5c" stroke="none"/>
      <path d="M-6 0 15-9v18Z" fill="#edc68e"/><path d="M0 0 5-3v6Z" fill="#18392d"/>
      <path d="M83-9h15a9 9 0 0 1 0 18H83Z" fill="#f2946d"/><path d="M77-9v18"/>
    </g></g>`;
  const cabinet = `<g transform="translate(267 27)" stroke="#0c2c28" stroke-width="3" stroke-linejoin="round">
    <path d="m5 23 47-19 82 16v88l-44 21-85-17Z" fill="#6ebea0"/>
    <path d="m5 23 85 16 44-19-82-16Z" fill="#bcf1cf"/>
    <path d="m90 39 44-19v88l-44 21Z" fill="#31816a"/>
    <path d="m12 32 71 13v34L12 66Z" fill="#264f42"/>
    <path d="m15 38 9 2v27l-9-2Z" fill="#f9d475"/><path d="m24 36 10 2v31l-10-2Z" fill="#fdfff1"/>
    <path d="m35 43 9 2v26l-9-2Z" fill="#ffa278"/><path d="m46 42 12 2v30l-12-2Z" fill="#d6fa7b"/>
    <path d="m58 51 10-2 12 27-11 1Z" fill="#fff4bd"/>
    <path d="m13 75 70 13v31l-70-14Z" fill="#aceaca"/><path d="m36 84 22 4v12l-22-4Z" fill="#fdf7dc"/>
    <path d="m41 90 12 2" stroke-width="1.5"/></g>`;
  const cloud = `<g transform="translate(468 35)" stroke="#153831" stroke-width="3" stroke-linejoin="round">
    <path d="M38 98C-3 99-5 45 29 40 31-3 91-6 104 30c37-8 59 52 19 66Z" fill="#80b9a3"/>
    <path d="M30 85C-8 85-7 35 25 31 32-7 86-6 98 25c32-8 56 50 17 60Z" fill="#fff9df"/>
    <path d="M25 31q11 0 16 8M98 25l2 9" fill="none" stroke-linecap="round"/>
    <path d="M60 104V73H41l33-32 32 32H87v31Z" fill="#80b94d"/>
    <path d="M56 99V68H39l31-31 31 31H83v31Z" fill="#d9fb81"/></g>`;
  function diagram() {
    return `<svg class="diagram" viewBox="0 0 650 181" aria-hidden="true">
      <g fill="#062a24" opacity=".57"><ellipse cx="103" cy="146" rx="67" ry="10"/><ellipse cx="335" cy="152" rx="74" ry="11"/><ellipse cx="541" cy="146" rx="61" ry="9"/></g>
      <path d="M180 104Q215 73 257 95M412 94q23-20 52-3" stroke="#a8cfaf" stroke-dasharray="5 6" stroke-width="2.5" fill="none"/>
      <path d="m249 86 10 10-14 2m211-15 10 9-13 3" fill="none" stroke="#a8cfaf" stroke-width="2.5"/>
      ${note}${cabinet}${cloud}
      ${star(41,51,1.15)}${star(217,127,.7)}${star(403,30,.85)}${star(622,53,1.26)}${star(609,34,.6)}
    </svg>`;
  }
  function hills() {
    return `<svg class="hills" viewBox="0 0 480 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle cx="359" cy="94" r="48" fill="#e0fa94"/>${star(400,23,.86)}${star(270,67,.61)}${star(76,91,1)}
    <path d="M0 158Q115 75 211 108T480 70V190H0Z" fill="#79bc95"/>
    <path d="M0 117C108 82 219 192 341 121Q439 73 480 106V190H0Z" fill="#479174"/>
    <path d="M0 175Q123 88 262 150T480 121V190H0Z" fill="#236353"/>
    <path d="M0 139Q106 188 176 164Q395 122 480 183V190H0Z" fill="#194b43"/>
    </svg>`;
  }
  return {icon,diagram,hills};
})();
