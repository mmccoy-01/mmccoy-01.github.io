import * as THREE from 'three'
import { courtyard } from './stone.js'
import { lotus } from './lotus.js'
import { pool } from './light.js'
import { hangingCloth } from '../public/banner.js'
import { reservoir } from '../public/water.js'

// A deterministic layout keeps the shadows and foliage in place on revisits.
function gardenSeed() {
  let seed = 8933
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export async function mount(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, powerPreference: 'low-power' })
  const scene = new THREE.Scene()
  const random = gardenSeed()
  const loader = new THREE.TextureLoader()
  const [bust, wool] = await Promise.all([
    loader.loadAsync('/marble.webp'),
    loader.loadAsync('/standard.webp'),
  ])
  wool.flipY = false
  wool.premultiplyAlpha = true
  const cloth = hangingCloth()
  courtyard(scene, random, bust)
  lotus(scene, random)
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 120)
  const waterMask = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.MeshBasicMaterial({ color: 0, opacity: 0, blending: THREE.NoBlending }),
  )
  waterMask.rotation.x = -Math.PI / 2
  scene.add(waterMask)

  const view = new THREE.WebGLRenderTarget(1, 1, { samples: 2 })
  const mirror = new THREE.WebGLRenderTarget()
  const surface = pool(view, mirror)
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), surface)
  frame.frustumCulled = false
  const still = new THREE.Camera()
  const uniforms = surface.uniforms
  const waves = reservoir(canvas, (x, y) => {
    const horizon = 1 - uniforms.horizon.value
    if (y < horizon + 0.02) return
    return {
      x,
      y: Math.max(y, horizon + 0.155),
      horizon,
      focal: 0.86,
      aspect: uniforms.aspect.value,
    }
  })
  uniforms.impacts.value = waves.impacts
  uniforms.drape.value = cloth.shape
  uniforms.wool.value = wool

  let width, height
  let lastScroll = -1
  let playing = false
  let visible = true
  let request = 0
  let previous = 0
  let elapsed = 0

  // Off-axis projection holds the blossom in the right third independently
  // of the text column width. Mirroring the frustum keeps the waterline exact.
  function drawViews(scroll) {
    const aspect = width / height
    const portrait = THREE.MathUtils.clamp((1.42 - aspect) / 0.91, 0, 1)
    const spanY = THREE.MathUtils.lerp(Math.max(0.79, 1.57 / aspect), 1.41, portrait)
    const spanX = spanY * aspect
    const pan = 0.26 * scroll
    const eye = 1.11 - 0.32 * portrait + 0.18 * scroll
    const bloomX = 0.73 - 0.11 * portrait
    const centre = bloomX - 0.39 / spanX
    const horizon = 0.6 + 0.13 * portrait + 0.031 * scroll
    camera.fov = (2 * Math.atan(spanY / 2) * 180) / Math.PI
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8] = 1 - 2 * centre
    camera.projectionMatrix.elements[9] = 1 - 2 * horizon
    camera.position.set(pan, eye, 0)
    waterMask.visible = true
    renderer.setRenderTarget(view)
    renderer.render(scene, camera)

    camera.position.y = -eye
    camera.projectionMatrix.elements[9] *= -1
    waterMask.visible = false
    renderer.setRenderTarget(mirror)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    uniforms.centre.value = centre
    uniforms.horizon.value = horizon
    uniforms.aspect.value = aspect
    uniforms.mirrorLine.value = 1 - horizon + eye / (14 * spanY)
    uniforms.standard.value.set(
      centre + (2.44 - pan) / (14 * spanX),
      1 - horizon - (3.41 - eye) / (14 * spanY),
      0.83 / (14 * spanY),
    )
    uniforms.sunUV.value.set(centre + 0.326 / spanX, horizon + 0.154 / spanY)
    lastScroll = scroll
  }

  function draw() {
    const scroll = Math.min(1, Math.max(0, window.scrollY / height))
    if (Math.abs(lastScroll - scroll) > 0.003) drawViews(scroll)
    uniforms.clock.value = elapsed
    renderer.render(frame, still)
  }

  function resize() {
    width = canvas.clientWidth || window.innerWidth
    height = canvas.clientHeight || window.innerHeight
    const scale = Math.min(devicePixelRatio, Math.sqrt(1720000 / (width * height)))
    const w = Math.round(width * scale)
    const h = Math.round(height * scale)
    renderer.setSize(w, h, false)
    view.setSize(w, h)
    mirror.setSize(Math.round(w * 0.68), Math.round(h * 0.68))
    lastScroll = -1
    draw()
  }

  function update(time) {
    request = requestAnimationFrame(update)
    if (time - previous < 1000 / 32) return
    const delta = Math.min(0.07, (time - previous) * 0.001)
    elapsed += delta
    waves.advance(delta)
    cloth.advance(delta)
    previous = time
    draw()
  }

  function schedule() {
    cancelAnimationFrame(request)
    waves.pause()
    if (playing && visible && !document.hidden) {
      waves.start()
      request = requestAnimationFrame(update)
    }
  }

  const resizeWatch = new ResizeObserver(resize)
  const inView = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    schedule()
  })
  resize()
  resizeWatch.observe(canvas)
  inView.observe(canvas)
  document.addEventListener('visibilitychange', schedule)
  playing = true
  schedule()
  return {
    pause() {
      playing = false
      schedule()
    },
    resume() {
      playing = true
      schedule()
    },
    dispose() {
      playing = false
      schedule()
      resizeWatch.disconnect()
      inView.disconnect()
      document.removeEventListener('visibilitychange', schedule)
      scene.traverse((node) => {
        node.geometry?.dispose()
        node.material?.dispose()
        if (node.isInstancedMesh) node.dispose()
      })
      bust.dispose()
      view.dispose()
      wool.dispose()
      waves.dispose()
      mirror.dispose()
      frame.geometry.dispose()
      surface.dispose()
      renderer.dispose()
    },
  }
}
