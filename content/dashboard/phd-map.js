import { buildEdges, connectionCounts, limitNodes, escapeHtml as esc, safeUrl } from './chemosciences-core.js';

// Concept terms that are broad enough that sharing one alone is not a meaningful link.
const GENERIC = new Set(['development_homeostasis_continuity', 'preferred_methods', 'bridge_systems']);
const COLORS = ['#ecc48d', '#b4a2dd', '#e6a598', '#99d2b8', '#91c6dc', '#d3c990', '#f0a8c8', '#a9c97a', '#c8b09a'];
const titleCase = v => String(v || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

export function topCategory(record) {
  const pos = record.analysis?.score_breakdown?.positive_categories || {};
  return Object.entries(pos).filter(([, v]) => Number(v) > 0).sort((a, b) => Number(b[1]) - Number(a[1]))[0]?.[0] || 'other';
}

export function toNode(record, helpers, context = false, week = '') {
  const p = record.paper || {}, a = record.analysis || {};
  const concepts = [];
  for (const [category, terms] of Object.entries(a.matched_terms || {})) {
    if (!Array.isArray(terms)) continue;
    for (const t of terms) concepts.push({ id: String(t).toLowerCase(), label: String(t), linkable: true, kind: GENERIC.has(category) ? 'generic' : 'mechanism' });
  }
  return {
    id: String(p.paper_id || p.seen_key || p.title), title: p.title || 'Untitled', url: helpers.paperUrl(record), journal: p.journal || '',
    authors: p.authors || [], concepts, score: Math.round(helpers.score(record)), preprint: helpers.isPreprint(record),
    why: helpers.firstSentence(a.why_it_matters || a.one_paragraph_summary), category: topCategory(record), context,
    editor_weeks: a.recommendation_label === 'must-read' ? ['pick'] : [],
    week,
    blob: [p.title, p.journal, (p.authors || []).join(' '), p.abstract, (a.tags || []).join(' '), JSON.stringify(a.matched_terms || {})].join(' ').toLowerCase(),
  };
}

// Newest week is bright mint; older weeks shift toward violet and dim.
function weekColor(index, count) {
  const t = count > 1 ? index / (count - 1) : 0;
  return `hsl(${Math.round(160 + t * 105)} ${Math.round(55 - t * 15)}% ${Math.round(72 - t * 26)}%)`;
}

export async function mountPhdMap(ui, getNodes) {
  const graph = await import('./chemosciences-graph.js');
  let map = null, ticket = 0, current = [], counts = new Map();
  // Searching lights up matching papers and fades the rest; nothing is removed or re-laid out.
  function highlight() {
    const q = ui.search.value.trim().toLowerCase();
    map?.setDim(q ? n => !n.blob.includes(q) : null);
    const hits = q ? current.filter(n => n.blob.includes(q)).length : 0;
    ui.match.textContent = q ? `${hits} of ${current.length} papers match "${ui.search.value.trim()}"` : '';
  }
  async function render() {
    const mine = ++ticket;
    ui.status.textContent = 'Building the connection map…';
    const layer = ui.layer.value;
    const pool = await getNodes(ui.scope.value, text => { if (mine === ticket) ui.status.textContent = text; });
    if (mine !== ticket) return;
    const limit = Number(ui.limit.value), rank = ui.rank.value;
    const nodes = limitNodes(pool, limit, rank, layer);
    const byWeek = ui.color.value === 'week';
    const cats = [...new Set(nodes.map(n => n.category))];
    const wk = [...new Set(nodes.map(n => n.week))].sort().reverse();
    const color = byWeek ? n => weekColor(wk.indexOf(n.week), wk.length) : n => COLORS[cats.indexOf(n.category) % COLORS.length];
    current = nodes;
    const edges = buildEdges(nodes, layer);
    counts = connectionCounts(nodes, layer);
    map?.destroy();
    if (!nodes.length) { ui.network.replaceChildren(); ui.status.textContent = 'No papers match the current filters.'; ui.inspector.innerHTML = '<h3>No matching papers</h3>'; return; }
    map = graph.mountGraph(ui.network, nodes, edges, inspect, { color, sizeByDegree: true, weight: n => counts.get(n.id) || 0 });
    highlight();
    ui.inspector.innerHTML = '<p class="pm-eyebrow">LOOK CLOSER</p><h3>Choose a paper</h3><p>Drag to explore. Scroll to zoom. Select a dot to inspect its connections. Bigger dots have more connections.</p><p>Lines show shared matched terms or author names, not citations.</p>';
    ui.status.textContent = `${pool.length > nodes.length ? `Showing the ${nodes.length} ${rank === 'connected' ? 'most connected' : 'highest scored'} of ${pool.length} papers` : `${nodes.length} papers`} · ${edges.length} ${layer === 'author' ? 'author-overlap' : 'shared-term'} links. Links indicate similarity, not citations.`;
    ui.legend.innerHTML = (byWeek && wk.length > 6 ? [`<span class="pm-ramp"><span>${esc(wk[0])} (newest)</span><i style="background:linear-gradient(90deg,${[0, 1, 2, 3, 4].map(k => weekColor(k, 5)).join(',')})"></i><span>${esc(wk[wk.length - 1])} (oldest)</span></span>`] : byWeek ? wk.map((w, i) => `<span><i style="background:${weekColor(i, wk.length)}"></i>${esc(w)}${i === 0 ? ' (newest)' : ''}</span>`) : cats.map(c => `<span><i style="background:${COLORS[cats.indexOf(c) % COLORS.length]}"></i>${esc(titleCase(c))}</span>`)).join('') + '<span class="pm-outline">Outlined: must-read</span>';
    ui.list.innerHTML = `<summary>Browse the ${nodes.length} visible papers as a list</summary>` + nodes.map(n => `<button type="button" data-node="${esc(n.id)}">${esc(n.title)}</button>`).join('');
  }
  function inspect(node, neighbors) {
    const layer = ui.layer.value;
    ui.inspector.innerHTML = `<p class="pm-eyebrow">${node.context ? 'EARLIER WEEK' : 'SELECTED PAPER'}</p><h3><a href="${esc(safeUrl(node.url))}" target="_blank" rel="noopener noreferrer">${esc(node.title)}</a></h3>` +
      `<p>${esc(node.journal)}${node.preprint ? ' · PREPRINT' : ''} · Signal ${node.score}/100 · ${counts.get(node.id) ?? neighbors.length} connection${(counts.get(node.id) ?? neighbors.length) === 1 ? '' : 's'}${neighbors.length < (counts.get(node.id) || 0) ? ` (${neighbors.length} strongest drawn)` : ''}</p><p>${esc(node.why)}</p>` +
      (neighbors.length ? `<p>Connected through ${layer === 'author' ? 'shared authors' : 'shared terms'}:</p><ul>${neighbors.map(({ edge, node: other }) => `<li><button type="button" data-node="${esc(other.id)}">${esc(other.title)}</button><small>${esc(edge.shared.map(c => c.label).join(' · '))}</small></li>`).join('')}</ul>` : '<p>No connections to the other papers shown.</p>');
  }
  ui.root.addEventListener('click', e => { const b = e.target.closest('[data-node]'); if (b) map?.select(b.dataset.node); });
  ui.reset.addEventListener('click', () => map?.reset());
  for (const el of [ui.layer, ui.scope, ui.limit, ui.rank, ui.color]) el.addEventListener('change', render);
  ui.search.addEventListener('input', highlight);
  return { render, highlight };
}
