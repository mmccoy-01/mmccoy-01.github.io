function T(){let t=0,o=0,r=0,a=0,s=0,c=2.4+Math.random()*2.4;return n=>{s+=n,s>c+2.8&&(c=s+8+Math.random()*19);let e=Math.exp(-(((s-c)/1.16)**2)),i=.34*Math.sin(.88*s)+.18*Math.sin(1.34*s+.8)+e*.82;a+=n*(43*(i-r)-9.2*a),r+=n*a,o+=n*(16*(i-t)-3.84*o),t+=n*o;let h=Math.sin(s*3.5+1.7*Math.sin(s*.86))*(.15+.36*e);return[t,r,h]}}function z(){let t=document.createElement("canvas");t.width=t.height=887;let o=t.getContext("2d");o.setTransform(.5,0,0,.5,481,128);let r=["M81 133 Q126 127 232 181 L285 218 C212 203 144 222 81 133Z","M120 79 Q166 97 233 180 Q158 151 120 79Z","M76 235 Q131 207 279 231 Q167 274 76 244Z","M136 332 Q214 259 343 260 Q238 326 136 332Z","M301 141 Q342 161 375 230 Q317 205 301 141Z","M218 396 Q295 310 437 274 Q315 391 218 396Z","M290 395 Q342 324 473 310 Q347 399 290 395Z","M386 79 Q443 119 476 251 Q391 188 386 79Z","M498 61 C522 128 523 169 513 259 Q437 140 498 61Z","M555 136 Q605 204 624 329 Q522 210 555 136Z","M302 404 Q402 351 541 355 Q381 430 302 404Z","M406 461 Q475 403 632 395 Q511 455 406 461Z","M268 209 C406 249 451 248 626 352 Q717 401 812 431 L812 449 Q723 418 619 365 C490 286 401 250 268 215Z"];o.lineJoin="round",o.lineWidth=8;function a(s){let c=new Path2D(s);o.fill(c),o.stroke(c)}for(let s of r)a(s);o.lineWidth=11,o.stroke(new Path2D("M270 232L309 229 M335 232L271 193L230 178 M250 255L328 236L354 254 M329 260L375 251L403 259L368 225 M424 277L446 270L410 237 M498 283L468 234 M533 304L507 241 M584 336L558 278 M645 368L613 309 M437 311L507 303L488 340 M493 330L562 353L523 357 M541 384L610 361 M608 402L671 390"));for(let[s,c,n,e,i]of[[248,256,20,16,-.5],[285,253,12,9,-.5],[311,211,21,11,.84],[349,293,40,8,-.55],[425,250,14,6,.81],[479,337,22,19,-.55],[560,271,33,14,1.22],[548,381,22,18,-.6],[578,389,15,9,-.91]])o.beginPath(),o.ellipse(s,c,n,e,i,0,Math.PI*2),o.fill(),o.stroke();return o.setTransform(.4,0,0,.4,217,652),a("M191 238 Q197 360 186 446 L245 540 Q259 342 252 238Z"),t}var w=`#version 300 es
uniform mat3 board;
out vec2 point;
out vec3 local;
void main() {
  vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  point=vec2(1.+pos.x,1.-pos.y)*550.;
  local=inverse(board)*vec3(point,1.);
  gl_Position=vec4(pos*2.-1.,0.,1.);
}`,P=`#version 300 es
precision highp float;
in vec2 point;
in vec3 local;
out vec4 result;
uniform sampler2D scene, printArt, matte;
uniform vec3 breeze;
const vec2 size=vec2(1100.,550.);
vec3 photo(vec2 p) {
  return textureLod(scene,p/size,0.).rgb;
}
float cut(vec2 p) {
  float a=textureLod(matte,p/550.-vec2(1.,0.),1.65).a;
  return smoothstep(.065,.695,a);
}

// Both sides of a moving rim must leave their old positions together.
// Feather into the fixed photograph outside the swept silhouette.
vec3 moveDetail(vec2 p, vec3 base, vec2 shift, float highlight) {
  float weight=max(cut(p),cut(p-shift));
  if(weight<.001) return base;
  return mix(base,photo(p-shift)*(1.+highlight),weight);
}

vec3 cover(vec2 p, vec2 uv, vec3 base) {
  vec2 artSize=vec2(384.,576.);
  vec2 d=min(uv,1.-uv)*artSize;
  vec2 corner=max(3.2-d,0.);
  float edge=length(corner);
  float alpha=1.-smoothstep(2.42,3.95,edge);
  vec3 ink=textureLod(printArt,uv,0.).rgb;

  // Sample low-frequency illumination from the actual cloth. Its
  // leaf shadows already account for the height of the front board.
  // Keep the old gilded rules and central emblem out of this signal.
  vec2 sweep=vec2(-3.3,1.95)*breeze.y+vec2(.48,.32)*breeze.z;
  float cloth=textureLod(scene,(p-sweep)/size,2.52).g;
  float lit=.254+.033*uv.x-.059*uv.y*uv.y;
  float shade=clamp((lit-cloth)*6.75,0.,1.);
  shade*=smoothstep(.46,.7,uv.x)*(1.-smoothstep(.919,.962,uv.x));
  shade*=smoothstep(.043,.097,d.y/576.);
  float grain=base.g-textureLod(scene,p/size,1.35).g;
  float fibre=smoothstep(.003,.039,base.g-base.r);
  float weave=clamp(grain*1.55,-.075,.09)*fibre;

  // Rolled binding, paper tooth and shallow relief on the gold print.
  float gold=smoothstep(.22,.50,ink.g)*smoothstep(.06,.27,ink.r-ink.b);
  vec2 stepUV=vec2(.60,-.78)/artSize;
  float bevel=textureLod(printArt,uv-stepUV,0.).g-textureLod(printArt,uv+stepUV,0.).g;
  vec3 tint=mix(vec3(1.085,1.054,1.02),vec3(1.34,1.22,1.065),uv.x);
  vec3 paper=mix(ink,vec3(dot(ink,vec3(.27,.61,.12))),.103)*tint;
  paper+=vec3(1.,.82,.51)*gold*(.062+.29*bevel);
  paper+=weave*(.21+paper*.63);
  paper+=vec3(.052,.044,.027)*(.24+uv.x);
  paper*=1.-shade*vec3(.38,.327,.245);
  float hinge=uv.x*artSize.x;
  paper*=.73+.27*smoothstep(0.,11.,hinge);
  paper+=vec3(.095,.074,.041)*exp(-.55*abs(hinge-5.));
  paper+=vec3(.24,.19,.115)*exp(-1.22*min(d.y,d.x));
  return mix(base,paper,alpha);
}

void main() {
  vec2 p=point;
  vec3 base=photo(p);
  vec2 uv=local.xy/local.z;
  if(all(greaterThanEqual(uv,vec2(0.))) && all(lessThanEqual(uv,vec2(1.)))) {
    result=vec4(cover(p,uv,base),1.);
    return;
  }

  if(p.y>466. && abs(p.x-739.)<24.) {
    float s=clamp((p.y-467.)/69.,0.,1.);
    float bend=s*s*(1.5-.5*s);
    float tip=5.1*breeze.x+.83*breeze.z;
    float x=tip*bend;
    // Foreshortening and a travelling highlight follow the same bend.
    float lift=-.6*tip*tip/69.*s*s*s;
    float glint=s*(.066*breeze.x+.045*breeze.z)*cos(1.12*s+.23*(p.x-739.));
    base=moveDetail(p,base,vec2(x,lift),glint);
  } else if(p.x>860. && p.y>89. && p.y<236.) {
    vec2 arm=p-vec2(1100.,215.);
    float flex=clamp(-arm.x/213.,0.,1.);
    float turn=.012*breeze.y*flex;
    float blade=smoothstep(6.,45.,abs(arm.y-.39*arm.x));
    float twist=blade*breeze.z*sin(.062*arm.x+.031*arm.y);
    vec2 shift=vec2(arm.y,-arm.x)*turn+vec2(.55,1.43)*twist;
    // The stem lies across the diagonal ledge. Let the leaf tips flex
    // freely, but keep the motion at that crossing parallel to the stone.
    vec2 tangent=vec2(1.,.39);
    float ledge=p.y-(104.+.39*(p.x-869.));
    vec2 along=tangent*(shift.x*.8+.34*twist);
    shift=mix(along,shift,smoothstep(1.,29.,abs(ledge)));
    float clear=smoothstep(1.,8.,p.x-825.-.658*(p.y-83.));
    base=moveDetail(p,base,shift*clear,clear*(.048*twist+.013*flex*breeze.y));
  }

  // Move only incident light on the stone. The upper edge of the
  // receiver excludes the sky, the branch, and the raised page block.
  float beyond=max(p.x-min(1000.,828.+.65*(p.y-82.)),p.y-(455.-.216*(p.x-710.)));
  if(p.x>792. && p.y>224. && beyond>0.) {
    float stone=smoothstep(0.,18.,beyond)*smoothstep(224.,248.,p.y)*smoothstep(792.,847.,p.x);
    vec2 sweep=vec2(-4.2,2.8)*breeze.y+vec2(1.2,.67)*breeze.z;
    float here=textureLod(scene,p/size,3.05).g;
    float moved=textureLod(scene,(p-sweep)/size,3.05).g;
    float delta=clamp((moved-here)/max(.32,here),-.21,.21);
    base*=1.+stone*delta*vec3(.88,.81,.67);
  }
  result=vec4(base,1.);
}`;async function M(t,o,r){if(navigator.connection?.saveData)return;let a=t.querySelector(".terrace"),s=t.querySelector(".book-face img"),c=matchMedia("(prefers-reduced-motion: reduce)");if(await Promise.all([a.decode(),s.decode()]),r.aborted)return;let n=document.createElement("canvas");n.width=n.height=a.naturalHeight,n.className="breeze",n.setAttribute("aria-hidden","true");let e=n.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1});if(!e)return;let i=e.createProgram();for(let[l,g]of[[e.VERTEX_SHADER,w],[e.FRAGMENT_SHADER,P]]){let d=e.createShader(l);if(e.shaderSource(d,g),e.compileShader(d),!e.getShaderParameter(d,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(d));e.attachShader(i,d),e.deleteShader(d)}if(e.linkProgram(i),!e.getProgramParameter(i,e.LINK_STATUS))throw Error(e.getProgramInfoLog(i));e.useProgram(i);function h(l,g,d,E=!1){e.activeTexture(e.TEXTURE0+g),e.bindTexture(e.TEXTURE_2D,e.createTexture()),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,E?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,d),E&&e.generateMipmap(e.TEXTURE_2D),e.uniform1i(e.getUniformLocation(i,l),g)}h("scene",0,a,!0),h("printArt",1,s),h("matte",2,z(),!0),e.uniformMatrix3fv(e.getUniformLocation(i,"board"),!1,o);let x=e.getUniformLocation(i,"breeze"),v=T(),p=0,u,m=!1;function b(l){e.uniform3fv(x,l),e.drawArrays(e.TRIANGLES,0,3)}function L(l){u=requestAnimationFrame(L),!(l-p<31)&&(b(v(Math.min(.052,(l-p)*.001))),p=l)}function f(){cancelAnimationFrame(u),!(r.aborted||n.hidden)&&!c.matches&&m&&!document.hidden&&(p=performance.now(),u=requestAnimationFrame(L))}b([0,0,0]),t.append(n);let y=new IntersectionObserver(([l])=>{m=l.isIntersecting,f()});y.observe(t),c.addEventListener("change",f,{signal:r}),document.addEventListener("visibilitychange",f,{signal:r}),n.addEventListener("webglcontextlost",()=>{n.hidden=!0,f()},{signal:r}),r.addEventListener("abort",()=>{y.disconnect(),cancelAnimationFrame(u),n.remove(),e.getExtension("WEBGL_lose_context")?.loseContext()},{once:!0})}function _(){let t=[584,127],o=[825,83],r=[998,346],a=[714,407],s=o[0]-r[0],c=o[1]-r[1],n=a[0]-r[0],e=a[1]-r[1],i=t[0]-o[0]+r[0]-a[0],h=t[1]-o[1]+r[1]-a[1],x=s*e-n*c,v=(i*e-n*h)/x,p=(s*h-i*c)/x;return[(1+v)*o[0]-t[0],(1+v)*o[1]-t[1],v,(1+p)*a[0]-t[0],(1+p)*a[1]-t[1],p,t[0],t[1],1]}function A(t,o,r){let a=Math.max(t*.5,o);return{side:a,left:(t-2*a)*r,top:(o-a)*.5}}function S(t,o){let r=t.querySelector(".book-face"),a=_(),[s,c,n,e,i,h,x,v]=a;function p(){let{width:m,height:b}=t.getBoundingClientRect();if(!m||!b)return;let L=Number(getComputedStyle(t).getPropertyValue("--anchor")),{side:f,left:y,top:l}=A(m,b,L),g=f/550;t.style.setProperty("--terrace-left",y+f+"px"),t.style.setProperty("--terrace-top",l+"px"),t.style.setProperty("--terrace-side",f+"px");let d=[s/384,c/384,0,n/384,e/576,i/576,0,h/576,0,0,1,0,x,v,0,1];r.style.transform="translate("+y+"px,"+l+"px) scale("+g+") matrix3d("+d.join(",")+")",r.hidden=!1}let u=new ResizeObserver(p);u.observe(t),o.addEventListener("abort",()=>u.disconnect(),{once:!0}),p(),M(t,a,o).catch(m=>console.warn("Still terrace",m))}export{S as bindCover,_ as coverProjection,A as terraceFit};
