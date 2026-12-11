var W=Object.defineProperty;var m=(s,S)=>W(s,"name",{value:S,configurable:true});import{I as Y,i as q,j as x,S as V,D as J,a3 as w,a7 as Z,a1 as Q,k as ee,b as j,m as ae,u as te,O as oe,a8 as le,L as re}from"./three.module-uXpSH0Zn.js";import{s as U,r as h}from"./scene-helpers-DKqLr9K0.js";const M=220,ie=`
float lcHash( float n ) { return fract( sin( n ) * 43758.5453123 ); }
`,ne=`
${ie}
uniform vec2 uSize;
uniform float uCell;
uniform float uSpread;
uniform float uTime;
uniform float uHalo;
uniform float uCross;
attribute vec2 aPos;
attribute vec2 aDim;
attribute float aSeed;
// 0 block, 1 vertical bar, 2 horizontal bar
attribute float aKind;
varying vec2 vLocal;
varying vec2 vHalf;
varying float vAlpha;
void main() {
  vec2 centre = uSize * 0.5;
  vec2 dim;
  vec2 at;
  float alpha;
  if ( aKind < 0.5 ) {
    float r = min( 1.0, length( aPos ) );
    float spread = max( uSpread, 0.001 );
    // lit from the centre out; the outer edge of the lit area fades rather than pops
    float edge = 1.0 - smoothstep( spread - 0.08, spread, r );
    // each block flickers between brightness steps, eased so it never strobes
    float beat = uTime * 0.0025 + lcHash( aSeed ) * 3.0;
    float life = mix( lcHash( aSeed * 31.0 + floor( beat ) ), lcHash( aSeed * 31.0 + floor( beat ) + 1.0 ), smoothstep( 0.0, 1.0, fract( beat ) ) );
    alpha = edge * ( 0.03 + 0.09 * life ) * ( 0.7 + 0.5 * spread ) * ( 1.0 - 0.55 * r / spread );
    dim = aDim * uCell;
    // snapped to the cell grid, so blocks line up in columns and rows
    at = floor( ( centre + aPos * uSize * vec2( 0.45, 0.42 ) ) / uCell + 0.5 ) * uCell;
  } else if ( aKind < 1.5 ) {
    dim = vec2( uCell, uSize.y * 0.76 );
    at = centre;
    alpha = uCross * ( 0.5 + 0.5 * uSpread );
  } else {
    dim = vec2( uSize.x * 0.8, uCell );
    at = centre;
    alpha = uCross * ( 0.5 + 0.5 * uSpread );
  }
  vHalf = dim * 0.5;
  vAlpha = alpha;
  // the quad grows by the halo on every side
  vec2 quad = dim + vec2( uHalo * 2.0 );
  vLocal = position.xy * quad;
  gl_Position = projectionMatrix * viewMatrix * vec4( at + vLocal, 0.0, 1.0 );
}`,se=`
uniform vec4 uColor;
uniform float uHalo;
uniform float uGlow;
varying vec2 vLocal;
varying vec2 vHalf;
varying float vAlpha;
void main() {
  // distance outside the block's rectangle (0 inside)
  float d = length( max( abs( vLocal ) - vHalf, 0.0 ) );
  float core = 1.0 - smoothstep( 0.0, 1.0, d );
  float s = max( uHalo * 0.45, 0.001 );
  float halo = exp( -( d * d ) / ( 2.0 * s * s ) ) * ( 1.0 - core );
  float a = vAlpha * uColor.a * ( core + halo * uGlow );
  // premultiplied, added: overlaps grow brighter
  gl_FragColor = vec4( uColor.rgb * a, a );
}`,ue=`
void main() {
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`,ce=`
uniform vec2 uSize;
uniform float uCell;
uniform float uSpread;
uniform float uBusy;
uniform float uTime;
uniform float uGridLines;
uniform float uMinor;
uniform sampler2D uLabels;
uniform vec4 uGrid;
uniform vec4 uBracket;
uniform vec4 uRing;
// 1 on a line of width w (px) at distance d, anti-aliased
float lcLine( float d, float w ) { return 1.0 - smoothstep( w * 0.5 - 0.5, w * 0.5 + 0.5, abs( d ) ); }
void main() {
  vec2 px = vec2( gl_FragCoord.x, uSize.y - gl_FragCoord.y );
  vec4 col = vec4( 0.0 );
  // grid: uGridLines divisions each way, 1 px lines
  vec2 pitch = uSize / uGridLines;
  vec2 g = px - floor( px / pitch + 0.5 ) * pitch;
  float grid = max( lcLine( g.x, 1.0 ), lcLine( g.y, 1.0 ) );
  // minor lines between the major ones, fainter; short ticks where they cross
  if ( uMinor > 1.0 ) {
    vec2 mp = pitch / uMinor;
    vec2 m = px - floor( px / mp + 0.5 ) * mp;
    float minor = max( lcLine( m.x, 1.0 ), lcLine( m.y, 1.0 ) ) * 0.35;
    float tick = lcLine( m.x, 1.0 ) * step( abs( g.y ), 3.0 ) + lcLine( m.y, 1.0 ) * step( abs( g.x ), 3.0 );
    grid = max( grid, max( minor, min( tick, 1.0 ) * 0.8 ) );
  }
  col = mix( col, vec4( uGrid.rgb, 1.0 ) * uGrid.a, grid * uGrid.a );
  // axis labels (a texture drawn on the CPU when the size or colour changes; premultiplied)
  vec4 lab = texture2D( uLabels, gl_FragCoord.xy / uSize );
  col = lab + col * ( 1.0 - lab.a );
  // brackets [ ] about the centre, widening a little with the spread
  vec2 c = uSize * 0.5;
  float bw = min( uSize.x * 0.6, uSize.y * 1.2 ) * ( 0.8 + 0.2 * uSpread );
  float top = uSize.y * 0.2, bottom = uSize.y * 0.8, arm = max( 12.0, uCell * 1.5 ), t = 3.0;
  float br = 0.0;
  for ( int side = 0; side < 2; side++ ) {
    float x = side == 0 ? c.x - bw * 0.5 : c.x + bw * 0.5;
    float dir = side == 0 ? 1.0 : -1.0;
    float inY = step( top - t * 0.5, px.y ) * step( px.y, bottom + t * 0.5 );
    br = max( br, lcLine( px.x - x, t ) * inY );
    float inX = step( 0.0, ( px.x - x ) * dir ) * step( ( px.x - x ) * dir, arm );
    br = max( br, lcLine( px.y - top, t ) * inX );
    br = max( br, lcLine( px.y - bottom, t ) * inX );
  }
  col = mix( col, vec4( uBracket.rgb, 1.0 ) * uBracket.a, br * uBracket.a );
  // busy: a ring running out from the centre
  if ( uBusy > 0.0 ) {
    float rad = uCell * 1.2 + mod( uTime * 0.02, uCell * 2.0 );
    float ring = lcLine( length( px - c ) - rad, 1.5 ) * uBusy;
    col = mix( col, vec4( uRing.rgb, 1.0 ) * uRing.a, ring * uRing.a );
  }
  gl_FragColor = col;
}`;function he({params:s,colors:S}){const p=new ee(1,1),i={uSize:{value:p},uCell:{value:10},uSpread:{value:.4},uTime:{value:0},uHalo:{value:10},uCross:{value:.18}},b=U(s.seed??7),d=M+2,C=new Float32Array(d*2),y=new Float32Array(d*2),k=new Float32Array(d),L=new Float32Array(d);for(let e=0;e<M;e++){const a=b()*2-1,t=b()*2-1;C[e*2]=Math.sign(a)*Math.abs(a)**1.8,C[e*2+1]=Math.sign(t)*Math.abs(t)**1.8,y[e*2]=1+Math.round(b()*3),y[e*2+1]=1+Math.round(b()*2),k[e]=e+1}L[M]=1,L[M+1]=2;const o=new Y,A=new q(1,1);o.index=A.index,o.setAttribute("position",A.getAttribute("position")),o.setAttribute("aPos",new x(C,2)),o.setAttribute("aDim",new x(y,2)),o.setAttribute("aSeed",new x(k,1)),o.setAttribute("aKind",new x(L,1)),o.instanceCount=d;const z={...i,uColor:{value:[.5,.8,1,1]},uGlow:{value:.6}},F=new V({uniforms:z,vertexShader:ne,fragmentShader:se,transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,blending:Q,blendSrc:w,blendDst:w,blendEquation:Z,blendSrcAlpha:w,blendDstAlpha:w,side:J}),H=new j(o,F);H.frustumCulled=false;const l={...i,uBusy:{value:0},uGridLines:{value:6},uMinor:{value:4},uLabels:{value:null},uGrid:{value:[.4,.4,.5,.45]},uBracket:{value:[.7,.7,.8,1]},uRing:{value:[1,1,1,1]}},R=new q(2,2),_=new V({uniforms:l,vertexShader:ue,fragmentShader:ce,transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,blending:ae}),G=new j(R,_);G.frustumCulled=false,G.renderOrder=1;const T=new te;T.add(H,G);const v=new oe(0,1,0,1,-1,1);let P=.4,B=0,D=0,E=true,f=[.6,.6,.7,1];const u=document.createElement("canvas"),n=new le(u);n.premultiplyAlpha=true,n.minFilter=re,n.generateMipmaps=false,l.uLabels.value=n;const K=U((s.seed??7)+101),N=Array.from({length:24},()=>{const e="ABCDEFGHJKLMNPRSTVWXZ";return`${e[Math.floor(K()*e.length)]}.${e[Math.floor(K()*e.length)]}.`});function g(){const e=Math.max(1,Math.round(p.x)),a=Math.max(1,Math.round(p.y));(u.width!==e||u.height!==a)&&(u.width=e,u.height=a,n.dispose());const t=u.getContext("2d");if(t){if(t.clearRect(0,0,e,a),E){const c=Math.round(l.uGridLines.value),X=Math.max(8,Math.min(12,Math.round(Math.min(e,a)/32)));t.font=`400 ${X}px Antonio, 'Roboto Condensed', sans-serif`,t.fillStyle=`rgba(${f[0]*255}, ${f[1]*255}, ${f[2]*255}, ${f[3]})`,t.textAlign="right";const I=Math.max(5,Math.round(100/c/5)*5);for(let r=1;r<c;r++)t.fillText(String((c-r)*I).padStart(2,"0"),e-4,r*a/c-3);t.textAlign="center";for(let r=1;r<c;r++)t.fillText(N[r%N.length],r*e/c,a-4)}n.needsUpdate=true}}m(g,"drawLabels");function $(e,a){e==="value"?P=Math.max(0,Math.min(1,Number(a)||0)):e==="busy"?B=a?1:0:e==="cell_size"?D=Math.max(0,Number(a)||0):e==="glow"?z.uGlow.value=Math.max(0,Number(a)||0):e==="grid_lines"?(l.uGridLines.value=Math.max(1,Math.round(Number(a)||6)),g()):e==="minor_lines"?l.uMinor.value=Math.max(1,Math.round(Number(a)||1)):e==="cross"?i.uCross.value=Math.max(0,Number(a)||0):e==="labels"&&(E=!!a,g())}m($,"setParam");for(const e of["value","busy","cell_size","glow","grid_lines","minor_lines","cross","labels"])s[e]!==void 0&&$(e,s[e]);function O(e){z.uColor.value=h(e.blocks?.[0],[.55,.8,1,1]),l.uGrid.value=h(e.grid?.[0],[.4,.4,.5,.45]),l.uBracket.value=h(e.brackets?.[0],[.7,.7,.8,1]),l.uRing.value=h(e.ring?.[0],[1,1,1,1]),f=h(e.labels?.[0],[.6,.6,.7,1]),g()}return m(O,"setColors"),O(S),{scene:T,camera:v,seek(e){i.uTime.value=e;const a=B?.35+.1*Math.sin(e*.003):.18+P*.82;i.uSpread.value=a,l.uBusy.value=B},resize(e,a){p.set(e,a),v.right=e,v.bottom=a,v.updateProjectionMatrix();const t=D||Math.max(5,Math.round(Math.min(e,a)/20));i.uCell.value=t,i.uHalo.value=t*1.6,g()},setParam:$,setColors:O,dispose(){o.dispose(),A.dispose(),F.dispose(),R.dispose(),_.dispose(),n.dispose()}}}m(he,"createScene");export{he as createScene};
//# sourceMappingURL=matrix-scan-DaFyaW9d.js.map
