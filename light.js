var ge=`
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
`;function ye(a,s,t,n,i){let e=Math.max(1,n||1),r=e>1.01?Math.min(48e5,i*2.4):i,l=Math.min(t*e,Math.sqrt(r/(a*s)),4096/Math.max(a,s));return{pixelsX:Math.max(1,Math.round(a*l)),pixelsY:Math.max(1,Math.round(s*l))}}function we(a){let t=a?145e4:21e5,n=0,i=0,e=0,r=4;return{get pixels(){return t},sample(l){if(i+=Math.min(l,80),++n<24&&i<900)return!1;let m=i/n,p=t;if(n=i=0,m>29)t=Math.max(95e4,Math.round(t*.76)),r=12;else if(m<24&&t<21e5){if(++e<r)return!1;t=Math.min(21e5,Math.round(t*1.21))}return e=0,t!==p}}}var Be=[[13,16,170,168,122,179,1],[200,34,162,149,307,178,1],[426,16,98,170,475,180,1],[588,15,125,168,649,178,1],[7,206,176,155,123,357,1],[191,209,180,153,304,357,1],[377,212,179,148,480,355,1],[565,245,177,114,677,354,1],[6,433,180,120,114,545,1],[196,376,162,177,286,495,1.22],[375,420,185,67,472,454,1.24],[572,410,172,140,670,445,1.25],[11,567,159,165,97,689,1.29],[189,609,182,99,291,641,1.22],[382,609,170,127,473,641,1.24],[570,566,166,181,659,688,1.27]],z=(a,s)=>a+Math.random()*(s-a),J=a=>a*a*(3-2*a),$=a=>Math.max(0,Math.min(1,a)),de=(a,s,t)=>a+(s-a)*t,qe=[[[-.019,0],[-.019,.496],[-.022,.501],[-.02,.511],[-.024,.519],[-.024,.526],[-.031,.526],[-.031,.543],[.031,.543],[.031,.526],[.025,.526],[.025,.518],[.021,.512],[.023,.5],[.019,.495],[.019,0]],[[-.025,0],[-.025,.316],[-.031,.321],[-.028,.324],[-.035,.327],[-.04,.328],[-.04,.335],[.04,.335],[.04,.328],[.035,.327],[.028,.324],[.03,.321],[.025,.317],[.025,0]]];function Ge(a,s,t,n,i,e){let r=J($(Math.min(s,1-s)*t*5.5));switch(a){case"walk":return 1+Math.round(s*n*6)%12;case"turn":return 12+Math.max(1,Math.round(8*J(2*Math.min(s,1-s))));case"peck":return 20+Math.max(1,Math.round(8*r));case"preen":return 28+Math.max(1,Math.round((7.4+.6*Math.sin(e*12))*r));case"look":return 36+Math.max(1,Math.round(8*r));case"hop":{let l=Math.round(4*J(1-$(Math.abs(s-.5)*2)));return l?44+l:0}case"land":case"leave":{let l=a==="land",m=l?1-s:s;if(m<.085){let o=Math.round(4*m/.085);return o?44+o:0}if(m<.19){let o=Math.floor(8*(m-.085)/.105);return l?80-o:65+o}let p=Math.round((m-.19)*t*2*ue(i));return 49+((l?-p:p)&15)}default:return 0}}function be(a,s,t=!1){let n=document.createElement("canvas");n.className="dove ready",n.setAttribute("aria-hidden","true"),n.style.left="0",n.style.top="0",n.width=384,n.height=320,a.append(n);let i=n.getContext("2d");i.imageSmoothingQuality="high";let e=i.createRadialGradient(0,0,0,0,0,1);e.addColorStop(0,"#160d05e0"),e.addColorStop(1,"#26140200");let r=t?new Float32Array(8):null,l,m,p,o,w,v,y,u,c=(Math.random()<.5?-1:1)*z(.64,.84),T=-Math.sign(c),U=Math.random()<.42?1:0,S=0,E=!1,M={kind:"rest",start:0,duration:z(1.8,4.5)},N=z(3,7),q=z(19,42),X=Math.random()<.56?1:2;function se(L,x){E=!1,l=L,m=a.clientWidth/x[0],p=a.clientHeight/x[1],o=m*x[2],w=p*x[3],v=l?.702:.783,y=l?.096:.074,u=m*(l?.042:.0168)*(t?1.18:1),n.style.width=u*3.4+"px"}function F(L){let x=M.kind;function k(C,W,V){M={kind:C,duration:W,start:L,...V}}if(x==="leave")return S=L,k("away",z(8,24));if(x==="away")return c=(Math.random()<.5?-1:1)*z(.65,.86),U=Math.random()<.5?0:1,T=-Math.sign(c),q=L+z(32,72),N=L+z(5,10),k("land",z(1.45,2.14),{arc:z(.75,1.1)});if(x==="land"||x==="hop"||x==="walk")return k("rest",z(1.35,4.25));if(x==="turn"&&(T=-T),L>q&&L-S>15)return T!==Math.sign(c)?k("turn",z(.38,.65)):k("leave",z(1.34,2.06),{arc:z(.78,1.18)});if(L>=N){if(T===Math.sign(c))return k("turn",z(.47,.75));if(X<=0){X=1+Math.floor(Math.random()*3);let f=U;return U=1-U,N=L+z(3,9),k("hop",.62,{from:f})}let C=c;c=T*z(.66,.94);let W=t?.3*(.92+.16*U):.36,V=u*W/(y*m),D=Math.max(4,Math.round(Math.abs(c-C)/V));t&&D*V-Math.abs(C)<.66&&D++,t&&(c=C+T*D*V);let O=D*z(.2,.29);return N=L+O+z(7,19),X--,k("walk",O,{from:C,steps:D})}if(x!=="rest")return k("rest",z(1.8,5.4));let Z=Math.random();return Z<.36?k("peck",z(.58,.86)):Z<.55?k("preen",z(1.7,3.6)):k("look",z(.73,1.75))}function te(L){L>=M.start+M.duration&&F(L);let{kind:x,duration:k,start:Z,from:C,steps:W,arc:V}=M,D=$((L-Z)/k),O=x==="rest"||x==="away";if(O&&E===M)return;E=O?M:null;let f=i;if(x==="away"){r&&(r[6]=0),f.clearRect(0,0,384,320);return}let G=c,Y=U,_=0,ae=T,ie=1,le=1,ne=0,pe=0,oe=0;function re(d,b,I=!1){if(t)return;let j=Math.floor(b),K=fe=>I?fe%d.length:Math.min(fe,d.length-1);ne=d[K(j)],pe=d[K(j+1)],oe=J($((b-j-.48)/.52))}if(x==="walk"){let d=D*W;G=de(C,c,D),t?G=de(C,c,Math.round(d*6)/(W*6)):_=.018*Math.abs(Math.sin(d*Math.PI)),re([5,4,5,6],d*2,!0)}else if(x==="turn")ae=D<.5?T:-T,re([0,5,2,2,5,0],D*5);else if(x==="hop")Y=de(C,U,J(D)),_=.68*4*D*(1-D),re([0,8,8,8,5,0],D*5);else if(x==="peck"||x==="look"||x==="preen"){let d=x==="look"?2:x==="preen"?1:7;ne=0,pe=d,oe=J($(Math.min(D,1-D)*k*6))}let ee=x==="land"||x==="leave",ce=0;if(ee){let d=x==="land"?1-D:D,b=$(t?(d-.105)/.895:(d-.12)/.88);if(ce=J($((d-.09)/.13)),G+=Math.sign(c)*(c<0?l?8.4:9.2:l?4.4:3.5)*b*b*(1.38-.38*b),ie=1+.15*Math.sin(b*Math.PI)-.55*b*b,_=(l?6.5:8.2)*V*b*(1.28-.28*b),t){let I=(d-.19)*k*ue(V)*Math.PI/4;_+=.045*Math.sin(I)*J($((d-.19)/.1))}else if(d<.19)re([0,8,8,x==="land"?15:9],d/.19*3);else if(x==="land"&&d<.33)ne=15;else{let I=(L-Z)*ue(V);re([12,9,10,14,11,13,10,9],I,!0),_+=.044*Math.sin(I*Math.PI/4)}le=1-J($((b-.9)/.1))}let Q=v+y*G,he=l?de(.333-65e-5*G,.3428-35e-5*G,Y):de(.5405-.002*G,.5695-65e-5*G,Y),H=(.92+.16*Y)*ie,me=Q*m-o,h=he*p-w-_*u,g=384/(u*3.4);if(f.setTransform(1,0,0,1,0,0),f.clearRect(0,0,384,320),n.style.transform=`translate(${me}px, ${h}px) translate(-50%, -80%)`,f.save(),f.translate(192,256),Y<.46&&!ee&&Math.abs(G)<.98){f.beginPath(),f.rect(-192,-256,384,320);for(let[d,[b,I]]of qe[Number(l)].entries()){let j=(v+b*(t?l?1.22:1.1:1)-Q)*m*g,K=(I*p-w-h)*g;d===0?f.moveTo(j,K):f.lineTo(j,K)}f.closePath(),f.clip("evenodd")}let R=t?Ge(x,D,k,W,V,L):0,P=s.naturalWidth/9,A=1.2/(R>=49?.493:1);if(t){let d=l?.365+.004*Q:.611+.018*Q,b=H*u*A;r[0]=Q,r[1]=2*d-he+(_+.29*H)*u/p,r[2]=ae*b/m,r[3]=b/p,r[4]=R%9,r[5]=Math.floor(R/9),r[6]=le*(1-J($(_/1.8))),r[7]=Y}if(t&&_<.55){let d=(Q-(l?.764:.836))*(l?3.4:6.8),b=H*u*g,I=A*b;f.save(),f.translate(d*_*u*g,_*u*g),f.transform(ae,0,-d,-.105,0,0),f.drawImage(s,R%9*P,Math.floor(R/9)*P,P,P,-I/2,-I/2-.29*b,I,I),f.globalCompositeOperation="source-in",f.fillStyle="#291508",f.globalAlpha=.45*(1-_/.55),f.fillRect(-I,-I,2*I,2*I),f.restore()}if(t&&_<.15&&(f.save(),f.translate(-1,_*u*g),f.scale(23*H,3.7*H),f.globalAlpha=1-_/.15,f.fillStyle=e,f.fillRect(-1,-1,2,2),f.restore()),_<.9&&(f.save(),f.translate(t?-23-_*35:-21,_*u*g),f.scale((t?66:88)*H,(t?5+7*_:7)*H),f.globalAlpha=(1-_/.9)*(t?.64:.92),f.fillStyle=e,f.fillRect(-1,-1,2,2),f.restore()),f.scale(ae*H*384/(3.4*162),H*384/(3.4*162)),t){let d=162*A;f.globalAlpha=le,f.drawImage(s,R%9*P,Math.floor(R/9)*P,P,P,-d/2,-d/2-162*.29,d,d),f.restore();return}n.style.filter="sepia(51%) saturate(94%) contrast(87%) brightness("+(.79+.1*Y+.14*ce)+") blur("+Math.max(.24,u*.017)+"px)";function B(d,b){if(b<=0)return;let[I,j,K,fe,Se,Ne,ve]=Be[d];f.globalAlpha=le*b,f.drawImage(s,I,j,K,fe,(I-Se)*ve,(j-Ne)*ve-(d>=9?81:0),K*ve,fe*ve)}B(ne,1-oe),oe>0&&(f.globalCompositeOperation="lighter",B(pe,oe)),f.restore()}return{draw:te,fit:se,reflection:r}}function ue(a){return 30+6*(a-1)}var Te=`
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
`,Ee=`#version 300 es
out vec2 screen;
void main() {
  vec2 corner = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  screen = vec2(corner.x,1.-corner.y);
  gl_Position = vec4(corner*2.-1.,0.,1.);
}`,Re=`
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
}`;var Xe=[[172,17,175,162,72,115,2],[266,18,283,100,65,87,2.7],[361,-8,419,94,88,102,1.9],[580,3,618,78,61,70,3.1],[544,143,525,199,40,42,4],[538,288,521,258,76,24,5],[574,262,586,306,26,55,5],[498,266,475,320,37,64,5],[825,102,851,143,34,48,5],[862,248,861,193,15,52,16],[888,254,888,196,14,46,18],[993,78,1010,115,57,41,4],[1256,35,1190,78,71,50,3.5],[1254,56,1210,148,51,70,2.8],[1232,312,1233,221,21,82,15],[1260,338,1208,320,48,35,10],[1378,5,1376,84,54,65,3],[1364,255,1366,195,40,70,7],[1376,289,1368,257,44,32,5]],Fe=[[68,0,80,67,63,71,2.3],[84,36,117,159,67,82,1.8],[212,9,234,113,72,82,3],[309,-8,345,77,77,69,1.6],[361,44,407,128,63,76,2.4],[567,50,575,134,41,69,3],[111,365,105,346,54,23,5],[131,345,147,373,16,35,5],[277,254,293,274,17,34,5],[293,369,295,314,10,40,15],[313,361,313,314,10,35,16],[359,238,375,259,26,22,5],[502,215,472,242,34,24,3.7],[503,219,490,275,21,41,2.7],[496,395,496,330,12,58,14],[586,201,584,237,30,32,4],[583,345,578,312,27,46,6],[577,371,577,352,28,20,5]];function Le(a,s){let t=a.createBuffer();a.bindBuffer(a.ARRAY_BUFFER,t);let n=a.createBuffer();a.bindBuffer(a.ELEMENT_ARRAY_BUFFER,n);for(let[r,l,m]of[["uv",2,0],["branch",4,2]]){let p=a.getAttribLocation(s,r);a.enableVertexAttribArray(p),a.vertexAttribPointer(p,l,a.FLOAT,!1,24,m*4)}let i=0,e;return{fit(r){if(r===e)return;e=r;let l=r?Fe:Xe,[m,p,o,w]=r?[600,1266,4,148]:[1400,700,5,100],v=m/o,y=new Float32Array((v+1)*(w+2)*6),u=new Uint16Array(v*(w+1)*6);i=0;for(let c=0;c<=w+1;c++){let T=c>w?p:c*o;for(let U=0;U<=v;U++){let S=U*o,E=c*(v+1)+U;if(y[6*E]=S/m,y[6*E+1]=T/p,U&&c){let M=E-v-1;u.set([M-1,M,E,M-1,E,E-1],i),i+=6}}}for(let[c,T,U,S,E,M,N]of l)for(let q=Math.max(1,Math.floor((S-M)/o));q<Math.min(w,(S+M)/o);q++)for(let X=Math.max(1,Math.floor((U-E)/o));X<Math.min(v,(U+E)/o);X++){let se=Math.hypot((X*o-U)/E,(q*o-S)/M),F=Math.min(1,Math.max(0,(1-se)*2.5)),te=F*F*(3-2*F),L=6*(q*(v+1)+X)+2;te>y[L+3]&&y.set([c/m,T/p,N,te],L)}a.bufferData(a.ARRAY_BUFFER,y,a.STATIC_DRAW),a.bufferData(a.ELEMENT_ARRAY_BUFFER,u,a.STATIC_DRAW)},draw(){a.drawElements(a.TRIANGLES,i,a.UNSIGNED_SHORT,0)}}}var Ae=`#version 300 es
in vec2 uv;
in vec4 branch;
uniform vec4 crop, camera;
uniform float clock;
out vec2 screen;
out vec2 materialUV;
out float dapple;
out vec2 aperture;
uniform sampler2D plate;
uniform bool tall;
void main() {
  materialUV = uv;
  vec2 point = uv;
  dapple = 0.;
  if(branch.w>0.) {
    float depth = branch.z;
    vec2 lens = vec2(camera.x,1.);
    vec2 arm = (uv-branch.xy)*lens;
    float phase = 3.7*branch.x + .31*depth;
    float breeze = .69*sin(.49*clock-phase)+.31*sin(.83*clock-.67*phase);
    float blade = sin(1.17*clock+uv.x*74.+uv.y*26.)*.23;
    float angle = (.032*breeze+.019*blade)*branch.w*sqrt(2.5/depth);
    // Bend from the hinge toward the wind, then pitch into the camera.
    float a = angle*sign(arm.y);
    vec2 bent = mat2(cos(a),-sin(a),sin(a),cos(a))*arm;
    float pitch = .82*angle;
    vec3 tip = vec3(bent.x,bent.y*cos(pitch),bent.y*sin(pitch));
    vec2 projected = (tip.xy+(branch.xy-.5)*lens*tip.z)/(1.-tip.z);
    point += (projected-arm)/lens;
    dapple = angle*(.81+blade);
  }
  // Diffuse light varies slowly over the image. Interpolate it on the
  // canopy mesh, leaving only the fine dust and vapour to the fragment pass.
  aperture=vec2(0.);
  if (point.y < camera.w+.091) {
    vec2 sun=tall ? vec2(.764,.216) : vec2(.836,.21);
    for(int i=0;i<6;i++) {
      vec2 at=mix(point,sun,.19+.136*float(i));
      vec2 rgb=textureLod(plate,at,1.15).rg;
      aperture.x+=smoothstep(.37,.85,dot(rgb,vec2(.55,.45)))/6.;
    }
    vec2 axis=vec2(camera.x,1.);
    vec2 ray=(point-sun)*axis;
    vec2 dir=ray/max(.05,length(ray));
    float gust=.69*sin(.49*clock-4.1)+.31*sin(.83*clock-2.75);
    vec2 drift=vec2(gust,.25*sin(clock*.63))*(tall?.0022:.005);
    for(int i=0;i<4;i++) {
      float r=(.09+.027*float(i))*(tall?.32:1.);
      float green=textureLod(plate,sun-(dir*r+drift)/axis,3.7).g;
      aperture.y+=.25*smoothstep(.26,.93,green);
    }
  }
  screen = (point-crop.zw)/crop.xy;
  gl_Position = vec4(screen*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;function Me(){let s=.16666666666666666,t=new Float32Array(52),n=new Float32Array(t.length);for(let m=0;m<=12;m++)n[4*m+1]=t[4*m+1]=s*m;let i=0,e=0,r=1/60;function l(m){for(e+=m;e>=r;){i+=r,e-=r;for(let p=1;p<=12;p++){let o=4*p,w=i-.064*p,v=.66*Math.sin(.49*w-1.25)+.34*Math.sin(.83*w-2.2);for(let y=0;y<3;y++){let u=t[o+y],c=y===0?.11+.36*v:y===1?6.2:.45*Math.sin(.67*w)+.34*v;t[o+y]+=(u-n[o+y])*.969+c*r*r,n[o+y]=u}t[o+3]=p/12*(.14*Math.sin(w*.48)+.09*Math.sin(.82*w-.23*p))}for(let p=0;p<8;p++)for(let o=4;o<t.length;o+=4){let w=t[o]-t[o-4],v=t[o+1]-t[o-3],y=t[o+2]-t[o-2],u=(1-s/Math.sqrt(w*w+v*v+y*y))*(o===4?1:.5);for(let c=0;c<3;c++){let T=(t[o+c]-t[o+c-4])*u;o!==4&&(t[o+c-4]+=T),t[o+c]-=T}}}}return l(1.3),{shape:t,advance:l}}var Ue=`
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
}`;var ke=`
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
`;function Ce(){let s=new Float32Array(128),t=new Float32Array(16384*2);for(let e=0;e<128;e++)s[e]=Math.cos(2*Math.PI*e/128);let n=[[3,7],[-4,11],[1,13],[6,9],[-2,15],[8,17],[-7,21],[9,23],[-5,29],[2,31],[-11,27],[13,34],[-8,39],[7,45]];for(let[e,[r,l]]of n.entries()){let m=1/(Math.hypot(r,l)*(1+e*.08));for(let p=0;p<128;p++){let o=p*l+13*e*e+7*e;for(let w=0;w<128;w++){let v=m*s[o+w*r&127],y=2*(p*128+w);t[y]+=r*v,t[y+1]+=l*v}}}let i=new Uint8ClampedArray(t.length);for(let e=0;e<i.length;e++)i[e]=127.5+19*t[e];return new Uint8Array(i.buffer)}function _e(a=Ce()){let t=new Float32Array(16384),n=new Uint8ClampedArray(16384*4),i=(e,r)=>(e&127)+128*(r&127);for(let e=0;e<t.length;e++){let r=a[2*e],l=a[2*e+1];n[4*e]=r,n[4*e+1]=l;let m=(e&127)+(r-127.5)*.042,p=(e>>7)+(l-127.5)*.027,o=Math.floor(m),w=Math.floor(p),v=m-o,y=p-w;t[i(o,w)]+=(1-v)*(1-y),t[i(o+1,w)]+=v*(1-y),t[i(o,w+1)]+=(1-v)*y,t[i(o+1,w+1)]+=v*y}for(let e=0;e<t.length;e++){let r=e&127,l=e>>7,m=t[i(r+1,l)]+t[i(r-1,l)]+t[i(r,l+1)]+t[i(r,l-1)];n[4*e+2]=t[e]*64,n[4*e+3]=(t[e]*4+m)*8}return new Uint8Array(n.buffer)}var Ie=`
uniform vec4 impacts[8];
vec2 surfaceUV(vec2 pixel, float width, float horizon, float focal) {
  float depth = max(.08, pixel.y-horizon);
  return vec2((pixel.x-.5)*width, focal)/depth;
}
// Long, crossing gravity waves, in pool coordinates. The same phases
// drive the reflection normals and the heave of each anchored plant.
vec3 swell(vec2 p, float time) {
  vec3 phase = vec3(dot(p,vec2(3.8,2.1)),dot(p,vec2(-2.7,6.2)),dot(p,vec2(1.4,10.6)))
             -time*vec3(.86,1.07,1.35);
  vec3 c = cos(phase);
  return vec3(dot(sin(phase),vec3(.59,.29,.12)),dot(c,vec3(.52,-.18,.04)),
              dot(c,vec3(.28,.41,.29)));
}
vec2 breezeSlope(vec2 p, float time) {
  vec3 flow = swell(p,time);
  vec3 phase = vec3(dot(p,vec2(6.9,28.)),dot(p,vec2(-11.1,42.7)),dot(p,vec2(19.,72.)))
             -time*vec3(2.16,2.78,3.56) + flow.x*1.14;
  vec3 c = cos(phase);
  float gust = .7+.3*sin(2.3*p.x+4.2*p.y-.58*time);
  return .00185*flow.yz+gust*vec2(dot(c,vec3(.00026,-.00018,.00011)),
                                     dot(c,vec3(.00092,.00068,.00041)));
}
vec2 wake(vec2 world) {
  vec2 gradient = vec2(0.);
  for (int i=0; i<8; ++i) {
    vec4 drop = impacts[i];
    if (drop.w<=0.) break;
    vec2 d = world-drop.xy;
    float t = drop.z;
    float radius = .253*t;
    float band = .096+.038*t;
    if (dot(d,d) > (radius+2.8*band)*(radius+2.8*band)) continue;
    float r = length(d);
    // Wider ripples lead. Short capillary crests trail the front.
    float q = (r-radius)/band;
    if (q < -2.8) continue;
    float phase = (r-.325*t)*82. - .68*q*q;
    float envelope = exp(-q*q*.74-.50*t)*smoothstep(.0,.115,t)
                   * (1.-smoothstep(2.35,3.65,t));
    float slope = cos(phase)*(1.-1.36*q/(82.*band))-1.48*q*sin(phase)/(82.*band);
    gradient += d/max(.025,r) * (slope*drop.w*envelope*inversesqrt(1.+5.*r));
  }
  return gradient;
}
`;function ze(a,s){let t=new Float32Array(32),n=a.closest("#recent")??a.parentElement,i=n.id==="recent",e=new AbortController,r=!1,l=-1/0,m=-1/0,p=6+Math.random()*7,o=0;function w(u,c,T,U=0){let S=s(u,c);if(!S)return;let E=Math.max(.08,S.y-S.horizon);if(o===8){let N=0;for(let q=4;q<t.length;q+=4)t[q+3]/(1+t[q+2])<t[N+3]/(1+t[N+2])&&(N=q);if(T<t[N+3]/(1+t[N+2]))return;o--,t.copyWithin(N,4*o,4*o+4)}let M=o++*4;t[M]=(S.x-.5)*S.aspect/E,t[M+1]=S.focal/E,t[M+2]=U,t[M+3]=T}function v(u){if(!r||u.target.closest("a,button,input,select,summary"))return;let c=u.type==="pointerdown";if(u.timeStamp-(c?l:m)<(c?160:270))return;c&&(l=u.timeStamp);let T=a.getBoundingClientRect(),U=(u.clientX-T.left)/T.width,S=(u.clientY-T.top)/T.height;w(U,S,c?.235:u.buttons?.063:.021),m=u.timeStamp}for(let u of["pointermove","pointerdown"])n.addEventListener(u,v,{passive:!0,signal:e.signal});function y(u){if(r){for(let c=o-1;c>=0;c--){let T=c*4;t[T+2]+=u,!(t[T+2]<3.65)&&(o--,c!==o&&t.copyWithin(T,o*4,o*4+4),t.fill(0,o*4,o*4+4))}if(p-=u,p<=0){let c=matchMedia("(max-aspect-ratio: 9/10)").matches,T=.28+.64*Math.random(),U=i?.32+.28*Math.random():c?.452+.046*Math.random():.73+.105*Math.random();w(T,U,.052+.033*Math.random()),p=9+Math.random()*15}}}return{impacts:t,advance:y,start(){r=!0},pause(){r=!1},dispose(){e.abort()}}}var De=`#version 300 es
precision highp float;
uniform sampler2D plate;
uniform float clock;
uniform vec4 crop;
uniform vec4 camera;
uniform bool tall;
in vec2 screen;
out vec4 result;
${Ie}
${Te}
`,Ve=a=>De+(a?`#define HYBRID
`:"")+`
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

${ke}
${Ue}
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
${ge}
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
  bool optical=mirrored && blooming && built;
  if(mask<1. || !optical) {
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
    vec3 water;
#ifdef HYBRID
    if(optical) {
      water=courtyardWater(p,sun,standard,pixel,plant);
      base=mix(base,water,mask);
    } else
#endif
    {
      water=plateWater(p,base,sun.x,standard,pixel);
      if(plant.z>0.) water=mix(water,textureLod(plate,p+plant.xy,0.).rgb,plant.z);
    }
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
}`;function xe(a,s,t){let n=a.createShader(s);return a.shaderSource(n,t),a.compileShader(n),n}async function We(a,s,t){let n=a.getExtension("KHR_parallel_shader_compile"),i=a.createProgram(),e=[xe(a,a.VERTEX_SHADER,s),xe(a,a.FRAGMENT_SHADER,t)];for(let r of e)a.attachShader(i,r);a.linkProgram(i);try{if(n)for(;a.getProgramParameter(i,n.COMPLETION_STATUS_KHR)===!1;){if(a.isContextLost())throw Error("Context lost during courtyard setup");await new Promise(requestAnimationFrame)}if(!a.getProgramParameter(i,a.LINK_STATUS)){let r=[a.getProgramInfoLog(i),...e.map(l=>a.getShaderInfoLog(l))];throw Error(r.filter(Boolean).join(`
`)||"Courtyard shader link failed")}return i}catch(r){throw a.deleteProgram(i),r}finally{for(let r of e)a.deleteShader(r)}}async function Pe(a){try{await a.decode()}catch(s){if(!a.complete)await a.decode();else if(!a.naturalWidth)throw s}}async function lt(a,s=!1,t=!1){let n=a.parentElement,i=n.querySelector("img");s||(await Pe(i),await new Promise(h=>requestAnimationFrame(()=>requestAnimationFrame(h))));let e=a.getContext("webgl2",{alpha:!0,premultipliedAlpha:!1,antialias:!1,depth:!1});if(!e)throw new Error("Pool lighting requires WebGL 2");let r=new Image,l=new Image;if(!s){r.src="/standard.webp";let h=matchMedia("(max-width: 600px) and (pointer: coarse)").matches;l.src=t?h?"/columba-small.webp":"/columba.webp":"/doves.webp"}let m=s?null:l.decode().then(()=>l,()=>null),[p]=await Promise.all([We(e,s?Ee:Ae,s?De+Re:Ve(t)),s?Pe(i):null,s?null:r.decode()]);e.useProgram(p);let o,w=s?null:Le(e,p),v=h=>e.getUniformLocation(p,h);function y(h,g,R){e.activeTexture(e.TEXTURE0+h),e.bindTexture(e.TEXTURE_2D,e.createTexture()),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,h===0&&!s?e.LINEAR_MIPMAP_LINEAR:R),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,R),e.uniform1i(v(g),h)}y(0,"plate",e.LINEAR);let u=s?null:Me(),c=v("drape[0]");if(u&&(y(1,"wool",e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,r),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.generateMipmap(e.TEXTURE_2D)),t&&!s){y(8,"capillaries",e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.REPEAT),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.REPEAT),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,128,128,0,e.RGBA,e.UNSIGNED_BYTE,_e()),e.generateMipmap(e.TEXTURE_2D),y(9,"arcade",e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),y(6,"carving",e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),y(5,"plumage",e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4));for(let[h,g]of["stone","landscape","beds"].entries())y(h+2,g,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4))}let T=v("bird[0]"),U=v("impacts[0]"),S=v("clock"),E,M,N,q,X=0,se=0,F=0,te=!s,L=!1,x=!1,k=!1,Z=window.visualViewport,C=t&&!s?we(matchMedia("(any-pointer: coarse)").matches):null,W,V;m?.then(h=>{x||(W=h)});function D(h){if(o=be(n,h,t),V=n.querySelector(".dove"),o.fit(M[0]<1,E),!t)return;let g=document.createElement("canvas");g.width=g.height=288,g.getContext("2d").drawImage(h,0,0,g.width,g.height),e.activeTexture(e.TEXTURE5),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,g),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE1)}let O=ze(a,(h,g)=>{if(!E)return;let R=h*E[0]+E[2],P=g*E[1]+E[3],[A,B,d,b]=M;if(!(P<b-.01))return{x:R,y:P,aspect:A,horizon:B,focal:d}});function f(){e.uniform1f(S,X),e.uniform4fv(U,O.impacts),u&&e.uniform4fv(c,u.shape),e.clear(e.COLOR_BUFFER_BIT),s?e.drawArrays(e.TRIANGLES,0,3):(W&&(D(W),W=null),o?.draw(X),o?.reflection&&e.uniform4fv(T,o.reflection),w.draw(),q?.(X,M,E))}let G="",Y="";async function _(h,g){if(!t||s)return;let R=h?"/portico-tall":"/portico",P=g>1.22&&e.getParameter(e.MAX_TEXTURE_SIZE)>=4096,A=R+(P?"-hd":"")+".webp";if(G===A)return;if(G=A,Y===A){e.uniform1i(v("built"),1);return}!Y.startsWith(R+".")&&!Y.startsWith(R+"-hd.")&&e.uniform1i(v("built"),0);let B=new Image;B.src=A;try{await B.decode()}catch{return!x&&G===A&&P?_(h,1):void 0}x||G!==A||(e.activeTexture(e.TEXTURE2),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,B),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE1),Y=A,e.uniform1i(v("built"),1))}let ae=new Map;async function ie(h,g,R,P){if(!t||s)return;let A="/"+R+(h?"-tall":"")+".webp";if(ae.get(g)===A)return;ae.set(g,A),e.uniform1i(v(P),0);let B=new Image;B.src=A;try{await B.decode()}catch{return}x||ae.get(g)!==A||(e.activeTexture(e.TEXTURE0+g),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,B),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE1),e.uniform1i(v(P),1))}let le,ne,pe;function oe(){k=!1;let h=n.clientWidth,g=n.clientHeight;if(!h||!g||!i.naturalWidth)return;let R=Math.max(1,Z?.scale||1),P=s?125e4:C?.pixels??21e5,{pixelsX:A,pixelsY:B}=ye(h,g,devicePixelRatio,R,P);if(h===le&&g===ne&&R===pe&&a.width===A&&a.height===B&&N===i.currentSrc)return;le=h,ne=g,pe=R,a.width!==A&&(a.width=A),a.height!==B&&(a.height=B),e.viewport(0,0,A,B),e.uniform1f(v("zoom"),R),N!==i.currentSrc&&(e.activeTexture(e.TEXTURE0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,i),s||e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE1),N=i.currentSrc);let d=i.naturalWidth/i.naturalHeight,b=d<1,I=Math.max(h,g*d),j=h/I,K=g*d/I,fe=s?matchMedia("(max-width: 730px)").matches?.85:.55:.63;return E=[j,K,fe*(1-j),(b?.4:.5)*(1-K)],M=s?[d,-.34,1.72,-1]:b?[d,.245,.61,.37]:[d,.407,.91,.617],e.uniform4fv(v("crop"),E),e.uniform4fv(v("camera"),M),e.uniform1i(v("tall"),b),w?.fit(b),o?.fit(b,E),_(b,R),ie(b,3,"grove","planted"),ie(b,4,"basin","blooming"),ie(b,9,"mirror","mirrored"),!0}function re(h){if(F=0,x||!te||document.hidden||!a.isConnected)return;L&&(F=requestAnimationFrame(re));let g=k&&oe();if(!E)return;let R=h-se,P=Z?.scale>1.01;if(!L||R<(s?48:t&&!P?15:31)){g&&f();return}!P&&C?.sample(R)&&(k=!0);let A=Math.min(.075,R/1e3);X+=A,se=h,O.advance(A),u?.advance(A),f()}function ee(){cancelAnimationFrame(F),F=0,O.pause(),!(x||!te||document.hidden)&&(L&&(se=performance.now(),O.start()),(L||k)&&(F=requestAnimationFrame(re)))}function ce(){k=!0,F||ee()}let Q;function he(){clearTimeout(Q),Q=setTimeout(ce,160)}let H=new ResizeObserver(ce),me=new IntersectionObserver(([h])=>{te=h.isIntersecting&&h.intersectionRatio>0,ee()},{threshold:.001});if(oe()&&f(),H.observe(n),me.observe(s?a.closest("#recent"):n),Z?.addEventListener("resize",he),document.addEventListener("visibilitychange",ee),i.addEventListener("load",ce),!s){t&&ie(!1,6,"marble","sculpted");let h=new Image;h.src="/pollinators.webp",Promise.all([import("./modules/pollinators-OALELQNW.js"),h.decode()]).then(([g])=>{x||(q=g.pollinators(e,p,xe,h))}).catch(g=>console.warn("Garden insects unavailable",g))}return{resume(){L=!0,ee()},pause(){L=!1,ee()},dispose(h=!0){x||(x=!0,cancelAnimationFrame(F),clearTimeout(Q),me.disconnect(),H.disconnect(),Z?.removeEventListener("resize",he),document.removeEventListener("visibilitychange",ee),i.removeEventListener("load",ce),O.dispose(),V?.remove(),h&&e.getExtension("WEBGL_lose_context")?.loseContext())}}}export{lt as mount};
