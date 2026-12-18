// The breeze flexes a short cantilever (olive stem) and a weighted tail
// (silk bookmark). The response of the silk lags the much stiffer twig.
export function terraceBreeze() {
  let angle = 0,
    speed = 0,
    branch = 0,
    motion = 0,
    time = 0,
    gust = 2.4 + Math.random() * 2.4
  return (dt) => {
    time += dt
    if (time > gust + 2.8) gust = time + 8 + Math.random() * 19
    const rush = Math.exp(-(((time - gust) / 1.16) ** 2))
    const wind = 0.34 * Math.sin(0.88 * time) + 0.18 * Math.sin(1.34 * time + 0.8) + rush * 0.82
    motion += dt * (43 * (wind - branch) - 9.2 * motion)
    branch += dt * motion
    speed += dt * (16 * (wind - angle) - 3.84 * speed)
    angle += dt * speed
    const flutter = Math.sin(time * 3.5 + 1.7 * Math.sin(time * 0.86)) * (0.15 + 0.36 * rush)
    return [angle, branch, flutter]
  }
}

// Only two areas of the photo need to be drawn. Their edges go to zero
// movement outside the branch and the unbound part of the bookmark.
const vertex = `#version 300 es
out vec2 uv;
void main(){
  vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=vec2(pos.x,1.-pos.y);
  gl_Position=vec4(pos*2.-1.,0.,1.);
}`
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform sampler2D view;
uniform vec3 breeze;
void main(){
  vec2 size=vec2(1100.,550.);
  vec2 p=uv*size;
  vec2 offset=vec2(0.);
  float shade=0.;
  if(p.y>380.){
    float s=clamp((p.y-442.)/93.,0.,1.);
    float x=p.x-730.-12.*sin(s*1.7);
    float silk=(1.-smoothstep(13.,28.,abs(x)))*(1.-smoothstep(536.,548.,p.y));
    float tip=breeze.x*12.6*s*s;
    offset=vec2(tip,-.007*tip*tip)*silk;
    // Narrow, displaced shadow on the stone below the turning ribbon.
    float shadow=exp(-.006*pow(abs(x+12.-.67*tip),2.));
    float rest=exp(-.006*pow(abs(x+12.),2.));
    shade=(rest-shadow)*.53*s*(1.-smoothstep(522.,546.,p.y));
  }else{
    vec2 arm=p-vec2(1100.,215.);
    float stem=arm.y-.39*arm.x;
    float mask=smoothstep(860.,899.,p.x)*smoothstep(78.,104.,p.y)
               *(1.-smoothstep(65.,112.,abs(stem)));
    float flex=clamp(-arm.x/217.,0.,1.);
    float turn=.029*breeze.y*flex;
    float blade=sin(dot(arm,vec2(.105,.046)))*breeze.z;
    float tip=smoothstep(6.,39.,abs(stem));
    offset=vec2(arm.y,-arm.x)*turn+tip*vec2(1.6,3.5)*blade;
    offset*=mask;
    shade=mask*tip*(.024*breeze.y+.018*blade);
  }
  result=vec4(texture(view,(p-offset)/size).rgb*(1.+shade),1.);
}`

export async function animateTerrace(stage, signal) {
  const photo = stage.querySelector('.terrace')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  if (reduce.matches || navigator.connection?.saveData) return
  await photo.decode()
  if (signal.aborted) return
  const canvas = document.createElement('canvas')
  canvas.width = photo.naturalWidth
  canvas.height = photo.naturalHeight
  canvas.className = 'terrace breeze'
  canvas.setAttribute('aria-hidden', 'true')
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false })
  if (!gl) return
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo)
  const breeze = gl.getUniformLocation(program, 'breeze')
  const respond = terraceBreeze()
  const shade = stage.querySelector('.olive-shade')
  const scale = canvas.width / 1100
  gl.enable(gl.SCISSOR_TEST)
  function paint(left, top, width, height) {
    gl.scissor(
      Math.floor(scale * left),
      Math.floor(scale * (550 - top - height)),
      Math.ceil(scale * width),
      Math.ceil(scale * height),
    )
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  let previous = 0,
    request,
    visible = false
  function tick(now) {
    request = requestAnimationFrame(tick)
    if (now - previous < 31) return
    const values = respond(Math.min(0.052, (now - previous) * 0.001))
    previous = now
    gl.uniform3fv(breeze, values)
    paint(852, 74, 248, 258)
    paint(692, 426, 84, 124)
    const [silk, branch, flutter] = values
    shade.style.translate = -21 * branch + 'px ' + 9 * branch + 'px'
    const projected = stage.querySelector('.sun-shadow')
    projected.style.transform =
      'translate(' +
      (-24 * branch + 3 * flutter) +
      'px,' +
      17 * branch +
      'px) rotate(' +
      branch * 5 +
      'deg)'
    projected.style.opacity = String(0.31 + 0.12 * branch)
    stage.querySelector('.bough-shadow').style.transform =
      'translate(' + 22 * silk + 'px,' + -14 * branch + 'px) rotate(' + -4 * silk + 'deg)'
  }
  function schedule() {
    cancelAnimationFrame(request)
    canvas.hidden = reduce.matches
    if (!reduce.matches && visible && !document.hidden) request = requestAnimationFrame(tick)
  }
  photo.after(canvas)
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    schedule()
  })
  observer.observe(stage)
  reduce.addEventListener('change', schedule, { signal })
  document.addEventListener('visibilitychange', schedule, { signal })
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect()
      cancelAnimationFrame(request)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
    { once: true },
  )
}
