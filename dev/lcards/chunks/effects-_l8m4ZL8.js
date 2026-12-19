var Tt=Object.defineProperty;var b=(e,t)=>Tt(e,"name",{value:t,configurable:true});import{aR as Ft,aS as _t,L as Be,as as Et,aT as Ht,aU as jt,a6 as Rt,a5 as ft,j as Z,G as Ue,aO as ht,i as ce,a as be,aB as Pt,E as Wt,ax as qt,n as Ge,e as pt,M as ue,$ as N,J as Ne,V as R,H as $e,z as mt,aV as Dt,q as Bt,t as Nt,A as vt,N as Ke,r as $t,b as It,F as he,U as Vt,D as Ut}from"./three.module--5r-bcdV.js";import{N as Gt,s as me}from"./noise-glsl-eme56zYi.js";import{s as ye}from"./scene-helpers-DLBX98yh.js";import{b as Xe,n,i as pe,s as V,D as ie,F as Ee,p as bt}from"./lines-BWAYe366.js";import{ey as Y,d2 as Kt}from"./lcards-main-I94FrSAC.js";import{M as He,b as ot}from"./index-Cu59czfr.js";import{a as gt,O as Xt}from"./diagram-29tJ_-I8.js";import{B as Yt}from"./borg-face-glsl-BeJLy1Yp.js";const ne=b(e=>`${e>>>0}u`,"u32"),wt=668265263,xt=8,Zt=`
float lcHash3( ivec3 p ) {
  uint h = ( ( uint( p.x ) * ${ne(Y.X)} ) ^ ( uint( p.y ) * ${ne(Y.Y)} ) ^ ( uint( p.z ) * ${ne(wt)} ) ) + ${ne(Y.S)};
  h ^= h >> 16u;
  h *= ${ne(Y.M1)};
  h ^= h >> 15u;
  h *= ${ne(Y.M2)};
  h ^= h >> 16u;
  // -1 .. 1
  return float( h ) / 2147483648.0 - 1.0;
}

float lcNoise3( ivec3 cell, vec3 local ) {
  vec3 fl = floor( local );
  ivec3 i = cell + ivec3( fl );
  vec3 f = local - fl;
  vec3 u = f * f * ( 3.0 - 2.0 * f );
  float x00 = mix( lcHash3( i ), lcHash3( i + ivec3( 1, 0, 0 ) ), u.x );
  float x10 = mix( lcHash3( i + ivec3( 0, 1, 0 ) ), lcHash3( i + ivec3( 1, 1, 0 ) ), u.x );
  float x01 = mix( lcHash3( i + ivec3( 0, 0, 1 ) ), lcHash3( i + ivec3( 1, 0, 1 ) ), u.x );
  float x11 = mix( lcHash3( i + ivec3( 0, 1, 1 ) ), lcHash3( i + ivec3( 1, 1, 1 ) ), u.x );
  return mix( mix( x00, x10, u.y ), mix( x01, x11, u.y ), u.z );
}

// fBm, about -1 .. 1 (each octave doubles the frequency, halves the amplitude)
float lcFbm3( ivec3 cell, vec3 local, int octaves ) {
  float value = 0.0;
  float amplitude = 0.5;
  float total = 0.0;
  for ( int k = 0; k < ${xt}; k++ ) {
    if ( k >= octaves ) break;
    value += amplitude * lcNoise3( cell, local );
    total += amplitude;
    amplitude *= 0.5;
    cell *= 2;
    local *= 2.0;
  }
  return value / max( total, 1e-6 );
}
`,Se=64,Jt=4,Qt=4;function ea(e,t,o){let a=((Math.imul(e,Y.X)^Math.imul(t,Y.Y)^Math.imul(o,wt))>>>0)+Y.S>>>0;return a^=a>>>16,a=Math.imul(a,Y.M1)>>>0,a^=a>>>15,a=Math.imul(a,Y.M2)>>>0,a^=a>>>16,(a>>>0)/4294967296}b(ea,"hash01");function ta(e=Se){const t=new Float32Array(e*e*e);let o=0;for(let l=0,f=Jt,r=.5;l<Qt;l++,f*=2,r*=.5){const d=Math.min(f,e),i=new Float32Array(d*d*d);for(let m=0;m<d;m++)for(let v=0;v<d;v++)for(let u=0;u<d;u++)i[u+d*(v+d*m)]=ea(u,v,m+l*1013);const x=new Int32Array(e),p=new Int32Array(e),M=new Float32Array(e);for(let m=0;m<e;m++){const v=m/e*d,u=Math.floor(v),S=v-u;x[m]=u%d,p[m]=(u+1)%d,M[m]=S*S*(3-2*S)}for(let m=0;m<e;m++){const v=x[m]*d*d,u=p[m]*d*d,S=M[m];for(let k=0;k<e;k++){const c=x[k]*d,y=p[k]*d,O=M[k],T=e*(k+e*m);for(let C=0;C<e;C++){const g=x[C],_=p[C],P=M[C],U=i[g+c+v]+(i[_+c+v]-i[g+c+v])*P,j=i[g+y+v]+(i[_+y+v]-i[g+y+v])*P,J=i[g+c+u]+(i[_+c+u]-i[g+c+u])*P,E=i[g+y+u]+(i[_+y+u]-i[g+y+u])*P,I=U+(j-U)*O,ae=J+(E-J)*O;t[C+T]+=r*(I+(ae-I)*S)}}}o+=r}const a=new Uint8Array(t.length);for(let l=0;l<t.length;l++)a[l]=Math.round(t[l]/o*255);return a}b(ta,"noiseVolume");let je=null;function aa(){if(je)return je;const e=new Ft(ta(),Se,Se,Se);return e.format=_t,e.minFilter=e.magFilter=Be,e.wrapS=e.wrapT=e.wrapR=Et,e.unpackAlignment=1,e.needsUpdate=true,je=e,e}b(aa,"noiseTexture");const rt=.5,Me=new WeakMap;function oa(e){if(!e.isMesh)return false;const t=e.material;return Array.isArray(t)?t.some(o=>o&&o.depthWrite&&o.visible!==false):!!t&&t.depthWrite&&t.visible!==false}b(oa,"isSolid");function ra(e,t,o,a,l,f){const r=Math.max(4,Math.round(a*rt)),d=Math.max(4,Math.round(l*rt));let i=Me.get(t);if(i&&i.frame===f&&i.image.size.x===a&&i.image.size.y===l)return i.image;if(!i||i.target.width!==r||i.target.height!==d){i?.target.dispose(),i?.target.depthTexture?.dispose();const u=new Ht(r,d,jt);u.minFilter=u.magFilter=Rt,i={target:new ft(r,d,{depthBuffer:true,depthTexture:u}),frame:-1,image:{texture:u,near:0,far:0,ortho:false,size:new Z,target:new Z(r,d)}},Me.set(t,i)}const x=[];t.traverseVisible(u=>{(u.isMesh||u.isLine||u.isPoints||u.isSprite)&&!oa(u)&&x.push(u)});for(const u of x)u.visible=false;const p=t.background,M=e.getRenderTarget(),m=e.autoClear;try{t.background=null,e.setRenderTarget(i.target),e.autoClear=false,e.clear(false,true,false),e.render(t,o)}finally{for(const u of x)u.visible=true;t.background=p,e.setRenderTarget(M),e.autoClear=m}i.frame=f;const v=i.image;return v.near=o.near,v.far=o.far,v.ortho=o.isOrthographicCamera===true,v.size.set(a,l),v}b(ra,"solidDepth");function la(e){const t=Me.get(e);t&&(t.target.depthTexture?.dispose(),t.target.dispose(),Me.delete(e))}b(la,"disposeSolidDepth");const na=`
uniform sampler2D uSolid;
uniform float uSolidOn;
uniform vec2 uSolidSize;
uniform vec2 uSolidPlanes;
uniform float uSolidOrtho;
float solidViewDepth() {
  if ( uSolidOn < 0.5 ) return 1e30;
  float d = texture2D( uSolid, gl_FragCoord.xy / uSolidSize ).x;
  if ( d >= 1.0 ) return 1e30;
  float z = uSolidOrtho > 0.5 ? orthographicDepthToViewZ( d, uSolidPlanes.x, uSolidPlanes.y ) : perspectiveDepthToViewZ( d, uSolidPlanes.x, uSolidPlanes.y );
  return -z;
}
`;function sa(){return{uSolid:{value:null},uSolidOn:{value:0},uSolidSize:{value:new Z(1,1)},uSolidPlanes:{value:new Z(.1,1e3)},uSolidOrtho:{value:0}}}b(sa,"solidUniforms");function ia(e,t){e.uSolidOn.value=t?1:0,t&&(e.uSolid.value=t.texture,e.uSolidSize.value.copy(t.target),e.uSolidPlanes.value.set(t.near,t.far),e.uSolidOrtho.value=t.ortho?1:0)}b(ia,"useSolidDepth");const Ie=18,ua="var(--lcards-green-medium)",ca="var(--lcards-green-lightest)",da="var(--lcards-gray-medium)";function fa(e){if(Array.isArray(e)&&e.length===3)return e.map(o=>Math.max(.001,n(o,20)));const t=Math.max(.001,n(e,20));return[t,t,t]}b(fa,"cubeSize");function ha(e){const t=ye(e),o=[];for(let a=0;a<Ie;a++){const l=a<6?a:Math.floor(t()*6);o.push([l,(t()*2-1)*.8,(t()*2-1)*.8,t()])}return o}b(ha,"cubeSpots");const pa=`
uniform vec3 uCamObj;
uniform vec3 uDirObj;
varying vec3 vObj;
varying vec3 vCamObj;
varying vec3 vDirObj;
void main() {
  vObj = position;
  vCamObj = uCamObj;
  // the view direction, for an orthographic camera (parallel rays)
  vDirObj = uDirObj;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,ma=`
uniform vec3 uColor;
uniform vec3 uGlow;
uniform float uTime;
uniform float uDetail;
uniform float uOpacity;
uniform vec4 uSpots[${Ie}];
// three gives a fragment shader the view matrix only; model-view comes from the CPU
uniform mat4 uModelView;
uniform mat4 uProj;
varying vec3 vObj;
varying vec3 vCamObj;
varying vec3 vDirObj;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
${Yt}
void main() {
  vec3 rd = isOrthographic ? normalize(vDirObj) : normalize(vObj - vCamObj);
  vec3 ro = isOrthographic ? vObj - rd * 4.0 : vCamObj;
  rd += vec3(equal(rd, vec3(0.0))) * 1e-6;
  vec3 nC, nL;
  float tIn = boxHit(ro, rd, 1.0, nC);
  if (tIn < 0.0) tIn = 0.0;   // the camera inside the box: start here
  // flat faces (detail off) carry the lattice on the face itself
  float latB = uDetail > 0.5 ? 1.0 - DEPTH * 0.3 : 1.0;
  float tLat = boxHit(ro, rd, latB, nL);
  // how big a pixel is on the cube, in face units
  float pxUV = max(length(fwidth(vObj)), 1e-4);

  // ── Relief march through the carved shell (as the screen effect) ──
  float tHit = -1.0;
  vec3 n = vec3(0.0);
  float t0 = tIn;
  int k0 = uDetail > 0.5 ? outsideAxis(ro + rd * (tIn + 1e-4)) : -1;
  if (k0 < 0) { tHit = tIn; n = nC; }
  else {
    float dt = DEPTH / 6.0;
    for (int i = 0; i < 56; i++) {
      float t1 = t0 + dt;
      vec3 p = ro + rd * t1;
      if (max(abs(p.x), max(abs(p.y), abs(p.z))) > 1.0001) break;
      int k = outsideAxis(p);
      if (k < 0) { tHit = t1; break; }
      t0 = t1; k0 = k;
    }
    if (tHit > 0.0) {
      for (int i = 0; i < 6; i++) {
        float tm = (t0 + tHit) * 0.5;
        int k = outsideAxis(ro + rd * tm);
        if (k < 0) tHit = tm; else { t0 = tm; k0 = k; }
      }
      vec3 pa = ro + rd * t0, pb = ro + rd * tHit;
      float da = reliefDepth(axisUV(pa, k0), axisFace(pa, k0));
      float db = reliefDepth(axisUV(pb, k0), axisFace(pb, k0));
      if (abs(da - db) < 1e-4) {
        n[k0] = sign(pb[k0]);
      } else {
        int u = (k0 + 1) - 3 * ((k0 + 1) / 3), v = (k0 + 2) - 3 * ((k0 + 2) / 3);
        int w = abs(rd[u]) > abs(rd[v]) ? u : v;
        n[w] = -sign(rd[w]);
      }
    }
  }

  // view space: three's camera looks down -z with +y up
  vec3 L = normalize(vec3(-0.45, 0.55, 0.7));
  vec3 col = vec3(0.0);
  float a = 0.0;
  vec3 pDepth = ro + rd * max(tHit, tIn);
  if (tHit >= 0.0) {
    vec3 p = ro + rd * tHit;
    vec3 ap = abs(p);
    int k = ap.x > ap.y ? (ap.x > ap.z ? 0 : 2) : (ap.y > ap.z ? 1 : 2);
    vec2 uv = axisUV(p, k);
    float face = axisFace(p, k);
    float rise = uDetail > 0.5 ? 1.0 - clamp((1.0 - ap[k]) / DEPTH, 0.0, 1.0) : 1.0;
    bool wall = abs(n[k]) < 0.5;
    vec3 nv = normalize((uModelView * vec4(n, 0.0)).xyz);
    vec3 faceN = vec3(k == 0, k == 1, k == 2) * sign(p[k]);
    vec3 faceNv = normalize((uModelView * vec4(faceN, 0.0)).xyz);
    float diff = max(dot(nv, L), 0.0);
    float top = smoothstep(0.35, 0.85, faceNv.y);
    vec3 side = mix(vec3(0.2, 0.25, 0.21), uColor * 0.5, 0.6);
    vec3 metal = mix(side, vec3(0.34, 0.38, 0.35), top);
    metal *= 0.7 + 0.6 * hash(floor((uv * 0.5 + 0.5) * 14.0 + 0.37) + face);
    vec4 fine = greebleLayer((uv * 0.5 + 0.5) * 36.0 + 0.71, face * 17.0 + 9.0);
    float fineK = 1.0 - smoothstep(0.2, 0.45, pxUV * 36.0);
    float detail = wall
      ? 0.75 + 0.25 * step(0.5, fract((1.0 - ap[k]) * 90.0))
      : (1.0 + 0.6 * fine.y * fineK) * (1.0 - 0.6 * fine.z * fineK);
    // flat faces (detail off): the machinery as shading only
    if (uDetail < 0.5) detail *= 0.55 + 0.45 * (1.0 - reliefDepth(uv, face) / DEPTH);
    float ao = mix(0.3, 1.0, rise);
    col = metal * (0.3 + 1.0 * diff) * ao * detail;
    col += uColor * 0.16 * (1.0 - rise) * (1.0 - top);
    for (int i = 0; i < ${Ie}; i++) {
      vec4 sp = uSpots[i];
      if (abs(sp.x - face) > 0.5) continue;
      float d = length(uv - sp.yz);
      float period = 2000.0 + 3000.0 * fract(sp.w * 7.31);
      float pulse = 0.55 + 0.45 * sin(uTime / period * 6.2832 + sp.w * 6.2832);
      float gl = exp(-d * d / 0.03) * pulse;
      col += mix(uColor, uGlow, 0.3) * gl * (0.6 + 2.2 * (1.0 - rise) + 0.8 * diff);
    }
    a = 1.0;
  }
  // the rail lattice over the machinery in front of it
  if (tLat >= 0.0 && (tHit < 0.0 || tLat <= tHit + 1e-5)) {
    vec3 pl = ro + rd * tLat;
    float axisL;
    vec2 uvL = faceUV(pl, nL, axisL) / latB;
    float faceL = axisL * 2.0 + (dot(nL, vec3(1.0)) > 0.0 ? 1.0 : 0.0);
    vec3 nLv = normalize((uModelView * vec4(nL, 0.0)).xyz);
    float lat = lattice(uvL, faceL, pxUV * 2.0) * 0.9;
    vec3 latCol = mix(vec3(0.55, 0.6, 0.57), uColor * 0.8, 0.25) * (0.5 + 0.5 * max(dot(nLv, L), 0.0));
    col = latCol * lat + col * (1.0 - lat);
    a = lat + a * (1.0 - lat);
    if (a == lat) pDepth = pl;
  }
  if (a < 0.5) discard;
  gl_FragColor = vec4(col / a, uOpacity);
  vec4 clip = uProj * uModelView * vec4(pDepth, 1.0);
  gl_FragDepth = clamp(clip.z / clip.w * 0.5 + 0.5, 0.0, 1.0);
}`,va=`
varying vec3 vN;
void main() {
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,ba=`
uniform vec3 uColor;
uniform float uOpacity;
varying vec3 vN;
void main() {
  float diff = max(dot(normalize(vN), normalize(vec3(-0.45, 0.55, 0.7))), 0.0);
  gl_FragColor = vec4(uColor * (0.35 + 0.65 * diff), uOpacity);
}`;function Re(e){const t=new Ge().setRGB(e[0],e[1],e[2],pt);return new R(t.r,t.g,t.b)}b(Re,"linear");function yt(e,t,o,a){const l=[],f=[e,t,o];for(let r=0;r<3;r++){const d=(r+1)%3,i=(r+2)%3;for(const x of[-1,1])for(let p=0;p<=a;p++){const M=-1+2*p/a,m=[0,0,0],v=[0,0,0];m[i]=v[i]=x*f[i],m[d]=v[d]=M*f[d],m[r]=-f[r],v[r]=f[r],l.push([...m,...v])}}return l}b(yt,"boxRuns");function ao(e,t){const o=new Ue;o.name=`cube:${e.id??""}`;const[a,l,f]=fa(e.size),r=Xe(e,o,{radius:Math.hypot(a,l,f)/2}),d=new ht(2,2,2);let i,x;if(e.shape==="box"){const p=t.color(e.color,da);x=p;const M=n(e.opacity,1)*(p[3]??1),m=new ce({uniforms:{uColor:{value:Re(p)},uOpacity:{value:M}},vertexShader:va,fragmentShader:ba,transparent:M<1,depthWrite:M>=1,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});if(i=new be(d,m),pe(e.edges,true)){const v=t.color(V(e.edges).color,"theme:colors.ui.secondary"),u=new Pt(new Wt(d),new qt({color:new Ge().setRGB(v[0],v[1],v[2],pt),transparent:true,opacity:v[3]??1}));u.name="edges",i.add(u)}}else{const p=ha(n(e.seed,1)),M=t.color(V(e.glow).color,ca);x=M;const m={uColor:{value:Re(t.color(e.color,ua))},uGlow:{value:Re(M)},uTime:{value:0},uDetail:{value:e.detail===false?0:1},uOpacity:{value:1},uSpots:{value:p.map(S=>new N(S[0],S[1],S[2],S[3]))},uModelView:{value:new ue},uProj:{value:new ue},uCamObj:{value:new R},uDirObj:{value:new R}},v=new ce({name:"lcards-borg-cube",uniforms:m,vertexShader:pa,fragmentShader:ma,side:Ne});i=new be(d,v);const u=new ue;i.onBeforeRender=(S,k,c)=>{m.uModelView.value.multiplyMatrices(c.matrixWorldInverse,i.matrixWorld),m.uProj.value.copy(c.projectionMatrix);const y=i.worldToLocal(c.getWorldPosition(new R));m.uCamObj.value.copy(y);const O=c.getWorldDirection(new R);m.uDirObj.value.copy(O.transformDirection(u.copy(i.matrixWorld).invert()));const T=Math.max(Math.abs(y.x),Math.abs(y.y),Math.abs(y.z))<1;v.side=T?$e:Ne},r.tick=(S,k)=>(m.uTime.value=k,true)}return i.name="cube",i.scale.set(a/2,l/2,f/2),o.add(i),gt(r,{runs:yt(a/2,l/2,f/2,3),color:x,body:[i]}),r.pickMeshes.push(i),r.occludes=e.occlude!==false,r.occluder="depth",r.occludes&&i.layers.enable(Xt),r}b(ao,"buildCube");const ga=48,wa=5,xa=4,G="0.55",K="0.08",ya=.5,St=2.7;function Sa(e){if(Array.isArray(e)){const o=Math.max(.001,n(e[0],200));return[o,Math.max(.001,n(e[1],o/5)),Math.max(.001,n(e[2],o))]}const t=Math.max(.001,n(e,200));return[t,t,t]}b(Sa,"regionBox");function Ma(e,t){const o=Math.PI*t.waves*(e+1),a=t.base+t.ay*(Math.sin(o+t.phase)+.3*Math.sin(2.3*o+1.7+t.phase*1.3))/1.3,l=t.az*Math.sin(.7*o+.9+t.phase*.8);return[a,l]}b(Ma,"ribbonAt");const q=14;function Ca(e){const t=new ue().makeRotationFromEuler(new $t(e.turn[0],e.turn[1],e.turn[2],"YXZ")),o=new mt().setFromMatrix4(t).transpose(),a=o.elements;for(let l=0;l<3;l++)for(let f=0;f<3;f++)a[l*3+f]/=e.axes[f];return o}b(Ca,"cloudMatrix");const lt=`
varying vec3 vLocal;
void main() {
  vLocal = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Aa=`
precision highp float;
precision highp sampler3D;
#include <packing>
${na}
uniform sampler3D uNoise;
varying vec3 vLocal;
uniform vec3 uCam;
uniform vec3 uFwd;
uniform float uOrtho;
uniform float uWorldScale;
uniform float uBall;
uniform vec3 uHalf;
uniform int uCount;
uniform vec4 uClouds[ ${q} ];
uniform mat3 uShapes[ ${q} ];
uniform vec4 uTints[ ${q} ];
uniform vec4 uBase;
uniform vec4 uCore;
uniform float uDust;
uniform vec3 uDustColor;
uniform float uDensity;
uniform float uK;
uniform float uMinStep;
uniform float uTurb;
uniform float uFreq;
uniform vec3 uWarpOff;
uniform vec3 uWispOff;
uniform vec4 uStops[ 4 ];
uniform int uStopCount;
uniform vec4 uBand;
// band: its glow's half-thickness (of the half height); the open gap's half-height
uniform float uBandW;
uniform float uGap;
// columns: width range (multipliers); a vortex's radius at its middle against its ends
uniform vec2 uColWidth;
uniform float uWaist;
uniform float uTime;
uniform int uColKind;
uniform int uColCount;
uniform vec4 uColColor;
// lights in the gas (lightning): local xyz and radius; rgb and level
uniform vec4 uLights[ 4 ];
uniform vec4 uLightColor[ 4 ];
uniform int uLightCount;
uniform float uVeins;
// wake (the Nexus): the ribbon's curve (waves along x, amplitude in y and z of the half size, phase)
// and the wake (the ribbon's height, side +1 up / -1 down, how far it leans back along x going out); the ribbon's glow colour
uniform vec4 uRibbon;
uniform vec3 uWake;
uniform vec3 uRibbonGlow;
uniform vec3 uRibbonCore;
// whirlpool: arm count, how fast they wind (1 / tan pitch), the disc's half-thickness (of the radius)
uniform vec3 uSwirl;

vec2 enterLeave( vec3 ro, vec3 rd ) {
  if ( uBall > 0.5 ) {
    float R = uHalf.x;
    float b = dot( ro, rd );
    float c = dot( ro, ro ) - R * R;
    float h = b * b - c;
    if ( h < 0.0 ) return vec2( 1.0, 0.0 );
    h = sqrt( h );
    return vec2( -b - h, -b + h );
  }
  vec3 inv = 1.0 / rd;
  vec3 t0 = ( -uHalf - ro ) * inv;
  vec3 t1 = ( uHalf - ro ) * inv;
  vec3 tmin = min( t0, t1 );
  vec3 tmax = max( t0, t1 );
  return vec2( max( max( tmin.x, tmin.y ), tmin.z ), min( min( tmax.x, tmax.y ), tmax.z ) );
}

// a fixed turn (about 37 degrees round a tilted axis)
const mat3 WISP_TURN = mat3( 0.80, 0.36, -0.48, -0.20, 0.91, 0.36, 0.56, -0.20, 0.80 );

float edge( vec3 p ) {
  if ( uBall > 0.5 ) return smoothstep( 0.0, 0.3, 1.0 - length( p ) / uHalf.x );
  // a rounded box (superellipse): no hard face or corner shows
  vec3 q = abs( p ) / uHalf;
  q *= q;
  return smoothstep( 0.0, 0.45, 1.0 - sqrt( sqrt( dot( q, q ) ) ) );
}

// cavity: where the hollow sits (it breaks out of the gas on the +z side) and its radius
const vec3 CAVITY = vec3( 0.0, 0.0, 0.5 );
const float HOLLOW = 0.55;

// bipolar: a lobe's radius (round the y axis) at a height 0 (the waist) to 1 (its far end), over the region
float lobe( float s ) {
  s = clamp( s, 0.0, 1.0 );
  // a cup: narrow at the waist, widest about two thirds out, closing at the end
  return 0.05 + 0.6 * sqrt( s ) * pow( 1.0 - s, 0.3 );
}

// noise is streaked along these axes (smaller: longer streaks)
#if SHAPE == 2
const vec3 STREAK = vec3( 1.0, 0.4, 1.0 );
#elif SHAPE == 3
const vec3 STREAK = vec3( 0.3, 1.0, 1.0 );
#elif SHAPE == 5
// layers: long rolling streaks along x, flatter in y
const vec3 STREAK = vec3( 0.25, 1.6, 0.6 );
#elif SHAPE == 6
// wake: streaked out from the ribbon (the direction it streams)
const vec3 STREAK = vec3( 0.9, 0.45, 0.9 );
#elif SHAPE == 7
// whirlpool: flatter across the disc (the winding stretches it round)
const vec3 STREAK = vec3( 1.0, 1.8, 1.0 );
#else
const vec3 STREAK = vec3( 1.0 );
#endif

// the region's form over the region (q: -1 to 1 inside), 0 to 1
float envelope( vec3 q ) {
  float r = length( q );
#if SHAPE == 1
  // shell: a hollow sphere, the gas at about three quarters of the radius
  float d = ( r - 0.75 ) / 0.09;
  return exp( -d * d );
#elif SHAPE == 2
  // bipolar: an hourglass up and down the y axis, two hollow lobes joined at a pinched waist;
  // the gas is in their walls (bright where seen edge on), a little inside
  float s = abs( q.y ) / 0.95;
  float rho = lobe( s );
  // distance to the wall, not just across: the wall leans where the lobe widens or closes
  float slope = ( lobe( s + 0.02 ) - lobe( s - 0.02 ) ) / 0.04 / 0.95;
  float d = ( length( q.xz ) - rho ) / sqrt( 1.0 + slope * slope );
  float wall = exp( -pow( d / 0.06, 2.0 ) );
  float fill = 0.2 * ( 1.0 - smoothstep( -0.05, 0.0, d ) );
  return max( wall, fill ) * ( 1.0 - smoothstep( 0.9, 1.0, s ) );
#elif SHAPE == 4
  // cavity: a thick cup of gas round a hollow that opens on its +z side (a blister:
  // a bright bowl seen from there, a crescent from the side), faintly lit inside
  float h = length( q - CAVITY );
  float cup = smoothstep( HOLLOW - 0.05, HOLLOW + 0.06, h ) * ( 1.0 - smoothstep( HOLLOW + 0.2, HOLLOW + 0.45, h ) );
  return max( cup, 0.06 * ( 1.0 - smoothstep( 0.0, HOLLOW, h ) ) ) * ( 1.0 - smoothstep( 0.75, 1.0, r ) );
#elif SHAPE == 7
  // whirlpool: a thin disc in the xz plane, swelling at the middle, its gas wound into
  // spiral arms (a log spiral: the arms cross every radius at the pitch angle)
  float rr = length( q.xz );
  float th = uSwirl.z * ( 1.0 + 0.7 * ( 1.0 - smoothstep( 0.0, 0.3, rr ) ) );
  float disc = exp( -pow( q.y / max( th, 0.01 ), 2.0 ) );
  float phase = uSwirl.x * ( atan( q.z, q.x ) + log( max( rr, 0.02 ) ) * uSwirl.y );
  float arm = pow( 0.5 + 0.5 * cos( phase ), 1.6 );
  // the arms merge into one bright swirl at the middle
  float armed = mix( 0.12 + 0.88 * arm, 1.0, 1.0 - smoothstep( 0.05, 0.3, rr ) );
  return disc * armed * ( 1.0 - smoothstep( 0.7, 1.0, rr ) );
#else
  return 1.0;
#endif
}

#if SHAPE == 5
// layers: a floor and a ceiling of gas with a gap between; their surfaces roll in ridges
// and troughs (h: the surface noise, about -2 to 2). Returns the field and how deep in (0 to 1).
vec2 layerField( vec3 p, vec3 q ) {
  vec3 s = vec3( p.x * 0.35, 0.0, p.z * 0.8 ) * uFreq;
  float hf = ( texture( uNoise, s + vec3( 0.0, 0.21, 0.0 ) + uWarpOff ).r - ${G} ) / ${K};
  float hc = ( texture( uNoise, s + vec3( 0.5, 0.63, 0.3 ) + uWarpOff ).r - ${G} ) / ${K};
  // ridged: sharp crests, broad troughs
  float ff = ( texture( uNoise, s * 3.1 + vec3( 0.2, 0.47, 0.8 ) + uWarpOff * 1.7 ).r - ${G} ) / ${K};
  float rf = 1.0 - abs( hf ) + 0.35 * ff;
  float rc = 1.0 - abs( hc ) - 0.35 * ff;
  float top = -uGap + 0.12 * rf;
  float bot = uGap - 0.12 * rc;
  float fl = smoothstep( 0.0, 0.1, top - q.y );
  float ce = smoothstep( 0.0, 0.1, q.y - bot );
  float depth = fl >= ce ? ( top - q.y ) / 0.7 : ( q.y - bot ) / 0.7;
  return vec2( max( fl, ce ), clamp( depth, 0.0, 1.0 ) );
}

// columns between floor and ceiling, on a sunflower spiral over the region: kind 1 fire
// (wide at the foot, rising flame, a splash ring on the floor), 2 vortex (a twisting hourglass, dark
// at its rim). Thinner than a march step, so each is added once where the ray passes its axis.
vec2 columnAt( int j ) {
  float fa = float( j ) * 2.39996 + 0.7;
  return vec2( cos( fa ), sin( fa ) ) * sqrt( ( float( j ) + 0.5 ) / float( uColCount ) ) * 0.75 * uHalf.xz;
}
float columnWidth( int j ) {
  return mix( uColWidth.x, uColWidth.y, fract( float( j ) * 0.618 + 0.37 ) );
}
float columnBase( int j ) {
  return uHalf.x * ( uColKind == 2 ? 0.05 : 0.045 ) * ( 0.7 + 0.6 * fract( float( j ) * 0.618 ) ) * columnWidth( j );
}
float columnRadius( int j, float qy ) {
  float R = columnBase( j );
  float prof = uColKind == 2 ? 1.75 * uWaist + 1.75 * ( 1.0 - uWaist ) * pow( abs( qy ) / 0.35, 2.0 ) : 1.15 - 0.75 * clamp( ( qy + 0.35 ) / 0.7, 0.0, 1.0 );
  return R * min( prof, 2.5 );
}
// the glow (rgb) and cover (a) a ray picks up passing column j at its closest point t
vec4 columnPass( int j, vec3 ro, vec3 rd, float t ) {
  vec3 p = ro + rd * t;
  vec3 q = p / uHalf;
  if ( abs( q.y ) > 0.55 ) return vec4( 0.0 );
  float rr = columnRadius( j, q.y );
  // the axis waves as it rises (within the pass window: about half a radius)
  float wv = p.y * 0.045 + float( j ) * 1.7 + uTime * ( uColKind == 2 ? 6.0e-4 : 3.0e-4 );
  vec2 off = p.xz - columnAt( j ) - vec2( sin( wv ), cos( wv * 1.3 ) ) * rr * ( uColKind == 2 ? 0.12 : 0.45 );
  float d = length( off ) / rr;
  if ( d > 2.0 ) return vec4( 0.0 );
  // across the column as seen (for the flame's streaks), twisting for a vortex
  vec2 h = normalize( rd.xz + 1e-6 );
  float side = ( h.x * off.y - h.y * off.x ) / rr;
  float rise = uTime * ( uColKind == 2 ? 1.0e-5 : 4.0e-5 );
  float tw = uColKind == 2 ? q.y * 4.0 + uTime * 1.2e-3 : 0.0;
  float zc = ( texture( uNoise, vec3( ( side + tw ) * ( uColKind == 2 ? 0.15 : 0.3 ), p.y * 0.6 * uFreq - rise, float( j ) * 0.13 ) ).r - ${G} ) / ${K};
  float zf = ( texture( uNoise, vec3( ( side + tw ) * 0.9 + 0.31, p.y * 1.9 * uFreq - rise * 2.5, float( j ) * 0.13 + 0.5 ) ).r - ${G} ) / ${K};
  // fire: fine flame streaks; a vortex keeps its smooth twist
  zc = uColKind == 2 ? zc : zc * 0.7 + zf * 0.5;
  float chord = min( 1.0 / max( length( rd.xz ), 0.05 ), 3.0 );
  float ends = 1.0 - smoothstep( 0.4, 0.55, abs( q.y ) );
  float body = exp( -d * d * 1.6 ) * smoothstep( -0.6, 1.1, zc ) * ends * chord;
  float glow = body * ( uColKind == 1 ? 1.0 : 0.8 );
  float cover = clamp( body * 0.5, 0.0, 1.0 );
  if ( uColKind == 2 ) cover = clamp( cover + exp( -pow( ( d - 1.05 ) / 0.3, 2.0 ) ) * ends * 0.35 * chord, 0.0, 0.9 );
  // white-hot heart, the sheets' surface colour at the edge (fire); the column colour throughout (vortex)
  vec3 col = uColKind == 1 ? mix( uColColor.rgb, uStops[ 0 ].rgb, smoothstep( 0.1, 1.1, d ) ) : uColColor.rgb;
  return vec4( col * glow, cover );
}
// the fire's splash ring on the floor (wide and flat: sampled with the gas)
float splash( vec3 p, vec3 q ) {
  float b = 0.0;
  for ( int j = 0; j < ${q}; j++ ) {
    if ( j >= uColCount ) break;
    float R = columnBase( j );
    float rl = length( p.xz - columnAt( j ) ) / R;
    b += exp( -pow( ( rl - 1.9 ) / 0.4, 2.0 ) ) * exp( -pow( ( q.y + 0.24 ) / 0.05, 2.0 ) ) / columnWidth( j );
  }
  return b;
}

#endif

#if SHAPE == 6
// the ribbon's curve across the region's length (x: -1 to 1 of the half size): its y and z there
vec2 ribbonAt( float x ) {
  float a = 3.14159265 * uRibbon.x * ( x + 1.0 );
  float y = uWake.x + uRibbon.y * ( sin( a + uRibbon.w ) + 0.3 * sin( 2.3 * a + 1.7 + uRibbon.w * 1.3 ) ) / 1.3;
  float z = uRibbon.z * sin( 0.7 * a + 0.9 + uRibbon.w * 0.8 );
  return vec2( y, z );
}
// the wake: a sheet of gas trailing the ribbon on one side, thickening and thinning out away
// from it. x: the field; y: how far out (0 at the ribbon, 1 at the far edge); z: near the ribbon
vec3 wakeField( vec3 q ) {
  q.y *= uWake.y;
  // leaning: further out, the gas comes from further along the ribbon (a fan trailing to one side)
  q.x += uWake.z * max( q.y - uWake.x, 0.0 );
  vec2 c = ribbonAt( q.x );
  float dy = q.y - c.x;
  float dz = q.z - c.y;
  float slope = ( ribbonAt( q.x + 0.01 ).x - ribbonAt( q.x - 0.01 ).x ) / 0.02 * uHalf.y / uHalf.x;
  float u = dy / max( 1.0 - c.x, 0.1 );
  float th = 0.1 + 0.5 * clamp( u, 0.0, 1.0 );
  float across = exp( -pow( dz / th, 2.0 ) );
  float fall = u >= 0.0 ? exp( -2.4 * u ) * ( 1.0 - smoothstep( 0.4, 0.9, u ) ) : exp( -pow( u / 0.05, 2.0 ) );
  // true distance to the ribbon (the curve leans where it waves), of the half height
  float dc = length( vec2( dy * uHalf.y / sqrt( 1.0 + slope * slope ), dz * uHalf.z ) ) / uHalf.y;
  float near = exp( -pow( dc / 0.14, 2.0 ) );
  return vec3( across * fall, clamp( u, 0.0, 1.0 ), near );
}
#endif

#if SHAPE == 5 || SHAPE == 6 || SHAPE == 7
// colour stops through a sheet's depth (0: its surface; a whirlpool's: its middle)
vec4 layerTint( float d ) {
  if ( uStopCount < 2 ) return uStops[ 0 ];
  float x = d * float( uStopCount - 1 );
  int i = int( floor( x ) );
  vec4 c = uStops[ 0 ];
  for ( int j = 0; j < 3; j++ ) if ( j == i ) c = mix( uStops[ j ], uStops[ j + 1 ], fract( x ) );
  return i >= uStopCount - 1 ? uStops[ uStopCount - 1 ] : c;
}
#endif

void main() {
  vec3 ro;
  vec3 rd;
  if ( uOrtho > 0.5 ) {
    rd = uFwd;
    ro = vLocal - rd * 4.0 * length( uHalf );
  } else {
    ro = uCam;
    rd = normalize( vLocal - uCam );
  }
  vec2 ab = enterLeave( ro, rd );
  // from the camera (perspective) or its plane (orthographic) on
  float start = uOrtho > 0.5 ? dot( uCam - ro, rd ) : 0.0;
  float a = max( ab.x, start );
  float b = ab.y;
  // stop at the nearest solid: its view depth over this ray's share of the view direction
  float along = dot( rd, uFwd );
  if ( along > 1e-4 ) {
    float solid = ( solidViewDepth() / uWorldScale - dot( ro - uCam, uFwd ) ) / along;
    b = min( b, solid );
  }
  // only where the ray passes through a cloud: from the first one it enters to the last it leaves
  // (a ray that misses them all costs nothing more, and every sample lands in gas)
  float c0 = 1e30;
  float c1 = -1e30;
#if SHAPE == 0 || SHAPE == 3
  for ( int j = 0; j < ${q}; j++ ) {
    if ( j >= uCount ) break;
    vec3 oc = ro - uClouds[ j ].xyz;
    float hb = dot( oc, rd );
    float h = hb * hb - dot( oc, oc ) + uClouds[ j ].w * uClouds[ j ].w;
    if ( h <= 0.0 ) continue;
    h = sqrt( h );
    c0 = min( c0, -hb - h );
    c1 = max( c1, -hb + h );
  }
  a = max( a, c0 );
  b = min( b, c1 );
#endif
  if ( b <= a ) discard;
  // steps no shorter than uMinStep: a short span through gas takes fewer samples
  float dt = max( ( b - a ) / float( STEPS ), uMinStep );
  // a different start per pixel: steps show as grain, not as bands
  float jitter = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
  // emission per unit length: at density 1 a ray through the middle of a cloud gathers about 1
  float k = uDensity * uK;
  vec3 acc = vec3( 0.0 );
  float alpha = 0.0;
#if SHAPE == 5
  // where the ray crosses the band's plane (y = 0), if it does
  float bandT = abs( rd.y ) > 1e-5 ? -ro.y / rd.y : -1.0;
  if ( bandT < a || bandT > b ) bandT = -1e30;
  // where the ray passes closest to each column's axis, in order along it (each step then checks
  // only the next one)
  float colT[ ${q} ];
  int colI[ ${q} ];
  int colN = 0;
  for ( int j = 0; j < ${q}; j++ ) {
    if ( j >= uColCount ) break;
    vec2 o = ro.xz - columnAt( j );
    float vv = dot( rd.xz, rd.xz );
    if ( vv < 1e-8 ) continue;
    float tc = -dot( o, rd.xz ) / vv;
    // passes near enough to show, inside the span
    vec2 near = o + rd.xz * tc;
    if ( tc < a || tc > b || dot( near, near ) > 25.0 * uHalf.x * uHalf.x * 0.0081 * uColWidth.y * uColWidth.y ) continue;
    int k = colN;
    for ( int m = ${q} - 1; m > 0; m-- ) {
      if ( m > colN ) continue;
      if ( colT[ m - 1 ] > tc ) { colT[ m ] = colT[ m - 1 ]; colI[ m ] = colI[ m - 1 ]; k = m - 1; } else break;
    }
    colT[ k ] = tc;
    colI[ k ] = j;
    colN++;
  }
  int colNext = 0;
#endif
  for ( int i = 0; i < STEPS; i++ ) {
    float t = a + ( float( i ) + jitter ) * dt;
    if ( t > b ) break;
    vec3 p = ro + rd * t;
    // the clouds' shape (how far into one), and their colour and opacity where they overlap
    float field = 0.0;
    float dark = 0.0;
    float boost = 1.0;
#if SHAPE == 0 || SHAPE == 3
    vec4 tint = vec4( 0.0 );
    float tw = 0.0;
#else
    // a soft floor: where no cloud reaches (a shape's envelope), the first colour
    vec4 tint = uBase * 1e-3;
    float tw = 1e-3;
#endif
    for ( int j = 0; j < ${q}; j++ ) {
      if ( j >= uCount ) break;
      vec3 d = uShapes[ j ] * ( p - uClouds[ j ].xyz );
      float dd = dot( d, d );
      float w = max( 0.0, 1.0 - dd );
      w *= w;
      if ( uClouds[ j ].w < 0.0 ) { dark += w; continue; }
      field += w;
#if SHAPE == 0 || SHAPE == 3
      tint += w * uTints[ j ];
      tw += w;
#else
      // shapes: colour from the nearest clouds, reaching past their edges
      float wc = exp( -2.0 * dd );
      tint += wc * uTints[ j ];
      tw += wc;
#endif
    }
#if SHAPE == 5
    vec2 lf = layerField( p, p / uHalf );
    // a faint haze fills the gap (the gas never quite clears); the band lights it round the middle
    float bg = uBand.a * exp( -pow( p.y / uHalf.y / max( uBandW * 3.0, uGap ), 2.0 ) ) * ( 1.0 - lf.x );
    field = max( lf.x * 1.2, 0.16 + 0.12 * min( bg, 1.0 ) );
    tint = layerTint( lf.y );
    tint.rgb = mix( tint.rgb, uBand.rgb, clamp( bg, 0.0, 1.0 ) );
    tw = 1.0;
    boost = 1.0 + 0.4 * bg;
    // the band's light through the gap: smooth (not the gas's noise), bright seen along it
    acc += ( 1.0 - alpha ) * uBand.rgb * bg * edge( p ) * 0.15 * dt / uHalf.x;
    // the band itself: a thin bright sheet at the middle, added once where the ray crosses it
    if ( uBand.a > 0.0 && abs( bandT - t ) <= 0.5 * dt ) {
      vec3 pb = ro + rd * bandT;
      float zb = ( texture( uNoise, vec3( pb.x * 0.6, 0.37, pb.z * 0.6 ) * uFreq + uWarpOff ).r - ${G} ) / ${K};
      float ln = uBand.a * min( uBandW * 0.15 / max( abs( rd.y ), 1e-3 ), 1.5 ) * clamp( 0.75 + 0.35 * zb, 0.2, 1.6 ) * edge( pb );
      acc += ( 1.0 - alpha ) * uBand.rgb * ln;
      alpha += ( 1.0 - alpha ) * clamp( ln * 0.1, 0.0, 1.0 );
    }
    // (only near the floor's surface)
    if ( uColKind == 1 && abs( p.y / uHalf.y + 0.24 ) < 0.15 ) {
      float sp = clamp( splash( p, p / uHalf ), 0.0, 1.0 );
      field = max( field, sp * 1.4 );
      tint = mix( tint, uColColor, sp );
      boost *= 1.0 + 2.0 * sp;
    }
    // liquid fire: fine bright veins in the sheets' surfaces, darker between (high contrast)
    if ( uVeins > 0.0 && lf.y < 0.4 ) {
      float fz = ( texture( uNoise, vec3( p.x * 0.9, p.y * 1.6, p.z * 1.4 ) * uFreq * 1.3 + uWispOff ).r - ${G} ) / ${K};
      float vein = pow( max( 0.0, 1.0 - abs( fz ) * 0.6 ), 3.0 );
      float near = ( 1.0 - smoothstep( 0.0, 0.4, lf.y ) ) * uVeins;
      field *= mix( 1.0, 0.45 + 1.1 * vein, near );
      boost *= 1.0 + 2.5 * vein * near;
    }
    // columns this step passes (in order along the ray)
    for ( int g = 0; g < 2; g++ ) {
      if ( colNext >= colN ) break;
      float tc = colT[ colNext ];
      if ( tc >= t + 0.5 * dt ) break;
      vec4 c = columnPass( colI[ colNext ], ro, rd, tc );
      acc += ( 1.0 - alpha ) * c.rgb;
      alpha += ( 1.0 - alpha ) * c.a;
      colNext++;
    }
#elif SHAPE == 6
    vec3 wk = wakeField( p / uHalf );
    // the clouds give clumps in the sheet
    field = wk.x * ( 0.75 + 0.35 * min( field, 1.0 ) ) * 1.8;
    tint = layerTint( wk.y );
    tint.rgb = mix( tint.rgb, uRibbonGlow, 0.6 * wk.z );
    // white-hot right at the ribbon
    tint.rgb = mix( tint.rgb, uRibbonCore, 0.85 * wk.z * wk.z * wk.z );
    tw = 1.0;
    // the ribbon lights the gas round it
    boost = 1.4 + 4.0 * wk.z;
#elif SHAPE == 7
    // the clouds give clumps in the arms; the colours run from the middle out
    float env = envelope( p / uHalf );
    field = env * ( 0.55 + 0.45 * min( field, 1.0 ) ) * 1.3;
    // dust lies in the disc too
    dark *= env;
    tint = layerTint( clamp( length( p.xz / uHalf.xz ), 0.0, 1.0 ) );
    tw = 1.0;
#elif SHAPE != 0 && SHAPE != 3
    // the shape gives the form, the clouds the clumps in it
    field = envelope( p / uHalf ) * ( 0.35 + 0.65 * min( field, 1.0 ) ) * 1.15;
#endif
    if ( field < 1e-4 && dark < 1e-4 ) continue;
    tint /= max( tw, 1e-6 );
    // deep in the gas (a shape: near its middle), the core colour
#if SHAPE == 0 || SHAPE == 3
    float coreAt = smoothstep( 0.45, 1.1, field );
#else
    float coreAt = 1.0 - smoothstep( 0.0, 0.65, length( p / uHalf ) );
#endif
#if SHAPE == 6
    tint.rgb = mix( tint.rgb, uCore.rgb, uCore.a * wk.z );
#elif SHAPE != 5
    tint.rgb = mix( tint.rgb, uCore.rgb, uCore.a * coreAt );
#endif
#if SHAPE == 7
    // the noise wound along the arms: unwinding the spiral turns each radius by its own
    // angle, so round features shear into wisps that follow the swirl
    vec2 qw = p.xz / uHalf.xz;
    float wind = log( max( length( qw ), 0.02 ) ) * uSwirl.y;
    float cw = cos( wind ), sw = sin( wind );
    vec3 pw = vec3( p.x * cw - p.z * sw, p.y, p.x * sw + p.z * cw );
    vec3 pn = pw * STREAK;
#else
    vec3 pn = p * STREAK;
#endif
    float n1 = texture( uNoise, pn * uFreq + uWarpOff ).r;
    // wisps: finer, and pushed about by the coarse field (curls, not blobs)
    // (turned against the texture's axes: its repeat and grid do not line up with the coarse field's)
    float n2 = texture( uNoise, WISP_TURN * pn * uFreq * ${St.toFixed(1)} + uWispOff + ( n1 - ${G} ) * 2.5 ).r;
    // the texture's fBm is narrow (mean about 0.55, spread about 0.08): standardise it
    float z = ( n1 * 0.65 + n2 * 0.35 - ${G} ) / ${K};
    // the noise moves each cloud's edge in and out: ragged edges and holes, a dense middle
    float gas = smoothstep( 0.0, 0.5, min( field, 1.0 ) - 0.6 * uTurb + z * 0.5 * uTurb );
#if SHAPE == 3
    // filaments: thin wrinkled sheets where the noise crosses its middle (thread-like seen edge on)
    float zr = ( n1 - ${G} ) / ${K};
    float zs = ( n2 - ${G} ) / ${K};
    float ridge = pow( max( 0.0, 1.0 - abs( zr + 0.15 * zs ) * 0.7 ), 5.0 );
    gas = smoothstep( 0.0, 0.35, min( field, 1.0 ) ) * ridge * 3.0;
#elif SHAPE == 4
    // cavity: the wall of the hollow is lit (the stars inside)
    float rq = length( p / uHalf - CAVITY );
    float rim = exp( -pow( ( rq - HOLLOW - 0.06 ) / 0.07, 2.0 ) );
    gas *= 1.0 + 2.5 * rim;
#endif
    // brighter filaments, darker lanes
    float glow = 0.5 + 0.5 * smoothstep( -1.5, 1.5, z );
    float fade = edge( p );
    float s = clamp( gas * tint.a * fade * k * dt, 0.0, 1.0 );
    // dust: dark gas, eroded as the gas is, that hides what is behind it
    float sd = 0.0;
    if ( dark > 1e-4 ) {
      float dgas = smoothstep( 0.0, 0.5, min( dark, 1.0 ) - 0.6 * uTurb + z * 0.5 * uTurb );
      sd = clamp( dgas * uDust * fade * k * 4.0 * dt, 0.0, 1.0 );
    }
    // lit from inside (a strike): the gas brightens and takes the light's colour
    vec3 lit = vec3( 0.0 );
    for ( int j = 0; j < 4; j++ ) {
      if ( j >= uLightCount ) break;
      vec3 dl = p - uLights[ j ].xyz;
      float x2 = dot( dl, dl ) / ( uLights[ j ].w * uLights[ j ].w );
      lit += uLightColor[ j ].rgb * uLightColor[ j ].a * ( exp( -x2 ) + 0.3 / ( 1.0 + 2.0 * x2 ) );
    }
    float litL = max( lit.r, max( lit.g, lit.b ) );
    acc += ( 1.0 - alpha ) * ( ( tint.rgb * glow * boost * ( 1.0 + 2.5 * litL ) + lit * 2.0 ) * s * ( 1.0 - sd ) + uDustColor * sd );
    alpha += ( 1.0 - alpha ) * clamp( s + sd, 0.0, 1.0 );
    if ( alpha > 0.98 ) break;
  }
  // premultiplied: add adds acc, normal lays it over
  gl_FragColor = vec4( acc, alpha );
}`,ka=`
precision highp float;
uniform sampler2D uGas;
uniform vec2 uFull;
uniform float uOpacity;
void main() {
  vec4 c = texture2D( uGas, gl_FragCoord.xy / uFull );
  if ( c.a <= 0.002 ) discard;
  gl_FragColor = c * uOpacity;
}`,Ce=1.7*St;function nt(e,t){const o=b(a=>a-Math.floor(a),"fr");return{body:[o(e.body[0]+t[0]),o(e.body[1]+t[1])],wisp:[o(e.wisp[0]+t[0]*Ce),o(e.wisp[1]+t[1]*Ce)]}}b(nt,"stepDrift");function za(e){const o=[[],[],[]];for(let a=0;a<=96;a++){const l=a/96*Math.PI*2,f=Math.cos(l),r=Math.sin(l);o[0].push(e[0]*f,0,e[2]*r),o[1].push(e[0]*f,e[1]*r,0),o[2].push(0,e[1]*f,e[2]*r)}return o}b(za,"ballRuns");function La(e,t,o,a){const l=new Ue;l.name=`nebula:${e.id??""}`;const f=e.size===void 0,r=f?(()=>{const s=Math.max(.001,n(e.radius,100));return[s,s,s]})():Sa(e.size).map(s=>s/2),d=o.clouds.slice(0,q),i=d.filter(s=>!s.dust),x=i.length?i.reduce((s,h)=>s+h.radius,0)/i.length:1,p=Math.max(0,Kt.indexOf(e.shape)),M=p===3?64:ga,m=e.noise_scale!==void 0?Math.max(0,n(e.noise_scale,0)):wa/x,v=p===3?.8:p===6?2.2:p>0?ya:1,u=m/xa*(e.noise_scale===void 0?v:1),S=a(0),k=V(e.core).color,c=k!==void 0?t.color(k,"#ffffff"):null,y=V(e.dust),O=y.color!==void 0?t.color(y.color,"#000000"):[0,0,0],T=Math.max(1,Math.min(4,Array.isArray(e.colors)?e.colors.length:1)),C=p===5&&pe(e.band,false)?V(e.band):null,g=p===5&&e.columns?V(e.columns):null,_=pe(e.lightning,false)?V(e.lightning):null,P=C?t.color(C.color,ie.glow):[0,0,0],U=p===6?V(e.wake):null,j=p===6?V(e.ribbon):null,J=U?.side==="down"?-1:1,E={waves:Math.max(0,n(j?.waves,2.5)),ay:Math.max(0,n(j?.amplitude,.2)),az:Math.max(0,n(j?.amplitude,.2))*.6,phase:0,base:-.55},I=j?t.color(j.color,ie.glow):[1,1,1,1],ae=j?V(j.glow):{},z=j?ae.color!==void 0?t.color(ae.color,ie.glow):a(0):[1,1,1,1],H=j?n(j.speed,0):0,L={...sa(),uNoise:{value:aa()},uCam:{value:new R},uFwd:{value:new R(0,0,-1)},uOrtho:{value:0},uWorldScale:{value:1},uBall:{value:f?1:0},uHalf:{value:new R(r[0],r[1],r[2])},uCount:{value:d.length},uClouds:{value:Array.from({length:q},(s,h)=>d[h]?new N(d[h].xyz[0],d[h].xyz[1],d[h].xyz[2],Math.max(...d[h].axes)*(d[h].dust?-1:1)):new N(0,0,0,1))},uShapes:{value:Array.from({length:q},(s,h)=>d[h]?Ca(d[h]):new mt)},uBase:{value:new N(S[0],S[1],S[2],(S[3]??1)*.55)},uCore:{value:c?new N(c[0],c[1],c[2],1):new N(0,0,0,0)},uDust:{value:Math.max(0,Math.min(1,n(y.amount,.8)))},uDustColor:{value:new R(O[0],O[1],O[2])},uTints:{value:Array.from({length:q},(s,h)=>{if(!d[h]||d[h].dust)return new N(0,0,0,0);const A=a(d[h].color);return new N(A[0],A[1],A[2],(A[3]??1)*d[h].opacity)})},uDensity:{value:Math.max(0,n(e.density,1))},uK:{value:2.2/x},uMinStep:{value:x/10},uTurb:{value:Math.max(0,Math.min(1,n(e.turbulence,.5)))},uFreq:{value:u},uWarpOff:{value:new R},uWispOff:{value:new R},uStops:{value:Array.from({length:4},(s,h)=>{const A=a(Math.min(h,T-1));return new N(A[0],A[1],A[2],(A[3]??1)*.8)})},uStopCount:{value:T},uBand:{value:C?new N(P[0],P[1],P[2],Math.max(0,n(C.brightness,1))):new N(0,0,0,0)},uBandW:{value:C?Math.max(.01,Math.min(.5,n(C.width,.08))):.08},uGap:{value:Math.max(0,Math.min(.45,n(e.gap,.56)/2))},uColWidth:{value:(()=>{const s=g?.width,h=Array.isArray(s)?[n(s[0],1),n(s[1]??s[0],1)]:[n(s,1),n(s,1)];return new Z(Math.max(.1,Math.min(h[0],h[1])),Math.max(.1,h[0],h[1]))})()},uWaist:{value:Math.max(.05,Math.min(1,n(g?.waist,.2)))},uTime:{value:0},uColKind:{value:g?Math.max(0,["none","fire","vortex"].indexOf(g.kind??"fire")):0},uLights:{value:Array.from({length:He},()=>new N(0,0,0,1))},uLightColor:{value:Array.from({length:He},()=>new N(0,0,0,0))},uLightCount:{value:0},uRibbon:{value:new N(E.waves,E.ay,E.az,0)},uWake:{value:new R(E.base,J,Math.max(-1,Math.min(1,n(U?.lean,0))))},uRibbonCore:{value:new R(I[0],I[1],I[2])},uRibbonGlow:{value:new R(z[0],z[1],z[2])},uVeins:{value:p===5?Math.max(0,Math.min(1,n(e.veins,0))):0},uSwirl:{value:new R(Math.max(1,Math.round(n(V(e.arms).count,3))),1/Math.tan(Math.min(60,Math.max(5,n(V(e.arms).pitch,20)))*Math.PI/180),Math.max(.01,Math.min(.5,n(e.thickness,.12))))},uColCount:{value:g&&g.kind!=="lightning"?Math.min(q,Math.max(0,Math.round(n(g.count,4)))):0},uColColor:{value:(()=>{const s=g?t.color(g.color,ie.glow):[1,1,1,1];return new N(s[0],s[1],s[2],s[3]??1)})()}},Q=new ce({uniforms:L,vertexShader:lt,fragmentShader:Aa,defines:{SHAPE:p,STEPS:M},depthTest:false,depthWrite:false,side:$e,blending:Dt}),Ye=f?new Bt(r[0]*1.02,3):new ht(r[0]*2,r[1]*2,r[2]*2),ge=new be(Ye,Q);ge.matrixAutoUpdate=false,ge.frustumCulled=false;const Ae=new Nt;Ae.add(ge),Ae.matrixWorldAutoUpdate=false;let oe=null;const ke={uGas:{value:null},uFull:{value:new Z(1,1)},uOpacity:{value:Math.max(0,n(e.opacity,1))}},Mt=e.blend!=="normal",Ct=new ce({uniforms:ke,vertexShader:lt,fragmentShader:ka,transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,side:$e,blending:Mt?vt:Ke}),$=new be(Ye,Ct);$.name="nebula-volume",$.renderOrder=2.25,l.add($);const ze=new ue,Ze=new R,Je=new Ge,At=b(s=>{ze.copy($.matrixWorld).invert(),s.getWorldPosition(Ze),L.uCam.value.copy(Ze).applyMatrix4(ze),s.getWorldDirection(L.uFwd.value),L.uFwd.value.transformDirection(ze),L.uOrtho.value=s.isOrthographicCamera?1:0,L.uWorldScale.value=$.matrixWorld.getMaxScaleOnAxis()},"aim"),B=Xe(e,l,{radius:Math.hypot(r[0],r[1],r[2]),materials:[Q]}),Le=new Map,Oe=new ue,ee=new R;B.setLights=(s,h)=>{if(h.length)Le.set(s,h);else if(!Le.delete(s))return;const A=[...Le.values()].flat().sort((F,re)=>re.level-F.level).slice(0,He);$.updateWorldMatrix(true,false),Oe.copy($.matrixWorld).invert();const W=$.matrixWorld.getMaxScaleOnAxis()||1;A.forEach((F,re)=>{ee.set(F.at[0],F.at[1],F.at[2]).applyMatrix4(Oe),L.uLights.value[re].set(ee.x,ee.y,ee.z,Math.max(.001,F.radius/W)),L.uLightColor.value[re].set(F.color[0],F.color[1],F.color[2],F.level)}),L.uLightCount.value=A.length,t.requestFrame?.()},B.contains=s=>($.updateWorldMatrix(true,false),ee.set(s[0],s[1],s[2]).applyMatrix4(Oe.copy($.matrixWorld).invert()),f?ee.length()<=r[0]:Math.abs(ee.x)<=r[0]&&Math.abs(ee.y)<=r[1]&&Math.abs(ee.z)<=r[2]);const Te=b(()=>{const s=[];for(let h=0;h<=160;h++){const A=-.92+1.84*h/160,[W,F]=Ma(A,E);s.push(A*r[0],W*J*r[1],F*r[2])}return s},"ribRun"),we=g&&g.kind==="lightning"?ot({type:"lightning",id:`${B.id}:columns`,mode:"column",count:Math.min(q,Math.max(1,Math.round(n(g.count,4)))),size:[r[0]*2,r[1]*.5,r[2]*2],color:g.color,glow:g.glow,speed:g.speed,seed:n(e.seed,1)},t):null,le=_?ot(p===6&&_.mode==="crawl"?{seed:n(e.seed,1),..._,type:"lightning",id:`${B.id}:lightning`,mode:"crawl",size:[r[0]*2,r[1]*2,r[2]*2],path:b(()=>Te(),"path"),up:[0,J,0]}:{seed:n(e.seed,1),..._,type:"lightning",id:`${B.id}:lightning`,mode:"strike",size:[r[0]*1.8,r[1]*(p===5?.75:1.5),r[2]*1.8]},t):null;for(const s of[we,le])s&&(l.add(s.node),B.lines.push(...s.lines));gt(B,{runs:f?za(r):yt(r[0],r[1],r[2],1),color:[...S],body:[$,...[we,le].filter(s=>!!s).map(s=>s.node)]});const de=[];if(j&&pe(e.ribbon,true)){const s=Math.max(.5,n(j.width,6)),h=pe(j.glow,true),A=h?Math.max(0,n(ae.width,8)):0,W=Te();A&&de.push(new Ee([W],{color:z,width:s*A,opacity:.5,soft:true,lighten:true})),h&&de.push(new Ee([W],{color:z,width:s*3,opacity:.9,soft:true,lighten:true})),de.push(new Ee([W],{color:I,width:s,opacity:1,additive:true,tube:true}));for(const F of de)F.object.renderOrder=F.style.lighten?2.2:3.4,l.add(F.object),B.lines.push(F)}let Fe=null;B.prerender=(s,h,A,W,F,re)=>{if(!$.visible)return;Fe=h;const _e=ra(s,h,A,W,F,re);ia(L,_e);const[tt,at]=[_e.target.x,_e.target.y];(!oe||oe.width!==tt||oe.height!==at)&&(oe?.dispose(),oe=new ft(tt,at,{depthBuffer:false,minFilter:Be,magFilter:Be})),$.updateWorldMatrix(true,false),ge.matrixWorld.copy($.matrixWorld),At(A);const Lt=s.getRenderTarget();s.getClearColor(Je);const Ot=s.getClearAlpha();try{s.setRenderTarget(oe),s.setClearColor(0,0),s.clear(true,false,false),s.render(Ae,A)}finally{s.setRenderTarget(Lt),s.setClearColor(Je,Ot)}ke.uGas.value=oe.texture,ke.uFull.value.set(W,F)},B.dispose=()=>{we?.dispose?.(),le?.dispose?.(),oe?.dispose(),Q.dispose(),Fe&&la(Fe)};const kt=b(s=>s*u/1e3,"toRate"),xe=bt(e.drift,[0,0]),Qe=[...xe];let te=null,fe=null;const et=b((s,h)=>{const A=Qe.map(kt);if(te?fe!==null&&(te=nt(te,[(h-fe)*A[0],(h-fe)*A[1]])):te=nt({body:[0,0],wisp:[0,0]},[h*A[0],h*A[1]]),fe=h,L.uWarpOff.value.set(-te.body[0],0,-te.body[1]),L.uWispOff.value.set(te.wisp[0],.37,te.wisp[1]),L.uTime.value=h,H){E.phase=-Math.PI*E.waves*H*h/1e3/r[0],L.uRibbon.value.w=E.phase;const W=H*h/1e3*u*.5;L.uWarpOff.value.y=-(W-Math.floor(W)),L.uWispOff.value.y=.37-(W*Ce-Math.floor(W*Ce));const F=Te();for(const re of de)re.setRuns([F])}return we?.tick?.(s,h),le?.tick?.(s,h),A[0]!==0||A[1]!==0||!!g||!!le||!!H},"tick");B.tick=xe[0]||xe[1]||g||le||H?et:null;const zt=L.uDensity.value;return B.live=(s,h)=>{if(s==="density")return L.uDensity.value=h===null||!Number.isFinite(h)?zt:Math.max(0,h),t.requestFrame?.(),true;const A=s==="drift"?[0,1]:s==="drift.0"?[0]:s==="drift.1"?[1]:null;if(!A)return false;for(const W of A)Qe[W]=h===null||!Number.isFinite(h)?xe[W]:h;return B.tick||(te={body:[0,0],wisp:[0,0]},fe=null,B.tick=et),true},B}b(La,"buildNebulaVolume");const Oa=["band","columns","lightning","core","dust","ribbon","wake"],Ta={badlands:{render:"volume",shape:"layers",size:[500,140,500],count:6,colors:["var(--lcars-yellow, var(--lcards-yellow-medium))","var(--lcars-orange, var(--lcards-orange-medium))","var(--lcars-red, var(--lcards-orange-dark))"],seed:3,drift:[4,1],veins:.8,gap:.4,band:{brightness:1.5,width:.1,color:"var(--lcars-orange, var(--lcards-orange-medium))"},columns:{count:8,kind:"fire",width:[1,3],color:"var(--lcars-butter, var(--lcards-yellow-lightest))"}},badlands_voyager:{render:"volume",shape:"layers",size:[500,160,500],count:4,colors:["var(--lcars-peach, var(--lcards-orange-lightest))","var(--lcars-mauve, var(--lcards-orange-light))","var(--lcars-black-cherry, var(--lcards-gray-dark))"],seed:8,drift:[3,0],band:{brightness:1,color:"var(--lcars-butter, var(--lcards-yellow-lightest))"},columns:{count:7,kind:"lightning",speed:.6,color:"var(--lcars-roseblush, var(--lcards-orange-lightest))",glow:{color:"var(--lcars-magenta, var(--lcards-orange-medium))"}},lightning:{rate:.8,branches:3,color:"var(--lcars-space-white, var(--lcards-moonlight))",glow:{color:"var(--lcars-magenta, var(--lcards-orange-medium))"}}},nexus:{render:"volume",shape:"wake",size:[2e3,500,500],count:8,colors:["var(--lcars-roseblush, var(--lcards-orange-lightest))","var(--lcars-red, var(--lcards-orange-dark))","var(--lcars-black-cherry, var(--lcards-gray-dark))"],seed:2,turbulence:.55,wake:{lean:.35},ribbon:{waves:2.5,amplitude:.2,speed:40,width:4,color:"var(--lcars-space-white, var(--lcards-moonlight))",glow:{color:"var(--lcars-violet-creme, var(--lcards-moonlight))"}},lightning:{mode:"crawl",count:18,reach:.18,width:1.4,color:"var(--lcars-space-white, var(--lcards-moonlight))",glow:{color:"var(--lcars-lavender, var(--lcards-blue-light))"}}}};function Fa(e){const t=e&&typeof e.preset=="string"?Ta[e.preset]:void 0;if(!t)return e;const o={...t,...e};for(const l of Oa){const f=t[l],r=e[l];f&&typeof f=="object"&&r&&typeof r=="object"&&!Array.isArray(r)?o[l]={...f,...r}:f&&r===true&&(o[l]=f)}e.radius!==void 0&&e.size===void 0&&delete o.size;const a=_a(e,t);if(a!==1){e.drift===void 0&&t.drift!==void 0&&(o.drift=Ve(t.drift,a));const l=o.ribbon,f=e.ribbon&&typeof e.ribbon=="object"&&e.ribbon.speed!==void 0;l&&typeof l=="object"&&!f&&typeof l.speed=="number"&&(o.ribbon={...l,speed:Ve(l.speed,a)})}return o}b(Fa,"withNebulaPreset");function _a(e,t){const o=Array.isArray(t.size)?t.size[0]:Number(t.size);let a=NaN;return e.size!==void 0?a=Array.isArray(e.size)?Number(e.size[0]):typeof e.size=="number"?e.size:NaN:typeof e.radius=="number"&&(a=2*e.radius),Number.isFinite(a)&&a>0&&o>0?a/o:1}b(_a,"sizeRatio");const Ve=b((e,t)=>Array.isArray(e)?e.map(o=>Ve(o,t)):typeof e=="number"?Number((e*t).toPrecision(4)):e,"scaleSpeed"),st=10,Ea=[.25,.55],Pe=[3,5],We=[.6,1.6],Ha=1.5,it=4;function ut(e,t,o){const a=[(o()-.5)*Math.PI,o()*Math.PI*2,(o()-.5)*Math.PI];return t<=0?{axes:[e,e,e],turn:[0,0,0]}:{axes:[e*(1+1.5*t),e*(1-.6*t),e*(1-.3*t)],turn:a}}b(ut,"stretchedAxes");function ja(e){const t=ye(n(e.seed,1)),o=e.size!==void 0?Wa(e.size):null,a=o?Math.max(...o)/2:Math.max(.001,n(e.radius,100)),l=Math.max(1,Array.isArray(e.colors)?e.colors.length:1),[f,r]=e.render==="volume"?Ea:[.15,.4],[d,i]=[n(e.min_radius,a*f),n(e.max_radius,a*r)].map(u=>Math.max(.001,u)).sort((u,S)=>u-S),[x,p]=[n(e.brightness?.[0],.3),n(e.brightness?.[1],.8)].map(u=>Math.max(0,Math.min(1,u))).sort((u,S)=>u-S);let M;if(Array.isArray(e.clouds)&&e.clouds.length){const u=e.clouds.filter(c=>c&&typeof c=="object");let S=0,k=0;M=[],u.forEach((c,y)=>{const O=c.dust===true;if(O?k++>=it:S++>=st)return;const T=Math.max(.001,n(c.radius,(d+i)/2)),C=Array.isArray(c.size)?c.size:null,g=C?[0,1,2].map(U=>Math.max(.001,n(C[U],T*2)/2)):[T,T,T],_=Array.isArray(c.rotation)?c.rotation:null,P=_?[n(_[0],0),-n(_[1],0),n(_[2],0)].map(U=>U*Math.PI/180):[0,0,0];M.push({xyz:Array.isArray(c.xyz)?[n(c.xyz[0],0),n(c.xyz[1],0),n(c.xyz[2],0)]:[0,0,0],radius:C?Math.max(...g):T,axes:g,turn:P,color:c.color!==void 0?-1-y:y%l,opacity:Math.max(0,Math.min(1,n(c.opacity,(x+p)/2))),dust:O})})}else{const u=Math.max(1,Math.min(st,Math.round(n(e.count,4)))),S=Math.max(0,Math.min(1,n(e.stretch,0))),k=ye(n(e.seed,1)*7919+13);M=[];for(let O=0;O<u;O++){const T=Math.floor(t()*l)%l,C=qe(t,o,a),g=d+t()*(i-d);M.push({xyz:C,radius:g,...ut(g,S,k),color:T,opacity:x+t()*(p-x),dust:false})}const c=ye(n(e.seed,1)*104729+71),y=Math.max(0,Math.min(it,Math.round(n(V(e.dust).count,0))));for(let O=0;O<y;O++){const T=M[O%u],C=qe(c,null,T.radius*.25),g=T.radius*(.8+c()*.3);M.push({xyz:T.xyz.map((_,P)=>_+C[P]),radius:g,...ut(g,Math.max(S,.55),c),color:0,opacity:1,dust:true})}}const m=[];let v=0;return M.forEach((u,S)=>{if(u.dust)return;const k=Pe[0]+Math.floor(t()*(Pe[1]-Pe[0]+1)),c=[.6+t()*.3,.1+t()*.2];for(let y=0;y<k;y++){const O=y===0?0:u.radius*.45,T=y===0?[0,0,0]:Ra(qe(t,null,O),u),C=[u.xyz[0]+T[0],u.xyz[1]+T[1]*.6,u.xyz[2]+T[2]],g=u.radius*(y===0?1:.55+t()*.35);m.push({xyz:C,radius:g,cloud:S,opacity:u.opacity*(y===0?.6:.9/(k-1)),stops:c,offset:[t()*97,t()*97]}),v=Math.max(v,Math.hypot(...C)+g)}}),{clouds:M,puffs:m,extent:v}}b(ja,"nebulaLayout");function Ra(e,t){if(t.axes[0]===t.axes[1]&&t.axes[1]===t.axes[2]&&!t.turn.some(Boolean))return e;const o=[0,1,2].map(a=>e[a]*t.axes[a]/t.radius);return Pa(o,t.turn)}b(Ra,"alongAxes");function Pa(e,t){const[o,a,l,f,r,d]=[Math.cos(t[0]),Math.sin(t[0]),Math.cos(t[1]),Math.sin(t[1]),Math.cos(t[2]),Math.sin(t[2])];let[i,x,p]=e;return[i,x]=[i*r-x*d,i*d+x*r],[x,p]=[x*o-p*a,x*a+p*o],[i,p]=[i*l+p*f,-i*f+p*l],[i,x,p]}b(Pa,"turnYXZ");function Wa(e){if(Array.isArray(e)){const o=Math.max(.001,n(e[0],200));return[o,Math.max(.001,n(e[1],o/5)),Math.max(.001,n(e[2],o))]}const t=Math.max(.001,n(e,200));return[t,t,t]}b(Wa,"boxSize");function qe(e,t,o){if(t)return[(e()-.5)*t[0],(e()-.5)*t[1],(e()-.5)*t[2]];const a=e()*2-1,l=e()*2*Math.PI,f=Math.sqrt(1-a*a),r=o*Math.cbrt(e());return[r*f*Math.cos(l),r*a,r*f*Math.sin(l)]}b(qe,"inside");function ct(e,t,o,a){const[l,f]=me(o),[r,d]=me(a);e.set(l,r),t.set(f,d)}b(ct,"driftUniforms");const qa=`
attribute vec2 corner;
attribute vec3 puff;
attribute vec4 tint;
attribute vec4 shape;
varying vec2 vUv;
varying vec4 vTint;
varying vec2 vStops;
varying vec2 vOffset;
void main() {
  float radius = puff.x;
  vec4 view = modelViewMatrix * vec4( position, 1.0 );
  // the camera's distance along its view direction (an orthographic camera too)
  float dist = -view.z;
  float t = clamp( ( dist - ${We[0].toFixed(2)} * radius ) / ( ${(We[1]-We[0]).toFixed(2)} * radius ), 0.0, 1.0 );
  float fade = t * t * ( 3.0 - 2.0 * t );
  view.xy += corner * radius;
  vUv = corner;
  vTint = vec4( tint.rgb, tint.a * fade );
  vStops = shape.xy;
  vOffset = shape.zw;
  gl_Position = projectionMatrix * view;
  // a puff with nothing to show leaves the screen (no fill cost)
  if ( vTint.a <= 0.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
}`,Da=`
precision highp float;
${Gt}
varying vec2 vUv;
varying vec4 vTint;
varying vec2 vStops;
varying vec2 vOffset;
uniform float uTurb;
uniform float uScale;
// drift, split into whole cells and the rest per field (a field's own multiple
// of the drift, so its coordinate never jumps when the rest wraps)
uniform ivec2 uWarpCell;
uniform vec2 uWarpLocal;
uniform ivec2 uWispCell;
uniform vec2 uWispLocal;
uniform float uOpacity;

// The preset's gradient: 1 at the middle, s.x at 0.4, s.y at 0.7, 0 at the edge
float profile( float r, vec2 s ) {
  if ( r < 0.4 ) return mix( 1.0, s.x, r / 0.4 );
  if ( r < 0.7 ) return mix( s.x, s.y, ( r - 0.4 ) / 0.3 );
  if ( r < 1.0 ) return mix( s.y, 0.0, ( r - 0.7 ) / 0.3 );
  return 0.0;
}

void main() {
  float r0 = length( vUv );
  if ( r0 >= 1.0 ) discard;
  vec2 q = vUv * uScale + vOffset;
  // edge turbulence, and wisps at a finer scale drifting the other way (the preset's shader)
  float warp = lcFbm( uWarpCell, q + uWarpLocal, 4 );
  float wisp = lcFbm( uWispCell, q * 3.0 + vec2( 17.3, -9.1 ) + uWispLocal, 5 );
  float tex = mix( 0.3, 1.35, smoothstep( -0.6, 0.9, wisp ) );
  float r = r0 + uTurb * 0.3 * warp;
  // the turbulence can pull the gradient inside the quad's edge: fade the rim so no circle shows
  float rim = 1.0 - smoothstep( 0.8, 1.0, r0 );
  float a = clamp( profile( r, vStops ) * tex, 0.0, 1.0 ) * rim * vTint.a * uOpacity;
  if ( a <= 0.002 ) discard;
  gl_FragColor = vec4( vTint.rgb, a );
}`;function oo(e,t){e=Fa(e);const o=new Ue;o.name=`nebula:${e.id??""}`;const{clouds:a,puffs:l,extent:f}=ja(e),d=(Array.isArray(e.colors)&&e.colors.length?e.colors:[e.colors!=null&&!Array.isArray(e.colors)?e.colors:e.color]).map(z=>t.color(z,ie.nebula)),i=b(z=>z>=0?d[z%d.length]:t.color(e.clouds[-1-z].color,ie.nebula),"colorOf");if(e.render==="volume")return La(e,t,{clouds:a},i);const x=l.length,p=new Float32Array(x*12),M=new Float32Array(x*8),m=new Float32Array(x*12),v=new Float32Array(x*16),u=new Float32Array(x*16),S=new Uint16Array(x*6),k=[-1,-1,1,-1,1,1,-1,1];l.forEach((z,H)=>{const D=i(a[z.cloud].color);for(let L=0;L<4;L++){const Q=H*4+L;p.set(z.xyz,Q*3),M.set([k[L*2],k[L*2+1]],Q*2),m.set([z.radius,0,0],Q*3),v.set([D[0],D[1],D[2],(D[3]??1)*z.opacity],Q*4),u.set([z.stops[0],z.stops[1],z.offset[0],z.offset[1]],Q*4)}S.set([0,1,2,0,2,3].map(L=>L+H*4),H*6)});const c=new It;c.setAttribute("position",new he(p,3)),c.setAttribute("corner",new he(M,2)),c.setAttribute("puff",new he(m,3)),c.setAttribute("tint",new he(v,4)),c.setAttribute("shape",new he(u,4)),c.setIndex(new Vt(S,1)),c.computeBoundingSphere(),c.boundingSphere&&(c.boundingSphere.radius=Math.max(c.boundingSphere.radius,f));const y=l.length?l.reduce((z,H)=>z+H.radius,0)/l.length:1,O=e.noise_scale!==void 0?Math.max(0,n(e.noise_scale,0))*y:Ha,T=e.blend!=="normal",C={uTurb:{value:Math.max(0,Math.min(1,n(e.turbulence,.5)))},uScale:{value:O},uWarpCell:{value:new Z(0,0)},uWarpLocal:{value:new Z(0,0)},uWispCell:{value:new Z(0,0)},uWispLocal:{value:new Z(0,0)},uOpacity:{value:Math.max(0,n(e.opacity,1))}},g=new ce({uniforms:C,vertexShader:qa,fragmentShader:Da,transparent:true,depthTest:true,depthWrite:false,blending:T?vt:Ke}),_=new be(c,g);_.renderOrder=.25,o.add(_);const P=Xe(e,o,{radius:f}),U=b(z=>z/y*O/1e3,"toRate"),j=bt(e.drift,[0,0]),J=[...j];let E=null,I=null;const ae=b((z,H)=>{const D=J.map(U);return E?I!==null&&(E=[E[0]+(H-I)*D[0],E[1]+(H-I)*D[1]]):E=[H*D[0],H*D[1]],I=H,ct(C.uWarpCell.value,C.uWarpLocal.value,E[0],E[1]),ct(C.uWispCell.value,C.uWispLocal.value,-1.7*E[0],-1.7*E[1]),D[0]!==0||D[1]!==0},"tick");return P.tick=j[0]||j[1]?ae:null,P.live=(z,H)=>{const D=z==="drift"?[0,1]:z==="drift.0"?[0]:z==="drift.1"?[1]:null;if(!D)return false;for(const L of D)J[L]=H===null||!Number.isFinite(H)?j[L]:H;return P.tick||(E=[0,0],I=null,P.tick=ae),true},P}b(oo,"buildNebula");const X={plasma:0,fluid:1,contour:2,bands:3,swirl:4},ve=16,Ba=3,dt=10,De=new R(1,.35,.6).normalize(),w=b(e=>`var(--lcards-${e})`,"pal"),Na={gas_giant:{type:"bands",colors:[w("yellow-light"),w("yellow-dark"),w("yellow-lightest"),w("orange-light"),w("yellow-light"),w("yellow-darkest")],num_bands:15,turbulence:.35,num_octaves:5},ringed_giant:{type:"bands",colors:[w("yellow-lightest"),w("yellow-light"),w("yellow-medium-light"),w("yellow-dark")],num_bands:19,turbulence:.15,num_octaves:4},ice_giant:{type:"bands",colors:[w("blue-light"),w("blue-medium-light"),w("blue-light"),w("green-lightest")],num_bands:7,turbulence:.08,num_octaves:3},storm_giant:{type:"bands",colors:[w("blue-medium"),w("blue-medium-dark"),w("blue-medium-light"),w("blue-dark")],num_bands:9,turbulence:.4,num_octaves:5},clouds:{type:"bands",colors:[w("yellow-lightest"),w("yellow-medium"),w("yellow-light"),w("orange-lightest")],num_bands:5,turbulence:.9,num_octaves:5,speed:.4},lava:{type:"contour",colors:[w("gray-darkest"),w("gray-darkest"),w("gray-darkest"),w("gray-dark"),w("orange-dark"),w("yellow-medium")],num_bands:9,num_octaves:4,blend_colors:false},ice:{type:"contour",colors:[w("blue-medium-light"),w("blue-light"),w("moonlight"),w("gray-lightest")],num_bands:6,num_octaves:5},rocky:{type:"contour",colors:[w("gray-medium-dark"),w("gray-medium"),w("gray-medium-light"),w("gray-light")],num_bands:7,num_octaves:6},terran:{type:"contour",colors:[w("blue-dark"),w("blue-medium-dark"),w("green-medium"),w("green-medium-light"),w("yellow-dark"),w("gray-lightest")],num_bands:8,num_octaves:5,blend_colors:false}};function $a(e){const t=e&&typeof e=="object"?e:{},o=typeof t.preset=="string"?Na[t.preset]:void 0;return o?{...o,...t}:t}b($a,"resolveFill");const se={a:"var(--lcars-blue, var(--lcards-blue-medium))",b:"var(--lcars-orange, var(--lcards-orange-medium))",wash:"var(--lcars-blue, var(--lcards-blue-medium))"},Ia=`
varying vec3 vPos;
void main() {
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Va=`
precision highp float;
${Zt}
varying vec3 vPos;
uniform int uType;
uniform int uOctaves;
uniform float uFreq;
uniform ivec3 uCell;
uniform vec3 uLocal;
uniform vec4 uColorA;
uniform vec4 uColorB;
uniform vec4 uStops[ ${ve} ];
uniform int uStopCount;
uniform float uBands;
uniform float uFill;
uniform bool uBlend;
uniform vec4 uFillColor;
uniform bool uHasFill;
uniform vec4 uBase;
uniform float uOpacity;
uniform float uRadius;
uniform float uTurb;
uniform vec2 uTau;
uniform vec2 uFade;
uniform float uAng;
uniform float uFall;
uniform float uWind;
uniform float uRipple;
uniform float uDepth;

// swirl: one layer of gas, streaks along a log spiral, turned and drawn in by tau seconds
float swirlLayer( float th, float r, float lr, float tau ) {
  float u = th + uWind * lr - uAng * tau * 1.15 / ( r + 0.15 );
  float l = lr + uFall * tau;
  float k = uFreq * uRadius / 3.0;
  // a coarse warp breaks the rings into clumps, then fine noise streaked along the spiral
  float w = lcFbm3( uCell, vec3( cos( u ) * 1.4, sin( u ) * 1.4, l * 2.5 ) * k + vec3( 5.2, 1.3, 7.7 ), 3 );
  l += 0.12 * uTurb * w;
  u += 0.5 * uTurb * w;
  vec3 p = vec3( cos( u ) * 2.4, sin( u ) * 2.4, l * 8.0 ) * k;
  return lcFbm3( uCell, p, uOctaves );
}

vec4 colorAtBand( float bandValue ) {
  float p = bandValue * float( uStopCount - 1 );
  if ( !uBlend ) return uStops[ clamp( int( floor( p + 0.5 ) ), 0, uStopCount - 1 ) ];
  int idx = min( uStopCount - 2, int( floor( p ) ) );
  return mix( uStops[ idx ], uStops[ idx + 1 ], p - float( idx ) );
}

void main() {
  float raw = lcFbm3( uCell, vPos * uFreq + uLocal, uOctaves );
  float n = clamp( ( raw + 1.0 ) * 0.5, 0.0, 1.0 );
  vec4 c;
  if ( uType == 0 ) {
    // plasma: colour B's bands over colour A's
    float pik = 3.141592653589793 * float( uOctaves );
    float aA = abs( sin( n * pik ) ) * uColorA.a;
    float aB = abs( cos( n * pik ) ) * uColorB.a;
    float a = aA + aB * ( 1.0 - aA );
    vec3 rgb = a > 0.001 ? ( uColorA.rgb * aA * ( 1.0 - aB ) + uColorB.rgb * aB ) / a : vec3( 0.0 );
    c = vec4( rgb, a );
  } else if ( uType == 1 ) {
    // fluid: the noise is the wash's alpha
    c = vec4( uColorA.rgb, n * uColorA.a );
  } else if ( uType == 3 ) {
    // bands: belts evenly spaced in latitude, colours repeating from the
    // south pole, the edges swirled by the noise and the belts mottled
    float lat = clamp( vPos.y / uRadius, -1.0, 1.0 );
    float bands = max( 2.0, floor( uBands + 0.5 ) );
    // noise stretched along the latitude, so the swirls run east-west
    float swirl = lcFbm3( uCell, vPos * vec3( 1.0, 4.0, 1.0 ) * uFreq * 1.5 + uLocal, uOctaves );
    float t = asin( lat ) / 3.141592653589793 + 0.5 + uTurb * swirl * ( 2.0 / bands );
    float s = max( 0.0, t ) * bands;
    int idx = int( floor( s ) );
    int i0 = idx - ( idx / uStopCount ) * uStopCount;
    int i1 = ( i0 + 1 ) - ( ( i0 + 1 ) / uStopCount ) * uStopCount;
    vec4 c0 = uStops[ i0 ];
    c = uBlend ? mix( c0, uStops[ i1 ], smoothstep( 0.55, 1.0, fract( s ) ) ) : c0;
    c.rgb *= 0.9 + 0.2 * n;
  } else if ( uType == 4 ) {
    // swirl: gas spiralling in round the object's y axis, faster near the
    // middle, streaked along the spiral with dark lanes, colours from the
    // middle (first stop) out to the rim, a rippled heart and a ragged edge.
    // Two layers a half cycle apart crossfade, so the winding never piles up.
    float r = length( vPos.xz ) / uRadius;
    float th = atan( vPos.z, vPos.x );
    float lr = log( max( r, 1e-3 ) );
    float g = uFade.x * swirlLayer( th, r, lr, uTau.x ) + uFade.y * swirlLayer( th, r, lr, uTau.y );
    g /= max( 1e-3, sqrt( uFade.x * uFade.x + uFade.y * uFade.y ) );
    float dens = smoothstep( -0.6, 0.5, g );
    float heart = 1.0 - smoothstep( 0.0, 0.28, r );
    float ripple = 0.75 + 0.25 * sin( r * 70.0 - uRipple );
    float coarse = lcFbm3( uCell, vec3( cos( th ), sin( th ), lr * 2.0 ) * 1.3, 2 );
    float edge = 1.0 - smoothstep( 0.55, 1.0, r + uTurb * 0.4 * coarse );
    c = colorAtBand( clamp( r, 0.0, 1.0 ) );
    // the lanes are thin gas, not empty: a dim floor under the streaks
    c.rgb *= mix( 0.3 + 1.0 * dens, ripple * 1.2, heart );
    c.a *= mix( 0.3 + 0.7 * dens, 1.0, heart * 0.8 ) * edge;
    // down a well the gas thins out before the narrow throat, into the light at its heart
    if ( uDepth > 0.0 ) c.a *= 1.0 - smoothstep( 0.3, 0.75, -vPos.y / uDepth );
  } else {
    // contour: stepped bands, the lowest flooded below fill_level
    float bands = max( 2.0, floor( uBands + 0.5 ) );
    vec4 land = colorAtBand( clamp( floor( n * bands ), 0.0, bands - 1.0 ) / ( bands - 1.0 ) );
    c = land;
    if ( uFill > 0.0 ) {
      float t = uBlend ? clamp( ( n - uFill ) / ( 1.0 / bands ), 0.0, 1.0 ) : ( n >= uFill ? 1.0 : 0.0 );
      vec3 under = uHasFill ? mix( land.rgb, uFillColor.rgb, uFillColor.a ) : land.rgb;
      c = vec4( mix( under, land.rgb, t ), mix( uHasFill ? land.a : 0.0, land.a, t ) );
    }
  }
  c.a *= uOpacity;
  // over the base (a sphere's body colour), premultiplied
  float a = c.a + uBase.a * ( 1.0 - c.a );
  if ( a <= 0.001 ) discard;
  gl_FragColor = vec4( c.rgb * c.a + uBase.rgb * uBase.a * ( 1.0 - c.a ), a );
}`;function Ua(e){let t=e.length?e:[[1,1,1,1]];if(t.length===1&&(t=[t[0],t[0]]),t.length>ve){const o=t;t=Array.from({length:ve},(a,l)=>o[Math.round(l*(o.length-1)/(ve-1))])}return t}b(Ua,"contourStops");function ro(e,t,o){const a=$a(e),l=X[a.type]??X.plasma,f=Math.max(.001,o.radius),r=a.base_frequency!==void 0?Math.max(0,n(a.base_frequency,0)):Ba/f,d=Math.max(1,Math.min(xt,Math.round(n(a.num_octaves,l===X.contour?2:l===X.plasma?3:4)))),i=new Float32Array(ve*4);let x=2;if(l===X.contour||l===X.bands||l===X.swirl){const S=Array.isArray(a.colors)?a.colors:a.colors!==void 0?[a.colors]:[se.a,se.b],k=Ua(S.map(c=>t.color(c,se.a)));k.forEach((c,y)=>i.set([c[0],c[1],c[2],c[3]??1],y*4)),x=k.length}const p={uType:{value:l},uOctaves:{value:d},uFreq:{value:r},uCell:{value:new R(0,0,0)},uLocal:{value:new R(0,0,0)},uColorA:{value:t.color(l===X.fluid?a.color:a.color_a,l===X.fluid?se.wash:se.a)},uColorB:{value:t.color(a.color_b,se.b)},uStops:{value:i},uStopCount:{value:x},uBands:{value:Math.max(2,Math.min(64,n(a.num_bands,5)))},uFill:{value:Math.max(0,Math.min(.95,n(a.fill_level,0)))},uBlend:{value:a.blend_colors!==false},uFillColor:{value:a.fill_color!==void 0?t.color(a.fill_color,"transparent"):[0,0,0,0]},uHasFill:{value:a.fill_color!==void 0},uBase:{value:o.base??[0,0,0,0]},uOpacity:{value:Math.max(0,Math.min(1,n(a.opacity,1)))*(o.opacity??1)},uRadius:{value:f},uTurb:{value:Math.max(0,Math.min(1,n(a.turbulence,.3)))},uTau:{value:[0,0]},uFade:{value:[1,0]},uAng:{value:n(a.speed,0)/f},uFall:{value:.04*Math.sign(n(a.speed,0))},uWind:{value:2.2},uRipple:{value:0},uDepth:{value:Math.max(0,o.depth??0)}},M=new ce({uniforms:p,vertexShader:Ia,fragmentShader:Va,transparent:true,premultipliedAlpha:true,blending:Ke,side:o.solid?Ne:Ut,depthTest:true,depthWrite:!!o.solid}),m=n(a.speed,0);if(l===X.swirl)return{material:M,tick:m?(S,k)=>{const c=k/1e3;for(let y=0;y<2;y++){const O=(c/dt+y/2)%1;p.uTau.value[y]=O*dt,p.uFade.value[y]=1-Math.abs(2*O-1)}return p.uRipple.value=c*2.5%(2*Math.PI),true}:null};const v=m*r/1e3;return{material:M,tick:v?(S,k)=>{const c=k*v,[y,O]=me(De.x*c),[T,C]=me(De.y*c),[g,_]=me(De.z*c);return p.uCell.value.set(y,T,g),p.uLocal.value.set(O,C,_),true}:null}}b(ro,"fillMaterial");export{X as FILL_TYPES,ao as buildCube,oo as buildNebula,fa as cubeSize,ha as cubeSpots,ro as fillMaterial,ja as nebulaLayout,Pa as turnYXZ};
//# sourceMappingURL=effects-_l8m4ZL8.js.map
