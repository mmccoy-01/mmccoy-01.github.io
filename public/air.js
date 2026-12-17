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
  float radius = blur*(.5+seed);
  float d2 = dot(delta,delta)/(radius*radius);
  float focus = .45+.55*sin(1.4*time+seed*55.);
  return (.84*exp(-d2)+.16*exp(-.09*d2))*max(focus,0.);
}

float scatter(vec2 p, vec2 sun, float width, float rim, float time, float visibility) {
  time *= .58;
  vec2 delta = (p-sun)*vec2(width,1.);
  float distanceToSun = length(delta);
  float band = 1.-smoothstep(.012,.085,p.y-rim);
  if (band<=0.) return 0.;
  // Sample the drifting vapour at two depths and shear its base along the pool.
  vec2 windward = delta*vec2(4.,8.)+vec2(-.12,.034)*time;
  float turbulence = airNoise(windward*1.97+vec2(0.,-.17*time));
  float cloud = airNoise(windward+vec2(.53*turbulence,.28*turbulence));
  vec2 waterline = vec2(6.*p.x*width-.19*time,34.*(p.y-rim)+turbulence);
  float vapour = .68*airNoise(waterline)+.32*airNoise(waterline*2.4+time*.11);
  float mist = exp(-pow(abs(p.y-rim+.022+.052*(cloud-.5))*19.,2.));
  float drift = mist*smoothstep(.24,.85,vapour)*(.11+.19*visibility);

  // A narrow, broken fan of rays shining down through the colonnade.
  float angle = atan(delta.y,-delta.x+.0001);
  float apertures = airNoise(vec2(angle*19.,4.1))*.63+airNoise(vec2(angle*51.,1.9))*.37;
  float beams = smoothstep(.32,.74,apertures)*smoothstep(-.085,.09,delta.y);
  float falloff = exp(-distanceToSun*1.64);
  float density = .27+.74*cloud+.34*turbulence;
  float light = (.24+.76*visibility)*falloff;
  float shafts = (.055+.54*beams)*light*density;
  float dust = suspendedDust(delta,time,22.,.033)
             + .48*suspendedDust(delta+1.75,time*1.36,11.,.036)
             + .27*suspendedDust(delta+.4,time*.67,8.,.043);
  float particles = dust*(.25+2.*light+.65*beams);
  return band*clamp(drift+shafts+particles,0.,.96);
}
`
