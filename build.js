// Paketlerden yerleşim + topluluk hesaplar: node build.js  -> site/data/layout.json
const fs = require('fs'), path = require('path');
const L = '';
const Graph = require(L + 'graphology');
const louvain = require(L + 'graphology-communities-louvain');
const fa2 = require(L + 'graphology-layout-forceatlas2');
const noverlap = require(L + 'graphology-layout-noverlap');
const core = require('./site/graph-core.js');
const dir = path.join(__dirname, 'site', 'data');
const man = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json')));
const packs = man.packs.map(f => JSON.parse(fs.readFileSync(path.join(dir, 'packs', f))));
const D = core.merge(packs);
const EN = JSON.parse(fs.readFileSync(path.join(dir, 'i18n', 'en.json')));
const g = core.build(Graph, D);

// tohumlu rastgele
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const comm = louvain(g, { rng: rnd, resolution: 1.1, getEdgeWeight: (k, a) => a.rel === 'trig' ? 2 : a.rel === 'uni' ? 0.3 : 1 });
// topluluk etiketleri: en çok bağlı yapım + karakter
const groups = {};
g.forEachNode((n, a) => { (groups[comm[n]] = groups[comm[n]] || []).push(n); });
const order = Object.keys(groups).sort((x, y) => groups[y].length - groups[x].length);
const remap = {}; order.forEach((c, i) => remap[c] = i);
const names = order.map(c => {
  const ns = groups[c];
  const top = k => ns.filter(n => g.getNodeAttribute(n, 'kind') === k).sort((a, b) => g.degree(b) - g.degree(a))[0];
  const clean = n => g.getNodeAttribute(n, 'label').split(' / ')[0].replace(/ \(.*\)$/, '');
  const uni = ns.filter(n => g.getNodeAttribute(n, 'kind') === 'universe' && n !== 'mcu').sort((a, b) => g.degree(b) - g.degree(a))[0];
  const c1 = top('character'), p1 = top('production');
  let second = p1 && (!c1 || clean(p1) !== clean(c1)) ? p1 : uni;
  if (uni && g.degree(uni) > (p1 ? g.degree(p1) : 0)) second = uni;
  const ids = [c1, second].filter(Boolean);
  const cleanS = s => s.split(' / ')[0].replace(/ \(.*\)$/, '');
  const enLabel = n => { const k = g.getNodeAttribute(n, 'kind'); const t = k === 'character' ? EN.characters[n] && EN.characters[n][0] : k === 'production' ? EN.productions[n] : (EN.entities[n] && EN.entities[n][0]); return t || g.getNodeAttribute(n, 'label'); };
  const name = [...new Set(ids.map(clean))].join(' · ') || g.getNodeAttribute(ns[0], 'label');
  const name_en = [...new Set(ids.map(n => cleanS(enLabel(n))))].join(' · ') || name;
  return { name, name_en, size: ns.length };
});
// başlangıç: topluluk başına çember dilimi
const K = order.length;
g.forEachNode(n => {
  const c = remap[comm[n]], ang = c / K * Math.PI * 2, r = 400 + (c % 3) * 160;
  g.setNodeAttribute(n, 'x', Math.cos(ang) * r + (rnd() - .5) * 120);
  g.setNodeAttribute(n, 'y', Math.sin(ang) * r + (rnd() - .5) * 120);
  g.setNodeAttribute(n, 'size', 2 + Math.sqrt(g.degree(n)) * 1.6);
});
const settings = fa2.inferSettings(g);
Object.assign(settings, { barnesHutOptimize: true, linLogMode: true, gravity: 1, strongGravityMode: false, scalingRatio: 10, slowDown: 2, outboundAttractionDistribution: false });
fa2.assign(g, { iterations: 2000, settings, getEdgeWeight: (k, a) => a.rel === 'trig' ? 1.6 : a.rel === 'uni' ? 0.25 : 1 });
noverlap.assign(g, { maxIterations: 120, settings: { ratio: 1.15, margin: 1.5 } });

const pos = {};
g.forEachNode((n, a) => { pos[n] = [Math.round(a.x * 10) / 10, Math.round(a.y * 10) / 10, remap[comm[n]]]; });
fs.writeFileSync(path.join(dir, 'layout.json'), JSON.stringify({ built: new Date().toISOString().slice(0, 10), communities: names, pos }));
console.log(`düğüm ${g.order} | kenar ${g.size} | topluluk ${K}`);
console.log(names.slice(0, 20).map((n, i) => i + ': ' + n.name + ' (' + n.size + ')').join('\n'));
