import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { landscape, marble, leaf } from './light.js'

const tau = Math.PI * 2
const axis = new THREE.Vector3(0, 1, 0)

function shaft() {
  const segments = 144
  const vertices = [],
    index = []
  const levels = [
    [0.55, 0.366],
    [0.63, 0.354],
    [1.18, 0.357],
    [2.54, 0.327],
    [3.13, 0.311],
    [3.21, 0.315],
  ]
  for (const [level, [y, r]] of levels.entries()) {
    for (let i = 0; i < segments; i++) {
      const theta = (i * tau) / segments
      const flute = 0.026 * Math.pow(Math.abs(Math.sin(12 * theta)), 0.7)
      const radius = level === 0 || level === levels.length - 1 ? r : r - flute
      vertices.push(Math.sin(theta) * radius, y, Math.cos(theta) * radius)
      const a = level * segments + i
      const b = level * segments + ((i + 1) % segments)
      if (level) index.push(a - segments, b - segments, b, b, a, a - segments)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  geometry.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(new Float32Array((vertices.length / 3) * 2), 2),
  )
  return geometry
}

function arcade() {
  const parts = [shaft()]
  function block(x, y, w, h, d) {
    parts.push(new THREE.BoxGeometry(w, h, d).translate(x, y, 0))
  }
  block(0, 0.275, 1, 0.19, 1)
  block(0, 3.46, 1, 0.14, 1)
  block(0, 3.59, 0.84, 0.12, 0.86)
  block(0, 3.69, 0.97, 0.08, 0.98)
  for (const [y, r, top, h] of [
    [0.387, 0.45, 0.45, 0.05],
    [0.446, 0.46, 0.445, 0.07],
    [0.51, 0.38, 0.42, 0.05],
    [0.55, 0.402, 0.38, 0.04],
    [3.208, 0.353, 0.353, 0.034],
    [3.244, 0.327, 0.336, 0.036],
    [3.295, 0.33, 0.38, 0.07],
    [3.353, 0.38, 0.43, 0.046],
    [3.384, 0.44, 0.44, 0.026],
  ]) {
    parts.push(new THREE.CylinderGeometry(top, r, h, 40).translate(0, y, 0))
  }

  const center = 1.8
  const height = 3.73
  const segments = 23
  function polar(radius, angle) {
    return new THREE.Vector2(center + radius * Math.cos(angle), height + radius * Math.sin(angle))
  }
  function voussoir(points, thickness) {
    const shape = new THREE.Shape(points)
    const slab = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
    parts.push(slab.translate(0, 0, -thickness / 2))
  }
  // Individual wedge stones and a raised archivolt over each arch.
  for (let i = 0; i < segments; i++) {
    const a = (Math.PI * i) / segments + 0.001
    const b = (Math.PI * (i + 1)) / segments - 0.001
    const key = i === 11
    const radius = key ? 1.29 : 1.36
    voussoir([polar(radius, a), polar(radius, b), polar(1.782, b), polar(1.782, a)], key ? 1.05 : 0.82)
    voussoir([polar(1.42, a), polar(1.42, b), polar(1.48, b), polar(1.48, a)], 0.92)
    voussoir([polar(1.696, a), polar(1.696, b), polar(1.778, b), polar(1.778, a)], 0.901)
  }
  const fill = [new THREE.Vector2(0, height)]
  for (let i = segments; i >= 0; i--) fill.push(polar(1.78, (i * Math.PI) / segments))
  fill.push(new THREE.Vector2(3.6, height), new THREE.Vector2(3.6, 5.68), new THREE.Vector2(0, 5.68))
  voussoir(fill, 0.71)
  block(1.8, 5.74, 3.6, 0.12, 0.91)
  block(1.8, 5.92, 3.6, 0.25, 0.96)
  for (let i = 0; i < 24; i++) block(i * 0.15, 6.09, 0.092, 0.115, 1.11)
  block(1.8, 6.21, 3.6, 0.128, 1.22)
  block(1.8, 6.32, 3.6, 0.1, 1.38)
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))
}

function trees(scene, random) {
  const vertices = []
  function crown(x, y, z, width, height, amount) {
    if (amount > 100) {
      const center = new THREE.SphereGeometry(1, 10, 10).toNonIndexed()
      center.scale(width * 0.87, height * 0.46, width * 0.87)
      center.translate(x, y + height * 0.45, z)
      vertices.push(...center.attributes.position.array)
    }
    for (let i = 0; i < amount; i++) {
      const t = random()
      const radius =
        Math.pow(random(), 0.4) * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.68)), 0.62) * width
      const angle = random() * tau
      const a = x + radius * Math.sin(angle)
      const b = y + t * height
      const c = z + radius * Math.cos(angle)
      const size = width * (0.035 + 0.114 * random())
      const drift = Math.sin(angle * 4) * size
      vertices.push(
        a - size,
        b,
        c,
        a + size,
        b + drift,
        c + 0.34 * size,
        a + drift,
        b + 1.24 * size,
        c + size,
      )
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = random() * 46 - 18
    const z = -17 - random() * 12
    const h = 2 + random() * 7
    if (Math.abs(x / -z - 0.39) > 0.066) crown(x, 0, z, h * 0.082, h, 950)
    crown(x, -0.46, z, 1.38, 1.8 + random() * 0.97, 390)
  }
  for (let i = 0; i < 50; i++) {
    const z = -random() * 12 - 2
    crown(7.44 + random(), 0.1, z, 0.6, 1.2 * random(), 280)
    crown(-2.31, 0.1, z, 0.63, 1.12 * random(), 280)
  }
  // Hanging greenery breaks up the regular silhouette of the portico.
  for (let i = 0; i < 93; i++) {
    const x = -7.4 + 22 * random()
    const h = 0.1 + 1.6 * random() * random()
    crown(x, 6.35 - h, -13.45, 0.17 + random() * 0.31, h + 0.45, 255)
    if (i % 3 === 0) {
      for (let j = 0; j < 35; j++) {
        crown(x + 0.044 * Math.cos(j * 0.35), 6.3 - h - j * h * 0.033, -13.24, 0.07, 0.09, 4)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.computeVertexNormals()
  scene.add(new THREE.Mesh(geometry, leaf()))
}

export function courtyard(scene, random, bust) {
  // Cut out the marble against both cameras, preserving the pool mask in alpha.
  const sculpture = new THREE.Mesh(
    new THREE.PlaneGeometry((2.12 * bust.image.width) / bust.image.height, 2.12),
    new THREE.MeshBasicMaterial({ map: bust, alphaTest: 0.45 }),
  )
  sculpture.position.set(7.05, 1.22, -13.35)
  scene.add(sculpture)
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(90, 48, 32), landscape()))
  const stone = marble()
  const bay = arcade()
  const arches = []
  for (let i = -4; i < 5; i++) arches.push([i * 3.6, -14.4, 0])
  for (let i = 1; i <= 4; i++) {
    arches.push([-3.6, -14.4 + i * 3.6, Math.PI / 2], [10.8, -14.4 + i * 3.6, Math.PI / 2])
  }
  const colonnade = new THREE.InstancedMesh(bay, stone, arches.length)

  arches.forEach(([x, z, rotation], i) => {
    colonnade.setMatrixAt(i, new THREE.Matrix4().makeRotationAxis(axis, rotation).setPosition(x, 0, z))
  })
  scene.add(colonnade)
  const blocks = []
  for (let i = -10; i < 13; i++) {
    blocks.push(new THREE.BoxGeometry(1.49, 0.19, 3).translate(i * 1.5, 0.095, -14.6))
    blocks.push(new THREE.BoxGeometry(1.49, 0.09, 0.67).translate(i * 1.5, 0.045, -12.81))
  }
  for (let i = 0; i < 11; i++) {
    for (const x of [-3.89, 9.52]) {
      blocks.push(new THREE.BoxGeometry(3.89, 0.21, 1.42).translate(x, 0.095, -i * 1.43))
      blocks.push(new THREE.BoxGeometry(4.48, 0.08, 1.42).translate(x, 0.04, -i * 1.43))
    }
  }
  scene.add(new THREE.Mesh(mergeGeometries(blocks), stone))
  trees(scene, random)
}
