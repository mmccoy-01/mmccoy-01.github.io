// A narrow hanging strip with one fixed end. Integrate its centre line
// under gravity and wind, then enforce the length of each section.
export function hangingCloth() {
  const rows = 12,
    length = 2 / rows
  const shape = new Float32Array((rows + 1) * 4)
  const last = new Float32Array(shape.length)
  for (let i = 0; i <= rows; i++) last[4 * i + 1] = shape[4 * i + 1] = length * i
  let elapsed = 0,
    remaining = 0
  const dt = 1 / 60
  function advance(delta) {
    remaining += delta
    while (remaining >= dt) {
      elapsed += dt
      remaining -= dt
      for (let i = 1; i <= rows; i++) {
        const j = 4 * i
        const t = elapsed - 0.064 * i
        const gust = 0.66 * Math.sin(0.49 * t - 1.25) + 0.34 * Math.sin(0.83 * t - 2.2)
        for (let a = 0; a < 3; a++) {
          const old = shape[j + a]
          const force =
            a === 0 ? 0.11 + 0.36 * gust : a === 1 ? 6.2 : 0.45 * Math.sin(0.67 * t) + 0.34 * gust
          shape[j + a] += (old - last[j + a]) * 0.969 + force * dt * dt
          last[j + a] = old
        }
        shape[j + 3] =
          (i / rows) * (0.14 * Math.sin(t * 0.48) + 0.09 * Math.sin(0.82 * t - 0.23 * i))
      }
      for (let pass = 0; pass < 8; pass++) {
        for (let j = 4; j < shape.length; j += 4) {
          const dx = shape[j] - shape[j - 4],
            dy = shape[j + 1] - shape[j - 3],
            dz = shape[j + 2] - shape[j - 2]
          const k = (1 - length / Math.sqrt(dx * dx + dy * dy + dz * dz)) * (j === 4 ? 1 : 0.5)
          for (let a = 0; a < 3; a++) {
            const correction = (shape[j + a] - shape[j + a - 4]) * k
            if (j !== 4) shape[j + a - 4] += correction
            shape[j + a] -= correction
          }
        }
      }
    }
  }
  advance(1.3)
  return { shape, advance }
}

export const bannerGLSL = `
uniform sampler2D wool;
uniform vec4 drape[13];
vec3 vexillum(vec3 background, vec2 p, float aspect, vec3 mountPoint, float time, float pixel) {
  vec2 q=(p-mountPoint.xy)*vec2(aspect,1.)/mountPoint.z;
  if(abs(q.x)>.94 || q.y< -2.15 || q.y>2.26) return background;
  // Two bronze eyes pick up the wooden rail between its fabric loops.
  // Suspend them vertically from the soffit, clear of both columns.
  float aa = pixel/mountPoint.z;
  vec3 base=background;
  if(q.y<.036 && abs(q.x)<.46) {
    float tie=q.x<0.?-.348:.347;
    float dx=q.x-tie;
    float lengthToBeam=(aspect<1.?1.11:1.31)+tie*.225;
    if(aspect<0.) {
      // The comparison scene has a round arch on a 3.6 unit bay.
      float offset=2.44-.83*tie-1.8;
      lengthToBeam=(.32+sqrt(max(0.,1.36*1.36-offset*offset)))/.83;
    }
    float wire=max(abs(dx)-.0065,max(-q.y-lengthToBeam,q.y+.013));
    float eye=abs(length(vec2(dx,q.y-.002))-.021)-.006;
    float anchor=length(vec2(dx,q.y+lengthToBeam))-.019;
    float edge=min(min(wire,eye),anchor);
    vec3 bronze=vec3(.235,.126,.051)+vec3(.29,.18,.06)*smoothstep(-.002,.009,dx);
    base=mix(background,bronze,1.-smoothstep(-aa,aa,edge));
    if(q.y<-.065) return base;
  }
  if(q.y<-.065) return background;
  float index=clamp(q.y*6.,0.,11.999);
  int i=int(index);
  vec4 centre=mix(drape[i],drape[i+1],fract(index));
  float u=(q.x-centre.x)/cos(centre.w);
  float z=centre.z+u*sin(centre.w);
  // A gust reaches the upper left first. The wave travels across and down
  // the weave, with a shorter ripple running along the loose lower edge.
  float hang=smoothstep(.065,1.98,q.y);
  float give=smoothstep(.065,.95,q.y)*(.54+.46*hang);
  float breeze=.73+.17*sin(.83*time-1.2*q.y)+.10*sin(1.37*time-.6*q.y);
  float phase=5.4*u+3.65*q.y-2.28*time+.42*sin(.91*time);
  float crest=sin(phase);
  float slope=cos(phase);
  float pleat=16.*u-2.4*q.y-2.95*time+1.25*crest;
  float curl=sin(pleat);
  float lift=give*breeze;
  float depth=lift*(.092*crest+.021*curl);
  // Project depth and foreshortening into the same material coordinates
  // as the embroidery. The fabric gathers where a ridge turns away.
  float v=q.y+(min(q.y,2.)-centre.y)-.14*(z+depth)
    +lift*(.031*slope+.012*curl)+hang*.022*(1.-slope);
  u+=lift*(.048*crest+.012*curl+.019*sin(4.3*q.y-2.05*time));
  vec2 uv=vec2(.5+u/1.13,(v+.055)/2.19);
  if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))) return base;
  float lod=max(0.,log2(aa*269.));
  vec4 sampleCloth=textureLod(wool,uv,lod);
  // Texture is premultiplied before mipmapping so fine frayed edges
  // take the colour of wool, even at phone size.
  // Tilt the surface toward the side light using the depth gradient.
  float tilt=lift*(.497*slope+(.336+.142*slope)*cos(pleat));
  float facing=.32*centre.w-.39*tilt-.13*tilt*tilt;
  float rim=smoothstep(.12,.55,u)*.16;
  vec3 lit=sampleCloth.rgb*(1.05+facing)+vec3(1.,.62,.27)*sampleCloth.a*(.098+rim+.10*(z+depth)-.054*tilt);
  return base*(1.-sampleCloth.a)+lit;
}`
