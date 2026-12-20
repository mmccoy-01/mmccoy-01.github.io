import './week-calendar.js'

export function mountPhd(signal) {
  const OWNER = "mmccoy-01";
  const REPO = "pubmed";
  const BRANCH = "main";
  const API_OUTPUT_URL = `https://api.github.com/repos/${OWNER}/${REPO}/contents/output?ref=${BRANCH}`;
  const RAW_BASE = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/output`;
  const CATEGORY_MAX = 24;
  const INTERACTION_MAX = 18;
  const PENALTY_MAX = 20;

  const root = document.getElementById("phd-lit-dashboard");
  const weekSelect = root.querySelector("#weekSelect");
  const weekCalendar = root.querySelector("#phd-week-calendar");
  const calendarReady = customElements.whenDefined("week-calendar");
  function calendarCoverage(run, days = 7) {
    const end = new Date(`${run}T12:00:00Z`);
    end.setUTCDate(end.getUTCDate() - 1);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - Math.max(0, days - 1));
    return { id: run, start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10), inferred: true };
  }
  weekCalendar.addEventListener("change", () => {
    weekSelect.value = weekCalendar.value;
    loadDigest(weekCalendar.value);
  });
  const searchInput = root.querySelector("#searchInput");
  const labelFilter = root.querySelector("#labelFilter");
  const resetBtn = root.querySelector("#resetBtn");
  const status = root.querySelector("#status");
  const stats = root.querySelector("#stats");
  const editorGrid = root.querySelector("#editorGrid");
  const paperGrid = root.querySelector("#paperGrid");
  const countLine = root.querySelector("#countLine");
  const summarySection = root.querySelector("#summarySection");
  const editorSection = root.querySelector("#editorSection");
  const papersSection = root.querySelector("#papersSection");

  let weeks = [];
  let digest = null;
  let records = [];
  let digestRequestId = 0;

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function titleCase(value) {
    return String(value || "")
      .replace(/_/g, " ")
      .replace(/\b\w/g, char => char.toUpperCase());
  }

  function cleanOntologySummary(text) {
    return String(text || "")
      .replace(/^Locally scored against the [^.]+ ontology\.\s*/i, "")
      .replace(/^Strongest signals:\s*/i, "")
      .trim();
  }

  function firstSentence(text, fallback = "Ontology-selected high signal paper.") {
    const clean = cleanOntologySummary(text);
    if (!clean) return fallback;
    const match = clean.match(/^(.{25,220}?[.!?])\s/);
    return match ? match[1] : clean.slice(0, 190) + (clean.length > 190 ? "…" : "");
  }

  function paperUrl(record) {
    return record?.paper?.entry_url || record?.paper?.pmc_url || record?.paper?.doi && `https://doi.org/${record.paper.doi}` || "#";
  }

  function isPubMedHostedPreprint(record) {
    const p = record.paper || {};
    const text = `${p.journal || ""} ${p.doi || ""} ${p.title || ""}`.toLowerCase();
    return p.source_db === "pubmed" && (
      text.includes("research square") ||
      text.includes("10.21203/") ||
      text.includes("preprint") ||
      text.includes("medrxiv") ||
      text.includes("biorxiv")
    );
  }

  function isPreprintSignal(record) {
    const src = record.paper?.source_db;
    return src === "biorxiv" || src === "arxiv" || isPubMedHostedPreprint(record);
  }

  function sourceLabel(record) {
    const src = record.paper?.source_db || "unknown";
    if (src === "pubmed") return "PubMed";
    if (src === "biorxiv") return "bioRxiv";
    if (src === "arxiv") return "arXiv";
    return src;
  }

  function score(record) {
    return Number(record.analysis?.overall_recommendation_score ?? 0);
  }

  function label(record) {
    return record.analysis?.recommendation_label || "unlabeled";
  }

  function topSignals(record, limit = 3) {
    const positives = record.analysis?.score_breakdown?.positive_categories || {};
    return Object.entries(positives)
      .filter(([, value]) => Number(value) > 0)
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .slice(0, limit);
  }

  function barWidth(value, max) {
    const n = Math.abs(Number(value) || 0);
    return Math.max(0, Math.min(100, (n / max) * 100));
  }

  function makeBar(value, max) {
    return `<div class="digest-bar"><i style="--w:${barWidth(value, max).toFixed(1)}%"></i></div>`;
  }

  function citationText(record) {
    const p = record.paper || {};
    const authors = (p.authors || []).slice(0, 6).join(", ");
    return `${authors}${authors ? ". " : ""}${p.title || "Untitled"} ${p.journal || ""}. ${p.pubdate || ""}. ${p.doi ? "doi:" + p.doi : p.entry_url || ""}`.trim();
  }

  function aiPrompt(record) {
    const p = record.paper || {};
    return `Evaluate this paper for relevance to my PhD work on gustatory organ development, Hedgehog/Gas1 signaling, epithelial morphogenesis, postnatal tissue homeostasis, and mechanistic developmental biology.\n\nTitle: ${p.title || ""}\nAuthors: ${(p.authors || []).join(", ")}\nJournal: ${p.journal || ""}\nDate: ${p.pubdate || ""}\nDOI: ${p.doi || ""}\nURL: ${p.entry_url || ""}\n\nAbstract:\n${p.abstract || ""}\n\nPlease score direct relevance, bridge relevance, mechanistic value, methods value, and whether I should deeply read, skim, or ignore it.`;
  }

  function risText(record) {
    const p = record.paper || {};
    const lines = ["TY  - JOUR"];
    (p.authors || []).forEach(author => lines.push(`AU  - ${author}`));
    if (p.title) lines.push(`TI  - ${p.title}`);
    if (p.journal) lines.push(`JO  - ${p.journal}`);
    if (p.pubdate) lines.push(`PY  - ${String(p.pubdate).match(/\d{4}/)?.[0] || p.pubdate}`);
    if (p.doi) lines.push(`DO  - ${p.doi}`);
    if (p.entry_url) lines.push(`UR  - ${p.entry_url}`);
    if (p.abstract) lines.push(`AB  - ${p.abstract}`);
    lines.push("ER  -");
    return lines.join("\n");
  }

  async function copyText(text) {
    await navigator.clipboard.writeText(text);
  }

  function downloadText(filename, text) {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function renderStats() {
    const searched = (digest.search_metadata?.sources || []).map(s => s === "pubmed" ? "PubMed" : s === "biorxiv" ? "bioRxiv" : s === "arxiv" ? "arXiv" : s).join(", ") || "n/a";
    const represented = [...new Set(records.map(sourceLabel))].join(", ") || "n/a";
    const preprints = records.filter(isPreprintSignal).length;
    stats.innerHTML = `
      <div class="stat"><span class="value">${records.length}</span><span class="digest-label">Papers in digest</span></div>
      <div class="stat"><span class="value">${digest.days_back || "—"}</span><span class="digest-label">Day query window</span></div>
      <div class="stat"><span class="value">${preprints}</span><span class="digest-label">Preprint signals</span></div>
      <div class="stat"><span class="value">${escapeHtml(digest.generated_at ? digest.generated_at.slice(0,10) : "—")}</span><span class="digest-label">Generated</span></div>
      <div class="stat"><span class="value" style="font-size:1rem;line-height:1.25;letter-spacing:-.02em">${escapeHtml(searched)}</span><span class="digest-label">Sources searched</span></div>
      <div class="stat"><span class="value" style="font-size:1rem;line-height:1.25;letter-spacing:-.02em">${escapeHtml(represented)}</span><span class="digest-label">Sources represented</span></div>
      <div class="stat"><span class="value">${Math.max(...records.map(score), 0)}</span><span class="digest-label">Top score</span></div>
    `;
    summarySection.hidden = false;
  }

  function renderFilters() {
    const labels = [...new Set(records.map(label))].sort();
    labelFilter.innerHTML = `<option value="all">All priorities</option>` + labels.map(l => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join("");
  }

  function editorCategory(record, index) {
    const tags = record.analysis?.tags || [];
    if (index === 0) return "Top signal";
    if (tags.some(t => /method|mechanistic/i.test(t))) return "Mechanistic/methods";
    if (tags.some(t => /bridge/i.test(t))) return "Bridge paper";
    if (isPreprintSignal(record)) return "Preprint signal";
    if ((record.analysis?.concerns || []).some(c => !/No major/i.test(c))) return "Caution-worthy";
    return "High relevance";
  }

  function renderEditors() {
    const picks = [...records]
      .filter(r => score(r) > 0)
      .sort((a,b) => score(b) - score(a))
      .slice(0, 5);
    editorGrid.innerHTML = picks.map((record, idx) => {
      const p = record.paper;
      return `
        <a class="editor-card" href="${escapeHtml(paperUrl(record))}" target="_blank" rel="noopener noreferrer">
          <div class="badges" style="margin-top:0">
            <span class="badge digest-label">${escapeHtml(editorCategory(record, idx))}</span>
            ${isPreprintSignal(record) ? `<span class="badge preprint">Preprint</span>` : `<span class="badge source">${escapeHtml(sourceLabel(record))}</span>`}
          </div>
          <span class="editor-title">${escapeHtml(p.title)}</span>
          <p class="editor-reason">${escapeHtml(firstSentence(record.analysis?.why_it_matters?.[0] || record.analysis?.one_paragraph_summary))}</p>
          <div style="margin-top:auto;padding-top:.9rem">${makeBar(score(record), Math.max(100, score(picks[0]) || 100))}<strong style="display:block;margin-top:.35rem">Score ${score(record)}</strong></div>
        </a>`;
    }).join("");
    editorSection.hidden = picks.length === 0;
  }

  function renderPaper(record, index) {
    const p = record.paper || {};
    const a = record.analysis || {};
    const concerns = (a.concerns || []).filter(c => !/No major local rule-based concerns/i.test(c));
    const signals = topSignals(record, 3);
    const chips = (a.tags || []).slice(0, 7);
    return `
      <article class="paper-card" data-index="${index}">
        <div class="paper-main">
          <div class="paper-top">
            <div>
              <a class="paper-title" href="${escapeHtml(paperUrl(record))}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.title || "Untitled")}</a>
              <div class="digest-meta">${escapeHtml(p.journal || "Unknown journal")} · ${escapeHtml(p.pubdate || "No date")} · ${(p.authors || []).slice(0, 5).map(escapeHtml).join(", ")}${(p.authors || []).length > 5 ? " et al." : ""}</div>
              <div class="badges">
                ${isPreprintSignal(record) ? `<span class="badge preprint">Preprint</span>` : `<span class="badge source">${escapeHtml(sourceLabel(record))}</span>`}
                <span class="badge digest-label">${escapeHtml(label(record))}</span>
                ${concerns.length ? `<span class="badge concern">${concerns.length} concern${concerns.length > 1 ? "s" : ""}</span>` : ""}
              </div>
            </div>
            <div class="score-badge"><div>${score(record)}<small>score</small></div></div>
          </div>

          <p class="why">${escapeHtml(firstSentence((a.why_it_matters || []).join(". ") || a.one_paragraph_summary, "No local summary available."))}</p>

          <div class="chips">${chips.map(chip => `<span class="chip">${escapeHtml(chip)}</span>`).join("")}</div>

          <div class="signals">
            ${signals.map(([name, value]) => `
              <div class="signal">
                <span>${escapeHtml(titleCase(name))}</span>
                ${makeBar(value, CATEGORY_MAX)}
                <strong>${Number(value).toFixed(1)}</strong>
              </div>`).join("")}
          </div>

          <div class="digest-actions">
            ${p.doi ? `<a class="btn" href="https://doi.org/${escapeHtml(p.doi)}" target="_blank" rel="noopener noreferrer">DOI</a>` : ""}
            ${p.pmc_url ? `<a class="btn" href="${escapeHtml(p.pmc_url)}" target="_blank" rel="noopener noreferrer">Full text</a>` : ""}
            <button class="btn" type="button" data-action="copy-prompt" data-index="${index}">Copy Prompt</button>
            <button class="btn" type="button" data-action="copy-citation" data-index="${index}">Copy citation</button>
            <button class="btn" type="button" data-action="export-ris" data-index="${index}">Export RIS</button>
          </div>
        </div>
        <details>
          <summary>Score breakdown, matched terms, and abstract</summary>
          <div class="detail-body">
            ${renderBreakdown(record)}
            ${renderMatchedTerms(record)}
            <div class="abstract"><strong>Abstract</strong><br>${escapeHtml(p.abstract || "No abstract available.")}</div>
          </div>
        </details>
      </article>`;
  }

  function renderBreakdown(record) {
    const bd = record.analysis?.score_breakdown || {};
    const positives = bd.positive_categories || {};
    const bonuses = bd.interaction_bonuses || {};
    const penalties = bd.penalties || {};
    const positiveRows = Object.entries(positives).filter(([,v]) => Number(v) !== 0).map(([k,v]) => breakdownRow(k, v, CATEGORY_MAX, "positive")).join("");
    const bonusRows = Object.entries(bonuses).filter(([,v]) => Number(v) !== 0).map(([k,v]) => breakdownRow(k, v, INTERACTION_MAX, "bonus")).join("");
    const penaltyRows = Object.entries(penalties).filter(([,v]) => Number(v) !== 0).map(([k,v]) => breakdownRow(k, v, PENALTY_MAX, "penalty")).join("");
    return `<div class="breakdown-grid">
      <div><strong>Positive ontology signals</strong>${positiveRows || `<p class="digest-meta">No positive category scores.</p>`}</div>
      <div><strong>Bonuses & penalties</strong>${bonusRows || ""}${penaltyRows || ""}<div class="breakdown-row"><span class="name">Source bonus</span>${makeBar(bd.source_bonus || 0, 5)}<span class="num">${Number(bd.source_bonus || 0).toFixed(1)}</span></div></div>
    </div>`;
  }

  function breakdownRow(name, value, max, type) {
    return `<div class="breakdown-row ${type}"><span class="name" title="${escapeHtml(titleCase(name))}">${escapeHtml(titleCase(name))}</span>${makeBar(value, max)}<span class="num">${Number(value).toFixed(1)}</span></div>`;
  }

  function renderMatchedTerms(record) {
    const terms = record.analysis?.matched_terms || {};
    const html = Object.entries(terms)
      .filter(([, values]) => Array.isArray(values) && values.length)
      .map(([name, values]) => `<div style="margin-top:.7rem"><strong>${escapeHtml(titleCase(name))}</strong><div class="chips">${values.map(v => `<span class="chip">${escapeHtml(v)}</span>`).join("")}</div></div>`)
      .join("");
    return html || `<p class="digest-meta">No matched terms available.</p>`;
  }

  function filteredRecords() {
    return records.filter(recordMatches);
  }

  function labelMatches(record) {
    return labelFilter.value === "all" || label(record) === labelFilter.value;
  }

  function recordMatches(record) {
    const q = searchInput.value.trim().toLowerCase();
    {
      if (!labelMatches(record)) return false;
      if (!q) return true;
      const p = record.paper || {};
      const a = record.analysis || {};
      const blob = [p.title, p.journal, p.pubdate, (p.authors || []).join(" "), p.abstract, (a.tags || []).join(" "), JSON.stringify(a.matched_terms || {})].join(" ").toLowerCase();
      return blob.includes(q);
    }
  }

  function renderPapers() {
    const list = filteredRecords();
    countLine.textContent = `${list.length} of ${records.length} papers shown.`;
    paperGrid.innerHTML = list.length ? list.map(renderPaper).join("") : `<div class="empty">No papers match the current filters.</div>`;
    papersSection.hidden = false;
  }

  async function loadWeeks() {
    try {
      const res = await fetch(API_OUTPUT_URL, { signal });
      if (!res.ok) throw new Error(`GitHub API returned ${res.status}`);
      const items = await res.json();
      weeks = items
        .filter(item => item.type === "dir" && /^\d{4}-\d{2}-\d{2}$/.test(item.name))
        .map(item => item.name)
        .sort()
        .reverse();
      if (!weeks.length) throw new Error("No dated output folders found.");
      weekSelect.innerHTML = weeks.map(w => `<option value="${w}">${w}</option>`).join("");
      await calendarReady;
      weekCalendar.runs = weeks.map(w => calendarCoverage(w));
      weekCalendar.value = weeks[0];
      await loadDigest(weeks[0]);
    } catch (err) {
      status.textContent = `Could not load GitHub output folders: ${err.message}`;
      weekSelect.innerHTML = `<option>Unable to load weeks</option>`;
    }
  }

  async function loadDigest(week) {
    const requestId = ++digestRequestId;
    status.textContent = `Loading ${week}/digest.json…`;
    summarySection.hidden = true;
    editorSection.hidden = true;
    papersSection.hidden = true;
    try {
      const res = await fetch(`${RAW_BASE}/${week}/digest.json`, { signal, cache: "no-store" });
      if (!res.ok) throw new Error(`Could not fetch digest.json (${res.status})`);
      const loadedDigest = await res.json();
      if (requestId !== digestRequestId) return;
      digest = loadedDigest;
      await calendarReady;
      weekCalendar.runs = weekCalendar.runs.map(r => r.id === week ? calendarCoverage(week, digest.days_back || 7) : r);
      weekCalendar.value = week;
      records = (digest.records || []).slice().sort((a,b) => score(b) - score(a));
      status.textContent = `Loaded ${week}.`;
      renderStats();
      renderFilters();
      renderEditors();
      renderPapers();
      if (view === "map" && mapApi) mapApi.render();
    } catch (err) {
      if (requestId === digestRequestId) status.textContent = `Could not load digest for ${week}: ${err.message}`;
    }
  }

  weekSelect.addEventListener("change", () => loadDigest(weekSelect.value));
  searchInput.addEventListener("input", renderPapers);
  labelFilter.addEventListener("change", () => { renderPapers(); if (view === "map" && mapApi) mapApi.render(); });
  resetBtn.addEventListener("click", () => {
    searchInput.value = "";
    labelFilter.value = "all";
    renderPapers();
    if (view === "map" && mapApi) { mapApi.render(); }
  });

  paperGrid.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;
    const record = filteredRecords()[Number(btn.dataset.index)];
    if (!record) return;
    const action = btn.dataset.action;
    try {
      if (action === "copy-prompt") await copyText(aiPrompt(record));
      if (action === "copy-citation") await copyText(citationText(record));
      if (action === "export-ris") downloadText(`${record.paper?.paper_id || "paper"}.ris`, risText(record));
      if (action !== "export-ris") {
        const old = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => btn.textContent = old, 900);
      }
    } catch (err) {
      alert(`Action failed: ${err.message}`);
    }
  });

  // Connection map (loaded on first use). Reuses the Chemosciences graph engine.
  let view = "digest", mapApi = null;
  const digestCache = new Map();
  const mapHelpers = { paperUrl, score, firstSentence, isPreprint: isPreprintSignal };
  async function earlierRecords(week) {
    if (!digestCache.has(week)) {
      const res = await fetch(`${RAW_BASE}/${week}/digest.json`, { signal });
      if (!res.ok) throw new Error(`digest ${week}: ${res.status}`);
      digestCache.set(week, (await res.json()).records || []);
    }
    return digestCache.get(week);
  }
  async function mapNodes(scope, progress = () => {}) {
    const mod = await import("./phd-map.js");
    const nodes = records.filter(labelMatches).map(r => mod.toNode(r, mapHelpers, false, weekSelect.value));
    if (scope === "recent" || scope === "all") {
      const i = weeks.indexOf(weekSelect.value);
      const seen = new Set(nodes.map(n => n.id));
      const older = scope === "all" ? weeks.slice(i + 1) : weeks.slice(i + 1, i + 4);
      let done = 0;
      const take = async w => {
        try { for (const r of await earlierRecords(w)) { const n = mod.toNode(r, mapHelpers, true, w); if (!seen.has(n.id) && labelMatches(r)) { seen.add(n.id); nodes.push(n); } } } catch (_) {}
        progress(`Loading earlier weeks… ${++done} of ${older.length}`);
      };
      // A few weeks at a time: all weeks are several MB, and each one is cached after its first load.
      for (let k = 0; k < older.length && !signal.aborted; k += 4) await Promise.all(older.slice(k, k + 4).map(take));
    }
    return nodes;
  }
  async function setView(next) {
    view = next;
    root.classList.toggle("show-map", next === "map");
    root.querySelectorAll("[data-view]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === next)));
    const section = root.querySelector("#phdMapSection");
    section.hidden = next !== "map";
    if (next !== "map") return;
    if (!mapApi) {
      const mod = await import("./phd-map.js");
      const q = id => root.querySelector("#" + id);
      mapApi = await mod.mountPhdMap({ root: section, scope: q("pmScope"), layer: q("pmLayer"), reset: q("pmReset"), color: q("pmColor"), search: searchInput, match: q("pmMatch"), limit: q("pmLimit"), rank: q("pmRank"), status: q("pmStatus"), network: q("pmNetwork"), inspector: q("pmInspector"), legend: q("pmLegend"), list: q("pmList") }, mapNodes);
    }
    mapApi.render();
  }
  root.querySelectorAll("[data-view]").forEach(b => b.addEventListener("click", () => setView(b.dataset.view)));

  loadWeeks();
}
