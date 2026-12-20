#!/usr/bin/env node
// 生成索引：扫描 entries/<type>/<id-slug>/entry.json 和 collections/*.json
// 输出 library.json（网页 + AI 读取）和 library.tsv（给 AI 快速浏览的精简目录）。
// 用法：node scripts/build.mjs        生成
//       node scripts/build.mjs --check 只校验不写文件
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const TYPES = ['style', 'motion', 'layout'];
const PREFIX = { style: 'S', motion: 'M', layout: 'L' };
const SITE = JSON.parse(readFileSync(join(ROOT, 'site.config.json'), 'utf8'));

const errors = [];
const warns = [];
const entries = [];
const seen = new Set();

function validate(e, where) {
  const need = ['id', 'type', 'name', 'summary'];
  for (const k of need) if (!e[k]) errors.push(`${where}: 缺少字段 ${k}`);
  if (e.type && !TYPES.includes(e.type)) errors.push(`${where}: type 必须是 ${TYPES.join('/')}`);
  if (e.name && !e.name.zh) errors.push(`${where}: name.zh 不能为空`);
  if (e.reuse && !['A', 'B', 'C'].includes(e.reuse)) errors.push(`${where}: reuse 只能是 A/B/C`);
  if (seen.has(e.id)) errors.push(`${where}: 编号重复 ${e.id}`);
  seen.add(e.id);
  if (!e.prompt) warns.push(`${where}: 没有 prompt`);
  if (!e.demo && !e.cover) warns.push(`${where}: 没有样片(demo)也没有封面(cover)`);
}

// 1) 自己收录的条目
for (const type of TYPES) {
  const dir = join(ROOT, 'entries', type);
  if (!existsSync(dir)) continue;
  for (const folder of readdirSync(dir).sort()) {
    const p = join(dir, folder, 'entry.json');
    if (!existsSync(p)) continue;
    let e;
    try { e = JSON.parse(readFileSync(p, 'utf8')); } catch (err) { errors.push(`${p}: JSON 解析失败 ${err.message}`); continue; }
    const base = `entries/${type}/${folder}/`;
    if (e.type !== type) errors.push(`${base}: type(${e.type}) 与所在文件夹(${type})不一致`);
    if (e.id && !e.id.startsWith(PREFIX[type] + '-')) errors.push(`${base}: ${type} 的编号应以 ${PREFIX[type]}- 开头`);
    validate(e, base);
    for (const f of ['demo', 'cover']) {
      if (typeof e[f] === 'string' && !/^https?:/.test(e[f])) {
        if (!existsSync(join(ROOT, base, e[f]))) errors.push(`${base}: ${f} 文件不存在 ${e[f]}`);
        else e[f] = base + e[f];
      }
    }
    if (Array.isArray(e.refs)) e.refs = e.refs.map((r) => (/^https?:/.test(r) ? r : base + r));
    e.path = base;
    e.collection = e.collection || 'mine';
    entries.push(e);
  }
}

// 2) 批量导入的合集
const colDir = join(ROOT, 'collections');
const collections = [];
for (const f of existsSync(colDir) ? readdirSync(colDir).filter((x) => x.endsWith('.json')).sort() : []) {
  const col = JSON.parse(readFileSync(join(colDir, f), 'utf8'));
  collections.push({ id: col.collection, title: col.title, license: col.license, url: col.url, count: col.entries.length });
  for (const e of col.entries) { validate(e, `collections/${f}#${e.id}`); entries.push(e); }
}

const mineFirst = (a, b) => (a.collection === 'mine') === (b.collection === 'mine') ? a.id.localeCompare(b.id, 'en', { numeric: true }) : a.collection === 'mine' ? -1 : 1;
entries.sort(mineFirst);

const counts = { total: entries.length };
for (const t of TYPES) counts[t] = entries.filter((e) => e.type === t).length;
counts.mine = entries.filter((e) => e.collection === 'mine').length;

const lib = {
  title: SITE.title,
  owner: SITE.owner,
  site_url: SITE.site_url,
  updated: new Date().toISOString(),
  how_to_use: '每条素材有唯一编号：S-=风格(外观) M-=动效(动作骨架) L-=版式(布局) MP-=Motion Prompt 导入。风格只管颜色/字体/质感，动效只管位置/时间/缓动，两者可自由组合。config 为可直接复用的参数，demo 为可运行的复刻样片（路径相对于 site_url）。',
  counts,
  collections,
  entries,
};

for (const w of warns.slice(0, 20)) console.warn('⚠️ ', w);
if (warns.length > 20) console.warn(`⚠️  ……另有 ${warns.length - 20} 条提醒`);
if (errors.length) { for (const e of errors) console.error('❌', e); process.exit(1); }

if (!CHECK) {
  writeFileSync(join(ROOT, 'library.json'), JSON.stringify(lib, null, 1));
  const tsv = ['# 编号\t库\t中文名\t英文名\t分类\t复用\t标签\t一句话', ...entries.map((e) => [e.id, e.type, e.name.zh, e.name.en || '', e.category || '', e.reuse || '', (e.tags || []).join(','), (e.summary || '').replace(/\s+/g, ' ')].join('\t'))];
  writeFileSync(join(ROOT, 'library.tsv'), tsv.join('\n') + '\n');
}
console.log(`✅ ${CHECK ? '校验通过' : '已生成 library.json / library.tsv'}：共 ${counts.total} 条（风格 ${counts.style} / 动效 ${counts.motion} / 版式 ${counts.layout}；我收录的 ${counts.mine} 条）`);
