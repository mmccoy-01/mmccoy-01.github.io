var y=2*Math.PI,w=t=>Math.max(0,Math.min(1,t));function P(t){let e=w(t);return e*e*(3-2*e)}function C(t=Math.random){let e=new Float32Array(64),T=Array.from({length:5},()=>t()*y),A=[24+t()*8,33+t()*9];function r(h,n,p,v,E,m,o,i,c){let s=h*8;e[s]=n,e[s+1]=p,e[s+2]=v,e[s+3]=E,e[s+4]=m,e[s+5]=o,e[s+6]=i,e[s+7]=c}return(h,n,p,v=null)=>{let E=v?.[2]??0,m=E+(v?.[0]??1);for(let o=0;o<2;o++){let i=T[o],c=Math.max(0,h-(n?o?6.6:0:o?8.4:1.6)),s=n?A[o]*.76:A[o],x=c%s,I=Math.floor(c/s),u=i+I*2.39,f=w(x/(7.5+1.3*Math.sin(u))),M=P(f*7)*P((1-f)*7),d=Math.sin(f*Math.PI)**2,a=f*y,_=d*(.94+.1*Math.sin(u+a*2)),R=n?o?Math.min(.957,m-.055):Math.max(.178,E+.055):o?.973:.465,L=n?o?.276:.2705:o?.368:.437,S=(n?.231:o?.173:.116)*(o?-1:1),b=R+S*(_+M*.071*Math.sin(a*3+u)),U=y*(6.25*h+.18*Math.sin(h*4.3+i))+i,X=1-.87*P((Math.sin(3.7*x+u)-.49)*2),B=(n?.58:.5)+(n?.42:.5)*Math.sin(U)*X,D=.96-.13*Math.sin(h*1.32+i)**8,G=Math.round(7*(D+(B-D)*M)),V=.51*Math.sin(2*a)+.14*Math.sin(5*a+u)+.04*Math.cos(U),z=L+(n?.053:.111)*(M*(V-.23)+(o?1.3:.32)*_),F=(f<.5?1:-1)*(o?-1:1),N=(n?.019:.0195)*(.91+.15*M),H=M*(.32*Math.cos(a*2)+.18*Math.cos(5*a+u)),k=o*2+(Math.abs(f-.5)<.112?0:1);r(o,b,z,F*N/p,N,H,.81+.15*M,G,k)}for(let o=0;o<3;o++){let i=T[o+2],c=h*(.83+.17*o)+i,s=Math.floor(c),x=P((c-s-.68)/.32),I=Math.sin(s*2.41+i),u=I+(Math.sin((s+1)*2.41+i)-I)*x,f=(n?.29+o*.254:.47+o*.174)+(n?.057:.029)*(u+.14*Math.sin(c*8)),M=n?.409+o*.018:.675+o*.052,d=(n?.017:.032)*(1+.31*Math.sin(c*4.31)+.12*Math.cos(c*9.7)+.53*x*(1-x)),a=n?.0135:.007,_=(n?.67:.36)+(n?.33:.58)*P(.5+.7*Math.sin(c*.86+i)),R=a/p*(Math.cos(s*2.41+i)<0?-1:1),L=Math.round(3.5+3.5*Math.sin(73*c));r(2+o,f,M-d,R,a,.2*u,_,L,4),r(5+o,f,M+d+.001*Math.sin(c*6),R,-a,0,_*.19,L,4)}return e}}var K=`#version 300 es
precision highp float;
uniform vec4 flight[16];
uniform vec4 crop;
out vec2 uv;
out float opacity;
void main() {
  vec4 origin=flight[2*gl_InstanceID];
  vec4 pose=flight[2*gl_InstanceID+1];
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 q=corner-.5;
  float c=cos(pose.x), s=sin(pose.x);
  vec2 point=origin.xy+origin.zw*(mat2(c,s,-s,c)*q);
  vec2 screen=(point-crop.zw)/crop.xy;
  gl_Position=vec4(screen*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  uv=(pose.zw+corner)/vec2(8.,5.);
  opacity=pose.y;
}`,Y=`#version 300 es
precision highp float;
uniform sampler2D atlas;
in vec2 uv;
in float opacity;
out vec4 result;
void main() {
  vec4 wing=texture(atlas,uv);
  // Preserve sunlit wing edges as the tiny shapes shrink into mip levels.
  float glint=uv.y>.8 ? 1.55 : 1.14;
  result=vec4(min(wing.rgb*glint,vec3(wing.a)),wing.a)*opacity;
}`;function q(t,e,T,A){let r=t.createProgram();if(t.attachShader(r,T(t,t.VERTEX_SHADER,K)),t.attachShader(r,T(t,t.FRAGMENT_SHADER,Y)),t.linkProgram(r),!t.getProgramParameter(r,t.LINK_STATUS))throw Error(t.getProgramInfoLog(r));let h=t.getUniformLocation(r,"flight[0]"),n=t.getUniformLocation(r,"crop"),p=t.createVertexArray(),v=C();return t.useProgram(r),t.activeTexture(t.TEXTURE7),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,A),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.generateMipmap(t.TEXTURE_2D),t.uniform1i(t.getUniformLocation(r,"atlas"),7),t.activeTexture(t.TEXTURE1),t.useProgram(e),(E,m,o)=>{t.useProgram(r),t.bindVertexArray(p),t.uniform4fv(n,o),t.uniform4fv(h,v(E,m[0]<1,m[0],o)),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,8),t.disable(t.BLEND),t.bindVertexArray(null),t.useProgram(e)}}export{C as gardenFlight,q as pollinators};
