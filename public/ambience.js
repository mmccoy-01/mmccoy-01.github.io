// Filtered air, distant water, and occasional droplets. Audio begins on explicit activation.
export function createAmbience() {
  const context = new AudioContext()
  const master = context.createGain()
  master.gain.value = 0
  master.connect(context.destination)
  const buffer = context.createBuffer(1, context.sampleRate * 9, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  for (const [hz, level, rate] of [
    [330, 0.14, 0.09],
    [1750, 0.026, 0.16],
    [4800, 0.012, 0.29],
  ]) {
    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = 0.8
    const lfo = context.createOscillator()
    lfo.frequency.value = rate
    const envelope = context.createGain()
    envelope.gain.value = level * 0.34
    const volume = context.createGain()
    volume.gain.value = level
    lfo.connect(envelope).connect(volume.gain)
    source.connect(filter).connect(volume).connect(master)
    source.start()
    lfo.start()
  }
  let timer
  function droplet() {
    const tone = context.createOscillator()
    const volume = context.createGain()
    const time = context.currentTime
    const pitch = 460 + Math.random() * 620
    tone.frequency.setValueAtTime(pitch, time)
    tone.frequency.exponentialRampToValueAtTime(pitch * 1.46, time + 0.055)
    volume.gain.setValueAtTime(0, time)
    volume.gain.linearRampToValueAtTime(0.008, time + 0.007)
    volume.gain.exponentialRampToValueAtTime(0.00001, time + 0.24)
    tone.connect(volume).connect(master)
    tone.start(time)
    tone.stop(time + 0.25)
    timer = setTimeout(droplet, 400 + Math.random() * 2600)
  }
  return {
    async toggle(on) {
      clearTimeout(timer)
      if (on) {
        await context.resume()
        master.gain.setTargetAtTime(0.68, context.currentTime, 0.4)
        droplet()
      } else {
        master.gain.setTargetAtTime(0, context.currentTime, 0.04)
        timer = setTimeout(() => context.suspend(), 250)
      }
    },
  }
}
