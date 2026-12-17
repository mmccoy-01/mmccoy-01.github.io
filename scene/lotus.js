import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { petals, pad } from './light.js'

const tau = Math.PI * 2

function sheet(xSteps, ySteps, sample) {
  const geometry = new THREE.PlaneGeometry(1, 1, xSteps, ySteps)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const p = sample(uv.getX(i), uv.getY(i))
    position.setXYZ(i, p.x, p.y, p.z)
  }
  geometry.computeVertexNormals()
  return geometry
}

function bloom(random) {
  const flower = new THREE.Group()
  const pieces = []
  const rings = [
    [10, 0.93, 0.21, 0.212],
    [10, 0.8, 0.405, 0.212],
    [9, 0.66, 0.538, 0.204],
    [8, 0.48, 0.65, 0.174],
    [7, 0.315, 0.599, 0.135],
    [6, 0.226, 0.48, 0.114],
  ]
  for (const [count, length, rise, halfWidth] of rings) {
    const rotation = random() * tau
    for (let i = 0; i < count; i++) {
      const angle = (i * tau) / count + rotation + 0.07 * random()
      const radius = length * (0.89 + 0.18 * random())
      const height = rise + 0.14 * (random() - 0.5)
      const tilt = (random() - 0.5) * 0.28
      const curl = 0.14 + 0.12 * random()
      const petal = sheet(14, 21, (u, v) => {
        const s = 2 * u - 1
        const width = halfWidth * Math.pow(Math.sin(Math.PI * v), 0.68) * (1.18 - 0.24 * v)
        const across = s * width
        const radial = 0.062 + v * radius + curl * Math.sin(v * Math.PI) * (0.55 - radius)
        const y = height * v - 0.073 * Math.sin(v * tau * 0.52) + width * (s * s * 0.39 + tilt * s)
        return new THREE.Vector3(
          Math.sin(angle) * radial + Math.cos(angle) * across,
          y,
          Math.cos(angle) * radial - Math.sin(angle) * across,
        )
      })
      pieces.push(petal)
    }
  }
  flower.add(new THREE.Mesh(mergeGeometries(pieces), petals()))

  const stamens = []
  for (let i = 0; i < 88; i++) {
    const angle = i * 2.39996
    const r = 0.175 * Math.sqrt(i / 88)
    const height = 0.34 + 0.06 * random()
    const stamen = new THREE.CylinderGeometry(0.004, 0.009, height, 5)
    stamen
      .translate(0, height / 2, 0)
      .rotateZ(r * 2.32)
      .rotateY(angle)
    stamens.push(stamen)
    const pollen = new THREE.SphereGeometry(0.016, 6, 4)
    pollen
      .translate(0, height, 0)
      .rotateZ(r * 2.32)
      .rotateY(angle)
    stamens.push(pollen)
  }
  flower.add(new THREE.Mesh(mergeGeometries(stamens), new THREE.MeshBasicMaterial({ color: 0xffc946 })))
  flower.rotation.x = 0.175
  flower.rotation.z = 0.092
  flower.scale.setScalar(0.248)
  flower.position.set(1.56, 0.042, -4)
  return flower
}

export function lotus(scene, random) {
  scene.add(bloom(random))
  const leaves = []
  function roundLeaf(x, z, radius) {
    const rotation = random() * tau
    const surface = sheet(86, 10, (u, v) => {
      const a = u * 6.18
      const r = radius * v * (1 + 0.07 * Math.sin(a * 4) + 0.028 * Math.cos(a * 13))
      const fold = 0.079 * Math.pow(v, 5) * (0.52 + 0.3 * Math.sin(a * 8) + 0.12 * Math.sin(a * 29))
      const height = 0.013 + radius * fold + 0.012 * v * Math.cos(a * 4)
      return new THREE.Vector3(r * Math.sin(a), height, r * Math.cos(a))
    })
    leaves.push(surface.rotateY(rotation).translate(x, 0, z))
  }
  roundLeaf(1.1, -4.45, 0.65)
  roundLeaf(2.26, -3.85, 0.46)
  roundLeaf(1.13, -3.64, 0.29)
  roundLeaf(0.82, -3.14, 0.26)
  roundLeaf(1.93, -2.52, 0.48)
  roundLeaf(0.18, -2.4, 0.46)
  for (let i = 0; i < 60; i++) {
    const x = -5 + random() * 12
    const z = -5.27 - random() * 7
    if (Math.abs(x / -z - 0.39) > 0.14 && x > 0.2) roundLeaf(x, z, 0.18 + 0.48 * random())
  }
  scene.add(new THREE.Mesh(mergeGeometries(leaves), pad()))
}
