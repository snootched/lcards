var At=Object.defineProperty;var k=(B,G)=>At(B,"name",{value:G,configurable:true});import{S as Mt,b as gt,a8 as wt,a9 as Ct,L as kt,G as Pt,i as St,I as Bt,j as Ut,D as Ft,m as Gt,u as Et,O as _t}from"./three.module-uXpSH0Zn.js";import{r as tt}from"./scene-helpers-DKqLr9K0.js";const Kt=`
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
}`,Rt=`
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
}`,jt=`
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
}`,zt=`
uniform sampler2D uAtlas;
varying vec2 vUv;
varying vec4 vCol;
void main() {
  float a = texture2D( uAtlas, vUv ).a * vCol.a;
  if ( a <= 0.003 ) discard;
  gl_FragColor = vec4( vCol.rgb * a, a );
}`,ht="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-./:·%",et=64,nt=48,rt=80,at=16,Ot="'Antonio', 'Roboto Condensed', 'Arial Narrow', sans-serif",yt=k(()=>({transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,blending:Gt,side:Ft}),"material");function bt(B,G,s){const I=new St(1,1),E=new Bt;E.index=I.index,E.setAttribute("position",I.getAttribute("position"));const r={};for(const[a,L]of Object.entries(B)){const R=new Ut(L,G[a]);R.setUsage(35048),E.setAttribute(a,R),r[a]=R}return E.instanceCount=0,{geometry:E,plane:I,attrs:r,max:s}}k(bt,"batchGeometry");function It({maxShapes:B=6e3,maxGlyphs:G=1500}={}){const s=new Float32Array(B*4),I=new Float32Array(B*4),E=new Float32Array(B*4),r=new Float32Array(B),a=bt({aA:s,aB:I,aCol:E,aKind:r},{aA:4,aB:4,aCol:4,aKind:1},B),L=new Mt({vertexShader:Kt,fragmentShader:Rt,...yt()}),R=new gt(a.geometry,L);R.frustumCulled=false;const j=document.createElement("canvas");j.width=at*nt,j.height=Math.ceil(ht.length/at)*rt;const z=new wt(j);z.premultiplyAlpha=true,z.minFilter=Ct,z.magFilter=kt;const N=new Map;function st(){const u=j.getContext("2d");u&&(u.clearRect(0,0,j.width,j.height),u.font=`400 ${et}px ${Ot}`,u.fillStyle="#fff",u.textBaseline="alphabetic",[...ht].forEach((C,e)=>{const t=e%at*nt,n=Math.floor(e/at)*rt;u.fillText(C,t+2,n+et),N.set(C,Math.min(nt-4,u.measureText(C).width)/et)}),N.set(" ",.25),z.needsUpdate=true)}k(st,"drawAtlas"),st(),document.fonts?.load?.(`400 ${et}px Antonio`).then(st,()=>{});const V=new Float32Array(G*4),M=new Float32Array(G*4),O=new Float32Array(G*4),D=bt({aG:V,aUv:M,aCol:O},{aG:4,aUv:4,aCol:4},G),ot=new Mt({uniforms:{uAtlas:{value:z}},vertexShader:jt,fragmentShader:zt,...yt()}),J=new gt(D.geometry,ot);J.frustumCulled=false,J.renderOrder=1;const W=new Pt;W.add(R,J);let q=0,Y=0;function $(u,C,e,t){if(q>=B||t[3]<=0)return;const n=q*4;s[n]=C[0],s[n+1]=C[1],s[n+2]=C[2],s[n+3]=C[3],I[n]=e,I[n+1]=0,I[n+2]=0,I[n+3]=0,E[n]=t[0],E[n+1]=t[1],E[n+2]=t[2],E[n+3]=t[3],r[q]=u,q++}return k($,"push"),{group:W,begin(){q=0,Y=0},rect(u,C,e,t,n){e<0&&(u+=e,e=-e),t<0&&(C+=t,t=-t),e>0&&t>0&&$(0,[u,C,e,t],0,n)},line(u,C,e,t,n,o){$(1,[u,C,e,t],n,o)},curve(u,C,e,t){let[n,o]=u(0);for(let c=1;c<=C;c++){const[i,f]=u(c/C);$(1,[n,o,i,f],e,t),n=i,o=f}},disc(u,C,e,t){$(2,[u,C,e,0],0,t)},ring(u,C,e,t,n){$(2,[u,C,e,0],Math.max(.5,t),n)},text(u,C,e,t,n,o="left"){const c=String(u).toUpperCase();let i=0;for(const y of c)i+=(N.get(y)??.5)*t;let f=o==="center"?C-i/2:o==="right"?C-i:C;const S=t/et;for(const y of c){const A=ht.indexOf(y);if(A>=0&&Y<G&&n[3]>0){const x=A%at*nt,h=Math.floor(A/at)*rt,d=Y*4;V[d]=f-2*S,V[d+1]=e-et*S,V[d+2]=nt*S,V[d+3]=rt*S,M[d]=x/j.width,M[d+1]=1-h/j.height,M[d+2]=(x+nt)/j.width,M[d+3]=1-(h+rt)/j.height,O[d]=n[0],O[d+1]=n[1],O[d+2]=n[2],O[d+3]=n[3],Y++}f+=(N.get(y)??.5)*t}return i},end(){a.geometry.instanceCount=q,D.geometry.instanceCount=Y;for(const u of Object.values(a.attrs))u.needsUpdate=true,u.clearUpdateRanges?.(),u.addUpdateRange?.(0,q*u.itemSize);for(const u of Object.values(D.attrs))u.needsUpdate=true,u.clearUpdateRanges?.(),u.addUpdateRange?.(0,Y*u.itemSize)},rotate(u,C){W.rotation.z=u?-Math.PI/2:0,W.position.set(0,u?C:0,0)},dispose(){a.geometry.dispose(),a.plane.dispose(),L.dispose(),D.geometry.dispose(),D.plane.dispose(),ot.dispose(),z.dispose()}}}k(It,"createFlatKit");function Ht(B){const G=Math.sin(B*127.1+311.7)*43758.5453123;return G-Math.floor(G)}k(Ht,"hash");const ct=Math.PI*2,dt="ACGT",ut={A:"T",T:"A",C:"G",G:"C"},Lt=["ribbon","chain","lens","nodes","pairs"],X=k((B,G)=>[B[0],B[1],B[2],B[3]*G],"fade");function Vt({params:B,colors:G}){const s=It(),I=new Et;I.add(s.group);const E=new _t(0,1,0,1,-1,1),r={style:"ribbon",value:.5,busy:0,scroll_speed:.25,amplitude:.36,wavelength:1.6,thickness:1,alt_share:.3,mirror:false,scales:true,labels:"auto",orientation:"auto",number:null,seed:1},a={strands:[.6,.8,1,1],accents:[[1,.6,.2,1]],text:[.9,.9,.95,1],alt:[.9,.4,.2,1],frame:[.6,.62,.7,1],mirror:[.9,.9,.95,1],dark:[0,0,0,1]};let L=1,R=1,j=0,z=0,N=0;function st(e,t){const n=Number(t);switch(e){case"style":Lt.includes(t)&&(r.style=t);break;case"value":Number.isFinite(n)&&(r.value=Math.max(0,Math.min(1,n)));break;case"busy":r.busy=t===true||n>0?1:0;break;case"mirror":r.mirror=t===true;break;case"scales":r.scales=t!==false;break;case"orientation":r.orientation=["horizontal","vertical"].includes(t)?t:"auto";break;case"labels":r.labels=["letters","numbers","none","auto"].includes(t)?t:"auto";break;case"number":r.number=t==null||t===""||!Number.isFinite(n)?null:n;break;default:e in r&&Number.isFinite(n)&&(r[e]=n)}}k(st,"setParam");for(const[e,t]of Object.entries(B))st(e,t);function V(e){a.strands=tt(e.strands?.[0],a.strands),a.accents=(e.accents?.length?e.accents:[void 0]).map(t=>tt(t,[1,.6,.2,1])),a.text=tt(e.text?.[0],a.text),a.alt=tt(e.alt?.[0],a.alt),a.frame=tt(e.frame?.[0],a.frame),a.mirror=tt(e.mirror?.[0],a.mirror)}k(V,"setColors"),V(G);const M=k(e=>Ht(e+r.seed*1013),"seeded"),O=k(e=>a.accents[Math.floor(M(e)*a.accents.length)%a.accents.length],"accent"),D=k(e=>a.accents[dt.indexOf(e)%a.accents.length],"baseColor");function ot(e,t,n,o){const c=n/2,i=k(f=>e+t*Math.sin(ct*(f+o)/n),"y1");return{half:c,y1:i,y2:k(f=>2*e-i(f),"y2"),lenses(f,S){const y=[];for(let A=Math.floor((f+o)/c)-1;;A++){const x=A*c-o;if(x>S)break;x+c>=f&&y.push({id:A,xa:x,xb:x+c,cx:x+c/2})}return y}}}k(ot,"helix");function J(e,t,n,o,c){const i=Math.max(8,Math.round((n-t)/4));s.curve(f=>[t+(n-t)*f,e.y1(t+(n-t)*f)],i,o,c),s.curve(f=>[t+(n-t)*f,e.y2(t+(n-t)*f)],i,o,c)}k(J,"strands");function W(e,t,n,o,c,i){const S=Math.max(8,Math.min(13,(n-t)/9));s.rect(e-1.5,t,3,n-t,a.frame),s.rect(o>0?e-1.5:e-8.5,t,10,3,a.frame),s.rect(o>0?e-1.5:e-8.5,n-3,10,3,a.frame);for(let y=0;y<=5;y++){const A=t+(n-t)*y/5;s.rect(o>0?e-7:e+1.5,A-.75,5.5,1.5,a.frame);const x=Math.round(c+(i-c)*y/5);s.text(String(x).padStart(3,"0"),o>0?e-10:e+10,A+S*.35,S,a.frame,o>0?"right":"left")}for(let y=0;y<3;y++){const A=t+(n-t)*(.15+.3*y+.08*M(y*5+(o>0?1:2)));s.rect(o>0?e+3:e-9,A,6,(n-t)*.08,y===1?a.alt:a.strands)}}k(W,"scale");function q(e,t){const n=r.scales?Math.min(56,e*.1):0,o=n,c=e-n;(r.mirror?[[t*.27,t*.5],[t*.73,t*.5]]:[[t/2,t]]).forEach(([f,S],y)=>{const A=S*r.amplitude,x=Math.max(40,S*r.wavelength*.85),h=ot(f,A,x,z*(x/2)),d=Math.max(2.5,S*.035)*r.thickness,K=y===1?a.mirror:a.strands;for(const v of h.lenses(o,c)){const g=v.id*7+y*1009,w=5+Math.floor(M(g)*5);for(let m=0;m<w;m++){const b=v.xa+h.half*(.14+.72*M(g*13+m));if(b<o+2||b>c-2)continue;const P=Math.max(2,h.half*(.025+.06*M(g*17+m))),F=Math.min(h.y1(b),h.y2(b)),U=Math.max(h.y1(b),h.y2(b)),_=U-F-d;if(_<6)continue;const H=_*(.15+.3*M(g*19+m))*(.45+.55*r.value),Q=M(g*23+m)>.5;s.rect(b-P/2,Q?F+d/2:U-d/2-H,P,H,O(g*29+m))}const l=Math.min(S*.16,h.half*.3),p=Math.abs(h.y1(v.cx)-h.y2(v.cx));if(v.cx>o+l&&v.cx<c-l&&p>l*1.7&&r.labels!=="none"){const m=1+Math.floor(M(g*31)*4),b=Math.floor(M(g*37)*10**m);s.rect(v.cx-l*.25*m-2,f-l*.5,l*.5*m+4,l,a.dark),s.text(String(b),v.cx,f+l*.36,l,a.text,"center")}}J(h,o,c,d,K)}),r.scales&&(W(n-8,t*.08,t*.92,1,0,100),W(e-n+8,t*.08,t*.92,-1,500,0))}k(q,"ribbon");function Y(e,t){const n=t*.42*(.6+.4*Math.min(1,r.amplitude/.36)),o=Math.max(24,n*1.2*(r.wavelength/1.6)),c=o*.49,i=t/2,f=z*o,S=Math.max(2,t*.018)*r.thickness,y=r.labels==="auto"?"letters":r.labels,A=e*r.value;for(let x=Math.floor(f/o)-1;x*o-f<e+o;x++){const h=x*o-f+o/2;if(h<-o||h>e+o)continue;const d=x*11,v=Math.abs(h-A)<o/2?a.text:M(d+5)<r.alt_share?a.alt:a.strands,g=7+Math.floor(M(d)*5);for(let w=0;w<g;w++){const l=-.86+1.72*M(d*13+w),p=n*Math.sqrt(Math.max(0,1-l*l))*.9,m=h+l*c,b=Math.max(1.5,c*(.03+.08*M(d*17+w))),P=.55+.45*M(d*23+w);M(d*19+w)<.4?(s.rect(m-b/2,i-p,b,p*(.55+.4*M(d*29+w)),X(v,P)),s.rect(m-b/2,i+p*(.1+.3*M(d*31+w)),b,p*.6,X(v,P))):s.rect(m-b/2,i-p,b,p*2,X(v,P))}if(s.curve(w=>[h+c*Math.cos(w*ct),i+n*Math.sin(w*ct)],48,S,v),y!=="none"){const w=Math.min(c*.42,t*.13);if(y==="letters"){let l="";for(let m=0;m<4;m++)l+=dt[Math.floor(M(d*41+m)*4)];const p=[...l].map(m=>ut[m]).join("");s.rect(h-c*.88,i-w*1.05,c*1.76,w*2.25,a.dark);for(const[m,b]of[[l,i-w*.08],[p,i+w*1]]){let P=h-w*.9;for(const F of m)P+=s.text(F,P,b,w,D(F))}}else{const l=String(Math.floor(M(d*43)*9e6)).padStart(6,"0"),p=Math.min(w,c*1.7/(l.length*.52));s.rect(h-c*.9,i-p*.6,c*1.8,p*1.2,a.dark),s.text(l,h,i+p*.36,p,a.text,"center")}}}}k(Y,"chain");function $(e,t){const n=e/2,o=t/2,c=t*.78*(.6+.4*Math.min(1,r.amplitude/.36)),i=Math.min(e*.22,c*.75),f=Math.max(3,t*.022)*r.thickness,S=k(l=>s.curve(p=>{const m=n-i*1.18+i*2.36*p,b=(m-(n-i))/(2*i);return[m,o+l*(c/2)*Math.sin(Math.PI*b)]},64,f,a.strands),"arc"),y=c*(.12+.1*Math.sin(N*7e-4));s.rect(n+i*.04,o-c/2+f/2,i*.11,y,O(3));const A=c*(.08+.32*r.value);s.rect(n-i*.13,o+c/2-f/2-A,i*.24,A,O(7)),S(-1),S(1);const x=r.number??Math.round(r.value*100),h=c*.42;s.text(String(x),n,o+h*.36,h,a.strands,"center");const d=i*1.32,K=t*.94,v=Math.max(6,t*.05),g=o-K/2;for(const l of[-1,1]){const p=n+l*d,m=l<0?p-v:p;s.rect(m,g,v,K,a.strands),s.rect(l<0?m:p-v*2.2,g,v*3.2,v,a.strands),s.rect(l<0?m:p-v*2.2,g+K-v,v*3.2,v,a.strands);const b=6,P=l<0?p+v*.35:p-v*1.35,F=(K-v*2.6)/b;for(let U=0;U<b;U++){const _=M(U*7+(l<0?1:2)+Math.floor(N/(r.busy?400:2200))*3);s.rect(P,g+v*1.3+U*F+1,v,F-2,_>.75?a.text:_>.4?a.strands:O(U))}}const w=n-d-v*1.5;if(w>t*.25){const l=Math.min(w*.62,t*.42);for(const p of[-1,1])for(const m of[0,1]){const b=o+(m?1:-1)*t*.24,P=t*.17,F=n+p*(d+v*1.5);for(let U=0;U<3;U++){const _=p>0?F+U*l:F-(U+1)*l;if(_>e||_+l<0)continue;const H=(p>0?100:200)+m*10+U,Q=k(ft=>s.curve(lt=>[_+l*lt,b+ft*P*Math.sin(Math.PI*lt)],24,f*.8,a.strands),"lensArc"),Z=_+l*(.3+.4*M(H));s.rect(Z,b-P+f/2,l*.07,P*.5*M(H+1),O(H)),s.rect(_+l*.55,b+P*(.4-.2*M(H+2)),l*.1,P*.55,O(H+5)),Q(-1),Q(1);const it=Math.floor(N/(r.busy?350:1800)+M(H+9)*7);s.text(String(Math.floor(M(H*3+it)*99)),_+l/2,b+P*.36,P*.85,a.strands,"center")}}}}k($,"lens");function mt(e,t){const n=r.mirror?[[t*.27,t*.46],[t*.73,t*.46]]:[[t/2,t]],o=e*r.value;n.forEach(([c,i],f)=>{const S=i*r.amplitude,y=Math.max(40,i*r.wavelength*1.9),A=ot(c,S,y,z*(y/2)),x=A.half/4,h=Math.max(1.5,i*.014)*r.thickness,d=z*A.half,K=Math.max(2.5,i*.035)*(.7+.6*r.value),v=[];for(let g=Math.floor(d/x)-1;g*x-d<e+x;g++)v.push({x:g*x-d,id:g*3+f*997});for(const{x:g}of v)s.line(g,A.y1(g),g,A.y2(g),Math.max(1,h*.7),X(a.frame,.7));J(A,0,e,h,f===1?a.mirror:a.strands);for(const{x:g,id:w}of v)[A.y1(g),A.y2(g)].forEach((l,p)=>{s.disc(g,l,K+1.2,a.dark),s.disc(g,l,K,O(w+p+1))});s.ring(o,c,i*.2,Math.max(2,h*1.3),a.text)}),r.mirror&&(s.rect(o-3,t*.27+t*.092,6,t*.46-t*.184,a.text),s.rect(o-8,t*.5-8,16,16,a.text))}k(mt,"nodes");function u(e,t){const n=t*.2,o=t*.8,c=t/2,i=Math.min(t*.13,30),f=Math.max(4,Math.round(e/Math.max(22,t*.24*(r.wavelength/1.6)))),S=e/f,y=(o-n)*.47*Math.min(1.06,r.amplitude/.36),A=Math.min(f-1,Math.floor(r.value*f));for(const x of[n,o])s.rect(0,x-1.5,e,3,a.frame);for(let x=0;x<f;x++){const h=S*(x+.5),d=x*13,K=dt[Math.floor(M(d)*4)],v=z*ct+x*(ct/10),g=Math.cos(v),w=Math.sin(v),l=w>0,p=S*.62*(.15+.85*Math.abs(w)),m=y*(.82+.18*Math.abs(g)),b=g<0,P=b?c+m:c-m,F=b?c-m:c+m,U=x===A,_=l?1:.6,H=U?a.text:D(K),Q=U?a.text:D(ut[K]);[[P,c,H],[c,F,Q]].forEach(([Z,it,ft],lt)=>{for(let T=0;T<3;T++){const vt=Z+(it-Z)*T/3,xt=Z+(it-Z)*(T+1)/3,pt=p*(.55+.45*M(d*7+T+lt*5));s.rect(h-pt/2,Math.min(vt,xt)+1,pt,Math.abs(xt-vt)-2,X(ft,_))}}),s.rect(h-p/2-2,Math.min(P,F),1.5,Math.abs(F-P),X(a.strands,_)),s.rect(h+p/2+.5,Math.min(P,F),1.5,Math.abs(F-P),X(a.strands,_)),s.rect(h-1.5,n-7,3,7,a.frame),s.rect(h-1.5,o,3,7,a.frame),s.text(K,h,n-10,i,U?a.text:a.frame,"center"),s.text(ut[K],h,o+10+i*.75,i,U?a.text:a.frame,"center")}}k(u,"pairs");const C={ribbon:q,chain:Y,lens:$,nodes:mt,pairs:u};return{scene:I,camera:E,seek(e){const t=Math.max(0,Math.min(250,e-j));j=e,N+=t,z+=t/1e3*r.scroll_speed*(r.busy?3:1);const n=r.orientation==="vertical"||r.orientation==="auto"&&R>L*1.2,o=n?R:L,c=n?L:R;s.rotate(n,R),s.begin(),C[r.style](o,c),s.end()},resize(e,t){L=e,R=t,E.right=L,E.bottom=R,E.updateProjectionMatrix()},setParam:st,setColors:V,dispose(){s.dispose()}}}k(Vt,"createScene");export{Vt as createScene};
//# sourceMappingURL=helix-9rRwGamK.js.map
