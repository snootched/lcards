var Qt=Object.defineProperty;var l=(n,t)=>Qt(n,"name",{value:t,configurable:true});import{G as te,a as ft,j as k,i as Ht,A as kt,N as ee,H as ne,J as ie,s as G,M as rt,V as D,I as se,F as Dt,K as et,W as j,X as ae,B as xt,S as Gt,Y as X,Z as Vt,_ as Z,$ as q,a0 as re,n as oe,e as Ut,a1 as ce,a2 as le,a3 as Pt}from"./three.module--5r-bcdV.js";import{G as de,s as ue}from"./grid-lines-glsl-Cqcl4lN2.js";import{l as fe}from"./lcards-main-I94FrSAC.js";const b=Math.PI/180,he=2451545,nt=23.4397*b,qt=l(n=>n.valueOf()/864e5+24405875e-1-he,"days"),ht=l((n,t)=>Math.atan2(Math.sin(n)*Math.cos(nt)-Math.tan(t)*Math.sin(nt),Math.cos(n)),"raOf"),pt=l((n,t)=>Math.asin(Math.sin(t)*Math.cos(nt)+Math.cos(t)*Math.sin(nt)*Math.sin(n)),"decOf"),pe=l((n,t)=>b*(280.16+360.9856235*n)-t,"sidereal");function Yt(n,t,e,i,s){const a=pe(e,-s*b)-n,o=i*b,r=Math.asin(Math.sin(o)*Math.sin(t)+Math.cos(o)*Math.cos(t)*Math.cos(a));return{azimuth:((Math.atan2(Math.sin(a),Math.cos(a)*Math.sin(o)-Math.tan(t)*Math.cos(o))/b+180)%360+360)%360,altitude:r/b}}l(Yt,"horizontal");function $t(n){const t=b*(357.5291+.98560028*n),e=b*(1.9148*Math.sin(t)+.02*Math.sin(2*t)+3e-4*Math.sin(3*t));return t+e+b*102.9372+Math.PI}l($t,"sunEcliptic");function Jt(n,t,e){const i=qt(n),s=$t(i);return Yt(ht(s,0),pt(s,0),i,t,e)}l(Jt,"sunPosition");function Kt(n){const t=n/36525,e=b*(218.3164477+481267.88123421*t),i=b*(297.8501921+445267.1114034*t),s=b*(357.5291092+35999.0502909*t),a=b*(134.9633964+477198.8675055*t),o=b*(93.272095+483202.0175233*t),r=e+b*(6.288774*Math.sin(a)+1.274027*Math.sin(2*i-a)+.658314*Math.sin(2*i)+.213618*Math.sin(2*a)-.185116*Math.sin(s)-.114332*Math.sin(2*o)+.058793*Math.sin(2*i-2*a)+.057066*Math.sin(2*i-s-a)+.053322*Math.sin(2*i+a)+.045758*Math.sin(2*i-s)-.040923*Math.sin(s-a)-.03472*Math.sin(i)-.030383*Math.sin(s+a)),c=b*(5.128122*Math.sin(o)+.280602*Math.sin(a+o)+.277693*Math.sin(a-o)+.173237*Math.sin(2*i-o)+.055413*Math.sin(2*i-a+o)+.046271*Math.sin(2*i-a-o)),d=385000.56-20905.355*Math.cos(a)-3699.111*Math.cos(2*i-a)-2955.968*Math.cos(2*i)-569.925*Math.cos(2*a);return{l:r-b*1.396971*t,b:c,dist:d}}l(Kt,"moonEcliptic");function Xt(n,t,e){const i=qt(n),s=Kt(i),a=ht(s.l,s.b),o=pt(s.l,s.b),r=Yt(a,o,i,t,e),c=r.altitude-Math.asin(6378.14/s.dist)/b*Math.cos(r.altitude*b),d=$t(i),u=ht(d,0),f=pt(d,0),p=Math.acos(Math.sin(f)*Math.sin(o)+Math.cos(f)*Math.cos(o)*Math.cos(u-a)),m=Math.atan2(149598e3*Math.sin(p),s.dist-149598e3*Math.cos(p)),x=(1+Math.cos(m))/2,h=Math.sin(a-u)>0;return{azimuth:r.azimuth,altitude:c,distance:s.dist,fraction:x,waxing:h}}l(Xt,"moonPosition");function me(n){const t=n?.states?.["sun.sun"]?.attributes,e=Number(t?.azimuth),i=Number(t?.elevation);return t?.azimuth===void 0||t?.elevation===void 0||!Number.isFinite(e)||!Number.isFinite(i)?null:{azimuth:e,altitude:i}}l(me,"sunFromHass");function Ne(n,t=Date.now(),{entity:e=true}={}){const i=Number(n?.config?.latitude)||0,s=Number(n?.config?.longitude)||0,a=e?me(n):null,o=a?{...a,source:"entity"}:{...Jt(t,i,s),source:"computed"},r=Xt(t,i,s);return{sun:o,moon:{...r,illumination:Math.round(r.fraction*100)},location:{latitude:i,longitude:s},time:t.valueOf()}}l(Ne,"skyState");function ve(n,t){const i=t/15*36e5;return Math.floor((n.valueOf()+i)/864e5)*864e5-i}l(ve,"solarDayStart");function We(n,t,e,i=Date.now(),s=5){const a=ve(i,e),o=n==="moon"?Xt:Jt,r=[];for(let c=0;c<=1440;c+=s){const d=o(a+c*6e4,t,e);r.push({azimuth:d.azimuth,altitude:d.altitude})}return r}l(We,"dayPath");const w=Math.PI/180,St=2451545,O=1495978707e-1,Bt=23.43928*w,ge=81.30057,ot=l(n=>n/864e5+24405875e-1-St,"daysJ2000"),I={mercury:{el:[.38709843,.20563661,7.00559432,252.25166724,77.45771895,48.33961819],rate:[0,2123e-8,-.00590158,149472.67486623,.15940013,-.12214182]},venus:{el:[.72332102,.00676399,3.39777545,181.9797085,131.76755713,76.67261496],rate:[-26e-8,-5107e-8,43494e-8,58517.8156026,.05679648,-.27274174]},emb:{el:[1.00000018,.01673163,-54346e-8,100.46691572,102.93005885,-5.11260389],rate:[-3e-8,-3661e-8,-.01337178,35999.37306329,.3179526,-.24123856]},mars:{el:[1.52371243,.09336511,1.85181869,-4.56813164,-23.91744784,49.71320984],rate:[97e-8,9149e-8,-.00724757,19140.29934243,.45223625,-.26852431]},jupiter:{el:[5.20248019,.0485359,1.29861416,34.33479152,14.27495244,100.29282654],rate:[-2864e-8,18026e-8,-.00322699,3034.90371757,.18199196,.13024619],extra:[-12452e-8,.0606406,-.35635438,38.35125]},saturn:{el:[9.54149883,.05550825,2.49424102,50.07571329,92.86136063,113.63998702],rate:[-3065e-8,-32044e-8,.00451969,1222.11494724,.54179478,-.25015002],extra:[25899e-8,-.13434469,.87320147,38.35125]},uranus:{el:[19.18797948,.0468574,.77298127,314.20276625,172.43404441,73.96250215],rate:[-20455e-8,-155e-7,-.00180155,428.49512595,.09266985,.05739699],extra:[58331e-8,-.97731848,.17689245,7.67025]},neptune:{el:[30.06952752,.00895439,1.7700552,304.22289287,46.68158724,131.78635853],rate:[6447e-8,818e-8,224e-6,218.46515314,.01009938,-.00606302],extra:[-41348e-8,.68346318,-.10162547,7.67025]}},N={pluto:[24575885e-1,39.58862938517124,.2518378778576892,17.14771140999114,110.2923840543057,113.7090015158565,38.68366347318184,.003956838955553025],ceres:[24612005e-1,2.765552595034094,.07969229514816586,10.58802780183462,80.24862682043221,73.29421453021587,274.4193463761342,.21430445064843]},mt={phobos:{parent:"mars",el:[9375,.015,216.3,215.16,1.1,169.2,.31891007,1.1,2.3],plane:[317.7,52.9]},deimos:{parent:"mars",el:[23457,0,0,259.395,1.8,54.3,1.26244075,0,56.2],plane:[316.6,53.5]},io:{parent:"jupiter",el:[421800,.004,49.1,19.898,0,0,1.76913833,1.333,0],plane:[268.1,64.5]},europa:{parent:"jupiter",el:[671100,.009,45,214.396,.5,184,3.55117426,1.394,30.202],plane:[268.1,64.5]},ganymede:{parent:"jupiter",el:[1070400,.001,198.3,221.566,.2,58.5,7.15454972,68.301,137.812],plane:[268.2,64.6]},callisto:{parent:"jupiter",el:[1882700,.007,43.8,80.424,.3,309.1,16.68901925,277.921,577.264],plane:[268.7,64.8]},titan:{parent:"saturn",el:[1221900,.029,78.3,14.599,.3,78.6,15.94585901,346.68,687.37],plane:[36.4,84]},triton:{parent:"neptune",el:[354800,0,0,236.137,157.3,177.7,5.87657946,675.2,688],plane:[299.36,43.46]},charon:{parent:"pluto",el:[19600,0,0,304.131,0,0,6.38722222,0,0],plane:[132.993,-6.163]}},Zt={sun:{ra:[286.13,0],dec:[63.87,0],w:[84.176,14.1844]},mercury:{ra:[281.0103,-.0328],dec:[61.4155,-.0049],w:[329.5988,6.1385108]},venus:{ra:[272.76,0],dec:[67.16,0],w:[160.2,-1.4813688]},earth:{ra:[0,-.641],dec:[90,-.557],w:[190.147,360.9856235]},moon:{ra:[269.9949,.0031],dec:[66.5392,.013],w:[38.3213,13.17635815]},mars:{ra:[317.68143,-.1061],dec:[52.8865,-.0609],w:[176.63,350.89198226]},phobos:{ra:[317.68,-.108],dec:[52.9,-.061],w:[35.06,1128.844585]},deimos:{ra:[316.65,-.108],dec:[53.52,-.061],w:[79.41,285.161897]},jupiter:{ra:[268.056595,-.006499],dec:[64.495303,.002413],w:[284.95,870.536]},io:{ra:[268.05,-.009],dec:[64.5,.003],w:[200.39,203.4889538]},europa:{ra:[268.08,-.009],dec:[64.51,.003],w:[36.022,101.3747235]},ganymede:{ra:[268.2,-.009],dec:[64.57,.003],w:[44.064,50.3176081]},callisto:{ra:[268.72,-.009],dec:[64.83,.003],w:[259.51,21.5710715]},saturn:{ra:[40.589,-.036],dec:[83.537,-.004],w:[38.9,810.7939024]},titan:{ra:[39.4827,0],dec:[83.4279,0],w:[186.5855,22.5769768]},uranus:{ra:[257.311,0],dec:[-15.175,0],w:[203.81,-501.1600928]},neptune:{ra:[299.36,0],dec:[43.46,0],w:[249.978,541.1397757]},triton:{ra:[299.36,0],dec:[41.17,0],w:[296.53,-61.2572637]},pluto:{ra:[132.993,0],dec:[-6.163,0],w:[302.695,56.3625225]},charon:{ra:[132.993,0],dec:[-6.163,0],w:[122.695,56.3625225]},ceres:{ra:[291.418,0],dec:[66.764,0],w:[170.65,952.1532]}},bt={sun:{parent:null,radius:695700},mercury:{parent:"sun",radius:2439.7},venus:{parent:"sun",radius:6051.8},earth:{parent:"sun",radius:6371},moon:{parent:"earth",radius:1737.4},mars:{parent:"sun",radius:3389.5},phobos:{parent:"mars",radius:11.08},deimos:{parent:"mars",radius:6.27},ceres:{parent:"sun",radius:469.7},jupiter:{parent:"sun",radius:69911},io:{parent:"jupiter",radius:1821.6},europa:{parent:"jupiter",radius:1560.8},ganymede:{parent:"jupiter",radius:2634.1},callisto:{parent:"jupiter",radius:2410.3},saturn:{parent:"sun",radius:58232},titan:{parent:"saturn",radius:2574.7},uranus:{parent:"sun",radius:25362},neptune:{parent:"sun",radius:24622},triton:{parent:"neptune",radius:1353.4},pluto:{parent:"sun",radius:1188.3},charon:{parent:"pluto",radius:606}};function ye(n,t){let e=n+t*Math.sin(n);for(let i=0;i<12;i++){const s=(n-(e-t*Math.sin(e)))/(1-t*Math.cos(e));if(e+=s,Math.abs(s)<1e-12)break}return e}l(ye,"eccentricAnomaly");function V(n,t,e,i,s,a){const o=((e%360+540)%360-180)*w,r=ye(o,t),c=n*(Math.cos(r)-t),d=n*Math.sqrt(1-t*t)*Math.sin(r),u=Math.cos(i*w),f=Math.sin(i*w),p=Math.cos(a*w),m=Math.sin(a*w),x=Math.cos(s*w),h=Math.sin(s*w);return[(u*p-f*m*x)*c+(-f*p-u*m*x)*d,(u*m+f*p*x)*c+(-f*m+u*p*x)*d,f*h*c+u*h*d]}l(V,"orbitPoint");function Tt(n,t){const e=I[n],i=t/36525,[s,a,o,r,c,d]=e.el.map((p,m)=>p+e.rate[m]*i);let u=r-c;if(e.extra){const[p,m,x,h]=e.extra;u+=p*i*i+m*Math.cos(h*i*w)+x*Math.sin(h*i*w)}const f=V(s,a,u,c-d,o,d);return[f[0]*O,f[1]*O,f[2]*O]}l(Tt,"planetPosition");function we(n,t){const[e,i,s,a,o,r,c,d]=N[n],u=V(i,s,c+d*(t+St-e),r,a,o);return[u[0]*O,u[1]*O,u[2]*O]}l(we,"smallBodyPosition");function Q([n,t,e]){const i=Math.cos(Bt),s=Math.sin(Bt);return[n,i*t+s*e,-s*t+i*e]}l(Q,"eqToEcl");function tt([n,t,e],i,s){const a=Math.sin(s*w),o=Math.cos(s*w),r=a*t-o*e,c=o*t+a*e,d=Math.cos((i+90)*w),u=Math.sin((i+90)*w);return[d*n-u*r,u*n+d*r,c]}l(tt,"planeToIcrf");function it(n,t){if(n==="moon"){const v=Kt(t),g=Math.cos(v.b);return[v.dist*g*Math.cos(v.l),v.dist*g*Math.sin(v.l),v.dist*Math.sin(v.b)]}const{el:e,plane:i}=mt[n],[s,a,o,r,c,d,u,f,p]=e,m=t/365.25,x=d-(p?Math.sign(Math.cos(c*w))*(360*m)/p:0),h=o+(f?360*m/f:0);return Q(tt(V(s,a,r+360*t/u-x-h,h,c,x),i[0],i[1]))}l(it,"moonOffset");function vt(n,t){const e=ot(t);if(n==="sun")return[0,0,0];if(n==="earth"){const o=Tt("emb",e),r=it("moon",e),c=1/(1+ge);return[o[0]-r[0]*c,o[1]-r[1]*c,o[2]-r[2]*c]}if(I[n])return Tt(n,e);if(N[n])return we(n,e);const i=bt[n]?.parent;if(!i)return null;const s=vt(i,t);if(!s)return null;const a=it(n,e);return[s[0]+a[0],s[1]+a[1],s[2]+a[2]]}l(vt,"heliocentric");function He(n,t,e="sun"){if(bt[n]?.parent===e&&e!=="sun")return it(n,ot(t));const i=vt(n,t),s=vt(e,t);return i&&s?[i[0]-s[0],i[1]-s[1],i[2]-s[2]]:null}l(He,"position");const ct=l(([n,t,e])=>[n,e,-t],"toScene");function xe(n){const t=new Set;for(let e=0;e<n;e++)t.add(-.5+e/n);for(let e=-100;e<=100;e++)t.add(e/36e3);for(let e=-50;e<=50;e++)t.add(e/18e5);return[...t].sort((e,i)=>e-i)}l(xe,"orbitSamples");function ke(n,t,e=256){if(!bt[n]?.parent)return null;const s=ot(t),a=xe(e);if(I[n]||n==="earth"){const c=I[n==="earth"?"emb":n],d=s/36525,[u,f,p,m,x,h]=c.el.map((g,M)=>g+c.rate[M]*d);let v=m-x;if(c.extra){const[g,M,S,y]=c.extra;v+=g*d*d+M*Math.cos(y*d*w)+S*Math.sin(y*d*w)}return a.map(g=>V(u,f,v+360*g,x-h,p,h).map(M=>M*O))}if(N[n]){const[r,c,d,u,f,p,m,x]=N[n],h=m+x*(s+St-r);return a.map(v=>V(c,d,h+360*v,p,u,f).map(g=>g*O))}const o=be(n)?.orbit??1;return a.map(r=>it(n,s+o*r))}l(ke,"orbitPath");function Se(n,t){const e=Zt[n];if(!e)return null;const i=ot(t),s=i/36525;let a=e.ra[0]+e.ra[1]*s,o=e.dec[0]+e.dec[1]*s,r=e.w[0]+e.w[1]*i;if(n==="moon"){const u=(125.045-.0529921*i)*w;a-=3.8787*Math.sin(u),o+=1.5419*Math.cos(u),r+=3.561*Math.sin(u)}if(n==="neptune"){const u=(357.85+52.316*s)*w;a+=.7*Math.sin(u),o-=.51*Math.cos(u),r-=.48*Math.sin(u)}r=(r%360+360)%360;const c=Math.cos(r*w),d=Math.sin(r*w);return{x:Q(tt([c,d,0],a,o)),y:Q(tt([-d,c,0],a,o)),z:Q(tt([0,0,1],a,o))}}l(Se,"orientation");function jt(n,t){const e=Se(n,t);return e?{x:ct(e.y),y:ct(e.z),z:ct(e.x)}:null}l(jt,"sphereAxes");function be(n){const t=Zt[n];if(!t)return null;let e=null;return I[n]||n==="earth"?e=36525*360/I[n==="earth"?"emb":n].rate[3]:N[n]?e=360/N[n][7]:mt[n]?e=mt[n].el[6]:n==="moon"&&(e=27.321661),{day:24*360/t.w[1],orbit:e}}l(be,"periods");const Me={both:0,horizontal:1,vertical:2,diagonal:3,hexagonal:4,dots:5,polar:6},_e=`
attribute vec2 surf;
varying vec2 vSurf;
void main() {
  vSurf = surf;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Ae=`
precision highp float;
${de}
varying vec2 vSurf;
uniform float uMul;
// 1: polar rings and spokes from the plane coordinates (a flat disc)
uniform bool uPlanePolar;
// 1: the scan band rings out from the polar centre (a disc's ping) instead of sweeping t
uniform bool uScanRadial;
uniform float uOpacity;
void main() {
  acc = vec4( 0.0 );
  gMul = uMul * uOpacity;
  vec2 p = vSurf;
  float kx = 1.0 / max( derivLen( p.x ), 1e-6 );
  float ky = 1.0 / max( derivLen( p.y ), 1e-6 );
  if ( uPlanePolar ) {
    vec2 q = p - uPolarC;
    float r = length( q );
    vec2 gx = dFdx( p );
    vec2 gy = dFdy( p );
    float det = gx.x * gy.y - gy.x * gx.y;
    mat2 toPx = mat2( gy.y, -gx.y, -gy.x, gx.x ) / ( abs( det ) > 1e-12 ? det : 1e-12 );
    vec2 e = r > 1e-6 ? q / r : vec2( 1.0, 0.0 );
    gPolar = vec4( r, atan( q.y, q.x ), length( toPx * e ), length( toPx * vec2( -e.y, e.x ) ) );
  }
  float scanV = p.y;
  float scanK = ky;
  if ( uScanRadial && uPlanePolar ) {
    scanV = gPolar.x;
    scanK = gPolar.z;
  }
  drawHit( p - uScroll, kx, ky, scanV, scanK );
  if ( acc.a <= 0.0 ) discard;
  gl_FragColor = acc;
}`;function Ee(n){const t=n.color??[1,.6,.4,.5];return{uScroll:{value:new k},uPattern:{value:Me[n.pattern??"both"]??0},uCell:{value:new k(...n.cell??[10,10])},uCount:{value:new k(0,0)},uMajorRow:{value:Math.max(0,n.majorRow??0)},uMajorCol:{value:Math.max(0,n.majorCol??0)},uBorder:{value:true},uWidthMinor:{value:n.widthMinor??1},uWidthMajor:{value:n.widthMajor??2},uSpacing:{value:n.spacing??n.cell?.[0]??10},uHexR:{value:n.hexRadius??10},uDotR:{value:n.dotRadius??1},uColor:{value:t},uColorMajor:{value:n.colorMajor??t},uFill:{value:n.fill??[0,0,0,0]},uScan:{value:[0,0,0,0]},uScanZ:{value:0},uScanStrength:{value:0},uPolarC:{value:new k},uSpokes:{value:n.spokes??12},uSpokeOff:{value:0},uPlanePolar:{value:!!n.planePolar},uScanRadial:{value:false},uOpacity:{value:n.opacity??1}}}l(Ee,"gridUniforms");function Ge(n,t){const e=Ee(t),i=Math.max(0,Math.min(1,t.back??.25)),s=l((r,c)=>new Ht({uniforms:{...e,uMul:{value:c}},vertexShader:_e,fragmentShader:Ae,side:r,transparent:true,premultipliedAlpha:true,depthTest:true,depthWrite:false,blending:t.additive?kt:ee}),"make"),a=new te;if(i>0){const r=new ft(n,s(ne,i));r.renderOrder=1,a.add(r)}const o=new ft(n,s(ie,1));return o.renderOrder=2,a.add(o),a.userData.uniforms=e,a}l(Ge,"gridFace");function ze(n){const t=n.userData.uniforms,i=n.children[0]?.geometry?.getAttribute("surf"),s=!!t?.uPlanePolar.value,a=t?.uPolarC.value??{x:0,y:0};let o=1/0,r=-1/0;for(let c=0;c<(i?.count??0);c++){const d=s?Math.hypot(i.getX(c)-a.x,i.getY(c)-a.y):i.getY(c);o=Math.min(o,d),r=Math.max(r,d)}return r>=o?s?{from:0,to:r,radial:s}:{from:r,to:o,radial:s}:{from:0,to:0,radial:s}}l(ze,"scanRange");function De(n,t,e,i){const s=n.userData.uniforms;s&&(s.uScanRadial.value=t.radial,s.uScanStrength.value=i,s.uScanZ.value=t.from+(t.to-t.from)*e)}l(De,"setScan");const gt={grid:"theme:colors.ui.tertiary",line:"theme:colors.ui.secondary",volume:"var(--lcars-blue, var(--lcards-blue-medium))",path:"var(--lcars-orange, var(--lcards-orange-medium))",fill:"black",glow:"var(--lcards-moonlight)",nebula:"var(--lcars-violet, var(--lcards-blue-medium))",stars:"var(--lcards-moonlight)",scan:"var(--lcards-moonlight)",model:"var(--lcars-blue, var(--lcards-blue-medium))",modelRim:"var(--lcards-moonlight)",pulse:"var(--lcards-moonlight)"};function Ve(n,t,e={}){const i=_(n.spin,0);return{id:String(n.id??""),type:String(n.type),config:n,node:t,spin:i,occludes:false,pickMeshes:[],points:[],lines:[],gridFaces:[],update:null,dynamic:false,tick:null,...e}}l(Ve,"built");function qe(n,t,e){let i=false;for(const s of n)s.spin&&(s.node.rotation.y+=G.degToRad(s.spin)*(t/1e3),i=true),s.tick?.(t,e)&&(i=true);return i}l(qe,"stepObjects");function R(n){return n&&typeof n=="object"&&!Array.isArray(n)?n:{}}l(R,"sub");function Ye(n,t){return n==null?t:n!==false}l(Ye,"isOn");function Ue(n){return _(R(n.major).line_width,Math.max(1.5,_(n.line_width,1)*1.5))}l(Ue,"majorWidth");function _(n,t){const e=Number(n);return n!=null&&n!==""&&Number.isFinite(e)?e:t}l(_,"num");function $e(n,t){return Array.isArray(n)&&n.length>=2?[_(n[0],t[0]),_(n[1],t[1])]:n!==void 0&&Number.isFinite(Number(n))?[Number(n),Number(n)]:t}l($e,"pair");function Je(n,t){const e=Array.isArray(t.rotation)?t.rotation:null;n.rotation.order="YXZ",e&&n.rotation.set(G.degToRad(_(e[0],0)),-G.degToRad(_(e[1],0)),G.degToRad(_(e[2],0)))}l(Je,"applyRotation");function Ke(n){const t=n.config?.body;if(t==null||t===""||!jt(String(t),0))return;n.spin=0,n.moving=true;const e=new rt,i=new D,s=new D,a=new D;n.onDate=o=>{const r=jt(String(t),o);r&&(e.makeBasis(i.fromArray(r.x),s.fromArray(r.y),a.fromArray(r.z)),n.node.quaternion.setFromRotationMatrix(e))}}l(Ke,"bodyTurn");function Pe(n,t){return[n[0],n[1],n[2],(n[3]??1)*t]}l(Pe,"withOpacity");function Xe(n){n.traverse(t=>{const e=t;e.geometry?.dispose?.();const i=Array.isArray(e.material)?e.material:e.material?[e.material]:[];for(const s of i)s.map?.dispose?.(),s.dispose?.()})}l(Xe,"disposeNode");function Ze(n,t,e){const i=_(n.opacity,1),s=t.color(n.color,gt.grid),a=R(n.major),o=a.color!==void 0?t.color(a.color,gt.grid):[s[0],s[1],s[2],Math.min(1,(s[3]??1)*1.6)];return{pattern:e.pattern??n.pattern??"both",cell:e.cell,majorRow:e.majorRow??_(a.row_interval,0),majorCol:e.majorCol??_(a.col_interval,0),widthMinor:_(n.line_width,1),widthMajor:Ue(n),color:s,colorMajor:o,fill:R(n.fill).color!==void 0?t.color(R(n.fill).color,"transparent"):void 0,spokes:_(n.spoke_count,12),spacing:e.cell[0],hexRadius:_(n.hex_radius,e.cell[0]),dotRadius:_(n.dot_radius,e.cell[0]*.08),planePolar:e.planePolar,back:_(n.back_opacity,e.back??.25),opacity:i,additive:n.blend==="add"}}l(Ze,"gridLook");function Qe(n,t,e){const i=R(n.scan),s=_(i.period,0);if(!(s>0)||!e.length)return null;const a=t.color(i.color,gt.scan),o=e.map(r=>({face:r,range:ze(r)}));for(const{face:r}of o)r.userData.uniforms.uScan.value=Pe(a,_(n.opacity,1));return(r,c)=>{const{pos:d,strength:u}=ue(c,s);for(const{face:f,range:p}of o)De(f,p,d,u);return true}}l(Qe,"scanTicker");function tn(...n){const t=n.filter(Boolean);return t.length<2?t[0]??null:(e,i)=>{let s=false;for(const a of t)a(e,i)&&(s=true);return s}}l(tn,"combineTicks");function en(n,t,e){const i=R(n.fill).effect;return i?t.effects?t.effects.fillMaterial(i,t,e):(fe.warn(`[Astrometrics] fill.effect on '${n.id??n.type}' skipped: the effects chunk is not loaded`),null):null}l(en,"fillFor");const Ot=new xt,Y=new D,Mt=class Mt2 extends se{constructor(){super(),this.isLineSegmentsGeometry=true,this.type="LineSegmentsGeometry";const t=[-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],e=[-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],i=[0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5];this.setIndex(i),this.setAttribute("position",new Dt(t,3)),this.setAttribute("uv",new Dt(e,2))}applyMatrix4(t){const e=this.attributes.instanceStart,i=this.attributes.instanceEnd;return e!==void 0&&(e.applyMatrix4(t),i.applyMatrix4(t),e.needsUpdate=true),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}setPositions(t){let e;t instanceof Float32Array?e=t:Array.isArray(t)&&(e=new Float32Array(t));const i=new et(e,6,1);return this.setAttribute("instanceStart",new j(i,3,0)),this.setAttribute("instanceEnd",new j(i,3,3)),this.instanceCount=this.attributes.instanceStart.count,this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(t){let e;t instanceof Float32Array?e=t:Array.isArray(t)&&(e=new Float32Array(t));const i=new et(e,6,1);return this.setAttribute("instanceColorStart",new j(i,3,0)),this.setAttribute("instanceColorEnd",new j(i,3,3)),this}fromWireframeGeometry(t){return this.setPositions(t.attributes.position.array),this}fromEdgesGeometry(t){return this.setPositions(t.attributes.position.array),this}fromMesh(t){return this.fromWireframeGeometry(new ae(t.geometry)),this}fromLineSegments(t){const e=t.geometry;return this.setPositions(e.attributes.position.array),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new xt);const t=this.attributes.instanceStart,e=this.attributes.instanceEnd;t!==void 0&&e!==void 0&&(this.boundingBox.setFromBufferAttribute(t),Ot.setFromBufferAttribute(e),this.boundingBox.union(Ot))}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Gt),this.boundingBox===null&&this.computeBoundingBox();const t=this.attributes.instanceStart,e=this.attributes.instanceEnd;if(t!==void 0&&e!==void 0){const i=this.boundingSphere.center;this.boundingBox.getCenter(i);let s=0;for(let a=0,o=t.count;a<o;a++)Y.fromBufferAttribute(t,a),s=Math.max(s,i.distanceToSquared(Y)),Y.fromBufferAttribute(e,a),s=Math.max(s,i.distanceToSquared(Y));this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error("THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.",this)}}toJSON(){}};l(Mt,"LineSegmentsGeometry");let st=Mt;Z.line={worldUnits:{value:1},linewidth:{value:1},resolution:{value:new k},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}};X.line={uniforms:Vt.merge([Z.common,Z.fog,Z.line]),vertexShader:`
		#include <common>
		#include <color_pars_vertex>
		#include <fog_pars_vertex>
		#include <logdepthbuf_pars_vertex>
		#include <clipping_planes_pars_vertex>

		uniform float linewidth;
		uniform vec2 resolution;

		attribute vec3 instanceStart;
		attribute vec3 instanceEnd;

		attribute vec3 instanceColorStart;
		attribute vec3 instanceColorEnd;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#ifdef USE_DASH

			uniform float dashScale;
			attribute float instanceDistanceStart;
			attribute float instanceDistanceEnd;
			varying float vLineDistance;

		#endif

		float trimSegmentAlpha( const in vec4 start, const in vec4 end ) {

			// compute the interpolation factor needed to trim the segment so it terminates
			// between the camera plane and the near plane

			// conservative estimate of the near plane
			float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
			float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column

			// we need different nearEstimate formula for reversed and default depth buffer
			// a is positive with a reversed depth buffer so it can be used for controlling the code flow
			float nearEstimate = ( a > 0.0 ) ? ( - b / ( a + 1.0 ) ) : ( - 0.5 * b / a );

			return ( nearEstimate - start.z ) / ( end.z - start.z );

		}

		void main() {

			#ifdef USE_COLOR

				vColor.xyz = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

			#endif

			float aspect = resolution.x / resolution.y;

			// camera space
			vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
			vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );

			#ifdef USE_DASH

				float lineDistanceStart = dashScale * instanceDistanceStart;
				float lineDistanceEnd = dashScale * instanceDistanceEnd;

			#endif

			#ifdef WORLD_UNITS

				worldStart = start.xyz;
				worldEnd = end.xyz;

			#else

				vUv = uv;

			#endif

			// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
			// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
			// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
			// perhaps there is a more elegant solution -- WestLangley

			bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

			if ( perspective ) {

				if ( start.z < 0.0 && end.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( start, end );
					end.xyz = mix( start.xyz, end.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceEnd = mix( lineDistanceStart, lineDistanceEnd, alpha );

					#endif

				} else if ( end.z < 0.0 && start.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( end, start );
					start.xyz = mix( end.xyz, start.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceStart = mix( lineDistanceEnd, lineDistanceStart, alpha );

					#endif

				}

			}

			#ifdef USE_DASH

				vLineDistance = ( position.y < 0.5 ) ? lineDistanceStart : lineDistanceEnd;
				vUv = uv;

			#endif

			// clip space
			vec4 clipStart = projectionMatrix * start;
			vec4 clipEnd = projectionMatrix * end;

			// ndc space
			vec3 ndcStart = clipStart.xyz / clipStart.w;
			vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

			// direction
			vec2 dir = ndcEnd.xy - ndcStart.xy;

			// account for clip-space aspect ratio
			dir.x *= aspect;
			dir = normalize( dir );

			#ifdef WORLD_UNITS

				vec3 worldDir = normalize( end.xyz - start.xyz );
				vec3 tmpFwd = perspective ? normalize( mix( start.xyz, end.xyz, 0.5 ) ) : vec3( 0.0, 0.0, - 1.0 );
				vec3 worldUp = normalize( cross( worldDir, tmpFwd ) );
				vec3 worldFwd = cross( worldDir, worldUp );
				worldPos = position.y < 0.5 ? start: end;

				// height offset
				float hw = linewidth * 0.5;
				worldPos.xyz += position.x < 0.0 ? hw * worldUp : - hw * worldUp;

				// don't extend the line if we're rendering dashes because we
				// won't be rendering the endcaps
				#ifndef USE_DASH

					// cap extension
					worldPos.xyz += position.y < 0.5 ? - hw * worldDir : hw * worldDir;

					// add width to the box
					worldPos.xyz += worldFwd * hw;

					// endcaps
					if ( position.y > 1.0 || position.y < 0.0 ) {

						worldPos.xyz -= worldFwd * 2.0 * hw;

					}

				#endif

				// project the worldpos
				vec4 clip = projectionMatrix * worldPos;

				// shift the depth of the projected points so the line
				// segments overlap neatly
				vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;

				// only shift the depth of vertices in front of the camera (#35137)
				if ( clip.w > 0.0 ) clip.z = clipPose.z * clip.w;

			#else

				vec2 offset = vec2( dir.y, - dir.x );
				// undo aspect ratio adjustment
				dir.x /= aspect;
				offset.x /= aspect;

				// sign flip
				if ( position.x < 0.0 ) offset *= - 1.0;

				// endcaps
				if ( position.y < 0.0 ) {

					offset += - dir;

				} else if ( position.y > 1.0 ) {

					offset += dir;

				}

				// adjust for linewidth
				offset *= linewidth;

				// adjust for clip-space to screen-space conversion // maybe resolution should be based on viewport ...
				offset /= resolution.y;

				// select end
				vec4 clip = ( position.y < 0.5 ) ? clipStart : clipEnd;

				// back to clip space
				offset *= clip.w;

				clip.xy += offset;

			#endif

			gl_Position = clip;

			vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

			#include <logdepthbuf_vertex>
			#include <clipping_planes_vertex>
			#include <fog_vertex>

		}
		`,fragmentShader:`
		uniform vec3 diffuse;
		uniform float opacity;
		uniform float linewidth;

		#ifdef USE_DASH

			uniform float dashOffset;
			uniform float dashSize;
			uniform float gapSize;

		#endif

		varying float vLineDistance;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#include <common>
		#include <color_pars_fragment>
		#include <fog_pars_fragment>
		#include <logdepthbuf_pars_fragment>
		#include <clipping_planes_pars_fragment>

		vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

			float mua;
			float mub;

			vec3 p13 = p1 - p3;
			vec3 p43 = p4 - p3;

			vec3 p21 = p2 - p1;

			float d1343 = dot( p13, p43 );
			float d4321 = dot( p43, p21 );
			float d1321 = dot( p13, p21 );
			float d4343 = dot( p43, p43 );
			float d2121 = dot( p21, p21 );

			float denom = d2121 * d4343 - d4321 * d4321;

			float numer = d1343 * d4321 - d1321 * d4343;

			mua = numer / denom;
			mua = clamp( mua, 0.0, 1.0 );
			mub = ( d1343 + d4321 * ( mua ) ) / d4343;
			mub = clamp( mub, 0.0, 1.0 );

			return vec2( mua, mub );

		}

		void main() {

			float alpha = opacity;
			vec4 diffuseColor = vec4( diffuse, alpha );

			#include <clipping_planes_fragment>

			#ifdef USE_DASH

				if ( vUv.y < - 1.0 || vUv.y > 1.0 ) discard; // discard endcaps

				if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard; // todo - FIX

			#endif

			#ifdef WORLD_UNITS

				float len;

				if ( isOrthographic ) {

					// View rays are parallel to the z axis so the distance reduces to camera-space XY
					vec2 lineDir = worldEnd.xy - worldStart.xy;
					float t = clamp( dot( worldPos.xy - worldStart.xy, lineDir ) / dot( lineDir, lineDir ), 0.0, 1.0 );
					len = length( worldStart.xy + lineDir * t - worldPos.xy );

				} else {

					// Find the closest points on the view ray and the line segment
					vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
					vec3 lineDir = worldEnd - worldStart;
					vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

					vec3 p1 = worldStart + lineDir * params.x;
					vec3 p2 = rayEnd * params.y;
					vec3 delta = p1 - p2;
					len = length( delta );

				}

				float norm = len / linewidth;

				#ifndef USE_DASH

					#ifdef USE_ALPHA_TO_COVERAGE

						float dnorm = fwidth( norm );
						alpha = 1.0 - smoothstep( 0.5 - dnorm, 0.5 + dnorm, norm );

					#else

						if ( norm > 0.5 ) {

							discard;

						}

					#endif

				#endif

			#else

				#ifdef USE_ALPHA_TO_COVERAGE

					// artifacts appear on some hardware if a derivative is taken within a conditional
					float a = vUv.x;
					float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
					float len2 = a * a + b * b;
					float dlen = fwidth( len2 );

					if ( abs( vUv.y ) > 1.0 ) {

						alpha = 1.0 - smoothstep( 1.0 - dlen, 1.0 + dlen, len2 );

					}

				#else

					if ( abs( vUv.y ) > 1.0 ) {

						float a = vUv.x;
						float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
						float len2 = a * a + b * b;

						if ( len2 > 1.0 ) discard;

					}

				#endif

			#endif

			#include <logdepthbuf_fragment>
			#include <color_fragment>

			gl_FragColor = vec4( diffuseColor.rgb, alpha );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>
			#include <fog_fragment>
			#include <premultiplied_alpha_fragment>

		}
		`};const _t=class _t2 extends Ht{constructor(t){super({type:"LineMaterial",uniforms:Vt.clone(X.line.uniforms),vertexShader:X.line.vertexShader,fragmentShader:X.line.fragmentShader,clipping:true}),this.isLineMaterial=true,this.setValues(t)}get color(){return this.uniforms.diffuse.value}set color(t){this.uniforms.diffuse.value=t}get worldUnits(){return"WORLD_UNITS"in this.defines}set worldUnits(t){t===true!==this.worldUnits&&(this.needsUpdate=true),t===true?this.defines.WORLD_UNITS="":delete this.defines.WORLD_UNITS}get linewidth(){return this.uniforms.linewidth.value}set linewidth(t){this.uniforms.linewidth&&(this.uniforms.linewidth.value=t)}get dashed(){return"USE_DASH"in this.defines}set dashed(t){t===true!==this.dashed&&(this.needsUpdate=true),t===true?this.defines.USE_DASH="":delete this.defines.USE_DASH}get dashScale(){return this.uniforms.dashScale.value}set dashScale(t){this.uniforms.dashScale.value=t}get dashSize(){return this.uniforms.dashSize.value}set dashSize(t){this.uniforms.dashSize.value=t}get dashOffset(){return this.uniforms.dashOffset.value}set dashOffset(t){this.uniforms.dashOffset.value=t}get gapSize(){return this.uniforms.gapSize.value}set gapSize(t){this.uniforms.gapSize.value=t}get opacity(){return this.uniforms.opacity.value}set opacity(t){this.uniforms&&(this.uniforms.opacity.value=t)}get resolution(){return this.uniforms.resolution.value}set resolution(t){this.uniforms.resolution.value.copy(t)}get alphaToCoverage(){return"USE_ALPHA_TO_COVERAGE"in this.defines}set alphaToCoverage(t){this.defines&&(t===true!==this.alphaToCoverage&&(this.needsUpdate=true),t===true?this.defines.USE_ALPHA_TO_COVERAGE="":delete this.defines.USE_ALPHA_TO_COVERAGE)}};l(_t,"LineMaterial");let at=_t;const lt=new q,Ct=new D,Ft=new D,A=new q,E=new q,U=new q,dt=new D,ut=new rt,z=new re,Lt=new D,$=new xt,J=new Gt,P=new q;let B,F;function Rt(n,t,e){return P.set(0,0,-t,1).applyMatrix4(n.projectionMatrix),P.multiplyScalar(1/P.w),P.x=F/e.width,P.y=F/e.height,P.applyMatrix4(n.projectionMatrixInverse),P.multiplyScalar(1/P.w),Math.abs(Math.max(P.x,P.y))}l(Rt,"getWorldSpaceHalfWidth");function Be(n,t){const e=n.matrixWorld,i=n.geometry,s=i.attributes.instanceStart,a=i.attributes.instanceEnd,o=Math.min(i.instanceCount,s.count);for(let r=0,c=o;r<c;r++){z.start.fromBufferAttribute(s,r),z.end.fromBufferAttribute(a,r),z.applyMatrix4(e);const d=new D,u=new D;B.distanceSqToSegment(z.start,z.end,u,d),u.distanceTo(d)<F*.5&&t.push({point:u,pointOnLine:d,distance:B.origin.distanceTo(u),object:n,face:null,faceIndex:r,uv:null,uv1:null})}}l(Be,"raycastWorldUnits");function Te(n,t,e){const i=t.projectionMatrix,a=n.material.resolution,o=n.matrixWorld,r=n.geometry,c=r.attributes.instanceStart,d=r.attributes.instanceEnd,u=Math.min(r.instanceCount,c.count),f=-t.near;B.at(1,U),U.w=1,U.applyMatrix4(t.matrixWorldInverse),U.applyMatrix4(i),U.multiplyScalar(1/U.w),U.x*=a.x/2,U.y*=a.y/2,U.z=0,dt.copy(U),ut.multiplyMatrices(t.matrixWorldInverse,o);for(let p=0,m=u;p<m;p++){if(A.fromBufferAttribute(c,p),E.fromBufferAttribute(d,p),A.w=1,E.w=1,A.applyMatrix4(ut),E.applyMatrix4(ut),A.z>f&&E.z>f)continue;if(A.z>f){const S=A.z-E.z,y=(A.z-f)/S;A.lerp(E,y)}else if(E.z>f){const S=E.z-A.z,y=(E.z-f)/S;E.lerp(A,y)}A.applyMatrix4(i),E.applyMatrix4(i),A.multiplyScalar(1/A.w),E.multiplyScalar(1/E.w),A.x*=a.x/2,A.y*=a.y/2,E.x*=a.x/2,E.y*=a.y/2,z.start.copy(A),z.start.z=0,z.end.copy(E),z.end.z=0;const h=z.closestPointToPointParameter(dt,true);z.at(h,Lt);const v=G.lerp(A.z,E.z,h),g=v>=-1&&v<=1,M=dt.distanceTo(Lt)<F*.5;if(g&&M){z.start.fromBufferAttribute(c,p),z.end.fromBufferAttribute(d,p),z.start.applyMatrix4(o),z.end.applyMatrix4(o);const S=new D,y=new D;B.distanceSqToSegment(z.start,z.end,y,S),e.push({point:y,pointOnLine:S,distance:B.origin.distanceTo(y),object:n,face:null,faceIndex:p,uv:null,uv1:null})}}}l(Te,"raycastScreenSpace");const At=class At2 extends ft{constructor(t=new st,e=new at({color:Math.random()*16777215})){super(t,e),this.isLineSegments2=true,this.type="LineSegments2"}computeLineDistances(){const t=this.geometry,e=t.attributes.instanceStart,i=t.attributes.instanceEnd,s=new Float32Array(2*e.count);for(let o=0,r=0,c=e.count;o<c;o++,r+=2)Ct.fromBufferAttribute(e,o),Ft.fromBufferAttribute(i,o),s[r]=r===0?0:s[r-1],s[r+1]=s[r]+Ct.distanceTo(Ft);const a=new et(s,2,1);return t.setAttribute("instanceDistanceStart",new j(a,1,0)),t.setAttribute("instanceDistanceEnd",new j(a,1,1)),this}raycast(t,e){const i=this.material.worldUnits,s=t.camera;if(s===null&&!i&&console.error('LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.'),i===false&&(this.material.resolution.x===0||this.material.resolution.y===0))return;const a=t.params.Line2!==void 0&&t.params.Line2.threshold||0;B=t.ray;const o=this.matrixWorld,r=this.geometry,c=this.material;F=c.linewidth+a,r.boundingSphere===null&&r.computeBoundingSphere(),J.copy(r.boundingSphere).applyMatrix4(o);let d;if(i)d=F*.5;else{const f=Math.max(s.near,J.distanceToPoint(B.origin));d=Rt(s,f,c.resolution)}if(J.radius+=d,B.intersectsSphere(J)===false)return;r.boundingBox===null&&r.computeBoundingBox(),$.copy(r.boundingBox).applyMatrix4(o);let u;if(i)u=F*.5;else{const f=Math.max(s.near,$.distanceToPoint(B.origin));u=Rt(s,f,c.resolution)}$.expandByScalar(u),B.intersectsBox($)!==false&&(i?Be(this,e):Te(this,s,e))}onBeforeRender(t){const e=this.material.uniforms;e&&e.resolution&&(t.getViewport(lt),this.material.uniforms.resolution.value.set(lt.z,lt.w))}};l(At,"LineSegments2");let yt=At;const Et=class Et2 extends at{constructor(t){super(t),this.vertexShader=this.vertexShader.replace("void main() {",`varying float vPxW;
varying float vPxD;
void main() {`).replace("gl_Position = clip;",`gl_Position = clip;
			#ifdef USE_DASH
				vPxW = clip.w;
				vPxD = vLineDistance * clip.w;
			#endif`),this.fragmentShader=this.fragmentShader.replace("void main() {",`varying float vPxW;
varying float vPxD;
void main() {`).replace("mod( vLineDistance + dashOffset","mod( vPxD / vPxW + dashOffset").replace("gl_FragColor = vec4( diffuseColor.rgb, alpha );",`#ifdef USE_TUBE
				float tx = clamp( vUv.x, -1.0, 1.0 );
				float nz = sqrt( max( 0.0, 1.0 - tx * tx ) );
				float spec = exp( -pow( ( tx + 0.3 ) / 0.16, 2.0 ) );
				diffuseColor.rgb = diffuseColor.rgb * ( 0.18 + 0.82 * nz ) + vec3( 0.55 * spec );
			#endif
			#ifdef USE_SOFT
				alpha *= exp( -3.0 * vUv.x * vUv.x );
			#endif
			gl_FragColor = vec4( diffuseColor.rgb, alpha );`).replace("#include <colorspace_fragment>",`#include <colorspace_fragment>
			#ifdef USE_LIGHTEN
				gl_FragColor = vec4( gl_FragColor.rgb * gl_FragColor.a, gl_FragColor.a );
			#endif`)}};l(Et,"PxDashLineMaterial");let wt=Et;function je(n){let t=0;for(const a of n)t+=Math.max(0,a.length/3-1);const e=new Float64Array(t*6),i=new Uint8Array(t);let s=0;for(const a of n){const o=a.length/3;for(let r=0;r<o-1;r++,s++)e.set(a.slice(r*3,r*3+6),s*6),i[s]=r===0?1:0}return{positions:e,starts:i,count:t}}l(je,"runsToSegments");function Oe(n,t,e,i,s,a,o){const r=e.elements,c=o?.elements,d=!!c&&c[11]===-1,u=d?-(c[10]>0?-c[14]/(c[10]+1):-.5*c[14]/c[10]):0,f=l(h=>r[3]*n[h]+r[7]*n[h+1]+r[11]*n[h+2]+r[15],"w"),p=l((h,v,g)=>{const M=n[h]+(n[v]-n[h])*g,S=n[h+1]+(n[v+1]-n[h+1])*g,y=n[h+2]+(n[v+2]-n[h+2])*g,T=r[3]*M+r[7]*S+r[11]*y+r[15];return[(r[0]*M+r[4]*S+r[8]*y+r[12])/T*.5*i,(r[1]*M+r[5]*S+r[9]*y+r[13])/T*.5*s]},"at");let m=0;const x=t.length;for(let h=0;h<x;h++){t[h]&&(m=0);const v=h*6,g=v+3,M=f(v),S=f(g);if(M>1e-6&&S>1e-6){const[y,T]=p(v,g,0),[W,H]=p(v,g,1),L=Math.hypot(W-y,H-T);a[h*2]=m,a[h*2+1]=m+L,m+=L}else if(d&&M>0&&S<=0){const y=(M-u)/(M-S),[T,W]=p(v,g,0),[H,L]=p(v,g,y),C=Math.hypot(H-T,L-W);a[h*2]=m,a[h*2+1]=y>1e-9?m+C/y:m,m+=C}else if(d&&S>0&&M<=0){const y=(S-u)/(S-M),[T,W]=p(v,g,1),[H,L]=p(g,v,y),C=Math.hypot(T-H,W-L);a[h*2]=y>1e-9?m+C-C/y:m,a[h*2+1]=m+C,m+=C}else a[h*2]=m,a[h*2+1]=m}return a}l(Oe,"screenDistances");const It=l(n=>n.map(t=>t<=.04045?t/12.92:((t+.055)/1.055)**2.4),"toLinear"),Nt=new rt,Ce=new rt,K=new D,zt=class zt2{constructor(t,e){this.style=e;const i=Array.isArray(e.dash)&&e.dash.length>=2&&e.dash[0]>0,s=e.color;this.material=new wt({color:e.colorTo?16777215:new oe().setRGB(s[0],s[1],s[2],Ut).getHex(),linewidth:e.width??1.5,worldUnits:false,dashed:i,dashSize:i?Number(e.dash?.[0]):1,gapSize:i?Math.max(0,Number(e.dash?.[1]??e.dash?.[0])):1,transparent:true,opacity:(e.opacity??1)*(s[3]??1),vertexColors:!!e.colorTo,depthWrite:false}),e.additive&&(this.material.blending=kt),e.tube&&(this.material.defines.USE_TUBE=""),e.soft&&(this.material.defines.USE_SOFT=""),e.lighten&&(this.material.defines.USE_LIGHTEN="",this.material.blending=ce,this.material.blendEquation=le,this.material.blendSrc=Pt,this.material.blendDst=Pt),this.dashed=i,this.geometry=new st,this.object=new yt(this.geometry,this.material),this.object.renderOrder=e.renderOrder??3,this.object.frustumCulled=false,this._segs={positions:new Float64Array(0),starts:new Uint8Array(0),count:0},this._abs=new Float64Array(0),this._anchor=[0,0,0],this._moved=false,this._dist=null,this._distBuffer=null,this.setRuns(t)}setRuns(t){const e=je(t);if(this._abs=e.positions,this._segs={...e,positions:this._relative(e.positions)},!e.count){this.object.visible=false;return}this.object.visible=true,this.geometry.setPositions(Float32Array.from(this._segs.positions)),this.geometry._maxInstanceCount=void 0,this.style.colorTo&&this.geometry.setColors(this._colors(t)),this.dashed&&(this._dist=new Float32Array(e.count*2),this._distBuffer=new et(this._dist,2,1),this.geometry.setAttribute("instanceDistanceStart",new j(this._distBuffer,1,0)),this.geometry.setAttribute("instanceDistanceEnd",new j(this._distBuffer,1,1)))}segmentPositions(){return Float32Array.from(this._segs.positions)}moveSegments(t){const e=this.geometry.getAttribute("instanceStart");!e||e.data.array.length!==t.length||(this._moved=true,e.data.array.set(t),e.data.needsUpdate=true)}_relative(t){const[e,i,s]=this._anchor,a=new Float64Array(t.length);for(let o=0;o<t.length;o+=3)a[o]=t[o]-e,a[o+1]=t[o+1]-i,a[o+2]=t[o+2]-s;return a}anchorTo(t){const e=this._abs;if(this._moved||!this._segs.count||!this.object.visible||!this.object.parent)return false;K.setFromMatrixPosition(t.matrixWorld).applyMatrix4(Ce.copy(this.object.parent.matrixWorld).invert());let i=0,s=1/0;for(let u=0;u<e.length;u+=3){const f=(e[u]-K.x)**2+(e[u+1]-K.y)**2+(e[u+2]-K.z)**2;f<s&&(s=f,i=u)}const[a,o,r]=this._anchor;if(Math.hypot(e[i]-a,e[i+1]-o,e[i+2]-r)*1e-6<=Math.sqrt(s))return false;this._anchor=[e[i],e[i+1],e[i+2]],this._segs={...this._segs,positions:this._relative(e)};const d=this.geometry.getAttribute("instanceStart");return d&&d.data.array.length===this._segs.positions.length?(d.data.array.set(this._segs.positions),d.data.needsUpdate=true):this.geometry.setPositions(Float32Array.from(this._segs.positions)),this.geometry.computeBoundingSphere(),this.object.position.set(this._anchor[0],this._anchor[1],this._anchor[2]),this.object.updateMatrixWorld(),true}_colors(t){const e=It(this.style.color.slice(0,3)),i=It((this.style.colorTo??this.style.color).slice(0,3)),s=new Float32Array(this._segs.count*6);let a=0;for(const o of t){const r=o.length/3;for(let c=0;c<r-1;c++,a++)for(let d=0;d<2;d++){const u=r>1?(c+d)/(r-1):0;for(let f=0;f<3;f++)s[a*6+d*3+f]=e[f]+(i[f]-e[f])*u}}return s}setResolution(t,e){this.material.resolution.set(t,e)}updateDashes(t,e,i){this.anchorTo(t),!(!this.dashed||!this._dist||!this._distBuffer||!this._segs.count||!this.object.visible)&&(Nt.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse).multiply(this.object.matrixWorld),Oe(this._segs.positions,this._segs.starts,Nt,e,i,this._dist,t.projectionMatrix),this._distBuffer.needsUpdate=true)}setFlow(t){if(!this.dashed)return;const e=this.material.dashSize+this.material.gapSize;this.material.dashOffset=e>0?-((t%e+e)%e):0}setColor(t,e){this.style={...this.style,color:t,colorTo:e??this.style.colorTo},this.style.colorTo?this._segs.count&&this.geometry.setColors(this._colorsFromSegments()):this.material.color.setRGB(t[0],t[1],t[2],Ut),this.material.opacity=(this.style.opacity??1)*(t[3]??1)}_colorsFromSegments(){const t=[],{positions:e,starts:i,count:s}=this._segs;for(let a=0;a<s;a++)i[a]&&t.push(Array.from(e.subarray(a*6,a*6+3))),t[t.length-1].push(...e.subarray(a*6+3,a*6+6));return this._colors(t)}dispose(){this.geometry.dispose(),this.material.dispose()}};l(zt,"FatLine");let Wt=zt;export{O as A,bt as B,gt as D,Wt as F,Qe as a,Ve as b,tn as c,Ge as d,Ke as e,en as f,Ze as g,ve as h,Ye as i,We as j,be as k,Xe as l,Ue as m,_ as n,ke as o,$e as p,Je as q,qe as r,R as s,ct as t,Ne as u,Xt as v,Jt as w,He as x,Pe as y};
//# sourceMappingURL=lines-BWAYe366.js.map
