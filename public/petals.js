// A curled petal floats on the local tangent plane. Slow orbital motion
// comes from the swell. A passing wave tilts it and breaks its reflection.
export const petalsGLSL = `
vec3 afloat(vec3 water, vec2 p, vec2 centre, float size, float seed, float aa) {
  // Exclude most of the pool before evaluating either drift oscillator.
  vec2 home=(p-centre)*vec2(camera.x,1.)/size;
  if (abs(home.x)>3.26 || abs(home.y)>1.73) return water;
  float t = clock*.18 + seed;
  vec2 pos = centre + size*vec2((.82*sin(t)+.43*sin(.63*t+seed))/camera.x,.17*cos(.87*t));
  vec2 d = (p-pos)*vec2(camera.x,1.)/size;
  if (abs(d.x)>2. || abs(d.y)>1.55) return water;
  vec2 local = surfaceUV(pos,camera.x,camera.y,camera.z);
  vec3 motion = swell(local,clock);
  vec2 tilt = wake(local) + .06*motion.yz;
  d.y += .072*motion.x;
  float roll = .07*sin(2.7*t)+.48*tilt.x;
  float pitch = .11*sin(2.27*t)+.53*tilt.y;
  d -= vec2(.24*tilt.x,.052*sin(2.27*t)+.36*tilt.y);
  float yaw = .55*sin(seed)+.19*cos(t);
  vec2 u = vec2(cos(yaw),sin(yaw));
  float elevation = camera.w<0. ? .60 : .41;
  vec2 q = vec2(d.x,d.y/elevation);
  q = vec2(dot(q,u),dot(q,vec2(-u.y,u.x)));
  // The wet heel sits in the meniscus. The thinner, arched tip casts a
  // softer shadow that shifts away from the low sun as the petal pitches.
  vec2 contact=(q+vec2(.26,.025))*vec2(1.14,1.85);
  water *= 1.-.48*exp(-dot(contact,contact));
  float meniscus=length(contact)-1.02-.034*motion.x;
  water+=vec3(.13,.084,.034)*exp(-75.*meniscus*meniscus)*smoothstep(.12,.64,-q.y);
  float x = clamp(q.x,-1.,1.);
  float curve = .165+.17*x*x+.12*x+pitch*x;
  float breadth=.46*pow(max(0.,1.-x*x),.73)*(.91+.17*x);
  float y=(q.y*elevation+curve)/(.55+roll);
  float edge=max(abs(q.x)-1.,abs(y)-breadth);
  float feather=aa/size;
  float fold=y/max(.06,breadth);
  vec3 rose=mix(vec3(.94,.69,.41),vec3(.84,.36,.245),smoothstep(-.34,1.,x));
  float split=.052*sin(14.*q.y+3.*motion.x+clock*1.36)+.29*tilt.y;
  float reflected=abs(q.y*elevation-curve+split)-breadth*.41;
  float reflection=1.-smoothstep(-feather,feather,max(abs(q.x)-1.,reflected));
  water=mix(water,rose*.58,.36*reflection);
  vec3 n=normalize(vec3(-.34*x-.12-pitch,.62*fold+roll,1.));
  float scatter=dot(n,normalize(vec3(.43,-.72,.65)));
  float ribs=.046*cos(15.*fold+1.7*x)*(1.-smoothstep(.055,.14,feather));
  float spine=.09*exp(-21.*abs(fold));
  vec3 lit=rose*(.64+.36*scatter+ribs+spine);
  lit+=vec3(.27,.166,.081)*smoothstep(-.125,0.,edge)*smoothstep(-.2,.85,scatter);
  return mix(water,lit,1.-smoothstep(-feather,feather,edge));
}
`

export const shallowsVertex = `#version 300 es
out vec2 screen;
void main() {
  vec2 corner = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  screen = vec2(corner.x,1.-corner.y);
  gl_Position = vec4(corner*2.-1.,0.,1.);
}`

export const shallowsFragment = `
void main() {
  vec2 p = screen*crop.xy+crop.zw;
  float pixel = fwidth(p.y);
  vec2 uv = surfaceUV(p,camera.x,camera.y,camera.z);
  vec2 pulse = wake(uv);
  float t = clock*.32;
  float openWater = smoothstep(.07,.13,p.x)*(1.-smoothstep(.45,.54,p.y)*smoothstep(.84,.91,p.x));
  openWater *= 1.-smoothstep(.66,.78,p.y)*smoothstep(.55,.68,p.x);
  vec2 offset = pulse*vec2(.012,.022) + breezeSlope(uv,clock)*vec2(.56,1.43);
  // The larger fallen petals ride the low swell as rigid bodies, each at
  // its own phase. Their shaded contact rings move with them.
  vec2 a0 = (p-vec2(.732,.706))*vec2(camera.x,1.);
  vec2 a1 = (p-vec2(.834,.594))*vec2(camera.x,1.);
  float first = 1.-smoothstep(.064,.085,length(a0*vec2(.89,1.18)));
  float second = 1.-smoothstep(.047,.068,length(a1*vec2(.90,1.19)));
  offset *= openWater*(1.-max(first,second));
  offset += first*vec2(.0038*sin(.46*t),.0017*sin(1.6*t));
  offset += second*vec2(.004*cos(.71*t),.0012*sin(1.7*t+.62));
  vec3 color = texture(plate,p+offset).rgb;
  float ridge=dot(pulse,vec2(.46,.89));
  color *= 1.-.33*smoothstep(.006,.095,-ridge)*openWater;
  color += vec3(.13,.096,.056)*openWater*smoothstep(.02,.14,ridge);
  color = afloat(color,p,vec2(.805,.38),.015,4.7,pixel);
  color = afloat(color,p,vec2(.146,.57),.013,1.2,pixel);
  result = vec4(color,1.);
}`
