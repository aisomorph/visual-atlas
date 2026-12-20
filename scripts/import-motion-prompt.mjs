#!/usr/bin/env node
// 把 vendor/motion-prompt（MIT, Shohei Ohtaki）里的 264 个元素转换成本图鉴的统一条目格式，
// 输出到 collections/motion-prompt.json。motion-prompt 更新后：重新复制 vendor 再运行本脚本即可。
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const V = join(ROOT, 'vendor/motion-prompt');
const catalog = JSON.parse(readFileSync(join(V, 'api/v1/catalog.json'), 'utf8'));

// pack → 本图鉴的库
const TYPE_OF = {
  motion: 'motion', motion2: 'motion', camera: 'motion', camera2: 'motion',
  ui: 'motion', lp: 'motion', lp2: 'motion', lp3: 'motion',
  artstyle: 'style', photo: 'style', diagram: 'layout',
};

const zh = (o) => (o && (o['zh-Hans'] || o.en)) || '';
const metas = {};
for (const p of catalog.packs) {
  metas[p.pack] = JSON.parse(readFileSync(join(V, 'packs', p.pack, 'meta.json'), 'utf8'));
}

const entries = catalog.elements.map((e, i) => {
  const meta = metas[e.pack];
  const cat = meta.categories.find((c) => c.slug === e.category);
  const index = meta.elements.findIndex((x) => x.no === e.no);
  const promptFile = join(V, 'api/v1/en/p', `${e.id}.txt`);
  const codeFile = join(V, 'api/v1/en/e', `${e.id}.txt`);
  return {
    id: `MP-${e.id}`,
    type: TYPE_OF[e.pack] || 'motion',
    name: { zh: zh(e.name), en: e.name.en },
    category: `${zh(meta.title)} · ${zh(cat)}`,
    tags: e.tags || [],
    scenes: [],
    reuse: 'A',
    summary: zh(e.meaning),
    ask: zh(e.ask),
    prompt: existsSync(promptFile) ? readFileSync(promptFile, 'utf8').trim() : '',
    config: {
      spec: (e.spec && e.spec.en) || [],
      shows: (e.summary && e.summary.en) || '',
      use: (e.use && e.use.en) || '',
      canvas: { width: e.width, height: e.height, cycle_s: e.cycle },
      code: existsSync(codeFile) ? `vendor/motion-prompt/api/v1/en/e/${e.id}.txt` : null,
      kit: `vendor/motion-prompt/api/v1/kit/${e.pack}.js`,
    },
    demo: { kind: 'motionprompt', pack: e.pack, index },
    source: {
      title: `Motion Prompt #${e.id}`,
      url: `https://showheyohtaki.github.io/motion-prompt/#${e.id}`,
      author: 'Shohei Ohtaki (@showheyohtaki)',
      license: 'MIT',
    },
    collection: 'motion-prompt',
    created: '2026-12-19',
  };
});

writeFileSync(
  join(ROOT, 'collections/motion-prompt.json'),
  JSON.stringify({ collection: 'motion-prompt', title: 'Motion Prompt 动效名称库', license: 'MIT © Shohei Ohtaki', url: 'https://github.com/showheyohtaki/motion-prompt', entries }, null, 1)
);
const count = entries.reduce((a, e) => ((a[e.type] = (a[e.type] || 0) + 1), a), {});
console.log(`motion-prompt: ${entries.length} 条`, count);
