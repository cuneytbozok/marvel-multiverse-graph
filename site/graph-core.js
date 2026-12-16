/* Paketlerden grafik kuran ortak çekirdek. Tarayıcıda window.MCUCore, Node'da module.exports. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MCUCore = factory();
})(this, function () {
  'use strict';
  const KIND_LABEL = { event: 'Olay', character: 'Karakter', production: 'Yapım', universe: 'Evren', org: 'Kurum', yer: 'Yer', nesne: 'Nesne' };

  /* Paketleri tek bir veri kümesinde birleştirir. Sonra gelen paket aynı kimliği günceller. */
  function merge(packs) {
    const D = { universes: {}, entities: {}, characters: {}, productions: {}, events: {}, relations: [], triggers: [] };
    const seenRel = new Set(), seenTrig = new Set();
    packs.forEach((p, pi) => {
      p.universes.forEach(x => D.universes[x.id] = { ...x, pack: p.id });
      p.entities.forEach(x => D.entities[x.id] = { ...x, pack: p.id });
      p.characters.forEach(x => D.characters[x.id] = { ...x, pack: p.id });
      p.productions.forEach(x => D.productions[x.id] = { ...x, pack: p.id });
      p.events.forEach(x => D.events[x.id] = { ...x, pack: p.id, seq: pi * 1000 + x.order });
      p.relations.forEach(r => { const k = r.a + '|' + r.b; if (!seenRel.has(k)) { seenRel.add(k); D.relations.push(r); } });
      p.triggers.forEach(t => { const k = t.from + '>' + t.to; if (!seenTrig.has(k)) { seenTrig.add(k); D.triggers.push(t); } });
    });
    return D;
  }

  /* graphology grafiği kurar. Graph sınıfı dışarıdan verilir (tarayıcı/Node). */
  function build(Graph, D) {
    const g = new Graph({ type: 'directed', multi: false, allowSelfLoops: false });
    const add = (id, attrs) => { if (!g.hasNode(id)) g.addNode(id, attrs); };
    Object.values(D.universes).forEach(u => add(u.id, { kind: 'universe', label: u.name }));
    Object.values(D.entities).forEach(e => add(e.id, { kind: e.kind, label: e.name }));
    Object.values(D.characters).forEach(c => add(c.id, { kind: 'character', label: c.name }));
    Object.values(D.productions).forEach(p => add(p.id, { kind: 'production', label: p.name }));
    Object.values(D.events).forEach(e => add(e.id, { kind: 'event', label: e.name }));
    const edge = (a, b, attrs) => {
      if (!g.hasNode(a) || !g.hasNode(b) || a === b) return;
      if (g.hasEdge(a, b)) { const k = g.edge(a, b); if (attrs.rel === 'trig') g.mergeEdgeAttributes(k, attrs); return; }
      if (g.hasEdge(b, a) && attrs.rel !== 'trig') return;
      g.addEdge(a, b, attrs);
    };
    D.triggers.forEach(t => edge(t.from, t.to, { rel: 'trig', reason: t.reason, evidence: t.evidence }));
    Object.values(D.events).forEach(e => {
      e.chars.forEach(([c, role]) => edge(c, e.id, { rel: 'role', role }));
      e.productions.forEach(p => edge(e.id, p, { rel: 'in' }));
      e.ents.forEach(o => edge(e.id, o, { rel: 'ent' }));
      if (e.universe) edge(e.id, e.universe, { rel: 'uni' });
    });
    Object.values(D.productions).forEach(p => edge(p.id, p.universe, { rel: 'uni' }));
    Object.values(D.characters).forEach(c => { if (c.universe !== 'mcu') edge(c.id, c.universe, { rel: 'uni' }); });
    D.relations.forEach(r => edge(r.a, r.b, { rel: 'rel', label: r.label }));
    return g;
  }

  /* Olay zinciri: yön 'up' = doğuranlar, 'down' = doğurdukları */
  function chain(D, id, dir) {
    const out = {}, inn = {};
    D.triggers.forEach(t => { (out[t.from] = out[t.from] || []).push(t.to); (inn[t.to] = inn[t.to] || []).push(t.from); });
    const seen = new Set(), st = [id];
    while (st.length) { const c = st.pop(); for (const n of ((dir === 'up' ? inn : out)[c] || [])) if (!seen.has(n)) { seen.add(n); st.push(n); } }
    return seen;
  }

  /* En kısa yol: önce yalnız TETIKLER okları (yönlü), yoksa tüm bağlar (yönsüz). */
  function path(g, a, b, directedTrig, all) {
    const prev = new Map([[a, null]]), q = [a];
    while (q.length) {
      const c = q.shift(); if (c === b) break;
      const nb = [];
      if (directedTrig) g.forEachOutEdge(c, (k, at, s, t) => { if (at.rel === 'trig') nb.push([t, k]); });
      else g.forEachEdge(c, (k, at, s, t) => { if (all || (at.rel !== 'in' && at.rel !== 'uni')) nb.push([s === c ? t : s, k]); });
      for (const [n, k] of nb) if (!prev.has(n)) { prev.set(n, [c, k]); q.push(n); }
    }
    if (!prev.has(b)) return null;
    const res = []; let c = b;
    while (c !== null) { const p = prev.get(c); res.unshift({ id: c, edge: p ? p[1] : null }); c = p ? p[0] : null; }
    return res;
  }
  return { merge, build, chain, path, KIND_LABEL };
});
