import{I,P as V,d as w,a as q,D as W,e as M,A as Y,f as J,V as Z,b as U,N as Q,c as ee,O as ae,g as te,L as oe}from"./instance.CW5heQG3.js";import{s as X,r as f}from"./scene-helpers.DHIIab8B.js";import"./number.DqCoEBUT.js";import"./target.xIbcqaDK.js";const S=220,le=`
float lcHash( float n ) { return fract( sin( n ) * 43758.5453123 ); }
`,re=`
${le}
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
}`,ie=`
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
}`,ne=`
void main() {
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`,se=`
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
}`;function me({params:m,colors:j}){const h=new Z(1,1),n={uSize:{value:h},uCell:{value:10},uSpread:{value:.4},uTime:{value:0},uHalo:{value:10},uCross:{value:.18}},p=X(m.seed??7),c=S+2,C=new Float32Array(c*2),y=new Float32Array(c*2),k=new Float32Array(c),L=new Float32Array(c);for(let e=0;e<S;e++){const a=p()*2-1,t=p()*2-1;C[e*2]=Math.sign(a)*Math.abs(a)**1.8,C[e*2+1]=Math.sign(t)*Math.abs(t)**1.8,y[e*2]=1+Math.round(p()*3),y[e*2+1]=1+Math.round(p()*2),k[e]=e+1}L[S]=1,L[S+1]=2;const o=new I,A=new V(1,1);o.index=A.index,o.setAttribute("position",A.getAttribute("position")),o.setAttribute("aPos",new w(C,2)),o.setAttribute("aDim",new w(y,2)),o.setAttribute("aSeed",new w(k,1)),o.setAttribute("aKind",new w(L,1)),o.instanceCount=c;const z={...n,uColor:{value:[.5,.8,1,1]},uGlow:{value:.6}},F=new q({uniforms:z,vertexShader:re,fragmentShader:ie,transparent:!0,premultipliedAlpha:!0,depthTest:!1,depthWrite:!1,blending:J,blendSrc:M,blendDst:M,blendEquation:Y,blendSrcAlpha:M,blendDstAlpha:M,side:W}),H=new U(o,F);H.frustumCulled=!1;const l={...n,uBusy:{value:0},uGridLines:{value:6},uMinor:{value:4},uLabels:{value:null},uGrid:{value:[.4,.4,.5,.45]},uBracket:{value:[.7,.7,.8,1]},uRing:{value:[1,1,1,1]}},R=new V(2,2),_=new q({uniforms:l,vertexShader:ne,fragmentShader:se,transparent:!0,premultipliedAlpha:!0,depthTest:!1,depthWrite:!1,blending:Q}),G=new U(R,_);G.frustumCulled=!1,G.renderOrder=1;const T=new ee;T.add(H,G);const b=new ae(0,1,0,1,-1,1);let P=.4,B=0,D=0,N=!0,d=[.6,.6,.7,1];const u=document.createElement("canvas"),s=new te(u);s.premultiplyAlpha=!0,s.minFilter=oe,s.generateMipmaps=!1,l.uLabels.value=s;const E=X((m.seed??7)+101),K=Array.from({length:24},()=>{const e="ABCDEFGHJKLMNPRSTVWXZ";return`${e[Math.floor(E()*e.length)]}.${e[Math.floor(E()*e.length)]}.`});function v(){const e=Math.max(1,Math.round(h.x)),a=Math.max(1,Math.round(h.y));(u.width!==e||u.height!==a)&&(u.width=e,u.height=a,s.dispose());const t=u.getContext("2d");if(t){if(t.clearRect(0,0,e,a),N){const r=Math.round(l.uGridLines.value),g=Math.max(8,Math.min(12,Math.round(Math.min(e,a)/32)));t.font=`400 ${g}px Antonio, 'Roboto Condensed', sans-serif`,t.fillStyle=`rgba(${d[0]*255}, ${d[1]*255}, ${d[2]*255}, ${d[3]})`,t.textAlign="right";const x=Math.max(5,Math.round(100/r/5)*5);for(let i=1;i<r;i++)t.fillText(String((r-i)*x).padStart(2,"0"),e-4,i*a/r-3);t.textAlign="center";for(let i=1;i<r;i++)t.fillText(K[i%K.length],i*e/r,a-4)}s.needsUpdate=!0}}function $(e,a){e==="value"?P=Math.max(0,Math.min(1,Number(a)||0)):e==="busy"?B=a?1:0:e==="cell_size"?D=Math.max(0,Number(a)||0):e==="glow"?z.uGlow.value=Math.max(0,Number(a)||0):e==="grid_lines"?(l.uGridLines.value=Math.max(1,Math.round(Number(a)||6)),v()):e==="minor_lines"?l.uMinor.value=Math.max(1,Math.round(Number(a)||1)):e==="cross"?n.uCross.value=Math.max(0,Number(a)||0):e==="labels"&&(N=!!a,v())}for(const e of["value","busy","cell_size","glow","grid_lines","minor_lines","cross","labels"])m[e]!==void 0&&$(e,m[e]);function O(e){var a,t,r,g,x;z.uColor.value=f((a=e.blocks)==null?void 0:a[0],[.55,.8,1,1]),l.uGrid.value=f((t=e.grid)==null?void 0:t[0],[.4,.4,.5,.45]),l.uBracket.value=f((r=e.brackets)==null?void 0:r[0],[.7,.7,.8,1]),l.uRing.value=f((g=e.ring)==null?void 0:g[0],[1,1,1,1]),d=f((x=e.labels)==null?void 0:x[0],[.6,.6,.7,1]),v()}return O(j),{scene:T,camera:b,seek(e){n.uTime.value=e;const a=B?.35+.1*Math.sin(e*.003):.18+P*.82;n.uSpread.value=a,l.uBusy.value=B},resize(e,a){h.set(e,a),b.right=e,b.bottom=a,b.updateProjectionMatrix();const t=D||Math.max(5,Math.round(Math.min(e,a)/20));n.uCell.value=t,n.uHalo.value=t*1.6,v()},setParam:$,setColors:O,dispose(){o.dispose(),A.dispose(),F.dispose(),R.dispose(),_.dispose(),s.dispose()}}}export{me as createScene};
