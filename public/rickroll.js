// The rest of the pigeon joke. Anyone who pokes it three times hears this on
// every page until they close the tab. The site's sound button can't stop it.
// Like the wedding page, load the video muted, then unmute it on a click.
const video = '2qBlE2-WL60'
const key = 'katalepsara:rickroll'
const youtube = 'https://www.youtube.com'
let player, playing, retry

export function rickrolled() {
  try {
    return sessionStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function send(event, func, args = []) {
  player.contentWindow?.postMessage(JSON.stringify({ event, func, args }), youtube)
}

export function prepare() {
  if (player) return
  player = document.createElement('iframe')
  player.className = 'rickroll'
  player.title = 'Rick Astley, Never Gonna Give You Up'
  player.tabIndex = -1
  player.setAttribute('aria-hidden', 'true')
  player.allow = 'autoplay; encrypted-media'
  player.referrerPolicy = 'strict-origin-when-cross-origin'
  player.src = youtube + '/embed/' + video +
    '?enablejsapi=1&autoplay=1&mute=1&controls=0&playsinline=1&loop=1&playlist=' + video
  const report = {}
  window.addEventListener('message', (event) => {
    if (event.origin !== youtube || event.source !== player.contentWindow) return
    try {
      const { info } = JSON.parse(event.data)
      // Reports carry only what changed.
      if (info && typeof info === 'object') Object.assign(report, info)
      playing = report.playerState === 1 && report.muted === false
    } catch {
      /* Not a player report. */
    }
  })
  // Page changes replace the body. Outside it, the song never restarts.
  document.documentElement.append(player)
}

export function rickroll() {
  if (playing || retry) return
  try {
    sessionStorage.setItem(key, '1')
  } catch {
    /* It still plays until the next full page load. */
  }
  prepare()
  // The player ignores commands until it has loaded.
  let tries = 0
  function start() {
    if (playing || tries++ > 40) {
      clearInterval(retry)
      retry = undefined
      return
    }
    send('listening')
    send('command', 'unMute')
    send('command', 'playVideo')
  }
  retry = setInterval(start, 300)
  start()
}
