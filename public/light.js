import { courtyardImages } from './courtyard-assets.js'
import { reflectionGLSL } from './reflection.js'
import { frameBudget, frameSize } from './viewport.js'
import { rockDove } from './dove.js'
import { petalsGLSL, shallowsVertex, shallowsFragment } from './petals.js'
import { canopy, foliageVertex } from './foliage.js'
import { bannerGLSL, hangingCloth } from './banner.js'
import { airGLSL } from './air.js'
import { poolOptics, reservoir, waveGLSL } from './water.js'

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
const fragment = (hybrid) =>
  common +
  (hybrid ? '#define HYBRID\n' : '') +
  `
in vec2 materialUV;
in float dapple;
in vec2 aperture;

uniform sampler2D landscape;
uniform bool planted;
// The upper layer contains translucent olive shoots, the lower one the valley.
// Atmospheric perspective increases from the nearest grove to the bridge.
vec3 garden(vec2 uv, vec3 sceneColor, float lod) {
  float bottom = tall ? 450./1266. : 408./700.;
  if (!planted || uv.y>bottom || uv.y<0. || uv.x<0. || uv.x>1.) return sceneColor;
  vec4 layer = textureLod(landscape,vec2(uv.x,uv.y/bottom),lod);
  vec2 px=uv*(tall ? vec2(600.,1266.) : vec2(1400.,700.));
  float height=tall ? (px.y-346.)/.61 : px.y-246.;
  // The urns and climbing stems share unused margins of the grove
  // texture. They sit on the terrace, outside the distant valley haze.
  bool canopy=tall ? px.y<293. : px.y<(px.x<760.?225.:180.);
  if(canopy) {
    float lit=smoothstep(.13,.67,sceneColor.r);
    vec3 leaf=layer.rgb*vec3(1.14,1.025,.87);
    return sceneColor+(.64+.24*lit)*(leaf-sceneColor*layer.a);
  }
  bool terrace=tall ? (px.x<178. || px.x>534.) && px.y>300.
                    : (px.x<625. || px.x>1300.) && px.y>204.;
  if(terrace) {
    float lit=smoothstep(.14,.73,sceneColor.r);
    vec3 gardenLight=mix(vec3(.63,.68,.63),vec3(1.29,1.04,.73),lit);
    vec3 plant=layer.rgb*gardenLight+vec3(.054,.029,.009)*layer.a;
    return sceneColor+.85*(plant-layer.a*sceneColor);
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
  float veil = mix(.29,.066,grove)*(1.-pine*.61);
  vec3 glow = vec3(.99,.712,.455);
  vec3 colour = mix(layer.rgb*vec3(1.1,1.045,.967),glow*layer.a,veil);
  float masonry=1.-smoothstep(10.,30.,abs(height-5.));
  float ridge=1.-smoothstep(-22.,-2.,height);
  float density=mix(.76+.18*pine+.25*masonry,.61+.3*pine,ridge);
  return sceneColor+coverage*min(.97,density)*(colour-sceneColor*layer.a);
}
uniform sampler2D carving;
uniform bool sculpted;
uniform sampler2D plumage;
uniform vec4 bird[2];
uniform sampler2D capillaries;
uniform sampler2D beds;
uniform bool blooming;
uniform sampler2D stone;
uniform bool built;
uniform float zoom;
vec3 colonnade(vec2 p, vec2 sun, vec3 environment) {
  float bottom = tall ? 470./1266. : 442./700.;
  if (!built || p.y>bottom) return environment;
  vec4 marble = texture(stone,vec2(p.x,p.y/bottom));
  // Preserve the foreground canopy and urns. The sun is behind the order,
  // with a warm veil of scattered light in front of its illuminated edge.
  float west = tall ? smoothstep(.18,.55,p.x) : smoothstep(.39,.66,p.x);
  float light = exp(-length((p-sun)*vec2(camera.x,1.))*(tall?17.:8.));
  float leaves = tall ? smoothstep(.106,.174,p.y+.031*(p.x-.5)) : 1.;
  float east = 1.-smoothstep(.93,1.,p.x);
  float weight = west*east*leaves;
  float lip=tall ? .336-.006*(p.x-.5) : .548-.019*(p.x-.5);
  float stair=smoothstep(-.003,.001,p.y-lip);
  // Keep the pedestal and the plants in front of the leftmost step.
  float occluder=tall ? .379 : .616;
  float pedestal=(1.-smoothstep(.019,.029,abs(p.x-occluder)))*
                 (1.-smoothstep(.005,.012,p.y-lip));
  float westEdge=tall ? smoothstep(.22,.4,p.x) : smoothstep(.41,.54,p.x);
  float waterline=tall ? .365+.004*p.x : .611+.018*p.x;
  weight=mix(weight,westEdge*(1.-pedestal),stair);
  weight*=1.-smoothstep(waterline-.005,waterline+.001,p.y);
  float terrace = tall ? .343-.013*p.x : .564-.029*p.x;
  float height = (terrace-p.y)*(tall?2.:1.);
  if(height<.044 && height>-.016){
    vec2 shadeOffset = vec2(.006,-.005)/vec2(camera.x,bottom);
    float shade = textureLod(stone,vec2(p.x,p.y/bottom)+shadeOffset,2.2).a;
    float contact = smoothstep(-.016,-.003,height)*(1.-smoothstep(.002,.022,height));
    environment *= 1.-.54*shade*weight*contact;
    marble.rgb *= mix(.68+.32*smoothstep(-.003,.024,height),1.,stair);
  }
  vec3 bounce = vec3(1.,.52,.13)*light*.52;
  vec3 surface = marble.rgb*vec3(1.04,.99,.94)+marble.a*bounce;
  if (height<.068) {
    // Light from the rippled surface travels up the risers and flutes.
    // Its focus softens quickly with height above the water.
    vec2 point=vec2((p.x-.5)*camera.x, camera.z)/max(.08,camera.w-camera.y);
    vec3 waves=swell(point,clock);
    float focus=1.-smoothstep(.0,.083,height);
    float path=exp(-abs(p.x-sun.x)*camera.x*15.);
    float arc=sin(point.x*15.+3.*waves.y+height*112.+clock*.32);
    surface+=marble.a*focus*(.36+.64*path)*vec3(.107,.068,.028)*
             (.54+.26*waves.x+.2*arc);
#ifdef HYBRID
    // Project the same concentrated light onto the lowest wet course.
    vec2 causticUV=vec2(point.x*.26+waves.y*.012,height*3.5+waves.x*.015);
    vec2 flux=textureLod(capillaries,causticUV-clock*vec2(.009,.012),1.15).ba;
    float caustic=max(0.,dot(flux,vec2(1.6,2.4))-.69);
    surface+=marble.a*focus*caustic*(.38+.62*path)*vec3(.101,.077,.034);
#endif
    // Preserve reflected gold on the narrow, polished tread edges.
    float gold=smoothstep(.51,.93,environment.r)*stair;
    // Damp stone absorbs light at the waterline. Let the original moss
    // and ambient occlusion modulate the joints without hiding the relief.
    float wet=smoothstep(lip,waterline,p.y);
    float shade=mix(.64,1.1,smoothstep(.09,.55,environment.g));
    surface*=mix(1.,shade*(1.-.26*wet),stair);
    surface=mix(surface,environment*marble.a,.94*gold);
    weight*=1.-stair*(.18+.19*wet);
  }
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
  vec4(.958,.49,.217,.026),vec4(.974,.390,.098,.008));
const vec4 wideBeds[10] = vec4[10](
  vec4(.748,.713,.034,.044),vec4(.35,.691,.062,.012),
  vec4(.67,.692,.062,.011),vec4(.638,.746,.085,.029),
  vec4(.867,.745,.084,.029),vec4(.988,.669,.08,.026),
  vec4(.401,.91,.132,.058),vec4(.631,1.015,.219,.094),
  vec4(.988,.965,.187,.121),vec4(.936,.650,.082,.016));
vec3 floatingBed(vec2 p) {
  if (tall && (p.y>.525 || p.y<.38)) return vec3(0.);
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

#ifdef HYBRID
${reflectionGLSL}
#endif

// Cinematic view and fallback while the registered layers decode.
vec3 plateWater(vec2 p, vec3 base, float sun, vec3 standard, float pixel) {
  float aspect = camera.x;
  float horizon = camera.y;
  float focal = camera.z;
  vec2 uv = surfaceUV(p,aspect,horizon,focal);
  vec2 pulse = wake(uv);
  vec2 wind = breezeSlope(uv,clock);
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
  // Below the reflected sky only the photograph, projected wake and
  // capillary slopes contribute. Skip the entire second environment lookup.
  if (tall && p.y>.718) {
    float ridge=dot(pulse*.67+wind*14.,normalize(vec2(.43,1.)));
    float crest=smoothstep(.006,.099,ridge);
    water*=1.-.33*smoothstep(.006,.095,-ridge);
    water=mix(water,vec3(.98,.78,.49)*.55,.24*crest*crest);
    return water+vec3(.075,.058,.028)*smoothstep(.017,.13,abs(pulse.x));
  }
  // Reflect the very same environment used above the terrace. A small,
  // irregular spread of surface normals breaks the image along grazing rays.
  vec2 mirrored = vec2(lookup.x,(tall ? .703 : 1.17)-lookup.y);
  vec2 facets = uv * vec2(9.,69.);
  float capillary = airNoise(facets+vec2(-clock*.19,clock*.37))-.5;
  float broken = capillary+.37*(airNoise(facets*vec2(.49,2.03)-clock*.29)-.5);
  mirrored += vec2((.011*broken+wind.x*1.45)/aspect, .009*broken+wind.y*1.71);
  float lod = 1.48+.91*abs(broken);
  vec3 environment = textureLod(plate,mirrored,lod).rgb;
  environment = garden(mirrored,environment,lod+.78);
  vec3 cloth = vexillum(environment,mirrored,aspect,standard,clock,pixel*2.);
  float energy = smoothstep(.04,.14,mirrored.y)*(1.-smoothstep(.23,.46,p.y-camera.w));
  vec3 tint=vec3(.80,.82,.74);
  water += energy*(.085+.24*fresnel)*(environment*tint-base);
  water += energy*(.16+.15*fresnel)*(cloth-environment);
  float fade = tall ? 1.-smoothstep(.61,.715,p.y) : 1.;
  float path = fade*exp(-abs(mirrored.x-sun)*aspect*19.);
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
  vec3 standard = tall ? vec3(.628,.216,.035) : vec3(.724,.194,.087);
  vec3 base = vec3(0.), color = vec3(0.);
  float mask=p.y>camera.w-.022 ? poolMask(p) : 0.;
#ifdef HYBRID
  // Outside the thin contact band the optical surface covers the
  // background entirely. Avoid shading the portico and bust twice.
  if(mask<1.) {
#endif
    base = texture(plate,materialUV).rgb*(1.+dapple);
    if (zoom>1.01) {
      // Gently recover local contrast lost to bilinear magnification.
      vec3 soft = textureLod(plate,materialUV,1.).rgb;
      base += clamp((base-soft)*min(.52,(zoom-1.)*.4),vec3(-.052),vec3(.052));
    }
    float level=max(0.,log2(pixel*(tall?5064.:1400.)));
    base = garden(materialUV,base,level);
    vec2 bustUV=tall ? (p*vec2(864.,1821.)-vec2(290.,473.))/vec2(74.,153.)
                     : (p*vec2(1774.,887.)-vec2(1044.,314.))/vec2(85.,172.);
    bool onBust=sculpted && all(lessThan(abs(bustUV-.5),vec2(.54,.55)));
    if(onBust) {
      // Remove the old pedestal and curls before the new cutout is placed.
      // Extend the olive shadows from beside the old contour at this exact
      // elevation. Avoid bringing the high sunbeam down onto the pedestal.
      vec2 d=bustUV;
      float plume=length((d-vec2(.543,.166))/vec2(.274,.191));
      float robe=length((d-vec2(.50,.434))/vec2(.527,.192));
      float plinth=max(abs(d.x-.55)/.374,abs(d.y-.793)/.208);
      float matte=1.-smoothstep(.945,1.061,min(plume,min(robe,plinth)));
      vec2 opening=vec2(.426+(d.x-.52)*.006,p.y);
      if(!tall) {
        // Keep the west edge clear of the original column. Above the hair
        // extend the dark cypress instead of pulling in the adjacent sunbeam.
        opening.x=d.x<.52 ? .596+.004*d.x : .637+.006*d.x;
        if(d.x<.52 && d.y>.36) opening.y=clamp(p.y+.024,.442,.49);
      }
      vec3 distant=textureLod(plate,opening,1.5).rgb;
      if(!tall && d.y<.27) {
        vec3 crown=textureLod(plate,vec2(p.x,.341-.024*d.y),1.5).rgb;
        distant=mix(crown,distant,smoothstep(.08,.27,d.y));
      }
      base=mix(base,distant*.92,matte);
    }
    // Hang the rail inside the opening and composite the stone in front.
    color = colonnade(p,sun,vexillum(base,p,camera.x,standard,clock,pixel));
    // The original, larger marble cutout is also used by the live view.
    // Place it in front of the left column, with its foot on the second tread.
    if (onBust) {
      float foot=length((bustUV-vec2(.45,.99))*vec2(2.,32.));
      color*=.46+.54*smoothstep(.31,1.13,foot);
      float lod=max(0.,log2(pixel*(tall?6622.:2775.)));
      vec4 stoneFace=textureLod(carving,bustUV,lod);
      vec4 edge=textureLod(carving,bustUV+vec2(.016,-.004),lod+.65);
      float rim=clamp(stoneFace.a-edge.a,0.,1.);
      float right=smoothstep(.42,.86,bustUV.x);
      float warmth=smoothstep(.28,.89,stoneFace.r);
      vec3 marble=stoneFace.rgb*mix(vec3(.62,.56,.49),vec3(1.17,.94,.69),warmth);
      marble+=vec3(.59,.293,.086)*rim+right*stoneFace.a*vec3(.109,.051,.014);
      marble*=1.-.23*smoothstep(.73,.992,bustUV.y);
      color+=marble-color*stoneFace.a;
    }
#ifdef HYBRID
  }
#endif
  if(p.y>camera.w-.022) {
    vec3 plant = floatingBed(p);
#ifdef HYBRID
    vec3 water=courtyardWater(p,sun,standard,pixel,plant);
    base=mix(base,water,mask);
#else
    vec3 water=plateWater(p,base,sun.x,standard,pixel);
    if(plant.z>0.) water=mix(water,textureLod(plate,p+plant.xy,0.).rgb,plant.z);
#endif
    color = mix(color,water,mask);
    if (tall) {
      color = afloat(color,p,vec2(.491,.45),.0115,1.2,pixel);
      color = afloat(color,p,vec2(.779,.463),.008,4.4,pixel);
    } else {
      color = afloat(color,p,vec2(.715,.808),.019,4.7,pixel);
      color = afloat(color,p,vec2(.833,.692),.012,1.3,pixel);
    }
  }
  if (p.y<camera.w+.085) {
    vec2 delta = (p-sun)*vec2(camera.x,1.);
    float visible = aperture.x;
    // Backlit leaves filter the photographed sunbeam, too. Vary the
    // transmitted light smoothly across its path, keeping the sun fixed.
    float dist = length(delta);
    float filterWeight = smoothstep(.07,.24,dist)*(1.-smoothstep(.55,.92,dist));
    filterWeight *= smoothstep(.0,.10,delta.y)*(1.-smoothstep(camera.w-.1,camera.w,p.y));
    float lightThrough = .55*canopyLight(delta,clock)+.45*aperture.y;
    color *= 1.+filterWeight*(lightThrough-.5)*.23;
    float haze=scatter(p,sun,camera.x,camera.w,clock,visible);
    haze *= .77+.46*lightThrough;
    float glow=(.048+.016*visible)*exp(-length(delta)*15.);
    color=mix(color,vec3(1.,.817,.52),haze*(1.-base.g*.7));
    color+=vec3(1.,.63,.31)*glow;
  }
  result=vec4(color,1.);
}`

function shader(gl, type, source) {
  const stage = gl.createShader(type)
  gl.shaderSource(stage, source)
  gl.compileShader(stage)
  return stage
}

// Querying shader status immediately can block scrolling for the entire
// compile. Submit both stages and the link first, then poll once per frame.
async function linkProgram(gl, vertex, fragment) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  const program = gl.createProgram()
  const stages = [
    shader(gl, gl.VERTEX_SHADER, vertex),
    shader(gl, gl.FRAGMENT_SHADER, fragment),
  ]
  for (const stage of stages) gl.attachShader(program, stage)
  gl.linkProgram(program)
  try {
    if (parallel) {
      while (gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) === false) {
        if (gl.isContextLost()) throw Error('Context lost during courtyard setup')
        await new Promise(requestAnimationFrame)
      }
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const logs = [gl.getProgramInfoLog(program), ...stages.map((s) => gl.getShaderInfoLog(s))]
      throw Error(logs.filter(Boolean).join('\n') || 'Courtyard shader link failed')
    }
    return program
  } catch (error) {
    gl.deleteProgram(program)
    throw error
  } finally {
    for (const stage of stages) gl.deleteShader(stage)
  }
}

async function decodePlate(photo) {
  try {
    await photo.decode()
  } catch (error) {
    // An orientation change can replace the picture source during decode.
    if (!photo.complete) await photo.decode()
    else if (!photo.naturalWidth) throw error
  }
}

export async function mount(canvas, near = false, hybrid = false, images, sourcePhoto) {
  const host = canvas.parentElement
  const poster = host.querySelector('img')
  const photo = sourcePhoto ?? poster
  const plateReady = decodePlate(photo).then(() => true, () => false)
  if (!near) {
    images ??= courtyardImages(hybrid)
    // Present the still and text before a cold GPU context can delay paint.
    if (poster !== photo) await decodePlate(poster)
    else if (!await plateReady) throw Error('Courtyard image unavailable')
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  }
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
    depth: false,
  })
  if (!gl) throw new Error('Pool lighting requires WebGL 2')
  const compact = !near && matchMedia('(max-width: 600px) and (pointer: coarse)').matches
  const poses = near ? null : images(hybrid ? (compact ? '/columba-small.webp' : '/columba.webp') : '/doves.webp', 'low')
  const insectAssets = near ? null : Promise.all([
    import('./pollinators.js'),
    images('/pollinators.webp'),
  ]).catch(() => null)
  const [program, decoded, wool] = await Promise.all([
    linkProgram(gl, near ? shallowsVertex : foliageVertex, near ? common + shallowsFragment : fragment(hybrid)),
    plateReady,
    near ? null : images('/standard.webp'),
  ])
  if (!decoded) throw Error('Courtyard image unavailable')
  if (!near && !wool) throw Error('Banner texture unavailable')
  gl.useProgram(program)
  let dove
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
    bind(8, 'capillaries', gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 128, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, poolOptics())
    gl.generateMipmap(gl.TEXTURE_2D)
    bind(9, 'arcade', gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    bind(6, 'carving', gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    bind(5, 'plumage', gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    for (const [index, name] of ['stone', 'landscape', 'beds'].entries()) {
      bind(index + 2, name, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    }
  }
  const bird = location('bird[0]')
  const impacts = location('impacts[0]')
  const time = location('clock')
  let crop, camera, source, insects
  let elapsed = 0, previous = 0, request = 0
  let visible = !near, playing = false, disposed = false, fitPending = false
  const view = window.visualViewport
  const adaptive = hybrid && !near ? frameBudget(matchMedia('(any-pointer: coarse)').matches) : null

  // A missing pose sheet should never disable the water. Install it on
  // the next visible frame with the correct camera and reflection.
  let birdSheet, sprite
  poses?.then((image) => {
    if (!disposed) birdSheet = image
  })
  function addDove(image) {
    dove = rockDove(host, image, hybrid)
    sprite = host.querySelector('.dove')
    dove.fit(camera[0] < 1, crop)
    if (!hybrid) return
    // Only the bird's reflection needs a WebGL texture.
    const sheet = document.createElement('canvas')
    sheet.width = sheet.height = 9 * 32
    sheet.getContext('2d').drawImage(image, 0, 0, sheet.width, sheet.height)
    gl.activeTexture(gl.TEXTURE5)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.activeTexture(gl.TEXTURE1)
  }

  const waves = reservoir(canvas, (x, y) => {
    if (!crop) return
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
    else {
      if (birdSheet) {
        addDove(birdSheet)
        birdSheet = null
      }
      dove?.draw(elapsed)
      if (dove?.reflection) gl.uniform4fv(bird, dove.reflection)
      trees.draw()
      insects?.(elapsed, camera, crop)
    }
  }

  let pokes = 0, scolding
  function poke(event) {
    if (!playing || event.target.closest('a,button')) return
    const bounds = host.getBoundingClientRect()
    if (!dove?.poke(event.clientX - bounds.left, event.clientY - bounds.top) || ++pokes < 3) return
    // Let it get away before the scolding.
    pokes = 0
    scolding = setTimeout(() => {
      if (!host.isConnected) return
      // Follow a real link so the sound carries over for anyone who has it on.
      const link = document.createElement('a')
      link.href = '/wildlife/'
      host.append(link)
      link.click()
      link.remove()
    }, 1300)
  }
  if (!near) host.addEventListener('click', poke)

  let requested = '', loaded = ''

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
      return true
    }
    if (!loaded.startsWith(path + '.') && !loaded.startsWith(path + '-hd.'))
      gl.uniform1i(location('built'), 0)
    // Reuse the preloaded base image. A close-up stays deferred until pinch zoom.
    const image = await images(url)
    if (!image) {
      if (!disposed && requested === url && close) return setStone(tall, 1)
      return false
    }
    if (disposed || requested !== url) return
    gl.activeTexture(gl.TEXTURE2)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.activeTexture(gl.TEXTURE1)
    loaded = url
    gl.uniform1i(location('built'), 1)
    return true
  }

  const layerPaths = new Map()
  async function plant(tall, unit, name, flag) {
    if (!hybrid || near) return
    const path = '/' + name + (tall ? '-tall' : '') + '.webp'
    if (layerPaths.get(unit) === path) return
    layerPaths.set(unit, path)
    gl.uniform1i(location(flag), 0)
    const layer = await images(path)
    if (!layer) return false
    if (disposed || layerPaths.get(unit) !== path) return
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.activeTexture(gl.TEXTURE1)
    gl.uniform1i(location(flag), 1)
    return true
  }

  let lastWidth, lastHeight, lastZoom
  function resize(loadLayers = true) {
    fitPending = false
    const width = host.clientWidth
    const height = host.clientHeight
    if (!width || !height || !photo.naturalWidth) return
    const zoom = Math.max(1, view?.scale || 1)
    const budget = near ? 1250000 : adaptive?.pixels ?? 2100000
    const { pixelsX, pixelsY } = frameSize(width, height, devicePixelRatio, zoom, budget)
    if (width === lastWidth && height === lastHeight && zoom === lastZoom &&
      canvas.width === pixelsX && canvas.height === pixelsY && source === photo.currentSrc) return
    lastWidth = width
    lastHeight = height
    lastZoom = zoom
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
    if (loadLayers && hybrid && !near) updateLayers(tall, zoom)
    return true
  }

  function updateLayers(tall, zoom, first = false) {
    return Promise.all([
      setStone(tall, zoom),
      plant(tall, 3, 'grove', 'planted'),
      plant(tall, 4, 'basin', 'blooming'),
      plant(tall, 9, 'mirror', 'mirrored'),
      first ? plant(false, 6, 'marble', 'sculpted') : true,
    ])
  }

  // Image decoders only update textures. This clock composites their
  // results together, at most once per frame and only on visible pages.
  function tick(now) {
    request = 0
    if (disposed || !visible || document.hidden || !canvas.isConnected) return
    if (playing) request = requestAnimationFrame(tick)
    const fitted = fitPending && resize()
    if (!crop) return
    const ms = now - previous
    const zoomed = view?.scale > 1.01
    if (!playing || ms < (near ? 48 : hybrid && !zoomed ? 15 : 31)) {
      if (fitted) render()
      return
    }
    if (!zoomed && adaptive?.sample(ms)) fitPending = true
    const dt = Math.min(0.075, ms / 1000)
    elapsed += dt
    previous = now
    waves.advance(dt)
    cloth?.advance(dt)
    render()
  }

  function schedule() {
    cancelAnimationFrame(request)
    request = 0
    waves.pause()
    if (disposed || !visible || document.hidden) return
    if (playing) {
      previous = performance.now()
      waves.start()
    }
    if (playing || fitPending) request = requestAnimationFrame(tick)
  }

  function queueFit() {
    fitPending = true
    if (!request) schedule()
  }

  // Avoid reallocating the drawing buffer on every step of a pinch.
  // Panning never changes the camera or the canvas bounds.
  let zoomTimer
  function zoomChanged() {
    clearTimeout(zoomTimer)
    zoomTimer = setTimeout(queueFit, 160)
  }
  const sizeWatch = new ResizeObserver(queueFit)
  const inView = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio > 0
      schedule()
    },
    { threshold: 0.001 },
  )
  if (hybrid && !near) {
    const initialTall = photo.naturalWidth < photo.naturalHeight
    const [layers] = await Promise.all([updateLayers(initialTall, 1, true), insectAssets])
    // The picture may select its other source during startup.
    const tall = photo.naturalWidth < photo.naturalHeight
    if (tall !== initialTall) {
      const reoriented = await updateLayers(tall, 1)
      if (!reoriented.every(Boolean) || !layers[4]) throw Error('A courtyard layer is unavailable')
    } else if (!layers.every(Boolean)) {
      throw Error('A courtyard layer is unavailable')
    }
  }
  const sprites = await insectAssets
  if (sprites?.[1]) {
    try {
      insects = sprites[0].pollinators(gl, program, shader, sprites[1])
    } catch (error) {
      console.warn('Garden insects unavailable', error)
    }
  }
  if (resize(false)) render()
  sizeWatch.observe(host)
  inView.observe(near ? canvas.closest('#recent') : host)
  view?.addEventListener('resize', zoomChanged)
  document.addEventListener('visibilitychange', schedule)
  photo.addEventListener('load', queueFit)
  return {
    resume() {
      playing = true
      schedule()
    },
    pause() {
      playing = false
      schedule()
    },
    dispose(lose = true) {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(request)
      clearTimeout(zoomTimer)
      inView.disconnect()
      sizeWatch.disconnect()
      view?.removeEventListener('resize', zoomChanged)
      document.removeEventListener('visibilitychange', schedule)
      photo.removeEventListener('load', queueFit)
      host.removeEventListener('click', poke)
      clearTimeout(scolding)
      waves.dispose()
      sprite?.remove()
      if (lose) gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
