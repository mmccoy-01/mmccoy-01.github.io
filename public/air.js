// Shared by the perspective water renderer and the 3D scene's lighting pass.
// Coordinates here use image height as one unit, with positive Y facing down.
export const airGLSL = `
float airNoise(vec2 p) {
  vec2 a = floor(p);
  vec2 f = fract(p);
  f *= f*(3.-2.*f);
  return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
             mix(hash(a+vec2(0,1)),hash(a+vec2(1)),f.x),f.y);
}

// Each depth band has its own wind, focus and grain size. A particle's
// trajectory stays inside its cell, so it never pops at a cell boundary.
float suspendedDust(vec2 point, float time, float frequency, float blur) {
  vec2 field = point*frequency + vec2(time*.078,-time*.105);
  float seed = hash(floor(field));
  vec2 movement = sin(vec2(.56,.39)*time+seed*vec2(189.,97.));
  vec2 delta = fract(field)-.5-.18*movement-.21*vec2(sin(seed*77.),cos(seed*23.));
  float radius = blur*(.68+.56*seed);
  float d2 = dot(delta,delta)/(radius*radius);
  float focus = .66+.34*sin(.41*time+seed*55.);
  return exp(-d2)*focus;
}

// The same long gust and shorter swell drive the branches and the moving
// penumbra. Sample two depths of foliage across a finite solar disc.
float canopyLight(vec2 ray, float time) {
  vec2 direction = ray / max(.045,length(ray));
  float breeze = .69*sin(.49*time-4.1)+.31*sin(.83*time-2.75);
  vec2 leaf = direction*5.5+vec2(.18,.08)*breeze;
  float nearLeaves = airNoise(leaf+vec2(12.2,.39));
  float farLeaves = airNoise(leaf*1.65+vec2(.16*sin(time*.37),3.1));
  float openSky = .59*nearLeaves+.41*farLeaves;
  return smoothstep(.16,.86,openSky);
}

float scatter(vec2 p, vec2 sun, float width, float rim, float time, float visibility) {
  vec2 delta = (p-sun)*vec2(width,1.);
  float distanceToSun = length(delta);
  float band = 1.-smoothstep(.012,.085,p.y-rim);
  if (band<=0.) return 0.;
  float gap = canopyLight(delta,time);
  time *= .58;
  // Sample the drifting vapour at two depths and shear its base along the pool.
  vec2 windward = delta*vec2(4.,8.)+vec2(-.12,.034)*time;
  float turbulence = airNoise(windward*1.97+vec2(0.,-.17*time));
  float cloud = airNoise(windward+vec2(.53*turbulence,.28*turbulence));
  vec2 waterline = vec2(6.*p.x*width-.19*time,34.*(p.y-rim)+turbulence);
  float vapour = .68*airNoise(waterline)+.32*airNoise(waterline*2.4+time*.11);
  float mist = exp(-pow(abs(p.y-rim+.022+.052*(cloud-.5))*19.,2.));
  float drift = mist*smoothstep(.24,.85,vapour)*(.11+.19*visibility);

  // Integrate drifting haze along the light path. Diffuse it toward
  // the edges and let the unscattered light through near the solar disc.
  float density = .45*cloud+.21*turbulence;
  density += .34*airNoise(windward*.58+vec2(.045*time,1.37));
  float beams = gap*smoothstep(-.04,.12,delta.y);
  float light = (.18+.82*visibility)*exp(-distanceToSun*1.89);
  float depth = smoothstep(.015,.16,distanceToSun);
  float shafts = depth*light*(.10+.36*beams)*density;
  // Dust picks up incident light only. No luminous halo in the shade.
  float dust = suspendedDust(delta,time,21.,.031)
             + .36*suspendedDust(delta+1.75,time*1.16,10.,.024);
  float particles = min(.13,dust*light*(.07+.16*beams));
  return band*clamp(drift+shafts+particles,0.,.96);
}
`
