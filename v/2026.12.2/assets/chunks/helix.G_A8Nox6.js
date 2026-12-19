import{a as pt,b as Mt,g as bt,m as At,L as wt,G as Ct,P as kt,I as Pt,d as Bt,D as St,N as Ut,c as Ft,O as Gt}from"./instance.CLvY3TMk.js";import{r as Z}from"./scene-helpers.Bhl_VU5l.js";import"./number.Bx7EVHc7.js";import"./target.FfaGmL8c.js";const Et=`
attribute vec4 aA;
attribute vec4 aB;
attribute vec4 aCol;
attribute float aKind;
varying vec2 vPx;
varying vec4 vA;
varying vec4 vB;
varying vec4 vCol;
varying float vKind;
void main() {
  vA = aA; vB = aB; vCol = aCol; vKind = aKind;
  vec2 p;
  if ( aKind < 0.5 ) {
    // rectangle: aA = x, y, w, h
    p = aA.xy + ( position.xy + 0.5 ) * aA.zw + position.xy * 2.0;
  } else if ( aKind < 1.5 ) {
    // stroke: aA = x0, y0, x1, y1; aB.x = width (round caps)
    vec2 d = aA.zw - aA.xy;
    float len = max( length( d ), 0.001 );
    vec2 t = d / len, n = vec2( -t.y, t.x );
    float r = aB.x * 0.5 + 1.0;
    p = aA.xy + t * ( ( position.x + 0.5 ) * ( len + 2.0 * r ) - r ) + n * position.y * 2.0 * r;
  } else {
    // disc / ring: aA = cx, cy, r; aB.x = ring width (0 = filled)
    p = aA.xy + position.xy * 2.0 * ( aA.z + 1.5 );
  }
  vPx = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( p, 0.0, 1.0 );
}`,_t=`
varying vec2 vPx;
varying vec4 vA;
varying vec4 vB;
varying vec4 vCol;
varying float vKind;
void main() {
  float d;
  if ( vKind < 0.5 ) {
    vec2 c = vA.xy + vA.zw * 0.5;
    vec2 q = abs( vPx - c ) - vA.zw * 0.5;
    d = length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 );
  } else if ( vKind < 1.5 ) {
    vec2 pa = vPx - vA.xy, ba = vA.zw - vA.xy;
    float h = clamp( dot( pa, ba ) / max( dot( ba, ba ), 0.0001 ), 0.0, 1.0 );
    d = length( pa - ba * h ) - vB.x * 0.5;
  } else {
    float r = length( vPx - vA.xy );
    d = vB.x > 0.0 ? abs( r - vA.z + vB.x * 0.5 ) - vB.x * 0.5 : r - vA.z;
  }
  float a = clamp( 0.5 - d, 0.0, 1.0 ) * vCol.a;
  if ( a <= 0.0 ) discard;
  gl_FragColor = vec4( vCol.rgb * a, a );
}`,Kt=`
attribute vec4 aG;
attribute vec4 aUv;
attribute vec4 aCol;
varying vec2 vUv;
varying vec4 vCol;
void main() {
  // aG = x, y (top-left), w, h; aUv = u0, v0, u1, v1
  vec2 f = position.xy + 0.5;
  vUv = mix( aUv.xy, aUv.zw, f );
  vCol = aCol;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( aG.xy + f * aG.zw, 0.0, 1.0 );
}`,Rt=`
uniform sampler2D uAtlas;
varying vec2 vUv;
varying vec4 vCol;
void main() {
  float a = texture2D( uAtlas, vUv ).a * vCol.a;
  if ( a <= 0.003 ) discard;
  gl_FragColor = vec4( vCol.rgb * a, a );
}`,ft="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-./:·%",T=64,tt=48,st=80,et=16,zt="'Antonio', 'Roboto Condensed', 'Arial Narrow', sans-serif",gt=()=>({transparent:!0,premultipliedAlpha:!0,depthTest:!1,depthWrite:!1,blending:Ut,side:St});function yt(B,G,r){const z=new kt(1,1),U=new Pt;U.index=z.index,U.setAttribute("position",z.getAttribute("position"));const c={};for(const[o,O]of Object.entries(B)){const E=new Bt(O,G[o]);E.setUsage(35048),U.setAttribute(o,E),c[o]=E}return U.instanceCount=0,{geometry:U,plane:z,attrs:c,max:r}}function jt({maxShapes:B=6e3,maxGlyphs:G=1500}={}){var $,rt;const r=new Float32Array(B*4),z=new Float32Array(B*4),U=new Float32Array(B*4),c=new Float32Array(B),o=yt({aA:r,aB:z,aCol:U,aKind:c},{aA:4,aB:4,aCol:4,aKind:1},B),O=new pt({vertexShader:Et,fragmentShader:_t,...gt()}),E=new Mt(o.geometry,O);E.frustumCulled=!1;const _=document.createElement("canvas");_.width=et*tt,_.height=Math.ceil(ft.length/et)*st;const K=new bt(_);K.premultiplyAlpha=!0,K.minFilter=At,K.magFilter=wt;const I=new Map;function nt(){const n=_.getContext("2d");n&&(n.clearRect(0,0,_.width,_.height),n.font=`400 ${T}px ${zt}`,n.fillStyle="#fff",n.textBaseline="alphabetic",[...ft].forEach((t,s)=>{const a=s%et*tt,e=Math.floor(s/et)*st;n.fillText(t,a+2,e+T),I.set(t,Math.min(tt-4,n.measureText(t).width)/T)}),I.set(" ",.25),K.needsUpdate=!0)}nt(),(rt=($=document.fonts)==null?void 0:$.load)==null||rt.call($,`400 ${T}px Antonio`).then(nt,()=>{});const L=new Float32Array(G*4),x=new Float32Array(G*4),R=new Float32Array(G*4),N=yt({aG:L,aUv:x,aCol:R},{aG:4,aUv:4,aCol:4},G),at=new pt({uniforms:{uAtlas:{value:K}},vertexShader:Kt,fragmentShader:Rt,...gt()}),W=new Mt(N.geometry,at);W.frustumCulled=!1,W.renderOrder=1;const q=new Ct;q.add(E,W);let H=0,D=0;function V(n,t,s,a){if(H>=B||a[3]<=0)return;const e=H*4;r[e]=t[0],r[e+1]=t[1],r[e+2]=t[2],r[e+3]=t[3],z[e]=s,z[e+1]=0,z[e+2]=0,z[e+3]=0,U[e]=a[0],U[e+1]=a[1],U[e+2]=a[2],U[e+3]=a[3],c[H]=n,H++}return{group:q,begin(){H=0,D=0},rect(n,t,s,a,e){s<0&&(n+=s,s=-s),a<0&&(t+=a,a=-a),s>0&&a>0&&V(0,[n,t,s,a],0,e)},line(n,t,s,a,e,l){V(1,[n,t,s,a],e,l)},curve(n,t,s,a){let[e,l]=n(0);for(let f=1;f<=t;f++){const[b,M]=n(f/t);V(1,[e,l,b,M],s,a),e=b,l=M}},disc(n,t,s,a){V(2,[n,t,s,0],0,a)},ring(n,t,s,a,e){V(2,[n,t,s,0],Math.max(.5,a),e)},text(n,t,s,a,e,l="left"){const f=String(n).toUpperCase();let b=0;for(const m of f)b+=(I.get(m)??.5)*a;let M=l==="center"?t-b/2:l==="right"?t-b:t;const y=a/T;for(const m of f){const d=ft.indexOf(m);if(d>=0&&D<G&&e[3]>0){const A=d%et*tt,P=Math.floor(d/et)*st,i=D*4;L[i]=M-2*y,L[i+1]=s-T*y,L[i+2]=tt*y,L[i+3]=st*y,x[i]=A/_.width,x[i+1]=1-P/_.height,x[i+2]=(A+tt)/_.width,x[i+3]=1-(P+st)/_.height,R[i]=e[0],R[i+1]=e[1],R[i+2]=e[2],R[i+3]=e[3],D++}M+=(I.get(m)??.5)*a}return b},end(){var n,t,s,a;o.geometry.instanceCount=H,N.geometry.instanceCount=D;for(const e of Object.values(o.attrs))e.needsUpdate=!0,(n=e.clearUpdateRanges)==null||n.call(e),(t=e.addUpdateRange)==null||t.call(e,0,H*e.itemSize);for(const e of Object.values(N.attrs))e.needsUpdate=!0,(s=e.clearUpdateRanges)==null||s.call(e),(a=e.addUpdateRange)==null||a.call(e,0,D*e.itemSize)},rotate(n,t){q.rotation.z=n?-Math.PI/2:0,q.position.set(0,n?t:0,0)},dispose(){o.geometry.dispose(),o.plane.dispose(),O.dispose(),N.geometry.dispose(),N.plane.dispose(),at.dispose(),K.dispose()}}}function Ot(B){const G=Math.sin(B*127.1+311.7)*43758.5453123;return G-Math.floor(G)}const ot=Math.PI*2,ht="ACGT",dt={A:"T",T:"A",C:"G",G:"C"},It=["ribbon","chain","lens","nodes","pairs"],Y=(B,G)=>[B[0],B[1],B[2],B[3]*G];function qt({params:B,colors:G}){const r=jt(),z=new Ft;z.add(r.group);const U=new Gt(0,1,0,1,-1,1),c={style:"ribbon",value:.5,busy:0,scroll_speed:.25,amplitude:.36,wavelength:1.6,thickness:1,alt_share:.3,mirror:!1,scales:!0,labels:"auto",orientation:"auto",number:null,seed:1},o={strands:[.6,.8,1,1],accents:[[1,.6,.2,1]],text:[.9,.9,.95,1],alt:[.9,.4,.2,1],frame:[.6,.62,.7,1],mirror:[.9,.9,.95,1],dark:[0,0,0,1]};let O=1,E=1,_=0,K=0,I=0;function nt(n,t){const s=Number(t);switch(n){case"style":It.includes(t)&&(c.style=t);break;case"value":Number.isFinite(s)&&(c.value=Math.max(0,Math.min(1,s)));break;case"busy":c.busy=t===!0||s>0?1:0;break;case"mirror":c.mirror=t===!0;break;case"scales":c.scales=t!==!1;break;case"orientation":c.orientation=["horizontal","vertical"].includes(t)?t:"auto";break;case"labels":c.labels=["letters","numbers","none","auto"].includes(t)?t:"auto";break;case"number":c.number=t==null||t===""||!Number.isFinite(s)?null:s;break;default:n in c&&Number.isFinite(s)&&(c[n]=s)}}for(const[n,t]of Object.entries(B))nt(n,t);function L(n){var t,s,a,e,l,f;o.strands=Z((t=n.strands)==null?void 0:t[0],o.strands),o.accents=((s=n.accents)!=null&&s.length?n.accents:[void 0]).map(b=>Z(b,[1,.6,.2,1])),o.text=Z((a=n.text)==null?void 0:a[0],o.text),o.alt=Z((e=n.alt)==null?void 0:e[0],o.alt),o.frame=Z((l=n.frame)==null?void 0:l[0],o.frame),o.mirror=Z((f=n.mirror)==null?void 0:f[0],o.mirror)}L(G);const x=n=>Ot(n+c.seed*1013),R=n=>o.accents[Math.floor(x(n)*o.accents.length)%o.accents.length],N=n=>o.accents[ht.indexOf(n)%o.accents.length];function at(n,t,s,a){const e=s/2,l=f=>n+t*Math.sin(ot*(f+a)/s);return{half:e,y1:l,y2:f=>2*n-l(f),lenses(f,b){const M=[];for(let y=Math.floor((f+a)/e)-1;;y++){const m=y*e-a;if(m>b)break;m+e>=f&&M.push({id:y,xa:m,xb:m+e,cx:m+e/2})}return M}}}function W(n,t,s,a,e){const l=Math.max(8,Math.round((s-t)/4));r.curve(f=>[t+(s-t)*f,n.y1(t+(s-t)*f)],l,a,e),r.curve(f=>[t+(s-t)*f,n.y2(t+(s-t)*f)],l,a,e)}function q(n,t,s,a,e,l){const b=Math.max(8,Math.min(13,(s-t)/9));r.rect(n-1.5,t,3,s-t,o.frame),r.rect(a>0?n-1.5:n-8.5,t,10,3,o.frame),r.rect(a>0?n-1.5:n-8.5,s-3,10,3,o.frame);for(let M=0;M<=5;M++){const y=t+(s-t)*M/5;r.rect(a>0?n-7:n+1.5,y-.75,5.5,1.5,o.frame);const m=Math.round(e+(l-e)*M/5);r.text(String(m).padStart(3,"0"),a>0?n-10:n+10,y+b*.35,b,o.frame,a>0?"right":"left")}for(let M=0;M<3;M++){const y=t+(s-t)*(.15+.3*M+.08*x(M*5+(a>0?1:2)));r.rect(a>0?n+3:n-9,y,6,(s-t)*.08,M===1?o.alt:o.strands)}}function H(n,t){const s=c.scales?Math.min(56,n*.1):0,a=s,e=n-s;(c.mirror?[[t*.27,t*.5],[t*.73,t*.5]]:[[t/2,t]]).forEach(([f,b],M)=>{const y=b*c.amplitude,m=Math.max(40,b*c.wavelength*.85),d=at(f,y,m,K*(m/2)),A=Math.max(2.5,b*.035)*c.thickness,P=M===1?o.mirror:o.strands;for(const i of d.lenses(a,e)){const p=i.id*7+M*1009,w=5+Math.floor(x(p)*5);for(let u=0;u<w;u++){const g=i.xa+d.half*(.14+.72*x(p*13+u));if(g<a+2||g>e-2)continue;const C=Math.max(2,d.half*(.025+.06*x(p*17+u))),S=Math.min(d.y1(g),d.y2(g)),k=Math.max(d.y1(g),d.y2(g)),F=k-S-A;if(F<6)continue;const j=F*(.15+.3*x(p*19+u))*(.45+.55*c.value),X=x(p*23+u)>.5;r.rect(g-C/2,X?S+A/2:k-A/2-j,C,j,R(p*29+u))}const h=Math.min(b*.16,d.half*.3),v=Math.abs(d.y1(i.cx)-d.y2(i.cx));if(i.cx>a+h&&i.cx<e-h&&v>h*1.7&&c.labels!=="none"){const u=1+Math.floor(x(p*31)*4),g=Math.floor(x(p*37)*10**u);r.rect(i.cx-h*.25*u-2,f-h*.5,h*.5*u+4,h,o.dark),r.text(String(g),i.cx,f+h*.36,h,o.text,"center")}}W(d,a,e,A,P)}),c.scales&&(q(s-8,t*.08,t*.92,1,0,100),q(n-s+8,t*.08,t*.92,-1,500,0))}function D(n,t){const s=t*.42*(.6+.4*Math.min(1,c.amplitude/.36)),a=Math.max(24,s*1.2*(c.wavelength/1.6)),e=a*.49,l=t/2,f=K*a,b=Math.max(2,t*.018)*c.thickness,M=c.labels==="auto"?"letters":c.labels,y=n*c.value;for(let m=Math.floor(f/a)-1;m*a-f<n+a;m++){const d=m*a-f+a/2;if(d<-a||d>n+a)continue;const A=m*11,i=Math.abs(d-y)<a/2?o.text:x(A+5)<c.alt_share?o.alt:o.strands,p=7+Math.floor(x(A)*5);for(let w=0;w<p;w++){const h=-.86+1.72*x(A*13+w),v=s*Math.sqrt(Math.max(0,1-h*h))*.9,u=d+h*e,g=Math.max(1.5,e*(.03+.08*x(A*17+w))),C=.55+.45*x(A*23+w);x(A*19+w)<.4?(r.rect(u-g/2,l-v,g,v*(.55+.4*x(A*29+w)),Y(i,C)),r.rect(u-g/2,l+v*(.1+.3*x(A*31+w)),g,v*.6,Y(i,C))):r.rect(u-g/2,l-v,g,v*2,Y(i,C))}if(r.curve(w=>[d+e*Math.cos(w*ot),l+s*Math.sin(w*ot)],48,b,i),M!=="none"){const w=Math.min(e*.42,t*.13);if(M==="letters"){let h="";for(let u=0;u<4;u++)h+=ht[Math.floor(x(A*41+u)*4)];const v=[...h].map(u=>dt[u]).join("");r.rect(d-e*.88,l-w*1.05,e*1.76,w*2.25,o.dark);for(const[u,g]of[[h,l-w*.08],[v,l+w*1]]){let C=d-w*.9;for(const S of u)C+=r.text(S,C,g,w,N(S))}}else{const h=String(Math.floor(x(A*43)*9e6)).padStart(6,"0"),v=Math.min(w,e*1.7/(h.length*.52));r.rect(d-e*.9,l-v*.6,e*1.8,v*1.2,o.dark),r.text(h,d,l+v*.36,v,o.text,"center")}}}}function V(n,t){const s=n/2,a=t/2,e=t*.78*(.6+.4*Math.min(1,c.amplitude/.36)),l=Math.min(n*.22,e*.75),f=Math.max(3,t*.022)*c.thickness,b=h=>r.curve(v=>{const u=s-l*1.18+l*2.36*v,g=(u-(s-l))/(2*l);return[u,a+h*(e/2)*Math.sin(Math.PI*g)]},64,f,o.strands),M=e*(.12+.1*Math.sin(I*7e-4));r.rect(s+l*.04,a-e/2+f/2,l*.11,M,R(3));const y=e*(.08+.32*c.value);r.rect(s-l*.13,a+e/2-f/2-y,l*.24,y,R(7)),b(-1),b(1);const m=c.number??Math.round(c.value*100),d=e*.42;r.text(String(m),s,a+d*.36,d,o.strands,"center");const A=l*1.32,P=t*.94,i=Math.max(6,t*.05),p=a-P/2;for(const h of[-1,1]){const v=s+h*A,u=h<0?v-i:v;r.rect(u,p,i,P,o.strands),r.rect(h<0?u:v-i*2.2,p,i*3.2,i,o.strands),r.rect(h<0?u:v-i*2.2,p+P-i,i*3.2,i,o.strands);const g=6,C=h<0?v+i*.35:v-i*1.35,S=(P-i*2.6)/g;for(let k=0;k<g;k++){const F=x(k*7+(h<0?1:2)+Math.floor(I/(c.busy?400:2200))*3);r.rect(C,p+i*1.3+k*S+1,i,S-2,F>.75?o.text:F>.4?o.strands:R(k))}}const w=s-A-i*1.5;if(w>t*.25){const h=Math.min(w*.62,t*.42);for(const v of[-1,1])for(const u of[0,1]){const g=a+(u?1:-1)*t*.24,C=t*.17,S=s+v*(A+i*1.5);for(let k=0;k<3;k++){const F=v>0?S+k*h:S-(k+1)*h;if(F>n||F+h<0)continue;const j=(v>0?100:200)+u*10+k,X=lt=>r.curve(it=>[F+h*it,g+lt*C*Math.sin(Math.PI*it)],24,f*.8,o.strands),J=F+h*(.3+.4*x(j));r.rect(J,g-C+f/2,h*.07,C*.5*x(j+1),R(j)),r.rect(F+h*.55,g+C*(.4-.2*x(j+2)),h*.1,C*.55,R(j+5)),X(-1),X(1);const ct=Math.floor(I/(c.busy?350:1800)+x(j+9)*7);r.text(String(Math.floor(x(j*3+ct)*99)),F+h/2,g+C*.36,C*.85,o.strands,"center")}}}}function ut(n,t){const s=c.mirror?[[t*.27,t*.46],[t*.73,t*.46]]:[[t/2,t]],a=n*c.value;s.forEach(([e,l],f)=>{const b=l*c.amplitude,M=Math.max(40,l*c.wavelength*1.9),y=at(e,b,M,K*(M/2)),m=y.half/4,d=Math.max(1.5,l*.014)*c.thickness,A=K*y.half,P=Math.max(2.5,l*.035)*(.7+.6*c.value),i=[];for(let p=Math.floor(A/m)-1;p*m-A<n+m;p++)i.push({x:p*m-A,id:p*3+f*997});for(const{x:p}of i)r.line(p,y.y1(p),p,y.y2(p),Math.max(1,d*.7),Y(o.frame,.7));W(y,0,n,d,f===1?o.mirror:o.strands);for(const{x:p,id:w}of i)[y.y1(p),y.y2(p)].forEach((h,v)=>{r.disc(p,h,P+1.2,o.dark),r.disc(p,h,P,R(w+v+1))});r.ring(a,e,l*.2,Math.max(2,d*1.3),o.text)}),c.mirror&&(r.rect(a-3,t*.27+t*.092,6,t*.46-t*.184,o.text),r.rect(a-8,t*.5-8,16,16,o.text))}function $(n,t){const s=t*.2,a=t*.8,e=t/2,l=Math.min(t*.13,30),f=Math.max(4,Math.round(n/Math.max(22,t*.24*(c.wavelength/1.6)))),b=n/f,M=(a-s)*.47*Math.min(1.06,c.amplitude/.36),y=Math.min(f-1,Math.floor(c.value*f));for(const m of[s,a])r.rect(0,m-1.5,n,3,o.frame);for(let m=0;m<f;m++){const d=b*(m+.5),A=m*13,P=ht[Math.floor(x(A)*4)],i=K*ot+m*(ot/10),p=Math.cos(i),w=Math.sin(i),h=w>0,v=b*.62*(.15+.85*Math.abs(w)),u=M*(.82+.18*Math.abs(p)),g=p<0,C=g?e+u:e-u,S=g?e-u:e+u,k=m===y,F=h?1:.6,j=k?o.text:N(P),X=k?o.text:N(dt[P]);[[C,e,j],[e,S,X]].forEach(([J,ct,lt],it)=>{for(let Q=0;Q<3;Q++){const mt=J+(ct-J)*Q/3,vt=J+(ct-J)*(Q+1)/3,xt=v*(.55+.45*x(A*7+Q+it*5));r.rect(d-xt/2,Math.min(mt,vt)+1,xt,Math.abs(vt-mt)-2,Y(lt,F))}}),r.rect(d-v/2-2,Math.min(C,S),1.5,Math.abs(S-C),Y(o.strands,F)),r.rect(d+v/2+.5,Math.min(C,S),1.5,Math.abs(S-C),Y(o.strands,F)),r.rect(d-1.5,s-7,3,7,o.frame),r.rect(d-1.5,a,3,7,o.frame),r.text(P,d,s-10,l,k?o.text:o.frame,"center"),r.text(dt[P],d,a+10+l*.75,l,k?o.text:o.frame,"center")}}const rt={ribbon:H,chain:D,lens:V,nodes:ut,pairs:$};return{scene:z,camera:U,seek(n){const t=Math.max(0,Math.min(250,n-_));_=n,I+=t,K+=t/1e3*c.scroll_speed*(c.busy?3:1);const s=c.orientation==="vertical"||c.orientation==="auto"&&E>O*1.2,a=s?E:O,e=s?O:E;r.rotate(s,E),r.begin(),rt[c.style](a,e),r.end()},resize(n,t){O=n,E=t,U.right=O,U.bottom=E,U.updateProjectionMatrix()},setParam:nt,setColors:L,dispose(){r.dispose()}}}export{qt as createScene};
