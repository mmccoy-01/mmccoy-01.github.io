import { rockDove } from './dove.js'
import { petalsGLSL, shallowsVertex, shallowsFragment } from './petals.js'
import { canopy, foliageVertex } from './foliage.js'
import { bannerGLSL } from './banner.js'
import { airGLSL } from './air.js'
import { reservoir, side, waveGLSL } from './water.js'

const common = `#version 300 es
precision highp float;
uniform sampler2D plate;
uniform sampler2D waveField;
uniform float clock;
uniform vec4 crop;
uniform vec4 camera;
uniform bool tall;
in vec2 screen;
out vec4 result;
${waveGLSL}
${petalsGLSL}
`
const fragment =
  common +
  `
in vec2 materialUV;
in float dapple;

float hash(vec2 p) {
  vec3 h = fract(p.xyx*vec3(.093,.097,.109));
  h += dot(h,h.yzx+19.19);
  return fract((h.x+h.y)*h.z);
}

${airGLSL}
${bannerGLSL}
float clearArea(vec2 p, vec2 center, vec2 radius) {
  return smoothstep(.90,1.08,length((p-center)/radius));
}

// Hold out the real pool rim, plants, and stonework. All coordinates are in
// uncropped image space so the silhouettes stay registered as the window resizes.
float poolMask(vec2 p) {
  if (tall) {
    float m = smoothstep(.357+.015*p.x,.365+.015*p.x,p.y);
    m *= clearArea(p,vec2(.02,.354),vec2(.101,.05));
    m *= clearArea(p,vec2(.645,.406),vec2(.066,.022));
    m *= clearArea(p,vec2(.213,.412),vec2(.079,.007));
    m *= clearArea(p,vec2(.468,.407),vec2(.128,.011));
    m *= clearArea(p,vec2(.367,.427),vec2(.128,.012));
    m *= clearArea(p,vec2(.839,.400),vec2(.101,.009));
    m *= clearArea(p,vec2(.966,.391),vec2(.085,.008));
    m *= clearArea(p,vec2(.876,.434),vec2(.172,.018));
    m *= clearArea(p,vec2(.349,.482),vec2(.135,.016));
    m *= clearArea(p,vec2(.958,.49),vec2(.218,.026));
    return m;
  }
  float m = smoothstep(.60+.018*p.x,.61+.018*p.x,p.y);
  m *= clearArea(p,vec2(.01,.63),vec2(.104,.098));
  m *= clearArea(p,vec2(.746,.714),vec2(.035,.048));
  m *= clearArea(p,vec2(.35,.691),vec2(.062,.012));
  m *= clearArea(p,vec2(.67,.692),vec2(.062,.011));
  m *= clearArea(p,vec2(.638,.746),vec2(.085,.03));
  m *= clearArea(p,vec2(.867,.745),vec2(.084,.030));
  m *= clearArea(p,vec2(.988,.669),vec2(.08,.04));
  m *= clearArea(p,vec2(.401,.91),vec2(.132,.058));
  m *= clearArea(p,vec2(.631,1.015),vec2(.219,.094));
  m *= clearArea(p,vec2(.988,.965),vec2(.187,.121));
  return m;
}

// A deep-water wave's angular frequency scales with the square root of
// its wavenumber. Sum the analytic surface derivatives across wind directions.
vec2 wind(vec2 p, vec2 heading, float k, float strength, float phase) {
  return heading*strength*cos(dot(p,heading)*k - clock*.24*sqrt(1.45*k) + phase);
}

vec3 pool(vec2 p, vec3 base, float sun, vec3 standard, float pixel) {
  float aspect = camera.x;
  float horizon = camera.y;
  float focal = camera.z;
  vec2 uv = surfaceUV(p,aspect,horizon,focal);
  vec2 world = (uv-vec2(.5,0.))*9.;
  vec2 pulse = wake(waveField,uv);
  vec2 slope = wind(world,vec2(.38,.925),11.,.0017,.9)
             + wind(world,vec2(-.23,.973),19.,.0014,1.9)
             + wind(world,vec2(.68,.733),29.,.00065,3.5)
             + wind(world,vec2(-.744,.669),46.,.00032,5.15)
             + wind(world,vec2(.09,.996),57.,.00018,1.3);
  // Bound reflection travel even where multiple wave fronts meet.
  slope += .024*pulse/(1.+2.*length(pulse));
  vec3 eyeRay = normalize(vec3((p.x-.5)*aspect,horizon-p.y,focal));
  vec3 normal = normalize(vec3(-slope.x,1.,-slope.y));
  vec3 reflected = reflect(eyeRay,normal);
  vec3 calm = reflect(eyeRay,vec3(0.,1.,0.));
  vec2 reflectedDir = focal*reflected.xy/max(.1,reflected.z);
  vec2 calmDir = focal*calm.xy/calm.z;
  float fresnel = .02+.98*pow(1.-clamp(-dot(eyeRay,normal),0.,1.),5.);
  // The water in the still captures scenery outside the camera frustum.
  // Use it as a radiance probe for the calm reflection, plus an elevated
  // view of the portico for rays which turn towards the horizon.
  vec2 lookup = p + (reflectedDir-calmDir)*vec2(.44/aspect,.51);
  float valid = poolMask(lookup);
  vec3 radiance = texture(plate,lookup).rgb;
  vec3 water = mix(base,radiance,.79*valid);
  vec2 arches = vec2(.5+reflectedDir.x/aspect,camera.w-.79*reflectedDir.y);
  vec3 indirect = texture(plate,arches).rgb;
  // A broken trace of crimson in the reflection, behind the lily pads.
  vec2 reflectedPoint = vec2(lookup.x,(tall ? .696 : 1.154)-lookup.y);
  reflectedPoint.x += (.005*sin(p.y*736.+slope.y*190.)+.002*sin(p.y*1310.))/aspect;
  vec3 cloth = vexillum(water,reflectedPoint,aspect,standard,clock,pixel*2.);
  water = mix(water,cloth,.12+.12*fresnel);
  water += (indirect-base)*(.07+.20*fresnel);
  float path = exp(-abs(arches.x-sun)*aspect*18.);
  float sparkle = smoothstep(.0003,.0045,slope.y+.001*sin(world.x*37.));
  float ridge = max(0.,pulse.y-.2*pulse.x);
  water += vec3(1.,.72,.32)*(.11*path*sparkle+ridge*(.09+.25*path));
  water *= 1.+clamp(.25*pulse.y,-.08,.08);
  return water;
}

void main() {
  vec2 p = screen*crop.xy+crop.zw;
  vec2 sun = tall ? vec2(.764,.216) : vec2(.836,.21);
  vec3 base = texture(plate,materialUV).rgb*(1.+dapple);
  vec3 standard = tall ? vec3(.619,.215,.036) : vec3(.714,.192,.092);
  float pixel = fwidth(p.y);
  vec3 color = vexillum(base,p,camera.x,standard,clock,pixel);
  if(p.y>camera.w-.022) {
    float mask = poolMask(p);
    if(mask<.005 && p.y>camera.w+.085) discard;
    color = mix(base,pool(p,base,sun.x,standard,pixel),mask);
    if (tall) {
      color = afloat(color,p,vec2(.491,.45),.0115,1.2,pixel);
      color = afloat(color,p,vec2(.779,.463),.008,4.4,pixel);
    } else {
      color = afloat(color,p,vec2(.715,.808),.019,4.7,pixel);
      color = afloat(color,p,vec2(.833,.692),.012,1.3,pixel);
    }
  }
  if (p.y<camera.w+.085) {
    // Trace toward the solar disc. The exposed sky and dark stone of the
    // photograph define the openings that illuminate each ray.
    vec2 delta = (p-sun)*vec2(camera.x,1.);
    float visible = 0.;
    for(int i=0;i<9;i++) {
      vec2 sampleUV=mix(p,sun,.19+.085*float(i));
      vec3 incident=texture(plate,sampleUV).rgb;
      visible+=smoothstep(.37,.85,incident.r*.55+incident.g*.45);
    }
    // Backlit leaves filter the photographed sunbeam, too. Vary the
    // transmitted light smoothly across its path, keeping the sun fixed.
    float dist = length(delta);
    float filterWeight = smoothstep(.07,.24,dist)*(1.-smoothstep(.55,.92,dist));
    filterWeight *= smoothstep(.0,.10,delta.y)*(1.-smoothstep(camera.w-.1,camera.w,p.y));
    // Sample a soft aperture across the leaves on the far side of the
    // sun. Filtering the canopy keeps individual leaves from drawing stripes.
    vec2 dir = delta / max(.05,dist);
    vec2 axis = vec2(camera.x,1.);
    float breeze = .69*sin(.49*clock-4.1)+.31*sin(.83*clock-2.75);
    vec2 swaying = vec2(breeze, .25*sin(clock*.63)) * (tall ? .0022 : .005);
    float through = 0.;
    for (int i=0; i<4; i++) {
      float r = (.09+.027*float(i))*(tall ? .32 : 1.);
      vec2 gapUV = sun-(dir*r+swaying)/axis;
      float leaf = textureLod(plate,gapUV,3.7).g;
      through += smoothstep(.26,.93,leaf);
    }
    float lightThrough = .55*canopyLight(delta,clock)+.45*through*.25;
    color *= 1.+filterWeight*(lightThrough-.5)*.23;
    float haze=scatter(p,sun,camera.x,camera.w,clock,visible/9.);
    haze *= .77+.46*lightThrough;
    float glow=(.048+.016*visible/9.)*exp(-length(delta)*15.);
    color=mix(color,vec3(1.,.817,.52),haze*(1.-base.g*.7));
    color+=vec3(1.,.63,.31)*glow;
  }
  result=vec4(color,1.);
}`

function shader(gl, type, source) {
  const stage = gl.createShader(type)
  gl.shaderSource(stage, source)
  gl.compileShader(stage)
  if (!gl.getShaderParameter(stage, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(stage))
  return stage
}

export async function mount(canvas, near = false) {
  const photo = canvas.parentElement.querySelector('img')
  await photo.decode()
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
  })
  if (!gl) throw new Error('Pool lighting requires WebGL 2')
  const program = gl.createProgram()
  gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, near ? shallowsVertex : foliageVertex))
  gl.attachShader(
    program,
    shader(gl, gl.FRAGMENT_SHADER, near ? common + shallowsFragment : fragment),
  )
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const dove = near ? null : rockDove(canvas.parentElement)
  const trees = near ? null : canopy(gl, program)
  const location = (name) => gl.getUniformLocation(program, name)
  function bind(unit, name, filter) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      unit === 0 && !near ? gl.LINEAR_MIPMAP_LINEAR : filter,
    )
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
    gl.uniform1i(location(name), unit)
  }
  bind(0, 'plate', gl.LINEAR)
  bind(1, 'waveField', gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, side, side, 0, gl.RG, gl.UNSIGNED_BYTE, null)
  const time = location('clock')
  let crop, camera, playing, request, source
  let elapsed = 0
  let previous = 0
  let visible = !near

  const waves = reservoir(canvas, (x, y) => {
    const px = x * crop[0] + crop[2]
    const py = y * crop[1] + crop[3]
    const [aspect, horizon, focal, rim] = camera
    if (py < rim - 0.01) return
    return { x: px, y: py, aspect, horizon, focal }
  })

  function render() {
    gl.uniform1f(time, elapsed)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, side, side, gl.RG, gl.UNSIGNED_BYTE, waves.bytes)
    gl.clear(gl.COLOR_BUFFER_BIT)
    if (near) gl.drawArrays(gl.TRIANGLES, 0, 3)
    else trees.draw()
    dove?.draw(elapsed)
  }

  function resize() {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height || !photo.naturalWidth) return
    const density = Math.min(devicePixelRatio, Math.sqrt(1800000 / (width * height)))
    canvas.width = Math.round(width * density)
    canvas.height = Math.round(height * density)
    gl.viewport(0, 0, canvas.width, canvas.height)
    if (source !== photo.currentSrc) {
      gl.activeTexture(gl.TEXTURE0)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo)
      if (!near) gl.generateMipmap(gl.TEXTURE_2D)
      gl.activeTexture(gl.TEXTURE1)
      source = photo.currentSrc
    }
    const aspect = photo.naturalWidth / photo.naturalHeight
    const tall = aspect < 1
    const displayWidth = Math.max(width, height * aspect)
    const sx = width / displayWidth
    const sy = (height * aspect) / displayWidth
    const horizontal = near ? (matchMedia('(max-width: 730px)').matches ? 0.85 : 0.55) : 0.63
    crop = [sx, sy, horizontal * (1 - sx), (tall ? 0.4 : 0.5) * (1 - sy)]
    camera = near
      ? [aspect, -0.34, 1.72, -1]
      : tall
        ? [aspect, 0.245, 0.61, 0.37]
        : [aspect, 0.407, 0.91, 0.617]
    gl.uniform4fv(location('crop'), crop)
    gl.uniform4fv(location('camera'), camera)
    gl.uniform1i(location('tall'), tall)
    trees?.fit(tall)
    dove?.fit(tall, crop)
    render()
  }

  function tick(now) {
    request = requestAnimationFrame(tick)
    if (now - previous < (near ? 48 : 31)) return
    const dt = Math.min(0.075, (now - previous) / 1000)
    elapsed += dt
    previous = now
    waves.advance(dt)
    render()
  }
  function schedule() {
    cancelAnimationFrame(request)
    waves.pause()
    if (playing && visible && !document.hidden) {
      waves.start()
      request = requestAnimationFrame(tick)
    }
  }
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio > 0
      schedule()
    },
    { threshold: 0.001 },
  ).observe(near ? canvas.closest('#recent') : canvas)
  document.addEventListener('visibilitychange', schedule)
  photo.addEventListener('load', resize)
  resize()
  return {
    resume() {
      playing = true
      schedule()
    },
    pause() {
      playing = false
      schedule()
    },
  }
}
