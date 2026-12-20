/* 我的视觉图鉴 · 前端（无依赖） */
(() => {
  const TYPE_LABEL = { style: '风格', motion: '动效', layout: '版式' };
  const TYPE_ROLE = {
    style: '风格（只管外观：颜色 / 字体 / 质感 / 光影）',
    motion: '动效（只管动作：位置 / 时长 / 缓动 / 节奏，不含颜色字体）',
    layout: '版式（只管布局：画面分区 / 文字层级 / 留白）',
  };
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const h = (tag, attrs = {}, html = '') => { const n = document.createElement(tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (html) n.innerHTML = html; return n; };

  let LIB = null, BYID = {};
  const state = {
    tab: 'style', q: '', collection: '', category: '', reuse: '', paused: false,
    combo: JSON.parse(localStorage.getItem('va-combo') || '{}'),
  };

  // ---------- 预览引擎 ----------
  const MP = { loading: {}, visible: new Set(), t0: performance.now() };
  function loadPack(id) {
    if (!MP.loading[id]) MP.loading[id] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = `vendor/motion-prompt/packs/${id}/pack.js`;
      s.onload = async () => { const p = MotionPrompt.packs[id]; try { if (p.ready) await p.ready; } catch (e) {} res(p); };
      s.onerror = rej; document.head.append(s);
    });
    return MP.loading[id];
  }
  function drawItem(it, u) {
    const k = it.k, p = it.p;
    k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1; k.filter = 'none'; k.globalCompositeOperation = 'source-over';
    k.clearRect(0, 0, p.width, p.height); k.save();
    try { it.cell(k, p.width, p.height, u); } catch (e) {}
    k.restore();
  }
  (function loop() {
    if (!state.paused) {
      const t = (performance.now() - MP.t0) / 1000;
      for (const it of MP.visible) drawItem(it, (t + it.phase) % it.p.cycle);
    }
    requestAnimationFrame(loop);
  })();

  const io = new IntersectionObserver((list) => {
    for (const en of list) {
      const box = en.target;
      if (en.isIntersecting) activate(box); else deactivate(box);
    }
  }, { rootMargin: '150px' });

  async function activate(box) {
    box._on = true;
    if (box._mp) {
      if (!box._mp.it) {
        const { e, c } = box._mp;
        const p = await loadPack(e.demo.pack);
        c.width = p.width; c.height = p.height;
        box._mp.it = { k: c.getContext('2d'), p, cell: p.cells[e.demo.index], phase: (e.demo.index * 0.37) % 1 };
      }
      if (box._on) { MP.visible.add(box._mp.it); drawItem(box._mp.it, ((performance.now() - MP.t0) / 1000 + box._mp.it.phase) % box._mp.it.p.cycle); }
    } else if (box._src && !box._frame) {
      const f = h('iframe', { src: box._src, loading: 'lazy', sandbox: 'allow-scripts allow-same-origin', title: 'demo' });
      f.onload = () => { if (state.paused) f.contentWindow.postMessage('pause', '*'); };
      box._frame = f; box.append(f);
    }
  }
  function deactivate(box) {
    box._on = false;
    if (box._mp && box._mp.it) MP.visible.delete(box._mp.it);
    if (box._frame && !box._keep) { box._frame.remove(); box._frame = null; }
  }

  function preview(e, cls = 'prev', keep = false) {
    const box = h('div', { class: cls });
    if (e.demo && e.demo.kind === 'motionprompt') {
      const c = document.createElement('canvas'); box.append(c); box._mp = { e, c };
    } else if (typeof e.demo === 'string') {
      box._src = e.demo; box._keep = keep;
    } else if (e.cover) {
      box.append(h('img', { src: e.cover, alt: e.name.zh, loading: 'lazy' }));
    } else box.append(h('span', { class: 'ph' }, '暂无样品'));
    io.observe(box);
    return box;
  }

  // ---------- 复制文本 ----------
  const abs = (p) => (/^https?:/.test(p) ? p : new URL(p, LIB.site_url || location.href).href);
  function brief(e) {
    const L = [];
    L.push(`【视觉图鉴 ${e.id}｜${e.name.zh}${e.name.en ? `（${e.name.en}）` : ''}】`);
    L.push(`类型：${TYPE_ROLE[e.type]}`);
    if (e.summary) L.push(`一句话：${e.summary}`);
    if (e.scenes && e.scenes.length) L.push(`适用场景：${e.scenes.join('、')}`);
    if (e.ask) L.push(`示例说法：${e.ask}`);
    if (e.collection === 'motion-prompt') {
      L.push('', e.prompt);
      if (e.config.code) L.push(`参考代码（Canvas 2D，时间纯函数）：${abs(e.config.code)}`);
      if (e.config.kit) L.push(`共享辅助代码：${abs(e.config.kit)}`);
    } else {
      L.push('参数（config）：', '```json', JSON.stringify(e.config, null, 2), '```');
      if (typeof e.demo === 'string') L.push(`可运行样片（参考实现，可直接读源码）：${abs(e.demo)}`);
      if (e.prompt) L.push('提示词：', e.prompt);
      if (e.notes) L.push(`备注：${e.notes}`);
    }
    return L.join('\n');
  }
  function comboText() {
    const picks = ['style', 'motion', 'layout'].map((t) => BYID[state.combo[t]]).filter(Boolean);
    if (!picks.length) return '还没有选择。到风格库 / 动效库 / 版式库里点卡片上的「＋组合」，或在左侧下拉框里选。';
    const line = { style: '外观（风格）', motion: '动作（动效）', layout: '布局（版式）' };
    const rule = {
      style: '颜色、字体、质感、光影只按它来',
      motion: '位置、时长、缓动、节奏只按它来；忽略它样片里的颜色和字体',
      layout: '画面分区、文字层级、留白按它来',
    };
    const L = ['请按我「视觉图鉴」里的以下组合来制作：'];
    for (const e of picks) L.push(`- ${line[e.type]}：${e.id} ${e.name.zh} —— ${rule[e.type]}`);
    L.push(`完整图鉴数据：${abs('library.json')}（可按编号查询 config 与 demo）`, '', '—— 以下为各项详细资料 ——', '');
    L.push(picks.map(brief).join('\n\n'));
    return L.join('\n');
  }
  async function copy(text, msg = '已复制') {
    try { await navigator.clipboard.writeText(text); }
    catch { const t = h('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    toast(msg);
  }
  let toastTimer;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1400); }

  function addCombo(e) {
    state.combo[e.type] = e.id; localStorage.setItem('va-combo', JSON.stringify(state.combo));
    updateComboCount(); toast(`已放入组合器：${TYPE_LABEL[e.type]} ${e.id}`);
  }
  function updateComboCount() { const n = Object.values(state.combo).filter((id) => BYID[id]).length; $('#comboCount').textContent = n ? n : ''; }

  // ---------- 卡片 ----------
  function card(e) {
    const c = h('article', { class: 'card' });
    const pv = preview(e);
    pv.append(h('span', { class: 'badge-id' }, esc(e.id)));
    if (e.collection === 'mine') pv.append(h('span', { class: 'badge-mine' }, '⭐ 我收录的'));
    pv.onclick = () => openDetail(e);
    c.append(pv);
    const tags = (e.tags || []).slice(0, 5).map((t) => `<span class="tag">${esc(t)}</span>`).join('');
    const body = h('div', { class: 'body' }, `
      <div class="name">${esc(e.name.zh)}<small>${esc(e.name.en || '')}</small></div>
      <div class="meta">${e.reuse ? `<span class="reuse ${e.reuse}">${e.reuse}</span> ` : ''}${esc(e.category || '')}</div>
      <div class="summary">${esc(e.summary)}</div>
      <div class="tags">${tags}</div>
      <div class="actions">
        <button class="primary" data-a="brief">复制调用说明</button>
        <button data-a="prompt">提示词</button>
        <button data-a="id">${esc(e.id)}</button>
        <button data-a="combo">＋组合</button>
      </div>`);
    $('.name', body).onclick = () => openDetail(e);
    body.addEventListener('click', (ev) => {
      const a = ev.target.dataset.a; if (!a) return;
      if (a === 'brief') copy(brief(e), `已复制 ${e.id} 调用说明`);
      if (a === 'prompt') copy(e.prompt || brief(e), '已复制提示词');
      if (a === 'id') copy(e.id, `已复制编号 ${e.id}`);
      if (a === 'combo') addCombo(e);
    });
    c.append(body);
    return c;
  }

  // ---------- 列表 ----------
  function matches(e) {
    if (e.type !== state.tab) return false;
    if (state.collection && e.collection !== state.collection) return false;
    if (state.category && e.category !== state.category) return false;
    if (state.reuse && e.reuse !== state.reuse) return false;
    if (state.q) {
      const hay = [e.id, e.name.zh, e.name.en, e.category, e.summary, e.ask, (e.tags || []).join(' '), (e.scenes || []).join(' '), e.prompt].join(' ').toLowerCase();
      return state.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
    }
    return true;
  }
  function renderGrid() {
    MP.visible.clear();
    const g = $('#grid'); g.innerHTML = '';
    const list = LIB.entries.filter(matches);
    $('#count').textContent = `${list.length} 条`;
    if (!list.length) { g.append(h('div', { class: 'empty' }, '没有符合条件的素材。<br>看到喜欢的风格？让 AI 把它收进图鉴吧。')); return; }
    const groups = new Map();
    for (const e of list) {
      const key = e.collection === 'mine' ? `⭐ 我收录的 · ${e.category || '未分类'}` : e.category || '未分类';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(e);
    }
    for (const [k, arr] of groups) {
      g.append(h('div', { class: 'group-title' }, `${esc(k)}<small>${arr.length}</small>`));
      for (const e of arr) g.append(card(e));
    }
  }
  function fillCategories() {
    const cats = [...new Set(LIB.entries.filter((e) => e.type === state.tab && (!state.collection || e.collection === state.collection)).map((e) => e.category || ''))].filter(Boolean);
    const sel = $('#fCategory');
    sel.innerHTML = '<option value="">全部分类</option>' + cats.map((c) => `<option ${c === state.category ? 'selected' : ''}>${esc(c)}</option>`).join('');
    if (!cats.includes(state.category)) state.category = '';
  }

  // ---------- 组合器 ----------
  function renderCombo() {
    MP.visible.clear();
    const wrap = $('#comboSlots'); wrap.innerHTML = '';
    for (const t of ['style', 'motion', 'layout']) {
      const e = BYID[state.combo[t]];
      const slot = h('div', { class: 'slot' + (e ? ' filled' : '') });
      slot.append(e ? preview(e, 'prev', true) : h('div', { class: 'prev' }, `<span class="ph">未选择${TYPE_LABEL[t]}</span>`));
      const opts = LIB.entries.filter((x) => x.type === t).map((x) => `<option value="${x.id}" ${x.id === state.combo[t] ? 'selected' : ''}>${esc(x.id)} ${esc(x.name.zh)}</option>`).join('');
      const info = h('div', {}, `<h4>${TYPE_LABEL[t]}</h4><div class="meta">${e ? esc(e.name.zh + ' · ' + (e.summary || '')) : TYPE_ROLE[t]}</div>
        <select><option value="">— 不使用 —</option>${opts}</select>`);
      $('select', info).onchange = (ev) => { state.combo[t] = ev.target.value; localStorage.setItem('va-combo', JSON.stringify(state.combo)); updateComboCount(); renderCombo(); };
      slot.append(info); wrap.append(slot);
    }
    $('#comboText').value = comboText();
  }

  // ---------- 详情 ----------
  function openDetail(e) {
    const d = $('#detail'), b = $('#detailBody');
    b.innerHTML = '';
    const wrap = h('div', { class: 'd-wrap' });
    const pv = h('div', { class: 'd-prev' });
    pv.append(h('button', { class: 'd-close', title: '关闭' }, '✕'));
    if (typeof e.demo === 'string') pv.append(h('iframe', { src: e.demo, sandbox: 'allow-scripts allow-same-origin', title: 'demo' }));
    else pv.append(preview(e, 'd-canvas', true));
    wrap.append(pv);
    const cfg = e.config || {};
    const pal = Array.isArray(cfg.palette) ? `<h4>配色</h4><div class="palette">${cfg.palette.map((p) => `<span class="sw"><i style="background:${esc(p.hex)}"></i>${esc(p.role || '')} ${esc(p.hex)}</span>`).join('')}</div>` : '';
    const spec = Array.isArray(cfg.spec) && cfg.spec.length ? `<h4>动作规格（可凭此复刻）</h4><ul>${cfg.spec.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '';
    const src = e.source || {};
    const refs = Array.isArray(e.refs) && e.refs.length ? `<h4>原始参考</h4><div class="refs">${e.refs.map((r) => /\.(png|jpe?g|webp|gif)$/i.test(r) ? `<a href="${esc(r)}" target="_blank"><img src="${esc(r)}"></a>` : `<a href="${esc(r)}" target="_blank">${esc(r.split('/').pop())}</a>`).join('')}</div>` : '';
    const info = h('div', { class: 'd-info' }, `
      <div class="meta">${esc(e.id)} · ${TYPE_LABEL[e.type]} ${e.reuse ? `· <span class="reuse ${e.reuse}">${e.reuse}</span>` : ''} · ${esc(e.category || '')}</div>
      <h2>${esc(e.name.zh)}</h2><div class="meta">${esc(e.name.en || '')}</div>
      <p>${esc(e.summary)}</p>
      ${e.scenes && e.scenes.length ? `<div class="tags">${e.scenes.map((s) => `<span class="tag">🎬 ${esc(s)}</span>`).join('')}</div>` : ''}
      <div class="actions" style="margin-top:12px">
        <button class="primary" data-a="brief">复制调用说明</button>
        <button data-a="prompt">复制提示词</button>
        <button data-a="config">复制参数 JSON</button>
        <button data-a="combo">＋组合</button>
        ${typeof e.demo === 'string' ? `<button data-a="open">新窗口看样片</button>` : ''}
      </div>
      ${e.ask ? `<h4>示例说法</h4><p>${esc(e.ask)}</p>` : ''}
      ${pal}${spec}
      ${cfg.use ? `<h4>适用</h4><p>${esc(cfg.use)}</p>` : ''}
      <h4>参数 config</h4><pre>${esc(JSON.stringify(cfg, null, 2))}</pre>
      ${e.prompt ? `<h4>提示词</h4><pre>${esc(e.prompt)}</pre>` : ''}
      ${e.notes ? `<h4>备注</h4><p>${esc(e.notes)}</p>` : ''}
      ${refs}
      <h4>来源</h4><p class="muted">${esc([src.platform, src.author, src.title].filter(Boolean).join(' · '))}
        ${src.url ? `<br><a href="${esc(src.url)}" target="_blank">${esc(src.url)}</a>` : ''}
        ${src.license ? `<br>许可：${esc(src.license)}` : ''}${e.created ? `<br>入库：${esc(e.created)}` : ''}</p>`);
    info.addEventListener('click', (ev) => {
      const a = ev.target.dataset.a; if (!a) return;
      if (a === 'brief') copy(brief(e), `已复制 ${e.id} 调用说明`);
      if (a === 'prompt') copy(e.prompt || brief(e), '已复制提示词');
      if (a === 'config') copy(JSON.stringify({ id: e.id, name: e.name, type: e.type, config: cfg }, null, 2), '已复制参数');
      if (a === 'combo') addCombo(e);
      if (a === 'open') window.open(e.demo, '_blank');
    });
    wrap.append(info); b.append(wrap);
    $('.d-close', b).onclick = () => d.close();
    d.showModal();
    history.replaceState(null, '', '#' + e.id);
  }
  $('#detail').addEventListener('close', () => { $('#detailBody').innerHTML = ''; history.replaceState(null, '', location.pathname + location.search); });
  $('#detail').addEventListener('click', (ev) => { if (ev.target.id === 'detail') ev.target.close(); });

  // ---------- 切换 ----------
  function setTab(t) {
    state.tab = t;
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    const isList = ['style', 'motion', 'layout'].includes(t);
    $('#toolbar').hidden = !isList; $('#grid').hidden = !isList;
    $('#combo').hidden = t !== 'combo'; $('#help').hidden = t !== 'help';
    if (isList) { fillCategories(); renderGrid(); }
    if (t === 'combo') renderCombo();
    localStorage.setItem('va-tab', t);
  }

  function bind() {
    document.querySelectorAll('#tabs button').forEach((b) => (b.onclick = () => setTab(b.dataset.tab)));
    let tm; $('#q').oninput = (e) => { clearTimeout(tm); tm = setTimeout(() => { state.q = e.target.value.trim(); renderGrid(); }, 150); };
    $('#fCollection').onchange = (e) => { state.collection = e.target.value; fillCategories(); renderGrid(); };
    $('#fCategory').onchange = (e) => { state.category = e.target.value; renderGrid(); };
    $('#fReuse').onchange = (e) => { state.reuse = e.target.value; renderGrid(); };
    $('#pauseBtn').onclick = () => {
      state.paused = !state.paused;
      $('#pauseBtn').textContent = state.paused ? '▶ 播放预览' : '⏸ 暂停预览';
      document.querySelectorAll('iframe').forEach((f) => f.contentWindow && f.contentWindow.postMessage(state.paused ? 'pause' : 'play', '*'));
    };
    $('#copyCombo').onclick = () => copy($('#comboText').value, '已复制组合说明');
  }

  async function init() {
    LIB = await fetch('library.json', { cache: 'no-cache' }).then((r) => r.json());
    BYID = Object.fromEntries(LIB.entries.map((e) => [e.id, e]));
    document.title = LIB.title; $('#siteTitle').textContent = LIB.title;
    const c = LIB.counts;
    $('#stats').innerHTML = [['总数', c.total], ['⭐ 我收录的', c.mine], ['风格', c.style], ['动效', c.motion], ['版式', c.layout]]
      .map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');
    for (const t of ['style', 'motion', 'layout']) $(`#tabs [data-tab=${t}] span`).textContent = c[t];
    $('#fCollection').innerHTML = '<option value="">全部来源</option><option value="mine">⭐ 我收录的</option>' +
      (LIB.collections || []).map((col) => `<option value="${esc(col.id)}">${esc(col.title)} (${col.count})</option>`).join('');
    $('#repoLink').textContent = $('#repoLink').href = LIB.site_url ? LIB.site_url.replace(/https:\/\/([^.]+)\.github\.io\/([^/]+)\/?/, 'https://github.com/$1/$2') : '';
    updateComboCount(); bind();
    const id = decodeURIComponent(location.hash.slice(1));
    if (BYID[id]) { setTab(BYID[id].type); openDetail(BYID[id]); }
    else setTab(localStorage.getItem('va-tab') || 'style');
  }
  init().catch((err) => { $('#grid').innerHTML = `<div class="empty">加载 library.json 失败：${esc(err.message)}<br>如果是直接双击打开的，请在文件夹里运行 <code>python3 -m http.server 8765</code> 再访问 http://127.0.0.1:8765</div>`; });
})();
