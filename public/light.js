import { frameSize } from './viewport.js'
import { rockDove } from './dove.js'
import { petalsGLSL, shallowsVertex, shallowsFragment } from './petals.js'
import { canopy, foliageVertex } from './foliage.js'
import { bannerGLSL, hangingCloth } from './banner.js'
import { airGLSL } from './air.js'
import { reservoir, waveGLSL } from './water.js'

const common = `#version 300 es
precision highp float;
uniform sampler2D plate;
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

uniform sampler2D landscape;
uniform bool planted;
// The upper layer contains translucent olive shoots, the lower one the valley.
// Atmospheric perspective increases from the nearest grove to the bridge.
vec3 garden(vec2 uv, vec3 sceneColor, float lod) {
  float bottom = tall ? 450./1266. : 408./700.;
  if (!planted || uv.y>bottom || uv.y<0. || uv.x<.04 || uv.x>1.) return sceneColor;
  vec4 layer = textureLod(landscape,vec2(uv.x,uv.y/bottom),lod);
  vec2 px=uv*(tall ? vec2(600.,1266.) : vec2(1400.,700.));
  float height=tall ? (px.y-346.)/.61 : px.y-246.;
  if(height< -89.) {
    float density = smoothstep(.04,.42,sceneColor.r);
    vec3 leaf = layer.rgb*vec3(1.22,.99,.62);
    return sceneColor+(.45+.35*density)*(leaf-sceneColor*layer.a);
  }
  float across = tall ? (px.x-455.)/.61 : px.x-1165.;
  float coverage = smoothstep(-202.,-167.,across)*(1.-smoothstep(69.,92.,across));
  coverage *= 1.-smoothstep(55.,112.,height);
  // Retire the low-resolution bridge beneath the new arch openings.
  // Sample the hazy valley on either side of the old parapet.
  if(abs(height-6.)<36. && coverage>.01){
    float band = smoothstep(-22.,-4.,height)*(1.-smoothstep(15.,39.,height));
    vec2 edge=vec2(uv.x,tall?.273:.351);
    float span=tall?.012:.037;
    vec3 distanceLight=mix(textureLod(plate,edge-vec2(0.,span),2.2).rgb,
                           textureLod(plate,edge+vec2(0.,span),2.2).rgb,
                           smoothstep(-21.,34.,height));
    sceneColor=mix(sceneColor,distanceLight,band*coverage*.96);
  }
  float grove = smoothstep(2.,70.,height);
  float pine = smoothstep(48.,61.,across)*(1.-smoothstep(72.,87.,across));
  float veil = mix(.47,.14,grove)*(1.-pine*.61);
  vec3 glow = vec3(.98,.692,.396);
  vec3 colour = mix(layer.rgb*vec3(1.15,1.04,.89),glow*layer.a,veil);
  float masonry=1.-smoothstep(10.,30.,abs(height-5.));
  return sceneColor+coverage*min(.97,.6+.26*pine+.28*masonry)*(colour-sceneColor*layer.a);
}
uniform sampler2D stone;
uniform bool built;
uniform float zoom;
vec3 colonnade(vec2 p, vec2 sun, vec3 environment) {
  float bottom = tall ? 450./1266. : 408./700.;
  if (!built || p.y>bottom) return environment;
  vec4 marble = texture(stone,vec2(p.x,p.y/bottom));
  // Preserve the foreground canopy and urns. The sun is behind the order,
  // with a warm veil of scattered light in front of its illuminated edge.
  float west = tall ? smoothstep(.18,.55,p.x) : smoothstep(.39,.66,p.x);
  float light = exp(-length((p-sun)*vec2(camera.x,1.))*(tall?17.:8.));
  float leaves = tall ? smoothstep(.106,.174,p.y+.031*(p.x-.5)) : 1.;
  float east = 1.-smoothstep(.93,1.,p.x);
  float weight = west*east*leaves;
  float terrace = tall ? .343-.013*p.x : .564-.029*p.x;
  float height = (terrace-p.y)*(tall?2.:1.);
  if(height<.044 && height>-.016){
    vec2 shadeOffset = vec2(.006,-.005)/vec2(camera.x,bottom);
    float shade = textureLod(stone,vec2(p.x,p.y/bottom)+shadeOffset,2.2).a;
    float contact = smoothstep(-.016,-.003,height)*(1.-smoothstep(.002,.022,height));
    environment *= 1.-.54*shade*weight*contact;
    marble.rgb *= .70+.3*smoothstep(-.003,.024,height);
  }
  vec3 bounce = vec3(1.,.52,.13)*light*.52;
  vec3 surface = marble.rgb*vec3(1.04,.99,.94)+marble.a*bounce;
  return environment + weight*(surface - marble.a*environment);
}

float hash(vec2 p) {
  vec3 h = fract(p.xyx*vec3(.093,.097,.109));
  h += dot(h,h.yzx+19.19);
  return fract((h.x+h.y)*h.z);
}

${airGLSL}
${bannerGLSL}
// A plant and its contact shadow ride one tangent plane. The outer band
// transfers that motion into the surrounding reflection without a hard seam.
const vec4 portraitBeds[10] = vec4[10](
  vec4(.645,.405,.066,.021),vec4(.213,.412,.077,.006),
  vec4(.468,.406,.124,.009),vec4(.362,.427,.121,.011),
  vec4(.839,.399,.101,.008),vec4(.966,.391,.085,.008),
  vec4(.874,.434,.171,.017),vec4(.349,.481,.133,.015),
  vec4(.958,.49,.217,.026),vec4(.999,.405,.038,.006));
const vec4 wideBeds[10] = vec4[10](
  vec4(.748,.713,.034,.044),vec4(.35,.691,.062,.012),
  vec4(.67,.692,.062,.011),vec4(.638,.746,.085,.029),
  vec4(.867,.745,.084,.029),vec4(.988,.669,.08,.026),
  vec4(.401,.91,.132,.058),vec4(.631,1.015,.219,.094),
  vec4(.988,.965,.187,.121),vec4(.985,.637,.059,.012));
vec3 floatingBed(vec2 p) {
  if (tall && p.y>.525) return vec3(0.);
  float best = 1.5;
  vec4 bed = vec4(0.);
  for (int i=0;i<10;i++) {
    vec4 b = tall ? portraitBeds[i] : wideBeds[i];
    vec2 local = (p-b.xy)/b.zw;
    float r = dot(local,local);
    if(r<best){best=r;bed=b;}
  }
  if(best>=1.5) return vec3(0.);
  vec2 uv = surfaceUV(bed.xy,camera.x,camera.y,camera.z);
  vec3 motion = swell(uv,clock);
  vec2 tilt = wake(uv);
  float height = (tall?.00157:.00268);
  vec2 pivot = vec2(bed.x,bed.y+bed.w*.57);
  vec2 arm = (p-pivot)*vec2(camera.x,1.);
  float roll = .014*motion.y + .13*tilt.x;
  vec2 offset = vec2(height*(.72*motion.y+tilt.x),height*(motion.x+tilt.y))
              + roll*vec2(-arm.y,arm.x);
  return vec3(offset/vec2(camera.x,1.),1.-smoothstep(.70,1.50,best));
}
float poolMask(vec2 p) {
  vec2 pillar = tall ? vec2(.02,.354) : vec2(.01,.63);
  vec2 radius = tall ? vec2(.101,.05) : vec2(.104,.098);
  float rim = tall ? .357+.015*p.x : .60+.018*p.x;
  return smoothstep(rim,rim+.01,p.y)*smoothstep(.90,1.08,length((p-pillar)/radius));
}

vec3 pool(vec2 p, vec3 base, float sun, vec3 standard, float pixel) {
  float aspect = camera.x;
  float horizon = camera.y;
  float focal = camera.z;
  vec2 uv = surfaceUV(p,aspect,horizon,focal);
  vec2 pulse = wake(uv);
  vec2 wind = breezeSlope(uv,clock);
  // Fine capillaries become visible on closer inspection. Attenuate
  // before the projected wavelength reaches the pixel footprint.
  if (zoom>1.01) {
    vec2 fine = vec2(dot(uv,vec2(37.,154.)),dot(uv,vec2(-66.,238.)));
    vec2 detail = cos(fine - clock*vec2(5.1,6.25) + wind.y*360.);
    wind.y += .00032*dot(detail,vec2(.72,.46))*smoothstep(1.,2.,zoom);
  }
  vec2 slope = wind + .032*pulse/(1.+1.6*length(pulse));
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
  vec3 radiance = textureLod(plate,lookup,0.).rgb;
  vec3 water = mix(base,radiance,.93*valid);
  // Reflect the very same environment used above the terrace. A small,
  // irregular spread of surface normals breaks the image along grazing rays.
  vec2 mirrored = vec2(lookup.x,(tall ? .703 : 1.17)-lookup.y);
  vec2 facets = uv * vec2(9.,69.);
  float capillary = airNoise(facets+vec2(-clock*.19,clock*.37))-.5;
  float broken = capillary+.37*(airNoise(facets*vec2(.49,2.03)-clock*.29)-.5);
  mirrored += vec2((.011*broken+wind.x*1.45)/aspect, .009*broken+wind.y*1.71);
  float lod = 1.64+.76*abs(broken);
  vec3 environment = textureLod(plate,mirrored,lod).rgb;
  environment = garden(mirrored,environment,lod+.78);
  if (built) {
    float depth=tall ? 450./1266. : 408./700.;
    vec4 column=textureLod(stone,mirrored/vec2(1.,depth),lod);
    float visibility=smoothstep(tall?.23:.45,tall?.54:.67,p.x);
    environment+=visibility*(column.rgb-column.a*environment);
  }
  vec3 cloth = vexillum(environment,mirrored,aspect,standard,clock,pixel*2.);
  float energy = smoothstep(.04,.14,mirrored.y)*(1.-smoothstep(.23,.46,p.y-camera.w));
  vec3 tint=vec3(.80,.82,.74);
  water += energy*(.085+.24*fresnel)*(environment*tint-base);
  water += energy*(.16+.15*fresnel)*(cloth-environment);
  float path = exp(-abs(mirrored.x-sun)*aspect*19.);
  // Low sun glints only on facets that face the disc.
  float stripe = exp(-abs(mirrored.x-sun)*aspect*74.);
  float fleck = smoothstep(.16,.45,broken+wind.y*52.);
  water+=vec3(.25,.154,.061)*stripe*fleck*energy;
  float ridge = dot(pulse*.67 + wind*14.,normalize(vec2(.43,1.)));
  // Tight moving highlights appear only on facets turned toward the
  // open sky. The opposite slope sees the dark cypresses.
  float crest = smoothstep(.006,.099,ridge);
  float trough = smoothstep(.006,.095,-ridge);
  vec3 sky = vec3(.98,.78,.49)*(.55+.45*path);
  water *= 1.-.33*trough;
  water = mix(water,sky,(.24+.21*path)*crest*crest);
  water += vec3(.075,.058,.028)*smoothstep(.017,.13,abs(pulse.x));
  return water;
}

void main() {
  vec2 p = screen*crop.xy+crop.zw;
  float pixel=fwidth(p.y);
  vec2 sun = tall ? vec2(.764,.216) : vec2(.836,.21);
  vec3 base = texture(plate,materialUV).rgb*(1.+dapple);
  if (zoom>1.01) {
    // Gently recover local contrast lost to bilinear magnification.
    vec3 soft = textureLod(plate,materialUV,1.).rgb;
    base += clamp((base-soft)*min(.52,(zoom-1.)*.4),vec3(-.052),vec3(.052));
  }
  float level=max(0.,log2(pixel*(tall?5064.:1400.)));
  base = garden(materialUV,base,level);
  base = colonnade(materialUV,sun,base);
  vec3 standard = tall ? vec3(.617,.216,.035) : vec3(.710,.194,.087);

  vec3 color = vexillum(base,p,camera.x,standard,clock,pixel);
  if(p.y>camera.w-.022) {
    float mask = poolMask(p);
    vec3 plant = floatingBed(p);
    vec3 water = pool(p,base,sun.x,standard,pixel);
    if (plant.z>0.) water = mix(water,textureLod(plate,p+plant.xy,0.).rgb,plant.z);
    color = mix(base,water,mask);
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
    for(int i=0;i<6;i++) {
      vec2 sampleUV=mix(p,sun,.19+.136*float(i));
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
    float haze=scatter(p,sun,camera.x,camera.w,clock,visible/6.);
    haze *= .77+.46*lightThrough;
    float glow=(.048+.016*visible/6.)*exp(-length(delta)*15.);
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

export async function mount(canvas, near = false, hybrid = false) {
  const photo = canvas.parentElement.querySelector('img')
  const wool = new Image()
  const atlas = new Image()
  if (!near) atlas.src = hybrid ? '/columba.webp' : '/doves.webp'
  if (!near) wool.src = '/standard.webp'
  await Promise.all([photo.decode(), near ? null : Promise.all([wool.decode(), atlas.decode()])])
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
  const dove = near ? null : rockDove(canvas.parentElement, atlas, hybrid)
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
  const cloth = near ? null : hangingCloth()
  const drape = location('drape[0]')
  if (cloth) {
    bind(1, 'wool', gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wool)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
  }
  if (hybrid && !near) {
    bind(3, 'landscape', gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    bind(2, 'stone', gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  }
  const impacts = location('impacts[0]')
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
    gl.uniform4fv(impacts, waves.impacts)
    if (cloth) gl.uniform4fv(drape, cloth.shape)
    gl.clear(gl.COLOR_BUFFER_BIT)
    if (near) gl.drawArrays(gl.TRIANGLES, 0, 3)
    else trees.draw()
    dove?.draw(elapsed)
  }

  let requested = '',
    loaded = '',
    frameRequest = 0
  const view = window.visualViewport
  let budget = near ? 1250000 : 2100000
  let samples = 0,
    cost = 0

  // Download the close-up render only when it has visible detail to add.
  // Keep the previous texture until its replacement has decoded.
  async function setStone(tall, zoom) {
    if (!hybrid || near) return
    const path = tall ? '/portico-tall' : '/portico'
    const close = zoom > 1.22 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096
    const url = path + (close ? '-hd' : '') + '.webp'
    if (requested === url) return
    requested = url
    if (loaded === url) {
      gl.uniform1i(location('built'), 1)
      return
    }
    if (!loaded.startsWith(path + '.') && !loaded.startsWith(path + '-hd.'))
      gl.uniform1i(location('built'), 0)
    const image = new Image()
    image.src = url
    try {
      await image.decode()
    } catch {
      if (requested === url && close) return setStone(tall, 1)
      return
    }
    if (requested !== url) return
    gl.activeTexture(gl.TEXTURE2)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.activeTexture(gl.TEXTURE1)
    loaded = url
    gl.uniform1i(location('built'), 1)
    render()
  }

  let grovePath
  async function plant(tall) {
    if (!hybrid || near) return
    const path = tall ? '/grove-tall.webp' : '/grove.webp'
    if (grovePath === path) return
    grovePath = path
    gl.uniform1i(location('planted'), 0)
    const layer = new Image()
    layer.src = path
    try {
      await layer.decode()
    } catch {
      return
    }
    if (grovePath !== path) return
    gl.activeTexture(gl.TEXTURE3)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.activeTexture(gl.TEXTURE1)
    gl.uniform1i(location('planted'), 1)
    render()
  }
  function resize() {
    frameRequest = 0
    const host = canvas.parentElement
    const width = host.clientWidth
    const height = host.clientHeight
    if (!width || !height || !photo.naturalWidth) return
    const zoom = Math.max(1, view?.scale || 1)
    const { pixelsX, pixelsY } = frameSize(width, height, devicePixelRatio, zoom, budget)
    if (canvas.width !== pixelsX) canvas.width = pixelsX
    if (canvas.height !== pixelsY) canvas.height = pixelsY
    gl.viewport(0, 0, pixelsX, pixelsY)
    gl.uniform1f(location('zoom'), zoom)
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
    setStone(tall, zoom)
    plant(tall)
    render()
  }

  function tick(now) {
    request = requestAnimationFrame(tick)
    if (now - previous < (near ? 48 : hybrid && !(view?.scale > 1.01) ? 15 : 31)) return
    if (hybrid && previous && now - previous < 250 && !(view?.scale > 1.01)) {
      cost += now - previous
      if (++samples === 90) {
        const prior = budget
        if (cost / samples > 29) budget = Math.max(950000, budget * 0.77)
        else if (cost / samples < 18) budget = Math.min(2100000, budget * 1.06)
        if (prior !== budget) queueFit()
        samples = cost = 0
      }
    }
    const dt = Math.min(0.075, (now - previous) / 1000)
    elapsed += dt
    previous = now
    waves.advance(dt)
    cloth?.advance(dt)
    render()
  }
  function schedule() {
    cancelAnimationFrame(request)
    waves.pause()
    if (playing && visible && !document.hidden) {
      previous = performance.now()
      waves.start()
      request = requestAnimationFrame(tick)
    }
  }
  function queueFit() {
    if (!frameRequest) frameRequest = requestAnimationFrame(resize)
  }
  new ResizeObserver(queueFit).observe(canvas.parentElement)
  // Avoid reallocating the drawing buffer on every step of a pinch.
  // Panning never changes the camera or the canvas bounds.
  let zoomTimer
  view?.addEventListener('resize', () => {
    clearTimeout(zoomTimer)
    zoomTimer = setTimeout(queueFit, 160)
  })
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio > 0
      schedule()
    },
    { threshold: 0.001 },
  ).observe(near ? canvas.closest('#recent') : canvas.parentElement)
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
