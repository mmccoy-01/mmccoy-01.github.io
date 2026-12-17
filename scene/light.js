import { bannerGLSL } from '../public/banner.js'
import { airGLSL } from '../public/air.js'
import * as THREE from 'three'
import { waveGLSL } from '../public/water.js'

const noise = `
float hash(vec2 p) {
    vec3 h = fract(p.xyx * vec3(.11369,.13787,.10991));
    h += dot(h, h.yzx+19.19);
    return fract((h.x+h.y)*h.z);
}
float noise2(vec2 p) {
    vec2 cell = floor(p);
    vec2 u = smoothstep(0.,1.,fract(p));
    return mix(mix(hash(cell),hash(cell+vec2(1,0)),u.x),
               mix(hash(cell+vec2(0,1)),hash(cell+1.),u.x),u.y);
}
float clouds(vec2 p) {
    return noise2(p)*.53 + noise2(p*2.1)*.27 + noise2(p*4.7)*.14 + noise2(p*10.3)*.06;
}
`

// All materials output display colours to two reusable, unlit render targets.
function surface(body) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `
          varying vec3 world, N;
          varying vec2 st;
          void main() {
              st = uv;
              vec3 localNormal = normal;
              vec4 localPosition = vec4(position,1.);
              #ifdef USE_INSTANCING
                  localNormal = mat3(instanceMatrix)*normal;
                  localPosition = instanceMatrix*localPosition;
              #endif
              N = normalize(mat3(modelMatrix)*localNormal);
              world = (modelMatrix*localPosition).xyz;
              gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
          }`,
    fragmentShader: `
          varying vec3 world, N;
          varying vec2 st;
          const vec3 sun = vec3(.326,.154,-1.);
          ${noise}
          void main() {
              vec3 ray = normalize(world-cameraPosition);
              vec3 n = normalize(N);
              if (dot(n,ray)>0.) n = -n;
              vec3 c;
              ${body}
              gl_FragColor = vec4(c,1.);
          }`,
  })
}

export function landscape() {
  return surface(`
        vec2 angle = ray.xy/max(.01,-ray.z);
        float radius = length(angle-sun.xy);
        float thinCloud = clouds(angle*vec2(6.,26.));
        c = mix(vec3(1.,.80,.56), vec3(.32,.46,.56),
                smoothstep(0.,.5,angle.y+.16*(thinCloud-.45)));
        for(int i=0;i<4;i++) {
            float k=float(i);
            float ridge = clouds(vec2(angle.x*5.+k*28.,k));
            float edge = .186-.042*k+.177*(ridge-.5) + .01*noise2(angle*170.);
            if(angle.y<edge) {
                c = mix(vec3(.78,.65,.56),vec3(.23,.34,.41),.30*k);
                c *= .7+.4*ridge+.22*clouds(angle*56.);
            }
        }
        // Distant masonry arcade fades into the valley on either side.
        float top = .097+.018*(angle.x-.4);
        vec2 bay = vec2(mod(angle.x,.031)-.0155,angle.y-top+.021);
        float arch = length(vec2(bay.x,max(bay.y,0.)))-.012;
        float rock = smoothstep(-.0008,.0008,min(arch,top-angle.y));
        float haze = smoothstep(.036,.070,angle.y)*(1.-smoothstep(.12,.30,abs(angle.x-.4)));
        vec3 pier = vec3(.41,.325,.25)+.083*noise2(angle*260.);
        pier += .24*smoothstep(top-.004,top-.001,angle.y);
        c = mix(c,pier,rock*haze*.67);
        c += vec3(1.,.6,.25)*exp(-radius*5.)*.61;
        c += vec3(1.,.76,.43)*exp(-radius*30.)*.62;
        c += 1.-smoothstep(.018,.020,radius);
    `)
}

export function marble() {
  return surface(`
        vec2 plane = vec2(world.x+.75*world.z,world.y-.13*world.z);
        float grain = hash(floor(plane*170.));
        float pits = noise2(plane*64.);
        float stone = clouds(plane * vec2(2.,6.)+.45*clouds(plane*3.5));
        float sediment = noise2(vec2(plane.x,plane.y*24.)+stone*2.);
        float erosion = .63+.45*stone + .16*(grain-.4) - .29*smoothstep(.74,.95,pits);
        erosion -= .18*smoothstep(.66,.92,sediment);
        float light = max(0., dot(n,normalize(sun)));
        float height = smoothstep(.05,1.7,world.y);
        float cavity = .45 + .55*height;
        cavity *= 1.-.32*exp(-abs(world.y-3.34)*8.);
        vec3 ambient = mix(vec3(.13,.14,.13),vec3(.37,.32,.27),.55+.45*n.y);
        float grass = smoothstep(.62,.85,stone+.5*exp(-world.y*3.));
        c = (ambient*cavity+vec3(1.45,.96,.47)*light)*erosion;
        c *= mix(vec3(1.),vec3(.42,.55,.36),grass);
        c += vec3(.36,.19,.07)*exp(-4.*length(ray-normalize(sun)));
        c *= smoothstep(-.12,.22,world.y)*.46+.54;
    `)
}

export function leaf() {
  return surface(`
        float fibres = clouds(world.xy*26.);
        float rim = max(0.,dot(n,normalize(sun)));
        c = vec3(.039,.087,.058) * (.55+fibres) + vec3(.43,.34,.07)*pow(rim,3.)*fibres;
        c = mix(c,vec3(.22,.29,.27),smoothstep(9.,26.,-world.z)*.65);
        c += vec3(.8,.5,.23)*exp(-4.*length(ray-normalize(sun)));
    `)
}

export function petals() {
  return surface(`
        float v = st.y;
        float veins = sin(st.x*115.+4.*v)*.5+.5;
        float fibre = .028*veins+.065*noise2(vec2(st.x*56.,v*4.));
        float edge = pow(abs(2.*st.x-1.),4.);
        float blush = pow(v,3.)*.65+edge*.24+fibre;
        float luminous = .5+.5*dot(n,normalize(sun));
        float inner = smoothstep(.21,.65,v);
        c = mix(vec3(1.,.79,.5),vec3(1.,.95,.84),inner);
        c = mix(c,vec3(1.,.31,.38),blush);
        c *= (.34+.65*smoothstep(.0,.58,v))*(.53+.63*luminous);
        c += vec3(.14,.08,.075)*inner + vec3(.18,.16,.11)*edge;
        c += vec3(.23,.084,.03)*smoothstep(.02,.42,world.y);
    `)
}

export function pad() {
  return surface(`
        float rib = abs(sin(st.x*3.14159*19.));
        float grain = noise2(world.xz*152.);
        float shine = pow(max(0.,dot(reflect(ray,n),normalize(sun))),46.);
        c = vec3(.09,.20,.095)*(.56+.4*grain+.55*noise2(world.xz*7.)+.4*exp(-rib*5.));
        c += vec3(.97,.6,.2)*(shine*.44+.35*smoothstep(.976,1.,st.y));
    `)
}

// Animate fine waves independently of the two expensive views of the architecture.
// A surface normal bends the reflected view and catches sunlight in small glints.
export function pool(view, mirror) {
  return new THREE.ShaderMaterial({
    uniforms: {
      sceneTex: { value: view.texture },
      waveField: { value: null },
      reflection: { value: mirror.texture },
      clock: { value: 0 },
      sunUV: { value: new THREE.Vector2() },
      horizon: { value: 0 },
      aspect: { value: 1 },
      centre: { value: 0 },
      standard: { value: new THREE.Vector3() },
      mirrorLine: { value: 0 },
    },
    vertexShader: `
            varying vec2 tex;
            void main() {
                tex = uv;
                gl_Position = vec4(position.xy,0.,1.);
            }`,
    fragmentShader: `
            varying vec2 tex;
            uniform sampler2D sceneTex, reflection, waveField;
            ${waveGLSL}
            uniform float clock, horizon, aspect, centre;
            uniform vec2 sunUV;
            ${noise}
            ${airGLSL}
            ${bannerGLSL}
            uniform vec3 standard;
            uniform float mirrorLine;
            void main() {
                float pixel = fwidth(tex.y);
                vec4 above = texture2D(sceneTex,tex);
                vec2 toSun = (sunUV-tex)*vec2(aspect,1.);
                vec3 c = above.rgb;
                if(above.a<.999) {
                    float depth = max(.06,horizon-tex.y);
                    vec2 p = vec2((tex.x-centre)*aspect,1.) / depth;
                    float t = clock*.115;
                    float a = noise2(p*vec2(2.,4.)+vec2(t,-t));
                    float b = noise2(p*vec2(4.,9.)-vec2(t,t*.63));
                    float r = noise2(p*vec2(6.,14.)+vec2(.3*t,-1.3*t));
                    vec2 slope = vec2(a-b,.78*a+.6*b+.47*r-.925);
                    vec2 point = surfaceUV(vec2(tex.x,1.-tex.y),aspect,1.-horizon,.86);
                    vec2 ripple = wake(waveField,point);
                    slope = .38*slope + .64*ripple/(1.+2.*length(ripple));
                    vec2 uv = vec2(tex.x,1.-tex.y) + slope*vec2(.018/aspect,.066);
                    vec3 reflected = texture2D(reflection,uv).rgb;
                    vec2 inverted = vec2(uv.x,2.*mirrorLine-uv.y);
                    vec3 cloth = vexillum(reflected,inverted,-aspect,standard,clock,2.*pixel);
                    reflected = mix(reflected,cloth,.68);
                    vec3 water = reflected*vec3(.82,.82,.77) + vec3(.00,.042,.046);
                    water *= 1.-.63*depth;
                    water += vec3(.012,.029,.039)*r*depth;
                    float shimmer = exp(-abs(toSun.x+slope.x*.25)*21.);
                    water += vec3(1.,.79,.44) * shimmer * .37 * smoothstep(.12,.24,slope.y);
                    water += vec3(1.,.77,.38)*max(0.,ripple.y)*(.12+.2*shimmer);
                    c += water*(1.-above.a);
                }
                float shafts = 0.;
                vec2 sampleUV = tex+(sunUV-tex)*hash(gl_FragCoord.xy)*.06;
                for(int i=0;i<12;i++){
                    sampleUV += (sunUV-tex)*.072;
                    vec3 s = texture2D(sceneTex,sampleUV).rgb;
                    shafts += smoothstep(.67,1.,s.g);
                }
                vec2 point=vec2(tex.x,1.-tex.y);
                c = vexillum(c,point,-aspect,standard,clock,pixel);
                vec2 lightPos=vec2(sunUV.x,1.-sunUV.y);
                float haze=scatter(point,lightPos,aspect,1.-horizon+.066,clock,shafts/12.);
                c += vec3(1.,.57,.21)*shafts*.009*exp(-length(toSun)*2.);
                c = mix(c,vec3(1.,.79,.47),haze*(1.-.6*clamp(c.g,0.,1.)));
                c += vec3(.58,.33,.12)*exp(-length(toSun)*14.);
                c = (c-.19)*1.095+.17;
                c *= 1.04-.44*dot(tex-.5,tex-.5);
                c += (hash(gl_FragCoord.xy)-.5)*.023;
                gl_FragColor = vec4(c,1.);
            }`,
  })
}
