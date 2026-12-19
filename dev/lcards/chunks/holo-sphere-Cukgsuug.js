var C=Object.defineProperty;var p=(a,l)=>C(a,"name",{value:l,configurable:true});import{z as _,i as F,N as P,j as L,g as k,a as q,t as T,O as I}from"./three.module--5r-bcdV.js";import{r as M}from"./scene-helpers-DLBX98yh.js";import{e4 as z,e5 as O,e6 as R}from"./lcards-main-I94FrSAC.js";const W=`
void main() {
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`,j=`
precision highp float;
uniform vec2 uSize;
uniform vec2 uCentre;
uniform float uRadius;
uniform mat3 uToObject;
uniform float uLat;
uniform float uLon;
uniform float uWidth;
uniform vec4 uColor;
uniform vec4 uScan;
uniform float uBack;
uniform float uBandY;
uniform float uBandStrength;

const float PI = 3.14159265358979;

vec4 acc;
void over( vec3 rgb, float a ) {
  acc = vec4( rgb * a, a ) + acc * ( 1.0 - a );
}

float band( float d, float w ) {
  float f = 0.6;
  return clamp( ( min( d + f, w * 0.5 ) - max( d - f, -w * 0.5 ) ) / ( 2.0 * f ), 0.0, 1.0 );
}

// depthAlpha() of the model: full in front, uBack behind, a short blend at the limb
float depthAlpha( float z ) {
  float t = clamp( ( z + 0.15 ) / 0.3, 0.0, 1.0 );
  return uBack + ( 1.0 - uBack ) * t * t * ( 3.0 - 2.0 * t );
}

// The wireframe at one hit point (view-space z on the unit sphere)
void surface( vec2 q, float z ) {
  vec3 o = uToObject * vec3( q, z );
  float lat = asin( clamp( o.y, -1.0, 1.0 ) );
  float lon = atan( o.z, o.x );
  // Longitude without the jump at +-pi, for its screen derivative
  float lon2 = atan( -o.z, -o.x );
  float dLat = length( vec2( dFdx( lat ), dFdy( lat ) ) );
  float dLon = min( length( vec2( dFdx( lon ), dFdy( lon ) ) ), length( vec2( dFdx( lon2 ), dFdy( lon2 ) ) ) );
  float cov = 0.0;
  if ( uLat > 0.5 ) {
    // Rings between the poles: lat = -pi/2 + pi * i / (uLat + 1), i = 1..uLat
    float step = PI / ( uLat + 1.0 );
    float i = clamp( floor( ( lat + PI * 0.5 ) / step + 0.5 ), 1.0, uLat );
    float d = abs( lat - ( -PI * 0.5 + step * i ) );
    cov = max( cov, band( d / max( dLat, 1e-6 ), uWidth ) );
  }
  if ( uLon > 0.5 ) {
    float step = 2.0 * PI / uLon;
    float d = abs( mod( lon + step * 0.5, step ) - step * 0.5 );
    cov = max( cov, band( d / max( dLon, 1e-6 ), uWidth ) );
  }
  if ( cov <= 0.0 ) return;
  float depth = depthAlpha( z );
  float dy = ( o.y - uBandY ) / ${R.toFixed(4)};
  float glow = clamp( uBandStrength * exp( -dy * dy ) * uScan.a, 0.0, 1.0 );
  float la = depth * uColor.a;
  // The band lights the lines it crosses (Canvas2D strokes them again in the scan colour)
  vec3 rgb = mix( uColor.rgb, uScan.rgb, glow );
  over( rgb, cov * clamp( la + glow * depth * ( 1.0 - la ), 0.0, 1.0 ) );
}

void main() {
  acc = vec4( 0.0 );
  // Pixel centre, top-left origin, then the unit sphere's frame (y up)
  vec2 px = vec2( gl_FragCoord.x, uSize.y - gl_FragCoord.y );
  vec2 q = ( px - uCentre ) / uRadius;
  q.y = -q.y;
  float r2 = dot( q, q );
  // Outside the disk: nothing (the lines' screen derivatives blow up at the limb)
  if ( r2 >= 1.0 ) { gl_FragColor = vec4( 0.0 ); return; }
  float z = sqrt( max( 0.0, 1.0 - r2 ) );
  surface( q, -z );
  surface( q, z );
  gl_FragColor = acc;
}`;function G({params:a,colors:l}){const e={uSize:{value:new L(1,1)},uCentre:{value:new L},uRadius:{value:1},uToObject:{value:new _},uLat:{value:7},uLon:{value:12},uWidth:{value:1},uColor:{value:[.5764705882352941,.8823529411764706,1,1]},uScan:{value:[.8745098039215686,.8823529411764706,.9098039215686274,1]},uBack:{value:.2},uBandY:{value:-2},uBandStrength:{value:0}},u=new F({uniforms:e,vertexShader:W,fragmentShader:j,transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,blending:P}),g=new k(2,2),x=new q(g,u);x.frustumCulled=false;const b=new T;b.add(x);const B=new I(-1,1,1,-1,0,1);let n=z(a.scan_period??6),i=a.scan_period??6,r=1,c=1;function w(o){e.uColor.value=M(o.lines?.[0],[147/255,225/255,1,1]),e.uScan.value=M(o.scan?.[0],[223/255,225/255,232/255,1])}return p(w,"setColors"),w(l),{scene:b,camera:B,material:u,seek(o,s){const d=O(a,r,c);e.uCentre.value.set(d.cx,d.cy),e.uRadius.value=d.r;const y=(s._angle??0)*Math.PI/180,S=(a.tilt??20)*Math.PI/180,f=Math.cos(y),h=Math.sin(y),v=Math.cos(S),m=Math.sin(S),t=[f,0,h,m*h,v,-m*f,-v*h,m,v*f];e.uToObject.value.set(t[0],t[3],t[6],t[1],t[4],t[7],t[2],t[5],t[8]),e.uLat.value=Math.max(0,Math.min(64,Math.round(a.latitude_lines??7))),e.uLon.value=Math.max(0,Math.min(128,Math.round(a.longitude_lines??12))),e.uWidth.value=Math.max(.1,a.line_width??1),e.uBack.value=Math.max(0,Math.min(1,a.back_opacity??.2)),(a.scan_period??6)!==i&&(i=a.scan_period??6,n=z(i)),n.seek(o),e.uBandY.value=n.band.y,e.uBandStrength.value=n.band.strength},resize(o,s){r=o,c=s,e.uSize.value.set(r,c)},setParam(){},setColors:w,dispose(){g.dispose(),u.dispose()}}}p(G,"createScene");export{G as createScene};
//# sourceMappingURL=holo-sphere-Cukgsuug.js.map
