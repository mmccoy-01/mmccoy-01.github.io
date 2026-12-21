// Match the source selected by the homepage picture before its decode finishes.
const portrait = '(max-aspect-ratio: 9/10)'

export function sceneUrl(path) {
  return typeof __SCENE_REVISION__ === 'undefined' ? path : path + '?v=' + __SCENE_REVISION__
}

export function courtyardImages(hybrid) {
  const images = new Map()
  function load(path, priority = 'auto') {
    if (!images.has(path)) {
      const img = new Image()
      img.fetchPriority = priority
      img.src = sceneUrl(path)
      images.set(path, img.decode().then(() => img, () => null))
    }
    return images.get(path)
  }
  const tall = matchMedia(portrait).matches
  const suffix = tall ? '-tall.webp' : '.webp'
  load('/standard.webp')
  load('/pollinators.webp')
  if (hybrid) {
    for (const layer of ['portico', 'grove', 'basin', 'mirror']) load('/' + layer + suffix)
    load('/marble.webp')
  }
  return load
}
