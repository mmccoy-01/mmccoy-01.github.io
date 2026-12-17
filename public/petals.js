// A curled petal floats on the local tangent plane. Slow orbital motion
// comes from the swell. A passing wave tilts it and breaks its reflection.
export const petalsGLSL = `
vec3 afloat(vec3 water, vec2 p, vec2 centre, float size, float seed, float aa) {
  float t = clock*.18 + seed;
  vec2 pos = centre + size*vec2((.82*sin(t)+.43*sin(.63*t+seed))/camera.x,.17*cos(.87*t));
  vec2 d = (p-pos)*vec2(camera.x,1.)/size;
  if (abs(d.x)>2. || abs(d.y)>1.55) return water;
  vec2 local = surfaceUV(pos,camera.x,camera.y,camera.z);
  vec2 tilt = wake(waveField,local);
  float roll = .07*sin(2.7*t)+.48*tilt.x;
  float pitch = .11*sin(2.27*t)+.53*tilt.y;
  d -= vec2(.24*tilt.x,.052*sin(2.27*t)+.36*tilt.y);
  float yaw = .55*sin(seed)+.19*cos(t);
  vec2 u = vec2(cos(yaw),sin(yaw));
  float elevation = camera.w<0. ? .60 : .41;
  vec2 q = vec2(d.x,d.y/elevation);
  q = vec2(dot(q,u),dot(q,vec2(-u.y,u.x)));
  float rim = length(q*vec2(.81,1.4));
  float ripple = exp(-58.*pow(abs(rim-1.14-.09*sin(t*1.78)),2.));
  water += vec3(.10,.059,.025)*ripple*smoothstep(.2,1.,q.x);
  water *= 1.-.45*exp(-dot(q,q)*1.55);
  float x = clamp(q.x,-1.,1.);
  float curve = .14+.23*x*x+.13*x+pitch*x;
  float breadth = .47*max(0.,1.-x*x)*(.92-.38*x);
  float y = (q.y*elevation+curve)/(.55+roll);
  float edge = max(abs(q.x)-1.,abs(y)-breadth);
  float feather = aa/size;
  float reflected = abs(q.y*elevation-curve)-breadth*.44;
  vec3 rose = mix(vec3(.63,.26,.18),vec3(1.,.78,.49),.5-.48*x);
  water = mix(water,rose*.59,.55*(1.-smoothstep(-feather,feather,max(abs(q.x)-1.,reflected))));
  float vein = .9+.06*sin(24.*y+4.*x)+.14*exp(-15.*abs(y));
  vec3 lit = rose*(vein-.38*y+.27*roll);
  lit += vec3(.24,.18,.09)*smoothstep(-.11,0.,edge);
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
  vec2 pulse = wake(waveField,uv);
  // The low swell reflects the bright gaps between cypresses.
  float t = clock*.32;
  vec2 a = uv*vec2(165.,235.);
  float swell = .57*sin(a.y+t+.58*sin(a.x*.8+t*.37))+.33*cos(1.81*a.y-.38*a.x-1.25*t);
  vec2 slope = vec2(.52*cos(.71*a.x+.57*t+a.y),swell);
  float openWater = smoothstep(.07,.13,p.x)*(1.-smoothstep(.45,.54,p.y)*smoothstep(.84,.91,p.x));
  openWater *= 1.-smoothstep(.66,.78,p.y)*smoothstep(.55,.68,p.x);
  vec2 offset = slope*vec2(.00053,.00118)+pulse*.010;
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
  color *= 1.+openWater*(swell*.052+.14*pulse.y);
  color = afloat(color,p,vec2(.805,.38),.015,4.7,pixel);
  color = afloat(color,p,vec2(.146,.57),.013,1.2,pixel);
  result = vec4(color,1.);
}`
