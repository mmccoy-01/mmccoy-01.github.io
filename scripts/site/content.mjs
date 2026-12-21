import { readFileSync, readdirSync } from 'node:fs'
import MarkdownIt from 'markdown-it'
import { parse } from 'yaml'

const folder = new URL('../../content/', import.meta.url)
const read = (name) => readFileSync(new URL(name, folder), 'utf8').replaceAll('\r\n', '\n')

// Local, author-controlled Markdown includes videos and book tables.
const md = new MarkdownIt({ html: true, linkify: true })
const { escapeHtml, unescapeAll } = md.utils
md.renderer.rules.table_open = () => '<div class="table-scroll" tabindex="0"><table>\n'
md.renderer.rules.table_close = () => '</table></div>\n'

const renderImage = md.renderer.rules.image
md.renderer.rules.image = (tokens, index, ...args) => {
  tokens[index].attrSet('loading', 'lazy')
  return renderImage(tokens, index, ...args)
}

function plainText(html) {
  return unescapeAll(
    html.replace(/<\/?(?:em|strong|a|small|code)\b[^>]*>/g, '').replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim()
}

function renderPost(source, toc) {
  const tokens = md.parse(source, {})
  const anchors = new Set()
  const sections = []
  for (const [index, token] of tokens.entries()) {
    if (token.type !== 'heading_open') continue
    const label = plainText(md.renderInline(tokens[index + 1].content))
    const slug =
      label
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s-]/gu, '')
        .trim()
        .replace(/\s+/g, '-') || 'section'
    let id = slug
    for (let n = 1; anchors.has(id); n++) id = slug + '-' + n
    token.attrSet('id', id)
    anchors.add(id)
    if (token.tag === 'h2')
      sections.push('<li><a href="#' + id + '">' + escapeHtml(label) + '</a></li>')
  }
  const body = md.renderer.render(tokens, md.options, {})
  const firstParagraph = body.match(/<p>([\s\S]*?)<\/p>/)?.[1]
  const contents =
    toc && sections.length
      ? '<details><summary>Table of Contents</summary><ul>' + sections.join('') + '</ul></details>'
      : ''
  return {
    html: contents + body,
    excerpt: plainText(firstParagraph ?? ''),
    text: plainText(body),
  }
}

export const authors = JSON.parse(read('authors.json'))
const authorNames = Object.values(authors).map((a) => a.slug)
if (
  new Set(authorNames).size !== authorNames.length ||
  authorNames.some((slug) => !/^[a-z0-9-]+$/.test(slug))
)
  throw Error('Each author needs a unique slug')

function readPost(file) {
  const match = read('posts/' + file).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!match) throw new Error('Missing post metadata in ' + file)
  const meta = parse(match[1])
  if (meta.draft || meta.published === false) return null
  const slug = file.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.md$/, '')
  if (!/^[a-z0-9-]+$/.test(slug) || !meta.title || !meta.date) {
    throw new Error('Check slug, title and date for ' + file)
  }
  if (!Object.hasOwn(authors, meta.author)) throw Error('Unknown author in ' + file)
  const body = renderPost(match[2], meta.toc)
  return {
    ...meta,
    ...body,
    date: meta.date.slice(0, 10),
    url: '/' + slug + '/',

    minutes: Math.max(1, Math.ceil(body.text.split(/\s+/).length / 225)),
  }
}

export const posts = readdirSync(new URL('posts/', folder))
  .filter((file) => file.endsWith('.md'))
  .map(readPost)
  .filter(Boolean)
  .sort((a, b) => b.date.localeCompare(a.date))

if (new Set(posts.map((post) => post.url)).size !== posts.length) {
  throw new Error('Each published post needs a unique slug')
}

export const themeHistory = md.render(read('theme-changelog.md'))
export const aboutHtml = md.render(read('about.md'))
export const now = JSON.parse(readFileSync(new URL('../../_data/now.json', import.meta.url), 'utf8'))
