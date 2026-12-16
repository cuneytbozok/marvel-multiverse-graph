// Paketlerden yerleşim + topluluk hesaplar: node build.js  -> site/data/layout.json
const fs = require('fs'), path = require('path');
const L = '';
const Graph = require(L + 'graphology');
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
// Gruplar algoritmayla değil, saga ve evren kuralıyla belirlenir (graph-core.js → groups)
const GR = core.groups(D, g);
const comm = GR.of;
const K = GR.defs.length;
const names = GR.defs.map((d, i) => ({ id: d.id, short: d.short, short_en: d.short_en, name: d.name, name_en: d.name_en, color: d.color, size: Object.values(comm).filter(c => c === i).length }));
const remap = {}; for (let i = 0; i < K; i++) remap[i] = i;
// başlangıç: grup başına çember dilimi, kronolojik sırayla
g.forEachNode(n => {
  const c = comm[n], ang = c / K * Math.PI * 2, r = 700;
  g.setNodeAttribute(n, 'x', Math.cos(ang) * r + (rnd() - .5) * 160);
  g.setNodeAttribute(n, 'y', Math.sin(ang) * r + (rnd() - .5) * 160);
  g.setNodeAttribute(n, 'size', 2 + Math.sqrt(g.degree(n)) * 1.6);
});
// Yerleşim sırasında her grubun üyelerini bir arada tutan geçici merkez düğümler
for (let i = 0; i < K; i++) {
  const hub = '__hub' + i, ang = i / K * Math.PI * 2;
  g.addNode(hub, { kind: 'hub', x: Math.cos(ang) * 700, y: Math.sin(ang) * 700, size: 1 });
}
g.forEachNode(n => { if (!n.startsWith('__hub')) g.addEdge(n, '__hub' + comm[n], { rel: 'hub' }); });
const settings = fa2.inferSettings(g);
Object.assign(settings, { barnesHutOptimize: true, linLogMode: true, gravity: 1, strongGravityMode: false, scalingRatio: 10, slowDown: 2, outboundAttractionDistribution: false });
fa2.assign(g, { iterations: 2000, settings, getEdgeWeight: (k, a) => a.rel === 'hub' ? 1.2 : a.rel === 'trig' ? 1.2 : a.rel === 'uni' ? 0.15 : 0.6 });
for (let i = 0; i < K; i++) g.dropNode('__hub' + i);
noverlap.assign(g, { maxIterations: 120, settings: { ratio: 1.15, margin: 1.5 } });

const pos = {};
g.forEachNode((n, a) => { pos[n] = [Math.round(a.x * 10) / 10, Math.round(a.y * 10) / 10, remap[comm[n]]]; });
fs.writeFileSync(path.join(dir, 'layout.json'), JSON.stringify({ built: new Date().toISOString().slice(0, 10), communities: names, pos }));
console.log(`düğüm ${g.order} | kenar ${g.size} | topluluk ${K}`);
console.log(names.slice(0, 20).map((n, i) => i + ': ' + n.name + ' (' + n.size + ')').join('\n'));
