export const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const svg = (content, viewBox = '0 0 24 24') =>
  `<svg aria-hidden="true" viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`

function link(value, host) {
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password || (host && url.hostname !== host))
    throw Error('Unexpected Now URL')
  return escape(url.href)
}

function workshop(item) {
  if (item.url) return '<a href="' + link(item.url) + '">' + escape(item.text) + '</a>'
  // Match only the form's inline HTTPS links. All other input stays plain text.
  let html = '', offset = 0
  for (const match of item.text.matchAll(/\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/g)) {
    html += escape(item.text.slice(offset, match.index))
    html += '<a href="' + link(match[2]) + '">' + escape(match[1]) + '</a>'
    offset = match.index + match[0].length
  }
  return html + escape(item.text.slice(offset))
}

export function renderNow(now) {
  const paragraphs = (lines) => (lines || []).map((line) => `<p>${escape(line)}</p>`).join('')
  const music = now.music
  const player = (item, label) =>
    `<a class="listen" data-player="${link(item.embed_url, 'embed.music.apple.com')}" href="${link(item.apple_url || item.url, 'music.apple.com')}">${svg('<path fill="currentColor" d="M7 4L19 12 7 20z"/>')}${escape(label)}</a>`
  return `
    <article class="journal">
      <div class="study">
        <div class="study-light" aria-hidden="true"><img src="/study.webp" alt="" fetchpriority="high"><i></i></div>
        <div class="study-copy"><div class="label">Updated ${escape(now.last_updated)}</div>
        <h1>Now</h1><p>${escape(now.intro)}</p></div>
      </div>
      <div class="meander" aria-hidden="true"></div>
      <div class="journal-body">
        <div class="journal-index" aria-label="On this page" role="navigation">
          <a href="#workshop"><i>I</i> The Workshop</a>
          <a href="#on-screen"><i>II</i> On Screen</a>
          <a href="#rotation"><i>III</i> Heavy Rotation</a>
        </div>
        <div class="leaves">
          <section id="workshop"><h2>The <em>Workshop</em></h2>
            ${now.presently
              .map(
                (
                  item,
                ) => `<section class="dispatch"><h3><span>${escape(item.roman)}</span>${escape(item.label)}</h3>
            <p>${workshop(item)}</p></section>`,
              )
              .join('')}
          </section>
          <section id="on-screen"><h2>On <em>Screen</em></h2>
            ${now.screen
              .map(
                (item) => `<section class="screen-entry">
              <div class="film"><img loading="lazy" src="${item.poster === '/assets/img/placeholder.png' ? '/lotus.svg' : link(item.poster)}" alt="${escape(item.title)} poster">
                <div><div class="meta">${escape(item.date_label || item.status)}</div>
                <h3>${escape(item.title)}</h3><div>${escape(item.year)} · ${escape(item.type)}</div>
                <p>${escape(item.genres.join(' · '))}</p>
                <a class="secondary" href="https://www.imdb.com/title/${escape(item.imdb_id)}/">IMDb ${escape(item.imdb_score)} ↗</a>
                <p>My rating &nbsp; ${escape(item.personal_score)}</p></div></div>
                ${paragraphs(item.notes)}
                <details><summary>About ${escape(item.title)}</summary><p>${escape(item.plot)}</p>
                <p>Starring ${escape(item.cast.join(', '))}</p><p>${escape(item.awards)}</p></details>
            </section>`,
              )
              .join('')}
          </section>
          <section id="rotation"><h2>Heavy <em>Rotation</em></h2>
            <div class="song"><div class="meta">${escape(music.release_date)}</div><h3>${escape(music.title)}</h3>
            <p>${escape(music.artist)} · <em>${escape(music.album)}</em></p>
            ${player(music, 'Listen to ' + music.title)}<a class="secondary" href="${link(music.apple_url, 'music.apple.com')}">Apple Music ↗</a>
            ${music.note ? '<blockquote>' + escape(music.note) + '</blockquote>' : ''}${paragraphs(music.interest)}</div>
            <h3>Playlists</h3>
            <div class="playlists">${now.playlists.map((item) => player(item, item.title)).join('')}</div>
          </section>
          <a class="secondary" href="https://nownownow.com/about">What is a Now page? ↗</a>
        </div>
      </div>
    </article>`
}
