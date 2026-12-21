import"./chunk-UKTTDQ3S.js";function ke(w){let I="mmccoy-01",D="pubmed",H="main",Q=`https://api.github.com/repos/${I}/${D}/contents/output?ref=${H}`,B=`https://raw.githubusercontent.com/${I}/${D}/${H}/output`,G=24,ee=18,te=20,i=document.getElementById("phd-lit-dashboard"),b=i.querySelector("#weekSelect"),h=i.querySelector("#phd-week-calendar"),F=customElements.whenDefined("week-calendar");function X(e,t=7){let s=new Date(`${e}T12:00:00Z`);s.setUTCDate(s.getUTCDate()-1);let a=new Date(s);return a.setUTCDate(a.getUTCDate()-Math.max(0,t-1)),{id:e,start:a.toISOString().slice(0,10),end:s.toISOString().slice(0,10),inferred:!0}}h.addEventListener("change",()=>{b.value=h.value,q(h.value)});let S=i.querySelector("#searchInput"),$=i.querySelector("#labelFilter"),se=i.querySelector("#resetBtn"),_=i.querySelector("#status"),ae=i.querySelector("#stats"),ne=i.querySelector("#editorGrid"),J=i.querySelector("#paperGrid"),re=i.querySelector("#countLine"),W=i.querySelector("#summarySection"),Y=i.querySelector("#editorSection"),z=i.querySelector("#papersSection"),u=[],v=null,p=[],C=0;function r(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;")}function j(e){return String(e||"").replace(/_/g," ").replace(/\b\w/g,t=>t.toUpperCase())}function ie(e){return String(e||"").replace(/^Locally scored against the [^.]+ ontology\.\s*/i,"").replace(/^Strongest signals:\s*/i,"").trim()}function N(e,t="Ontology-selected high signal paper."){let s=ie(e);if(!s)return t;let a=s.match(/^(.{25,220}?[.!?])\s/);return a?a[1]:s.slice(0,190)+(s.length>190?"\u2026":"")}function T(e){return e?.paper?.entry_url||e?.paper?.pmc_url||e?.paper?.doi&&`https://doi.org/${e.paper.doi}`||"#"}function oe(e){let t=e.paper||{},s=`${t.journal||""} ${t.doi||""} ${t.title||""}`.toLowerCase();return t.source_db==="pubmed"&&(s.includes("research square")||s.includes("10.21203/")||s.includes("preprint")||s.includes("medrxiv")||s.includes("biorxiv"))}function y(e){let t=e.paper?.source_db;return t==="biorxiv"||t==="arxiv"||oe(e)}function R(e){let t=e.paper?.source_db||"unknown";return t==="pubmed"?"PubMed":t==="biorxiv"?"bioRxiv":t==="arxiv"?"arXiv":t}function l(e){return Number(e.analysis?.overall_recommendation_score??0)}function E(e){return e.analysis?.recommendation_label||"unlabeled"}function ce(e,t=3){let s=e.analysis?.score_breakdown?.positive_categories||{};return Object.entries(s).filter(([,a])=>Number(a)>0).sort((a,n)=>Number(n[1])-Number(a[1])).slice(0,t)}function le(e,t){let s=Math.abs(Number(e)||0);return Math.max(0,Math.min(100,s/t*100))}function x(e,t){return`<div class="digest-bar"><i style="--w:${le(e,t).toFixed(1)}%"></i></div>`}function pe(e){let t=e.paper||{},s=(t.authors||[]).slice(0,6).join(", ");return`${s}${s?". ":""}${t.title||"Untitled"} ${t.journal||""}. ${t.pubdate||""}. ${t.doi?"doi:"+t.doi:t.entry_url||""}`.trim()}function de(e){let t=e.paper||{};return`Evaluate this paper for relevance to my PhD work on gustatory organ development, Hedgehog/Gas1 signaling, epithelial morphogenesis, postnatal tissue homeostasis, and mechanistic developmental biology.

Title: ${t.title||""}
Authors: ${(t.authors||[]).join(", ")}
Journal: ${t.journal||""}
Date: ${t.pubdate||""}
DOI: ${t.doi||""}
URL: ${t.entry_url||""}

Abstract:
${t.abstract||""}

Please score direct relevance, bridge relevance, mechanistic value, methods value, and whether I should deeply read, skim, or ignore it.`}function ue(e){let t=e.paper||{},s=["TY  - JOUR"];return(t.authors||[]).forEach(a=>s.push(`AU  - ${a}`)),t.title&&s.push(`TI  - ${t.title}`),t.journal&&s.push(`JO  - ${t.journal}`),t.pubdate&&s.push(`PY  - ${String(t.pubdate).match(/\d{4}/)?.[0]||t.pubdate}`),t.doi&&s.push(`DO  - ${t.doi}`),t.entry_url&&s.push(`UR  - ${t.entry_url}`),t.abstract&&s.push(`AB  - ${t.abstract}`),s.push("ER  -"),s.join(`
`)}async function V(e){await navigator.clipboard.writeText(e)}function me(e,t){let s=new Blob([t],{type:"text/plain;charset=utf-8"}),a=URL.createObjectURL(s),n=document.createElement("a");n.href=a,n.download=e,document.body.appendChild(n),n.click(),n.remove(),URL.revokeObjectURL(a)}function ge(){let e=(v.search_metadata?.sources||[]).map(a=>a==="pubmed"?"PubMed":a==="biorxiv"?"bioRxiv":a==="arxiv"?"arXiv":a).join(", ")||"n/a",t=[...new Set(p.map(R))].join(", ")||"n/a",s=p.filter(y).length;ae.innerHTML=`
      <div class="stat"><span class="value">${p.length}</span><span class="digest-label">Papers in digest</span></div>
      <div class="stat"><span class="value">${v.days_back||"\u2014"}</span><span class="digest-label">Day query window</span></div>
      <div class="stat"><span class="value">${s}</span><span class="digest-label">Preprint signals</span></div>
      <div class="stat"><span class="value">${r(v.generated_at?v.generated_at.slice(0,10):"\u2014")}</span><span class="digest-label">Generated</span></div>
      <div class="stat"><span class="value" style="font-size:1rem;line-height:1.25;letter-spacing:-.02em">${r(e)}</span><span class="digest-label">Sources searched</span></div>
      <div class="stat"><span class="value" style="font-size:1rem;line-height:1.25;letter-spacing:-.02em">${r(t)}</span><span class="digest-label">Sources represented</span></div>
      <div class="stat"><span class="value">${Math.max(...p.map(l),0)}</span><span class="digest-label">Top score</span></div>
    `,W.hidden=!1}function he(){let e=[...new Set(p.map(E))].sort();$.innerHTML='<option value="all">All priorities</option>'+e.map(t=>`<option value="${r(t)}">${r(t)}</option>`).join("")}function be(e,t){let s=e.analysis?.tags||[];return t===0?"Top signal":s.some(a=>/method|mechanistic/i.test(a))?"Mechanistic/methods":s.some(a=>/bridge/i.test(a))?"Bridge paper":y(e)?"Preprint signal":(e.analysis?.concerns||[]).some(a=>!/No major/i.test(a))?"Caution-worthy":"High relevance"}function ve(){let e=[...p].filter(t=>l(t)>0).sort((t,s)=>l(s)-l(t)).slice(0,5);ne.innerHTML=e.map((t,s)=>{let a=t.paper;return`
        <a class="editor-card" href="${r(T(t))}" target="_blank" rel="noopener noreferrer">
          <div class="badges" style="margin-top:0">
            <span class="badge digest-label">${r(be(t,s))}</span>
            ${y(t)?'<span class="badge preprint">Preprint</span>':`<span class="badge source">${r(R(t))}</span>`}
          </div>
          <span class="editor-title">${r(a.title)}</span>
          <p class="editor-reason">${r(N(t.analysis?.why_it_matters?.[0]||t.analysis?.one_paragraph_summary))}</p>
          <div style="margin-top:auto;padding-top:.9rem">${x(l(t),Math.max(100,l(e[0])||100))}<strong style="display:block;margin-top:.35rem">Score ${l(t)}</strong></div>
        </a>`}).join(""),Y.hidden=e.length===0}function fe(e,t){let s=e.paper||{},a=e.analysis||{},n=(a.concerns||[]).filter(g=>!/No major local rule-based concerns/i.test(g)),d=ce(e,3),f=(a.tags||[]).slice(0,7);return`
      <article class="paper-card" data-index="${t}">
        <div class="paper-main">
          <div class="paper-top">
            <div>
              <a class="paper-title" href="${r(T(e))}" target="_blank" rel="noopener noreferrer">${r(s.title||"Untitled")}</a>
              <div class="digest-meta">${r(s.journal||"Unknown journal")} \xB7 ${r(s.pubdate||"No date")} \xB7 ${(s.authors||[]).slice(0,5).map(r).join(", ")}${(s.authors||[]).length>5?" et al.":""}</div>
              <div class="badges">
                ${y(e)?'<span class="badge preprint">Preprint</span>':`<span class="badge source">${r(R(e))}</span>`}
                <span class="badge digest-label">${r(E(e))}</span>
                ${n.length?`<span class="badge concern">${n.length} concern${n.length>1?"s":""}</span>`:""}
              </div>
            </div>
            <div class="score-badge"><div>${l(e)}<small>score</small></div></div>
          </div>

          <p class="why">${r(N((a.why_it_matters||[]).join(". ")||a.one_paragraph_summary,"No local summary available."))}</p>

          <div class="chips">${f.map(g=>`<span class="chip">${r(g)}</span>`).join("")}</div>

          <div class="signals">
            ${d.map(([g,o])=>`
              <div class="signal">
                <span>${r(j(g))}</span>
                ${x(o,G)}
                <strong>${Number(o).toFixed(1)}</strong>
              </div>`).join("")}
          </div>

          <div class="digest-actions">
            ${s.doi?`<a class="btn" href="https://doi.org/${r(s.doi)}" target="_blank" rel="noopener noreferrer">DOI</a>`:""}
            ${s.pmc_url?`<a class="btn" href="${r(s.pmc_url)}" target="_blank" rel="noopener noreferrer">Full text</a>`:""}
            <button class="btn" type="button" data-action="copy-prompt" data-index="${t}">Copy Prompt</button>
            <button class="btn" type="button" data-action="copy-citation" data-index="${t}">Copy citation</button>
            <button class="btn" type="button" data-action="export-ris" data-index="${t}">Export RIS</button>
          </div>
        </div>
        <details>
          <summary>Score breakdown, matched terms, and abstract</summary>
          <div class="detail-body">
            ${$e(e)}
            ${ye(e)}
            <div class="abstract"><strong>Abstract</strong><br>${r(s.abstract||"No abstract available.")}</div>
          </div>
        </details>
      </article>`}function $e(e){let t=e.analysis?.score_breakdown||{},s=t.positive_categories||{},a=t.interaction_bonuses||{},n=t.penalties||{},d=Object.entries(s).filter(([,o])=>Number(o)!==0).map(([o,c])=>P(o,c,G,"positive")).join(""),f=Object.entries(a).filter(([,o])=>Number(o)!==0).map(([o,c])=>P(o,c,ee,"bonus")).join(""),g=Object.entries(n).filter(([,o])=>Number(o)!==0).map(([o,c])=>P(o,c,te,"penalty")).join("");return`<div class="breakdown-grid">
      <div><strong>Positive ontology signals</strong>${d||'<p class="digest-meta">No positive category scores.</p>'}</div>
      <div><strong>Bonuses & penalties</strong>${f||""}${g||""}<div class="breakdown-row"><span class="name">Source bonus</span>${x(t.source_bonus||0,5)}<span class="num">${Number(t.source_bonus||0).toFixed(1)}</span></div></div>
    </div>`}function P(e,t,s,a){return`<div class="breakdown-row ${a}"><span class="name" title="${r(j(e))}">${r(j(e))}</span>${x(t,s)}<span class="num">${Number(t).toFixed(1)}</span></div>`}function ye(e){let t=e.analysis?.matched_terms||{};return Object.entries(t).filter(([,a])=>Array.isArray(a)&&a.length).map(([a,n])=>`<div style="margin-top:.7rem"><strong>${r(j(a))}</strong><div class="chips">${n.map(d=>`<span class="chip">${r(d)}</span>`).join("")}</div></div>`).join("")||'<p class="digest-meta">No matched terms available.</p>'}function Z(){return p.filter(we)}function M(e){return $.value==="all"||E(e)===$.value}function we(e){let t=S.value.trim().toLowerCase();{if(!M(e))return!1;if(!t)return!0;let s=e.paper||{},a=e.analysis||{};return[s.title,s.journal,s.pubdate,(s.authors||[]).join(" "),s.abstract,(a.tags||[]).join(" "),JSON.stringify(a.matched_terms||{})].join(" ").toLowerCase().includes(t)}}function L(){let e=Z();re.textContent=`${e.length} of ${p.length} papers shown.`,J.innerHTML=e.length?e.map(fe).join(""):'<div class="empty">No papers match the current filters.</div>',z.hidden=!1}async function Se(){try{let e=await fetch(Q,{signal:w});if(!e.ok)throw new Error(`GitHub API returned ${e.status}`);if(u=(await e.json()).filter(s=>s.type==="dir"&&/^\d{4}-\d{2}-\d{2}$/.test(s.name)).map(s=>s.name).sort().reverse(),!u.length)throw new Error("No dated output folders found.");b.innerHTML=u.map(s=>`<option value="${s}">${s}</option>`).join(""),await F,h.runs=u.map(s=>X(s)),h.value=u[0],await q(u[0])}catch(e){_.textContent=`Could not load GitHub output folders: ${e.message}`,b.innerHTML="<option>Unable to load weeks</option>"}}async function q(e){let t=++C;_.textContent=`Loading ${e}/digest.json\u2026`,W.hidden=!0,Y.hidden=!0,z.hidden=!0;try{let s=await fetch(`${B}/${e}/digest.json`,{signal:w,cache:"no-store"});if(!s.ok)throw new Error(`Could not fetch digest.json (${s.status})`);let a=await s.json();if(t!==C)return;v=a,await F,h.runs=h.runs.map(n=>n.id===e?X(e,v.days_back||7):n),h.value=e,p=(v.records||[]).slice().sort((n,d)=>l(d)-l(n)),_.textContent=`Loaded ${e}.`,ge(),he(),ve(),L(),k==="map"&&m&&m.render()}catch(s){t===C&&(_.textContent=`Could not load digest for ${e}: ${s.message}`)}}b.addEventListener("change",()=>q(b.value)),S.addEventListener("input",L),$.addEventListener("change",()=>{L(),k==="map"&&m&&m.render()}),se.addEventListener("click",()=>{S.value="",$.value="all",L(),k==="map"&&m&&m.render()}),J.addEventListener("click",async e=>{let t=e.target.closest("button[data-action]");if(!t)return;let s=Z()[Number(t.dataset.index)];if(!s)return;let a=t.dataset.action;try{if(a==="copy-prompt"&&await V(de(s)),a==="copy-citation"&&await V(pe(s)),a==="export-ris"&&me(`${s.paper?.paper_id||"paper"}.ris`,ue(s)),a!=="export-ris"){let n=t.textContent;t.textContent="Copied",setTimeout(()=>t.textContent=n,900)}}catch(n){alert(`Action failed: ${n.message}`)}});let k="digest",m=null,A=new Map,K={paperUrl:T,score:l,firstSentence:N,isPreprint:y};async function _e(e){if(!A.has(e)){let t=await fetch(`${B}/${e}/digest.json`,{signal:w});if(!t.ok)throw new Error(`digest ${e}: ${t.status}`);A.set(e,(await t.json()).records||[])}return A.get(e)}async function je(e,t=()=>{}){let s=await import("./phd-map-E4MSLG3Q.js"),a=p.filter(M).map(n=>s.toNode(n,K,!1,b.value));if(e==="recent"||e==="all"){let n=u.indexOf(b.value),d=new Set(a.map(c=>c.id)),f=e==="all"?u.slice(n+1):u.slice(n+1,n+4),g=0,o=async c=>{try{for(let O of await _e(c)){let U=s.toNode(O,K,!0,c);!d.has(U.id)&&M(O)&&(d.add(U.id),a.push(U))}}catch{}t(`Loading earlier weeks\u2026 ${++g} of ${f.length}`)};for(let c=0;c<f.length&&!w.aborted;c+=4)await Promise.all(f.slice(c,c+4).map(o))}return a}async function xe(e){k=e,i.classList.toggle("show-map",e==="map"),i.querySelectorAll("[data-view]").forEach(s=>s.setAttribute("aria-pressed",String(s.dataset.view===e)));let t=i.querySelector("#phdMapSection");if(t.hidden=e!=="map",e==="map"){if(!m){let s=await import("./phd-map-E4MSLG3Q.js"),a=n=>i.querySelector("#"+n);m=await s.mountPhdMap({root:t,scope:a("pmScope"),layer:a("pmLayer"),reset:a("pmReset"),color:a("pmColor"),search:S,match:a("pmMatch"),limit:a("pmLimit"),rank:a("pmRank"),status:a("pmStatus"),network:a("pmNetwork"),inspector:a("pmInspector"),legend:a("pmLegend"),list:a("pmList")},je)}m.render()}}i.querySelectorAll("[data-view]").forEach(e=>e.addEventListener("click",()=>xe(e.dataset.view))),Se()}export{ke as mountPhd};
