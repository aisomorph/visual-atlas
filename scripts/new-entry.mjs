#!/usr/bin/env node
// 新建一条素材：自动分配编号，生成 entry.json + demo.html 模板
// 用法：node scripts/new-entry.mjs <style|motion|layout> <英文短名slug> "<中文名>"
// 例子：node scripts/new-entry.mjs style ink-wash "水墨写意"
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const [type, slug, nameZh = ''] = process.argv.slice(2);
const PREFIX = { style: 'S', motion: 'M', layout: 'L' };
if (!PREFIX[type] || !slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('用法：node scripts/new-entry.mjs <style|motion|layout> <slug(小写字母数字-)> "<中文名>"');
  process.exit(1);
}
const dir = join(ROOT, 'entries', type);
mkdirSync(dir, { recursive: true });
const nums = readdirSync(dir).map((f) => +(f.match(/^[SML]-(\d+)/) || [])[1]).filter(Boolean);
const id = `${PREFIX[type]}-${String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0')}`;
const folder = join(dir, `${id}-${slug}`);
if (existsSync(folder)) { console.error('已存在：', folder); process.exit(1); }
mkdirSync(join(folder, 'refs'), { recursive: true });

const today = new Date().toISOString().slice(0, 10);
const CONFIG = {
  style: {
    palette: [{ role: '背景', hex: '#FFFFFF' }, { role: '主色', hex: '#000000' }, { role: '强调', hex: '#FF0000' }],
    fonts: { title: '', body: '', notes: '' },
    texture: '', lighting: '', shapes: '', background: '',
    do: [], dont: [],
  },
  motion: {
    duration_s: 0, easing: '', rhythm: '',
    keyframes: [{ t: 0, what: '' }],
    spec: [],
  },
  layout: {
    canvas: '16:9', grid: '', regions: [{ name: '', area: '' }],
    typography: '', spacing: '', notes: '',
  },
}[type];

const entry = {
  id, type,
  name: { zh: nameZh, en: '' },
  category: '',
  tags: [],
  scenes: [],
  reuse: 'B',
  summary: '',
  ask: '',
  prompt: '',
  config: CONFIG,
  demo: 'demo.html',
  refs: [],
  source: { platform: '', title: '', url: '', author: '', captured: today, license: '仅作个人学习参考' },
  notes: '',
  created: today,
};
writeFileSync(join(folder, 'entry.json'), JSON.stringify(entry, null, 2) + '\n');
writeFileSync(join(folder, 'demo.html'), readFileSync(join(ROOT, 'templates/demo.html'), 'utf8').replaceAll('{{ID}}', id).replaceAll('{{NAME}}', nameZh || slug));
console.log(`已创建 ${id}：${folder}`);
