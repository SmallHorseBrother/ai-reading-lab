'use strict';
const { profiles, storage, initial, restore, evidence, verify, card, validCard } = PracticeEngine;
const { icon } = art;
const $ = selector => document.querySelector(selector);
const app = $('#app');
const stateKey = 'reading-lab:practice:v1';
const cardKey = 'reading-lab:excerpt:v1';
const sample = {book:'夜读笔记', quote:'我把整晚的雨声，夹在这一页里。'};
let sessionOK = true;
let aiReady = false;
let current = '';
let activeRequest;
let volatileCard = null;
let checking = false;

function read(area,key) {
  try { return JSON.parse(window[area].getItem(key)); }
  catch { return null; }
}
const state = restore(read('sessionStorage',stateKey));
function remember() {
  try { sessionStorage.setItem(stateKey, JSON.stringify(state)); }
  catch { sessionOK = false; }
  return sessionOK;
}
const localCard = () => read('localStorage',cardKey);
const freshTrial = verify(state, localCard());
remember();
const pressed = yes => 'aria-pressed="' + Boolean(yes) + '"';
function choices(items, key, selected) {
  return items.map((item,i) => `
    <button data-${key}="${i}" class="choice ${i === selected ? (i === (key === 'quiz' ? 1 : 2) ? 'correct' : 'incorrect') : ''}" ${pressed(i === selected)}>
      <b>${'ABC'[i]}</b><span>${item}</span>${i === selected ? icon(i === (key === 'quiz' ? 1 : 2) ? 'tick' : 'bulb',18) : ''}
    </button>`).join('');
}
function heading(kicker,title,aside) {
  return `<div class="heading">
    <div><p class="kicker">${icon('book',17)} 读书摘录卡 <span>/</span> ${kicker}</p><h1>${title}</h1></div>
    ${aside}
  </div>`;
}
function coachExplanation() {
  const profile = profiles[state.profile];
  return state.depth === 'intro' ? profile.intro :
    `刷新会重建页面的 JavaScript 环境。要保留${profile.noun}，保存时写入 localStorage，打开页面时还要读回。同一浏览器配置下，协议、域名和端口都相同才能共享。跨设备需要额外的同步服务。`;
}
function learn() {
  const profile = profiles[state.profile];
  const answer = state.lastAnswer[state.profile];
  const hint = [
    '页面里的变量会随刷新消失。想想哪种做法可以留到下一次打开。',
    '选对了。写入本地后，还要在打开页面时把内容读回来。',
    '云端也可以保存，但这个任务无需跨设备。试试只用浏览器就能完成的方案。',
  ][answer];
  const tabs = Object.entries(profiles).map(([id,p]) =>
    `<button data-profile="${id}" ${pressed(id === state.profile)}>${p.title}</button>`).join('');
  const objects = profile.objects.map((object,i) => `<div><strong>${object}</strong><span>${storage[i]}</span></div>`).join('');
  return heading('个性化讲解', '刷新一下，摘录去哪了？',
    `<div class="profile"><span>选择熟悉的领域</span><div class="segment">${tabs}</div></div>`) + `
    <div class="columns">
      <section class="panel concept">
        <div class="board">
          <div class="board-top"><span>${icon('spark')} 学习伙伴</span>
            <button id="depth">${state.depth === 'intro' ? '看技术原理' : '换回生活比喻'} ${icon('next',16)}</button>
          </div>
          <h2>把网页想成${state.profile === 'literature' ? '一座' : '一家'}${profile.setting}</h2>
          ${art.diagram()}<div class="labels">${objects}</div>
        </div>
        <div class="explanation">
          <div class="between"><h3>${icon('bulb')} ${state.depth === 'intro' ? '从你熟悉的场景出发' : '保存时写入，加载时读回'}</h3>
          <button id="coach" class="soft" ${aiReady ? '' : 'hidden'}>${icon('spark',16)} AI 再讲一次</button></div>
          <p id="explain" aria-live="polite">${coachExplanation()}</p>
        </div>
      </section>
      <section class="panel quiz">
        <div class="between"><h2>${icon('flag')} 先做个判断</h2><span class="tag">单选</span></div>
        <p class="question">${profile.question}</p>
        <div class="choices">${choices(storage,'quiz',answer)}</div>
        <p class="hint ${answer === 1 ? 'ok' : ''}" role="status">${icon(answer === 1 ? 'tick':'bulb')} ${hint || '先想一想，刷新页面后哪些东西会消失？'}</p>
        <a class="primary full" href="#work">进入实训工作台 ${icon('arrow')}</a>
      </section>
    </div>`;
}
async function explainAgain(button) {
  if (!aiReady || button.disabled) return;
  const answer = state.lastAnswer[state.profile];
  activeRequest = new AbortController();
  const {signal} = activeRequest;
  const output = $('#explain');
  button.disabled = true;
  output.textContent = '正在按你的选择重新讲解…';
  try {
    const response = await fetch('/api/coach', {
      method:'POST', headers:{'Content-Type':'application/json'}, signal,
      body:JSON.stringify({profile:state.profile, depth:state.depth,
        stuck:answer === undefined ? 'start' : answer === 1 ? 'right' : 'wrong'}),
    });
    if (!response.ok) throw Error();
    const {text} = await response.json();
    if (typeof text !== 'string' || !text.trim()) throw Error();
    output.textContent = text;
  } catch {
    output.textContent = 'AI 暂不可用，继续使用本地讲解。' + coachExplanation();
  } finally { button.disabled = false; }
}

const trialTitle = {lost:'摘录丢失',kept:'摘录已恢复',miss:'未找回本次摘录'};
function work() {
  const last = state.trials.at(-1);
  const hasLocal = state.strategy === 'local';
  const trial = state.last ? '已保存，等待验证' : trialTitle[last] || '等待首次保存';
  const status = state.last ? '现在刷新此页，对照保存前后的内容。' :
    last === 'kept' ? '本次保存标识与本地读回的内容匹配。试试换台电脑呢？' :
    last === 'lost' ? '刷新清空了页面内存。切换到本地存储，再试一次。' :
    last === 'miss' ? '没有匹配这次保存的数据。请检查存储权限，并重新保存。' :
    '先试页面内存。保存后点「刷新验证」，看看摘录还在不在。';
  return heading('实训工作台','让摘录在刷新后留下来',
    `<a class="outline" href="#report">查看能力档案 ${icon('arrow',18)}</a>`) + `
    <div class="work-grid">
      <section class="panel editor">
        <h2>${icon('card')} 编辑摘录</h2>
        <label for="book">书名</label><input type="text" maxlength="80" id="book" autocomplete="off">
        <label for="quote">摘录</label><textarea id="quote" maxlength="200" rows="3" autocomplete="off"></textarea>
        <h3>选择保存方式</h3>
        <div class="segment strategy">
          <button data-strategy="memory" ${pressed(!hasLocal)}>页面内存</button>
          <button data-strategy="local" ${pressed(hasLocal)}>本地存储</button>
        </div>
        <p class="micro" id="save-hint">${hasLocal ? '保存在此浏览器，请用示例文字。' : '保留到本次页面关闭或刷新。'}</p>
        <button class="primary full" id="save">${icon('save',18)} 保存摘录</button>
        <p role="alert" id="error"></p>
      </section>
      <section class="panel canvas">
        <div class="between"><h2>${icon('book')} 作品预览</h2><span class="tag" id="preview-status"></span></div>
        <div class="quote-card" id="card">
          <div class="ink"><b>“</b><blockquote id="preview"></blockquote><cite id="byline"></cite></div>
          ${art.hills()}
        </div>
        <p class="micro" id="restore-note"></p>
      </section>
      <section class="panel check">
        <h2>${icon('layers')} 刷新验证</h2>
        <div class="trial ${!state.last && last === 'kept' ? 'pass' : ''}">
          <div class="between"><span>最近一次结果</span>${icon(last === 'kept' && !state.last ? 'tick' : 'refresh',20)}</div>
          <strong id="trial">${trial}</strong><p id="advice">${status}</p>
        </div>
        <ol class="runs">
          <li class="${state.lost ? 'done':''}"><b>${state.lost ? icon('tick',15) : '1'}</b><div>复现问题<small>内存保存 → 刷新页面</small></div></li>
          <li class="${state.kept ? 'done':''}"><b>${state.kept ? icon('tick',15) : '2'}</b><div>修复并检查<small>本地保存 → 读回摘录</small></div></li>
        </ol>
        <button id="verify" class="primary full" ${state.last && sessionOK ? '' : 'disabled'}>${icon('refresh',18)} 刷新验证</button>
        ${state.lost && state.kept && !state.last ? '<a href="#report" class="after-run">完成迁移挑战 →</a>' : ''}
      </section>
    </div>`;
}
function preview(data, label) {
  $('#preview').textContent = data?.quote || '等待生成摘录';
  $('#byline').textContent = data?.book ? '《' + data.book + '》' : '';
  $('#preview-status').textContent = label;
}
function loadEditor() {
  const saved = state.strategy === 'memory' ? volatileCard : localCard();
  const restored = validCard(saved) ? saved : null;
  $('#book').value = restored?.book ?? sample.book;
  $('#quote').value = restored?.quote ?? sample.quote;
  const empty = !restored && (state.trials.length || state.last);
  preview(restored || (empty ? null : sample), restored ? '已保存' : empty ? '未找到' : '示例');
  $('#restore-note').textContent = empty ? '编辑区已重新填入示例，先前的摘录没有恢复。' :
    restored ? '当前显示上次保存的内容。更改后请重新保存。' : '修改左侧文字即可实时预览，保存后再验证。';
  if (state.trials.at(-1) === 'miss' && !state.last) $('#restore-note').textContent = '未匹配本次保存。其他保存记录不能作为通过依据。';
  function dirty() {
    preview({book:$('#book').value.trim(),quote:$('#quote').value.trim()}, '待保存');
    $('#restore-note').textContent = '预览已改变，请重新保存后再验证。';
    $('#error').textContent = '';
    $('#verify').disabled = true;
  }
  $('#book').oninput = $('#quote').oninput = dirty;
  document.querySelectorAll('[data-strategy]').forEach(el => {
    el.onclick = () => {
      if (state.strategy === el.dataset.strategy) return;
      state.strategy = el.dataset.strategy;
      for (const target of document.querySelectorAll('[data-strategy]'))
        target.setAttribute('aria-pressed',target === el);
      $('#save-hint').textContent = state.strategy === 'local' ? '保存在此浏览器，请用示例文字。' : '保留到本次页面关闭或刷新。';
      state.last = null;
      remember();
      dirty();
    };
  });
  $('#save').onclick = () => {
    const strategy = state.strategy;
    let next;
    try { next = card($('#book').value,$('#quote').value,crypto.getRandomValues(new Uint32Array(3)).join('-')); }
    catch (err) { $('#error').textContent = err.message; return; }
    try {
      if (strategy === 'local') localStorage.setItem(cardKey,JSON.stringify(next));
      else volatileCard = next;
    } catch { $('#error').textContent = '本地存储不可用，请允许此网站保存数据后再试。'; return; }
    state.last = {kind:strategy,ticket:next.ticket};
    remember();
    render(false);
    if (!sessionOK) $('#error').textContent = '会话存储不可用，无法跨刷新验证。';
    else if (matchMedia('(max-width: 680px)').matches) $('.check').scrollIntoView({block:'center'});
  };
  $('#verify').onclick = () => {
    if (!state.last || checking) return;
    state.pending = true;
    if (remember()) {
      checking = true;
      location.reload();
    } else {
      state.pending = false;
      $('#error').textContent = '会话存储不可用，请换一个常规浏览器窗口。';
    }
  };
}

function report() {
  const skills = evidence(state);
  const count = skills.filter(item => item[1]).length;
  const pick = state.transfer.at(-1);
  const descriptions = [
    '页面内存只留在当前标签页，手机无法访问。',
    '本地存储留在当前浏览器，登录并不会让它自动同步。',
    '选对了。服务端应按账号写入，并在新设备登录后读取。还要验证其他账号看不到这条摘录。',
  ];
  const rows = skills.map(([name,done,tip,to],i) => `
    <a href="#${to}" class="skill ${done ? 'done':''}" ${to === 'report' ? 'id="jump"' : ''}>
      <b>${done ? icon('tick',19) : i+1}</b>
      <div><h3>${name}</h3><p>${tip}</p></div>
      <span>${done ? '已完成' : '去练习'} ${icon('next',16)}</span>
    </a>`).join('');
  const detail = state.trials.length ? state.trials.slice(-4).map(item => trialTitle[item]).join(' → ') : '还未刷新验证';
  return heading('能力档案','从作品里看见你的判断',
    `<button class="outline" id="print">${icon('print',18)} 打印档案</button>`) + `
  <div class="columns report">
    <section class="panel proofs">
      <div class="board overview">
        <div><p>${icon('layers',18)} 本课实践记录</p>
          <strong id="total">${count} / 4</strong><span>项已完成</span>
          <p class="summary">${state.quiz.length} 次概念判断　·　${state.trials.length} 次刷新验证　·　${state.transfer.length} 次迁移作答</p>
        </div>
        <svg class="ring" viewBox="0 0 150 150" aria-hidden="true">
          <circle cx="75" cy="75" r="61" fill="none" stroke="#FFFFFF28" stroke-width="13"/>
          <circle cx="75" cy="75" r="61" fill="none" stroke="#d6f780" pathLength="100" stroke-dasharray="${count*25} 100" stroke-linecap="${count?'round':'butt'}" stroke-width="13" transform="rotate(-90 75 75)"/>
          <path d="M75 39 105 51v19q0 22-30 39-30-17-30-39V51Z" stroke="#fbf8df" stroke-width="4" fill="none" stroke-linejoin="round"/>
          <path d="${count === 4 ? 'm60 72 10 10 20-21' : 'M61 74h28m-14-14v28'}" stroke="#d6f780" stroke-width="5" stroke-linecap="round" fill="none"/>
        </svg>
      </div>
      <div class="skill-list">${rows}</div>
    </section>
    <section class="panel quiz">
      <div class="between"><h2>${icon('flag')} 换个场景试试</h2><span class="tag">迁移挑战</span></div>
      <p class="question">读者在电脑上保存了摘录，想在手机登录后接着看。你会怎样改？</p>
      <div class="choices">${choices(['让电脑上的网页保持打开','把摘录再写一次本地存储','按账号同步到服务端，再由手机读取'],'transfer',pick)}</div>
      <p class="hint ${pick === 2 ? 'ok':''}" role="status">${icon(pick === 2 ? 'tick':'bulb')} ${descriptions[pick] || '换一台设备，两个浏览器共享哪些数据？'}</p>
      <div class="record"><h3>${icon('clock',17)} 最近的刷新记录</h3><p>${detail}</p></div>
    </section>
  </div>
  <p class="notice">记录来自本标签页，反映本次任务的完成情况。迁移题为方案判断，未实际接入云同步。此档案仅供学习复盘。</p>`;
}
function render(scroll=true) {
  activeRequest?.abort();
  const page = location.hash.slice(1);
  current = ['learn','work','report'].includes(page) ? page : 'learn';
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === '#' + current) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  app.innerHTML = ({learn,work,report})[current]();
  if (!sessionOK) app.insertAdjacentHTML('afterbegin','<p role="alert">浏览器限制了会话存储，无法跨刷新验证。请使用常规窗口或本地服务。</p>');
  if (current === 'work') loadEditor();
  if (current === 'learn') {
    $('#depth').onclick = () => {
      state.depth = state.depth === 'intro' ? 'advanced' : 'intro';
      remember(); render(false);
    };
    $('#coach').onclick = event => explainAgain(event.currentTarget);
    document.querySelectorAll('[data-profile]').forEach(el => el.onclick = () => {
      if (state.profile === el.dataset.profile) return;
      state.profile = el.dataset.profile;
      remember(); render(false);
    });
  }
  if (current === 'report') {
    $('#print').onclick = () => window.print();
    $('#jump').onclick = event => {
      event.preventDefault();
      $('[data-transfer]').focus();
    };
  }
  for (const kind of ['quiz','transfer']) {
    document.querySelectorAll('[data-'+kind+']').forEach(el => el.onclick = () => {
      const value = Number(el.dataset[kind]);
      const previous = kind === 'quiz' ? state.lastAnswer[state.profile] : state.transfer.at(-1);
      if (previous === value) return;
      if (kind === 'quiz') state.lastAnswer[state.profile] = value;
      state[kind].push(value);
      remember(); render(false);
      $('[data-'+kind+'="'+value+'"]').focus({preventScroll:true});
    });
  }
  if (scroll) window.scrollTo(0,0);
}

$('#reset').innerHTML = icon('refresh');
$('#reset').onclick = () => $('#reset-box').showModal();
$('#reset-box').onclose = event => {
  if (event.target.returnValue !== 'confirm') return;
  event.target.returnValue = '';
  try { localStorage.removeItem(cardKey); } catch { /* Access may be disabled. */ }
  Object.assign(state,initial());
  volatileCard = null;
  remember();
  if (location.hash !== '#learn') location.hash = 'learn';
  else render();
};
window.addEventListener('hashchange', () => render());
render();
if (freshTrial && current === 'work' && matchMedia('(max-width: 680px)').matches) {
  requestAnimationFrame(() => $('.check')?.scrollIntoView({block:'center'}));
}
if (['localhost','127.0.0.1'].includes(location.hostname) && location.port === '8765' &&
    ['/','/index.html'].includes(location.pathname)) {
  fetch('/api/status').then(r => r.ok ? r.json() : {}).then(({enabled}) => {
    if (!enabled) return;
    aiReady = true;
    $('#mode').textContent = 'AI 已配置';
    if ($('#coach')) $('#coach').hidden = false;
  }).catch(() => {});
}
