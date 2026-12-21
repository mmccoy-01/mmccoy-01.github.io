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

// Cutouts measured in two local crops of the 1774 × 887 terrace. A
// single opacity mask keeps the distant arches, ledge and pages rigid.
function silhouettes() {
  const mask = document.createElement('canvas')
  mask.width = mask.height = 887
  const ctx = mask.getContext('2d')
  // The twig crop starts at (1368,128), with measurements at twice size.
  ctx.setTransform(0.5, 0, 0, 0.5, 1368 - 887, 128)
  const branch = [
    'M81 133 Q126 127 232 181 L285 218 C212 203 144 222 81 133Z',
    'M120 79 Q166 97 233 180 Q158 151 120 79Z',
    'M76 235 Q131 207 279 231 Q167 274 76 244Z',
    'M136 332 Q214 259 343 260 Q238 326 136 332Z',
    'M301 141 Q342 161 375 230 Q317 205 301 141Z',
    'M218 396 Q295 310 437 274 Q315 391 218 396Z',
    'M290 395 Q342 324 473 310 Q347 399 290 395Z',
    'M386 79 Q443 119 476 251 Q391 188 386 79Z',
    'M498 61 C522 128 523 169 513 259 Q437 140 498 61Z',
    'M555 136 Q605 204 624 329 Q522 210 555 136Z',
    'M302 404 Q402 351 541 355 Q381 430 302 404Z',
    'M406 461 Q475 403 632 395 Q511 455 406 461Z',
    'M268 209 C406 249 451 248 626 352 Q717 401 812 431 L812 449 Q723 418 619 365 C490 286 401 250 268 215Z',
  ]
  // Include a two-pixel margin for the bright rim on the leaves and silk.
  ctx.lineJoin = 'round'
  ctx.lineWidth = 8
  function outline(path) {
    const shape = new Path2D(path)
    ctx.fill(shape)
    ctx.stroke(shape)
  }
  for (const path of branch) outline(path)
  ctx.lineWidth = 11
  ctx.stroke(new Path2D(
    'M270 232L309 229 M335 232L271 193L230 178 M250 255L328 236L354 254 ' +
    'M329 260L375 251L403 259L368 225 M424 277L446 270L410 237 ' +
    'M498 283L468 234 M533 304L507 241 M584 336L558 278 M645 368L613 309 ' +
    'M437 311L507 303L488 340 M493 330L562 353L523 357 M541 384L610 361 M608 402L671 390',
  ))
  for (const [x, y, w, h, angle] of [
    [248, 256, 20, 16, -0.5], [285, 253, 12, 9, -0.5], [311, 211, 21, 11, 0.84],
    [349, 293, 40, 8, -0.55], [425, 250, 14, 6, 0.81], [479, 337, 22, 19, -0.55],
    [560, 271, 33, 14, 1.22], [548, 381, 22, 18, -0.6], [578, 389, 15, 9, -0.91],
  ]) {
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  // The free end of the ribbon leaves the stone at the fold, not at
  // the binding. Its tapered cut stays sharp as the wind lifts the tip.
  ctx.setTransform(0.4, 0, 0, 0.4, 1104 - 887, 652)
  outline('M191 238 Q197 360 186 446 L245 540 Q259 342 252 238Z')
  return mask
}

const vertex = `#version 300 es
uniform mat3 board;
out vec2 point;
out vec3 local;
void main() {
  vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  point=vec2(1.+pos.x,1.-pos.y)*550.;
  local=inverse(board)*vec3(point,1.);
  gl_Position=vec4(pos*2.-1.,0.,1.);
}`

const fragment = `#version 300 es
precision highp float;
in vec2 point;
in vec3 local;
out vec4 result;
uniform sampler2D scene, printArt, matte;
uniform vec3 breeze;
const vec2 size=vec2(1100.,550.);
vec3 photo(vec2 p) {
  return textureLod(scene,p/size,0.).rgb;
}
float cut(vec2 p) {
  float a=textureLod(matte,p/550.-vec2(1.,0.),1.65).a;
  return smoothstep(.065,.695,a);
}

// Both sides of a moving rim must leave their old positions together.
// Feather into the fixed photograph outside the swept silhouette.
vec3 moveDetail(vec2 p, vec3 base, vec2 shift, float highlight) {
  float weight=max(cut(p),cut(p-shift));
  if(weight<.001) return base;
  return mix(base,photo(p-shift)*(1.+highlight),weight);
}

vec3 cover(vec2 p, vec2 uv, vec3 base) {
  vec2 artSize=vec2(384.,576.);
  vec2 d=min(uv,1.-uv)*artSize;
  vec2 corner=max(3.2-d,0.);
  float edge=length(corner);
  float alpha=1.-smoothstep(2.42,3.95,edge);
  vec3 ink=textureLod(printArt,uv,0.).rgb;

  // Sample low-frequency illumination from the actual cloth. Its
  // leaf shadows already account for the height of the front board.
  // Keep the old gilded rules and central emblem out of this signal.
  vec2 sweep=vec2(-3.3,1.95)*breeze.y+vec2(.48,.32)*breeze.z;
  float cloth=textureLod(scene,(p-sweep)/size,2.52).g;
  float lit=.254+.033*uv.x-.059*uv.y*uv.y;
  float shade=clamp((lit-cloth)*6.75,0.,1.);
  shade*=smoothstep(.46,.7,uv.x)*(1.-smoothstep(.919,.962,uv.x));
  shade*=smoothstep(.043,.097,d.y/576.);
  float grain=base.g-textureLod(scene,p/size,1.35).g;
  float fibre=smoothstep(.003,.039,base.g-base.r);
  float weave=clamp(grain*1.55,-.075,.09)*fibre;

  // Rolled binding, paper tooth and shallow relief on the gold print.
  float gold=smoothstep(.22,.50,ink.g)*smoothstep(.06,.27,ink.r-ink.b);
  vec2 stepUV=vec2(.60,-.78)/artSize;
  float bevel=textureLod(printArt,uv-stepUV,0.).g-textureLod(printArt,uv+stepUV,0.).g;
  vec3 tint=mix(vec3(1.085,1.054,1.02),vec3(1.34,1.22,1.065),uv.x);
  vec3 paper=mix(ink,vec3(dot(ink,vec3(.27,.61,.12))),.103)*tint;
  paper+=vec3(1.,.82,.51)*gold*(.062+.29*bevel);
  paper+=weave*(.21+paper*.63);
  paper+=vec3(.052,.044,.027)*(.24+uv.x);
  paper*=1.-shade*vec3(.38,.327,.245);
  float hinge=uv.x*artSize.x;
  paper*=.73+.27*smoothstep(0.,11.,hinge);
  paper+=vec3(.095,.074,.041)*exp(-.55*abs(hinge-5.));
  paper+=vec3(.24,.19,.115)*exp(-1.22*min(d.y,d.x));
  return mix(base,paper,alpha);
}

void main() {
  vec2 p=point;
  vec3 base=photo(p);
  vec2 uv=local.xy/local.z;
  if(all(greaterThanEqual(uv,vec2(0.))) && all(lessThanEqual(uv,vec2(1.)))) {
    result=vec4(cover(p,uv,base),1.);
    return;
  }

  if(p.y>466. && abs(p.x-739.)<24.) {
    float s=clamp((p.y-467.)/69.,0.,1.);
    float bend=s*s*(1.5-.5*s);
    float tip=5.1*breeze.x+.83*breeze.z;
    float x=tip*bend;
    // Foreshortening and a travelling highlight follow the same bend.
    float lift=-.6*tip*tip/69.*s*s*s;
    float glint=s*(.066*breeze.x+.045*breeze.z)*cos(1.12*s+.23*(p.x-739.));
    base=moveDetail(p,base,vec2(x,lift),glint);
  } else if(p.x>860. && p.y>89. && p.y<236.) {
    vec2 arm=p-vec2(1100.,215.);
    float flex=clamp(-arm.x/213.,0.,1.);
    float turn=.012*breeze.y*flex;
    float blade=smoothstep(6.,45.,abs(arm.y-.39*arm.x));
    float twist=blade*breeze.z*sin(.062*arm.x+.031*arm.y);
    vec2 shift=vec2(arm.y,-arm.x)*turn+vec2(.55,1.43)*twist;
    // The stem lies across the diagonal ledge. Let the leaf tips flex
    // freely, but keep the motion at that crossing parallel to the stone.
    vec2 tangent=vec2(1.,.39);
    float ledge=p.y-(104.+.39*(p.x-869.));
    vec2 along=tangent*(shift.x*.8+.34*twist);
    shift=mix(along,shift,smoothstep(1.,29.,abs(ledge)));
    float clear=smoothstep(1.,8.,p.x-825.-.658*(p.y-83.));
    base=moveDetail(p,base,shift*clear,clear*(.048*twist+.013*flex*breeze.y));
  }

  // Move only incident light on the stone. The upper edge of the
  // receiver excludes the sky, the branch, and the raised page block.
  float beyond=max(p.x-min(1000.,828.+.65*(p.y-82.)),p.y-(455.-.216*(p.x-710.)));
  if(p.x>792. && p.y>224. && beyond>0.) {
    float stone=smoothstep(0.,18.,beyond)*smoothstep(224.,248.,p.y)*smoothstep(792.,847.,p.x);
    vec2 sweep=vec2(-4.2,2.8)*breeze.y+vec2(1.2,.67)*breeze.z;
    float here=textureLod(scene,p/size,3.05).g;
    float moved=textureLod(scene,(p-sweep)/size,3.05).g;
    float delta=clamp((moved-here)/max(.32,here),-.21,.21);
    base*=1.+stone*delta*vec3(.88,.81,.67);
  }
  result=vec4(base,1.);
}`

export async function animateTerrace(stage, board, signal) {
  if (navigator.connection?.saveData) return
  const photo = stage.querySelector('.terrace')
  const art = stage.querySelector('.book-face img')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  await Promise.all([photo.decode(), art.decode()])
  if (signal.aborted) return

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = photo.naturalHeight
  canvas.className = 'breeze'
  canvas.setAttribute('aria-hidden', 'true')
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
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
  function texture(name, unit, image, mipmap = false) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    if (mipmap) gl.generateMipmap(gl.TEXTURE_2D)
    gl.uniform1i(gl.getUniformLocation(program, name), unit)
  }
  texture('scene', 0, photo, true)
  texture('printArt', 1, art)
  texture('matte', 2, silhouettes(), true)
  gl.uniformMatrix3fv(gl.getUniformLocation(program, 'board'), false, board)
  const breeze = gl.getUniformLocation(program, 'breeze')
  const respond = terraceBreeze()
  let previous = 0, request, visible = false

  function paint(values) {
    gl.uniform3fv(breeze, values)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  function tick(now) {
    request = requestAnimationFrame(tick)
    if (now - previous < 31) return
    paint(respond(Math.min(0.052, (now - previous) * 0.001)))
    previous = now
  }
  function schedule() {
    cancelAnimationFrame(request)
    if (signal.aborted || canvas.hidden) return
    if (!reduce.matches && visible && !document.hidden) {
      previous = performance.now()
      request = requestAnimationFrame(tick)
    }
  }
  paint([0, 0, 0])
  stage.append(canvas)
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    schedule()
  })
  observer.observe(stage)
  reduce.addEventListener('change', schedule, { signal })
  document.addEventListener('visibilitychange', schedule, { signal })
  canvas.addEventListener('webglcontextlost', () => {
    canvas.hidden = true
    schedule()
  }, { signal })
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect()
      cancelAnimationFrame(request)
      canvas.remove()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
    { once: true },
  )
}
