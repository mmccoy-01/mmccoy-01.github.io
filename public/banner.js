// Project the standard into each camera in units of one cloth width.
// The crossbar stays rigid. Two travelling folds draw in the free hem.
export const bannerGLSL = `
vec3 vexillum(vec3 sceneColor, vec2 p, float aspect, vec3 mountPoint, float time, float pixel) {
  vec2 q = (p-mountPoint.xy)*vec2(aspect,1.)/mountPoint.z;
  float aa = min(.055,.64*pixel/mountPoint.z);
  if(q.x < -1.04 || q.x > .85 || q.y < -.09 || q.y > 2.41) return sceneColor;
  float bar = max(abs(q.y)-.021,abs(q.x+.18)-.8);
  float bronze = min(bar,length(q-vec2(.63,0.))-.054);
  vec3 metal = vec3(.25,.12,.04)+vec3(.67,.48,.23)*exp(-75.*abs(q.y+.013));
  vec3 ground = mix(metal,sceneColor,smoothstep(-aa,aa,bronze));
  float loose = smoothstep(.0,2.35,q.y);
  float gust = sin(.49*time-1.25*q.y)+.44*sin(.83*time-2.2*q.y);
  float x = (q.x-loose*(.08+.086*gust))*(1.+loose*(.076+.038*gust));
  float wave = 11.*x+loose*gust+sin(2.7*x+.8*q.y-.35*time)*.72;
  float crease = 25.*x-.6*q.y+.43*sin(1.5*q.y-.61*time);
  float y = q.y+loose*(.038*sin(wave*.57)+.012*sin(crease)+.052*gust*x);
  float edge = .50-abs(x);
  float hem = 2.10-y;
  float border = min(edge,hem);
  float thread = .5+.5*cos(144.*x);
  float fringe = .073+.041*thread;
  float cut = min(min(edge,hem+fringe),q.y-.008);
  if(cut < -aa) return ground;
  float fold = .52+.22*sin(wave)+.105*sin(crease)+.055*cos(42.*x+.7*wave);
  float light = clamp(fold+.28*x-.19*exp(-10.*q.y),0.,1.);
  vec3 cloth = mix(vec3(.18,.047,.028),vec3(.75,.225,.078),light*light);
  cloth += vec3(.19,.074,.015)*smoothstep(.25,.5,x);
  float piping = min(abs(border-.040)-.011,abs(border-.088)-.005);
  piping = min(piping,abs(hem-.155)-.017);
  // Two rows of small gilt leaves curve around the central lozenge.
  vec2 r = vec2(abs(x),y-.92);
  float angle = atan(r.x+.0001,r.y);
  float leaf = fract(angle*3.35)-.5;
  float d = length(r)-.278;
  float laurel = min(abs(d)-.007,length(vec2(abs(d)-.034+.05*leaf,leaf*.066))-.022);
  float detail = min(max(laurel,angle-2.54),abs(r.x+abs(r.y)*.52-.083)-.012);
  float gilt = 1.-smoothstep(-aa,aa,min(min(piping,detail),hem));
  vec3 gold = vec3(.98,.71,.31)*(.34+.81*light);
  cloth = mix(cloth,gold,gilt*.88);
  cloth *= .96+.04*thread;
  return mix(ground,cloth,smoothstep(-aa,aa,cut));
}
`
