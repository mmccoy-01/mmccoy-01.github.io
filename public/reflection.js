// Linear-light radiance for the hybrid pool. The stone pass comes from
// the reflected Cycles camera. No part of this path reads the old water.
export const reflectionGLSL = `
uniform sampler2D arcade;
uniform bool mirrored;

// Integrate the slope spectrum over the projected footprint. The two
// populations travel at different speeds and cross at a shallow angle.
vec2 facets(vec2 world, float footprint, vec2 swellSlope) {
  vec2 uv=world+swellSlope*3.8;
  vec2 a=textureLod(capillaries,uv*vec2(.32,.38)-clock*vec2(.011,.028),
                    max(0.,log2(footprint*.38))).rg-.5;
  vec2 b=textureLod(capillaries,uv*vec2(-.57,.72)-clock*vec2(.017,.037),
                    max(0.,log2(footprint*.72))).rg-.5;
  vec2 c=textureLod(capillaries,uv*vec2(1.43,1.22)+clock*vec2(.022,-.05),
                    max(0.,log2(footprint*1.22))).rg-.5;
  return (a+vec2(-.7,.7)*b+.44*c)*vec2(.188,.076);
}

// Offset is the angular deflection at infinity. A ray that hits a nearby
// object almost immediately after striking the water moves much less.
vec3 courtyardWater(vec2 p, vec2 sun, vec3 standard, float pixel, vec3 plant) {
  float aspect=camera.x;
  float edge=tall ? .365+.004*p.x : .611+.018*p.x;
  float range=max(0.,p.y-edge);
  float depth=p.y-camera.y;
  vec2 world=surfaceUV(p,aspect,camera.y,camera.z);
  vec2 wind=breezeSlope(world,clock);
  vec2 pulse=wake(world);
  float footprint=pixel*128.*camera.z/(depth*depth);
  // At the bottom of the portrait the view lies beyond the arcade and
  // under the essay. Keep the swells and taps, skip the fine optical pass.
  float deep=tall ? smoothstep(.53,.675,p.y) : 0.;
  vec3 shade=vec3(.043,.115,.107)+vec3(.62,.49,.31)*
             (.035+wind.y*13.+.21*clamp(pulse.y,-.12,.25));
  if(deep>=1.) return shade;
  vec2 wave=wind*4.7+facets(world,footprint,wind);
  wave+=.067*pulse/(1.+1.35*length(pulse));

  // Screen ordinates of the real lens, distinct from the artist's
  // projection of world-space tap packets in the two compositions.
  vec2 lens=tall ? vec2(395.,1010.)/1266. : vec2(349.,1490.)/700.;
  vec3 ray=vec3((p.x-.5)*aspect,lens.x-p.y,lens.y);
  vec3 N=normalize(vec3(-wave.x,1.,-wave.y));
  vec3 R=reflect(ray,N);
  vec2 offset=(lens.y*R.xy/max(.12,R.z)-vec2(ray.x,-ray.y))/vec2(aspect,1.);
  float grazing=clamp(-dot(normalize(ray),N),0.,1.);
  float F=.0204+.9796*pow(1.-grazing,5.);
  float travel=range/(range+edge-lens.x);
  float agitation=.12+.86*travel;
  float loss=smoothstep(tall?.42:.73,tall?.64:1.02,p.y);
  float blur=max(0.,log2(pixel*(tall?1800.:690.)))+.46+.76*loss+.86*(1.-travel);
  vec2 stoneRay=p+offset*agitation;
  vec2 arcUV=vec2(stoneRay.x,((tall?.73:1.08)-stoneRay.y)/(tall?.40:.52));
  vec4 wall=textureLod(arcade,arcUV,blur);

  // At the far side of the opening the mountains meet the sky. Near
  // foliage, on the other hand, rises just behind the coping.
  vec2 q=p+offset*vec2(1.,tall?.89:.67);
  vec2 distant=vec2(q.x,2.*lens.x-q.y);
  vec2 nearRay=vec2(stoneRay.x,2.*edge-stoneRay.y);
  float openSky=smoothstep(tall?.63:.71,tall?.736:.81,q.x)*
                (1.-smoothstep(tall?.89:.90,tall?.968:.96,q.x));
  vec2 groveUV=mix(nearRay,distant,openSky);
  // Above the solar disc the off-axis sky is screened by the olive.
  // Fold the query back under its canopy outside the image frustum.
  groveUV.y=min(abs(groveUV.y),edge-.013);
  vec3 sky=textureLod(plate,groveUV,blur+1.1).rgb;
  sky=garden(groveUV,sky,blur+1.35);
  vec2 flagRay=vec2(stoneRay.x,(tall?.711:1.158)-stoneRay.y);
  sky=vexillum(sky,flagRay,aspect,standard,clock,pixel*3.);
  vec3 scene=sky*(1.-wall.a)+wall.rgb*vec3(1.06,.99,.9);
  // A single sun disc at the true mirrored elevation. The apparent shape
  // of the glitter path comes from the distribution of surface normals.
  vec2 sunRay=(distant-sun)*vec2(aspect,1.)/(tall?.009:.016);
  float d2=dot(sunRay,sunRay);
  // Convolve the unresolved disc with a narrow lobe at grazing angles.
  // The broader lobe is the scattered light around it in the humid air.
  float radius=1.+min(1.4,footprint*.33);
  float light=(1.-wall.a)*(.095*exp(-.046*d2)+7.6*exp(-2.8*d2/radius)/radius);
  // A reflected luminous opening is brighter than lamp-lit stone. Undo
  // some of the highlight compression on the sun-facing leaves and sky.
  float radiance=1.+.6*smoothstep(.72,.99,scene.g);
  vec3 energy=scene*scene*vec3(.72,.765,.715)*radiance+vec3(1.,.51,.117)*light;
  // Small wavelets see the bright lintel and the slit of sky above
  // the trees even when their mean normal points into the colonnade.
  float facet=dot(wave-wind*4.7,vec2(.33,.87));
  float glitter=smoothstep(.012,.031,facet);
  float clear=exp(-abs(distant.x-sun.x)*aspect*9.5);
  energy+=vec3(.19,.117,.039)*glitter*(.07+.93*clear)*(1.-.65*wall.a);

  // The bottom returns cool indirect light as amber light is absorbed.
  // Low-frequency pigment variation is seen through a refracted ray.
  vec3 T=refract(normalize(ray),N,1./1.333);
  vec2 floorUV=world+.45*T.xz/max(.15,-T.y);
  vec2 bed=textureLod(capillaries,.092*floorUV,1.65).rg;
  float opening=exp(-abs(p.x-sun.x)*aspect*6.);
  vec4 flux=textureLod(capillaries,floorUV*vec2(.26,.205)-clock*vec2(.009,.012),
                       max(.45,log2(footprint*.205)));
  float caustic=dot(flux.ba,vec2(1.6,2.4));
  vec3 below=vec3(.001,.011,.011)+vec3(.005,.023,.019)*bed.g;
  float path=opening*(.29+bed.r)*(.33+.67*travel);
  below+=vec3(.038,.046,.017)*path*caustic;
  below*=.28+.72*smoothstep(.0,tall?.033:.079,range);
  vec3 water=sqrt(mix(below,energy,F));
  // Retain a cool, green shadow under the column reflections. The thin
  // veil of scattered light increases along the sun's path to the eye.
  float luma=dot(water,vec3(.26,.65,.09));
  water=mix(water,vec3(luma),.09)*vec3(1.,1.015,1.025);
  water+=vec3(.027,.017,.004)*path;
  water*=1.-.41*exp(-range*(tall?478.:219.));

  // The bust is in front of the stone. Only the water-side silhouette
  // of the carving is visible in the shallow angle below the steps.
  vec2 bust=tall ? (nearRay*vec2(864.,1821.)-vec2(290.,473.))/vec2(74.,153.)
                 : (nearRay*vec2(1774.,887.)-vec2(1044.,314.))/vec2(85.,172.);
  if(sculpted && all(lessThan(abs(bust-.5),vec2(.5)))) {
    vec4 face=textureLod(carving,bust,blur+1.7);
    water+=.74*(face.rgb*vec3(.68,.54,.38)-face.a*water);
  }
  if (bird[1].z>0. && abs(p.y-bird[0].y)<bird[0].w*.6+.025) {
    vec2 local=(stoneRay-bird[0].xy)/bird[0].zw;
    if(all(lessThan(abs(local),vec2(.46)))) {
      vec2 tile=bird[1].xy+vec2(.5+local.x,.5-local.y);
      vec4 body=textureLod(plumage,tile/9.,1.);
      float column=abs(stoneRay.x-(tall?.702:.783));
      float gap=smoothstep(.75,1.,column/(tall?.046:.032));
      float cover=mix(gap,1.,bird[1].w)*bird[1].z;
      water+=cover*(.22+.32*F)*(body.rgb*vec3(.76,.64,.46)-body.a*water);
    }
  }
  if(tall && p.y>.535) return mix(water,shade,deep);
  vec2 map=tall ? vec2(1821./296.,664./296.) : vec2(700./286.,414./286.);
  // The reflected corolla and its source follow one orbit. Distortion
  // grows from zero at the stem to a maximum near the upper petal tips.
  vec2 root=tall ? vec2(557./864.,.420) : vec2(1048./1400.,.749);
  float dy=p.y-root.y;
  // The lower view on the same sheet sees the sepals in front of the
  // seed head. Keep its pixels out of the direct view of the pads.
  vec2 strip=tall ? vec2(864.,296.) : vec2(1400.,286.);
  float heel=tall ? 215. : 208.;
  if(dy>-.006 && dy<(tall?.052:.105) && abs(p.x-root.x)<(tall?.085:.052)) {
    vec2 sway=floatingBed(root).xy;
    vec2 drift=offset*clamp(dy/(tall?.11:.29),0.,.35);
    vec2 petal=vec2(p.x+sway.x+drift.x,heel/strip.y-(dy+sway.y+drift.y)*map.x);
    vec2 d=vec2(abs(petal.x-root.x)*strip.x,heel-petal.y*strip.y);
    if(d.x<55. && d.y> -12. && d.y<64.) {
      vec4 bloom=textureLod(beds,petal,blur+.65);
      float gain=smoothstep(-.003,.003,dy+sway.y);
      water+=gain*(bloom.rgb*vec3(.68,.603,.48)-water*bloom.a*.69);
    }
  }
  // The contact shadow, wet edge and leaf share the same moving UVs.
  vec2 at=p+plant.xy*plant.z;
  vec2 uv=vec2(at.x,at.y*map.x-map.y);
  float row=uv.y*strip.y;
  bool underside=abs(uv.x-root.x)*strip.x<57. && row>heel-66. && row<heel+24.;
  if(uv.y>0. && uv.y<1. && !underside) {
    float focus=log2(pixel*(tall?3642.:1400.))+(tall?0.:1.15*loss);
    vec4 leaf=textureLod(beds,uv,max(0.,focus));
    // The wet lip curls toward the camera, darkening the wave just
    // beyond the margin and breaking its highlight into short arcs.
    vec2 shadeUV=uv+vec2(.001,-.0043);
    float shadow=textureLod(beds,shadeUV,3.55).a;
    float lip=textureLod(beds,uv+vec2(.0,.0045),1.58).a;
    water*=1.-.47*smoothstep(.0,.71,shadow);
    vec2 rimUV=uv+vec2(.0003,-.004);
    vec4 edgeLeaf=textureLod(beds,rimUV+wave*.055,1.15);
    water+=.61*(edgeLeaf.rgb*vec3(.53,.5,.39)-water*edgeLeaf.a);
    float bead=lip+edgeLeaf.a*smoothstep(-.013,.017,facet);
    water+=vec3(.4,.276,.113)*bead*(.23+opening*.71+wave.y*5.);
    if(leaf.a==0.) return water;
    vec2 flower=tall ? vec2(.645,.405) : vec2(.748,.713);
    vec2 distance=(p-flower)*vec2(aspect,1.);
    float isFlower=1.-smoothstep(.029,.034,length(distance)*(tall?1.:.47));
    float stalk=smoothstep(root.y-.0014,root.y+.0007,at.y)*isFlower;
    vec3 pigment=mix(vec3(1.0,.96,.9),vec3(1.07,1.02,.9),isFlower);
    // Sunlight and cool fill from the water meet on the leaf cuticle.
    vec3 fill=vec3(.034,.051,.046)*leaf.a*(.28+1.21*loss);
    vec3 surface=leaf.rgb*pigment+fill;
    // Increase local separation between translucent petals without
    // introducing a dark fringe on the outer silhouette.
    vec4 soft=textureLod(beds,uv,2.35);
    surface+=.51*(leaf.rgb*soft.a-soft.rgb*leaf.a);
    float sheen=smoothstep(.075,.32,leaf.g)*(.052+.029*opening);
    surface+=sheen*vec3(.65,.62,.50)*(.52+.38*wind.y*305.)*leaf.a;
    water+=(surface-water*leaf.a)*(1.-stalk);
  }
  return water;
}
`
