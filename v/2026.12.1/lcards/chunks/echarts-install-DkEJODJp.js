var ha=Object.defineProperty;var s=(e,t)=>ha(e,"name",{value:t,configurable:true});import{_ as mi,dF as da,dG as En,dH as va,aK as xr,aO as un,E as ln,dI as pa,dJ as _i,C as ma,ae as gi,dK as _a,S as ga,dL as ya,dM as xa,dN as Ta,dO as Ea,dP as wa,dQ as Aa,dR as Sa,dx as ba,dS as yi,dT as Ca,dU as Ma,dV as La,dW as xi,dX as Pa,cu as Na,dY as Ra,dZ as Da,d_ as Oa,d$ as Ia,e0 as Ba,e1 as Fa,e2 as Ua,e3 as za,e4 as Ha,e5 as Ga,e6 as Va,e7 as ka,e8 as Wa,e9 as Xa,ea as ja,eb as qa,ec as Ya,ed as Za,ee as Ka,ef as Qa,T as kt,U as wn,eg as Ja,eh as $a,cP as Ti,a$ as Ei,aU as eo,ei as to,e as Wt,bm as ro,ej as er,bf as An,ak as wi,ek as no,el as io,em as ao,H as Kt,aH as nt,Z as Kr,av as Qr,en as oo,eo as Ai,cd as so,k as fo,c as uo}from"./echarts-extension-Cbfaad4i.js";import{S as Si,c as lo}from"./echarts-createDimensions-C4tXYOf0.js";import{i as co,a as ho,e as vo,b as po,c as mo,f as _o,g as go,h as yo,j as xo,n as To,p as Sn,t as Eo,u as wo,d as Ao,C as bi,k as So,m as bo}from"./echarts-installCanvasRenderer-CBRGaHAz.js";import{a as cn}from"./echarts-Axis-CWaNxFux.js";import{O as Co}from"./echarts-scaleRawExtentInfo-D_rXMO2h.js";var Mo=function(e){mi(t,e);function t(){var r=e!==null&&e.apply(this,arguments)||this;return r.type="dataset",r}return s(t,"DatasetModel"),t.prototype.init=function(r,n,i){e.prototype.init.call(this,r,n,i),this._sourceManager=new da(this),En(this)},t.prototype.mergeOption=function(r,n){e.prototype.mergeOption.call(this,r,n),En(this)},t.prototype.optionUpdated=function(){this._sourceManager.dirty()},t.prototype.getSourceManager=function(){return this._sourceManager},t.type="dataset",t.defaultOption={seriesLayoutBy:va},t}(xr),Lo=function(e){mi(t,e);function t(){var r=e!==null&&e.apply(this,arguments)||this;return r.type="dataset",r}return s(t,"DatasetView"),t.type="dataset",t}(un);function Po(e){e.registerComponentModel(Mo),e.registerComponentView(Lo)}s(Po,"install$1");ln([co,Po]);const No={init:s(function(){return _i.apply(null,arguments)},"init")};ln(ho);const Ro=Object.freeze(Object.defineProperty({__proto__:null,Axis:cn,ChartView:ma,ComponentModel:xr,ComponentView:un,List:Si,Model:gi,PRIORITY:_a,SeriesModel:ga,color:ya,connect:xa,dataTool:Ta,default:No,dependencies:Ea,disConnect:wa,disconnect:Aa,dispose:Sa,env:ba,extendChartView:vo,extendComponentModel:po,extendComponentView:mo,extendSeriesModel:_o,format:go,getCoordinateSystemDimensions:yi,getInstanceByDom:Ca,getInstanceById:Ma,getMap:La,graphic:yo,helper:xo,init:_i,innerDrawElementOnCanvas:xi,matrix:Pa,number:To,parseGeoJSON:Sn,parseGeoJson:Sn,registerAction:Na,registerCoordinateSystem:Ra,registerCustomSeries:Da,registerLayout:Oa,registerLoading:Ia,registerLocale:Ba,registerMap:Fa,registerPostInit:pa,registerPostUpdate:Ua,registerPreprocessor:za,registerProcessor:Ha,registerTheme:Ga,registerTransform:Va,registerUpdateLifecycle:ka,registerVisual:Wa,setCanvasCreator:Xa,setPlatformAPI:ja,throttle:qa,time:Eo,use:ln,util:wo,vector:Ya,version:Za,zrUtil:Ka,zrender:Qa},Symbol.toStringTag,{value:"Module"}));function bn(e,t,r){typeof t=="object"&&(r=t,t=null);var n=this,i;if(!(e instanceof Function)){i=[];for(var a in e)e.hasOwnProperty(a)&&i.push(a)}var o=s(function(u){if(n.apply(this,arguments),e instanceof Function?Cn(this,e.call(this,u)):Do(this,e,i),this.constructor===o)for(var l=o.__initializers__,c=0;c<l.length;c++)l[c].apply(this,arguments)},"sub");o.__super__=n,n.__initializers__?o.__initializers__=n.__initializers__.slice():o.__initializers__=[],t&&o.__initializers__.push(t);var f=s(function(){},"Ctor");return f.prototype=n.prototype,o.prototype=new f,o.prototype.constructor=o,Cn(o.prototype,r),o.extend=n.extend,o.derive=n.extend,o}s(bn,"derive");function Cn(e,t){if(t)for(var r in t)t.hasOwnProperty(r)&&(e[r]=t[r])}s(Cn,"extend");function Do(e,t,r){for(var n=0;n<r.length;n++){var i=r[n];e[i]=t[i]}}s(Do,"extendWithPropList");const Oo={extend:bn,derive:bn};function Io(e,t){this.action=e,this.context=t}s(Io,"Handler");var hn={trigger:s(function(e){if(this.hasOwnProperty("__handlers__")&&this.__handlers__.hasOwnProperty(e)){var t=this.__handlers__[e],r=t.length,n=-1,i=arguments;switch(i.length){case 1:for(;++n<r;)t[n].action.call(t[n].context);return;case 2:for(;++n<r;)t[n].action.call(t[n].context,i[1]);return;case 3:for(;++n<r;)t[n].action.call(t[n].context,i[1],i[2]);return;case 4:for(;++n<r;)t[n].action.call(t[n].context,i[1],i[2],i[3]);return;case 5:for(;++n<r;)t[n].action.call(t[n].context,i[1],i[2],i[3],i[4]);return;default:for(;++n<r;)t[n].action.apply(t[n].context,Array.prototype.slice.call(i,1));return}}},"trigger"),on:s(function(e,t,r){if(!(!e||!t)){var n=this.__handlers__||(this.__handlers__={});if(!n[e])n[e]=[];else if(this.has(e,t))return;var i=new Io(t,r||this);return n[e].push(i),this}},"on"),once:s(function(e,t,r){if(!e||!t)return;var n=this;function i(){n.off(e,i),t.apply(this,arguments)}return s(i,"wrapper"),this.on(e,i,r)},"once"),before:s(function(e,t,r){if(!(!e||!t))return e="before"+e,this.on(e,t,r)},"before"),after:s(function(e,t,r){if(!(!e||!t))return e="after"+e,this.on(e,t,r)},"after"),success:s(function(e,t){return this.once("success",e,t)},"success"),error:s(function(e,t){return this.once("error",e,t)},"error"),off:s(function(e,t){var r=this.__handlers__||(this.__handlers__={});if(!t){r[e]=[];return}if(r[e]){for(var n=r[e],i=[],a=0;a<n.length;a++)t&&n[a].action!==t&&i.push(n[a]);r[e]=i}return this},"off"),has:s(function(e,t){var r=this.__handlers__;if(!r||!r[e])return false;for(var n=r[e],i=0;i<n.length;i++)if(n[i].action===t)return true},"has")},Bo=0,Fo=Array.prototype,Uo=Fo.forEach,ce={genGUID:s(function(){return++Bo},"genGUID"),relative2absolute:s(function(e,t){if(!t||e.match(/^\//))return e;for(var r=e.split("/"),n=t.split("/"),i=r[0];i==="."||i==="..";)i===".."&&n.pop(),r.shift(),i=r[0];return n.join("/")+"/"+r.join("/")},"relative2absolute"),extend:s(function(e,t){if(t)for(var r in t)t.hasOwnProperty(r)&&(e[r]=t[r]);return e},"extend"),defaults:s(function(e,t){if(t)for(var r in t)e[r]===void 0&&(e[r]=t[r]);return e},"defaults"),extendWithPropList:s(function(e,t,r){if(t)for(var n=0;n<r.length;n++){var i=r[n];e[i]=t[i]}return e},"extendWithPropList"),defaultsWithPropList:s(function(e,t,r){if(t)for(var n=0;n<r.length;n++){var i=r[n];e[i]==null&&(e[i]=t[i])}return e},"defaultsWithPropList"),each:s(function(e,t,r){if(e&&t)if(e.forEach&&e.forEach===Uo)e.forEach(t,r);else if(e.length===+e.length)for(var n=0,i=e.length;n<i;n++)t.call(r,e[n],n,e);else for(var a in e)e.hasOwnProperty(a)&&t.call(r,e[a],a,e)},"each"),isObject:s(function(e){return e===Object(e)},"isObject"),isArray:s(function(e){return Array.isArray(e)},"isArray"),isArrayLike:s(function(e){return e?e.length===+e.length:false},"isArrayLike"),clone:s(function(e){if(ce.isObject(e)){if(ce.isArray(e))return e.slice();if(ce.isArrayLike(e)){for(var t=new e.constructor(e.length),r=0;r<e.length;r++)t[r]=e[r];return t}else return ce.extend({},e)}else return e},"clone")},Ae=s(function(){this.__uid__=ce.genGUID()},"Base");Ae.__initializers__=[function(e){ce.extend(this,e)}];ce.extend(Ae,Oo);ce.extend(Ae.prototype,hn);var hr=1e-6,Ee=Array,St=Math.random,g={};g.create=function(){var e=new Ee(3);return e[0]=0,e[1]=0,e[2]=0,e};g.clone=function(e){var t=new Ee(3);return t[0]=e[0],t[1]=e[1],t[2]=e[2],t};g.fromValues=function(e,t,r){var n=new Ee(3);return n[0]=e,n[1]=t,n[2]=r,n};g.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e};g.set=function(e,t,r,n){return e[0]=t,e[1]=r,e[2]=n,e};g.add=function(e,t,r){return e[0]=t[0]+r[0],e[1]=t[1]+r[1],e[2]=t[2]+r[2],e};g.subtract=function(e,t,r){return e[0]=t[0]-r[0],e[1]=t[1]-r[1],e[2]=t[2]-r[2],e};g.sub=g.subtract;g.multiply=function(e,t,r){return e[0]=t[0]*r[0],e[1]=t[1]*r[1],e[2]=t[2]*r[2],e};g.mul=g.multiply;g.divide=function(e,t,r){return e[0]=t[0]/r[0],e[1]=t[1]/r[1],e[2]=t[2]/r[2],e};g.div=g.divide;g.min=function(e,t,r){return e[0]=Math.min(t[0],r[0]),e[1]=Math.min(t[1],r[1]),e[2]=Math.min(t[2],r[2]),e};g.max=function(e,t,r){return e[0]=Math.max(t[0],r[0]),e[1]=Math.max(t[1],r[1]),e[2]=Math.max(t[2],r[2]),e};g.scale=function(e,t,r){return e[0]=t[0]*r,e[1]=t[1]*r,e[2]=t[2]*r,e};g.scaleAndAdd=function(e,t,r,n){return e[0]=t[0]+r[0]*n,e[1]=t[1]+r[1]*n,e[2]=t[2]+r[2]*n,e};g.distance=function(e,t){var r=t[0]-e[0],n=t[1]-e[1],i=t[2]-e[2];return Math.sqrt(r*r+n*n+i*i)};g.dist=g.distance;g.squaredDistance=function(e,t){var r=t[0]-e[0],n=t[1]-e[1],i=t[2]-e[2];return r*r+n*n+i*i};g.sqrDist=g.squaredDistance;g.length=function(e){var t=e[0],r=e[1],n=e[2];return Math.sqrt(t*t+r*r+n*n)};g.len=g.length;g.squaredLength=function(e){var t=e[0],r=e[1],n=e[2];return t*t+r*r+n*n};g.sqrLen=g.squaredLength;g.negate=function(e,t){return e[0]=-t[0],e[1]=-t[1],e[2]=-t[2],e};g.inverse=function(e,t){return e[0]=1/t[0],e[1]=1/t[1],e[2]=1/t[2],e};g.normalize=function(e,t){var r=t[0],n=t[1],i=t[2],a=r*r+n*n+i*i;return a>0&&(a=1/Math.sqrt(a),e[0]=t[0]*a,e[1]=t[1]*a,e[2]=t[2]*a),e};g.dot=function(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]};g.cross=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=r[0],f=r[1],u=r[2];return e[0]=i*u-a*f,e[1]=a*o-n*u,e[2]=n*f-i*o,e};g.lerp=function(e,t,r,n){var i=t[0],a=t[1],o=t[2];return e[0]=i+n*(r[0]-i),e[1]=a+n*(r[1]-a),e[2]=o+n*(r[2]-o),e};g.random=function(e,t){t=t||1;var r=St()*2*Math.PI,n=St()*2-1,i=Math.sqrt(1-n*n)*t;return e[0]=Math.cos(r)*i,e[1]=Math.sin(r)*i,e[2]=n*t,e};g.transformMat4=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=r[3]*n+r[7]*i+r[11]*a+r[15];return o=o||1,e[0]=(r[0]*n+r[4]*i+r[8]*a+r[12])/o,e[1]=(r[1]*n+r[5]*i+r[9]*a+r[13])/o,e[2]=(r[2]*n+r[6]*i+r[10]*a+r[14])/o,e};g.transformMat3=function(e,t,r){var n=t[0],i=t[1],a=t[2];return e[0]=n*r[0]+i*r[3]+a*r[6],e[1]=n*r[1]+i*r[4]+a*r[7],e[2]=n*r[2]+i*r[5]+a*r[8],e};g.transformQuat=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=r[0],f=r[1],u=r[2],l=r[3],c=l*n+f*a-u*i,h=l*i+u*n-o*a,v=l*a+o*i-f*n,d=-o*n-f*i-u*a;return e[0]=c*l+d*-o+h*-u-v*-f,e[1]=h*l+d*-f+v*-o-c*-u,e[2]=v*l+d*-u+c*-f-h*-o,e};g.rotateX=function(e,t,r,n){var i=[],a=[];return i[0]=t[0]-r[0],i[1]=t[1]-r[1],i[2]=t[2]-r[2],a[0]=i[0],a[1]=i[1]*Math.cos(n)-i[2]*Math.sin(n),a[2]=i[1]*Math.sin(n)+i[2]*Math.cos(n),e[0]=a[0]+r[0],e[1]=a[1]+r[1],e[2]=a[2]+r[2],e};g.rotateY=function(e,t,r,n){var i=[],a=[];return i[0]=t[0]-r[0],i[1]=t[1]-r[1],i[2]=t[2]-r[2],a[0]=i[2]*Math.sin(n)+i[0]*Math.cos(n),a[1]=i[1],a[2]=i[2]*Math.cos(n)-i[0]*Math.sin(n),e[0]=a[0]+r[0],e[1]=a[1]+r[1],e[2]=a[2]+r[2],e};g.rotateZ=function(e,t,r,n){var i=[],a=[];return i[0]=t[0]-r[0],i[1]=t[1]-r[1],i[2]=t[2]-r[2],a[0]=i[0]*Math.cos(n)-i[1]*Math.sin(n),a[1]=i[0]*Math.sin(n)+i[1]*Math.cos(n),a[2]=i[2],e[0]=a[0]+r[0],e[1]=a[1]+r[1],e[2]=a[2]+r[2],e};g.forEach=function(){var e=g.create();return function(t,r,n,i,a,o){var f,u;for(r||(r=3),n||(n=0),i?u=Math.min(i*r+n,t.length):u=t.length,f=n;f<u;f+=r)e[0]=t[f],e[1]=t[f+1],e[2]=t[f+2],a(e,e,o),t[f]=e[0],t[f+1]=e[1],t[f+2]=e[2];return t}}();g.angle=function(e,t){var r=g.fromValues(e[0],e[1],e[2]),n=g.fromValues(t[0],t[1],t[2]);g.normalize(r,r),g.normalize(n,n);var i=g.dot(r,n);return i>1?0:Math.acos(i)};var w=s(function(e,t,r){e=e||0,t=t||0,r=r||0,this.array=g.fromValues(e,t,r),this._dirty=true},"Vector3");w.prototype={constructor:w,add:s(function(e){return g.add(this.array,this.array,e.array),this._dirty=true,this},"add"),set:s(function(e,t,r){return this.array[0]=e,this.array[1]=t,this.array[2]=r,this._dirty=true,this},"set"),setArray:s(function(e){return this.array[0]=e[0],this.array[1]=e[1],this.array[2]=e[2],this._dirty=true,this},"setArray"),clone:s(function(){return new w(this.x,this.y,this.z)},"clone"),copy:s(function(e){return g.copy(this.array,e.array),this._dirty=true,this},"copy"),cross:s(function(e,t){return g.cross(this.array,e.array,t.array),this._dirty=true,this},"cross"),dist:s(function(e){return g.dist(this.array,e.array)},"dist"),distance:s(function(e){return g.distance(this.array,e.array)},"distance"),div:s(function(e){return g.div(this.array,this.array,e.array),this._dirty=true,this},"div"),divide:s(function(e){return g.divide(this.array,this.array,e.array),this._dirty=true,this},"divide"),dot:s(function(e){return g.dot(this.array,e.array)},"dot"),len:s(function(){return g.len(this.array)},"len"),length:s(function(){return g.length(this.array)},"length"),lerp:s(function(e,t,r){return g.lerp(this.array,e.array,t.array,r),this._dirty=true,this},"lerp"),min:s(function(e){return g.min(this.array,this.array,e.array),this._dirty=true,this},"min"),max:s(function(e){return g.max(this.array,this.array,e.array),this._dirty=true,this},"max"),mul:s(function(e){return g.mul(this.array,this.array,e.array),this._dirty=true,this},"mul"),multiply:s(function(e){return g.multiply(this.array,this.array,e.array),this._dirty=true,this},"multiply"),negate:s(function(){return g.negate(this.array,this.array),this._dirty=true,this},"negate"),normalize:s(function(){return g.normalize(this.array,this.array),this._dirty=true,this},"normalize"),random:s(function(e){return g.random(this.array,e),this._dirty=true,this},"random"),scale:s(function(e){return g.scale(this.array,this.array,e),this._dirty=true,this},"scale"),scaleAndAdd:s(function(e,t){return g.scaleAndAdd(this.array,this.array,e.array,t),this._dirty=true,this},"scaleAndAdd"),sqrDist:s(function(e){return g.sqrDist(this.array,e.array)},"sqrDist"),squaredDistance:s(function(e){return g.squaredDistance(this.array,e.array)},"squaredDistance"),sqrLen:s(function(){return g.sqrLen(this.array)},"sqrLen"),squaredLength:s(function(){return g.squaredLength(this.array)},"squaredLength"),sub:s(function(e){return g.sub(this.array,this.array,e.array),this._dirty=true,this},"sub"),subtract:s(function(e){return g.subtract(this.array,this.array,e.array),this._dirty=true,this},"subtract"),transformMat3:s(function(e){return g.transformMat3(this.array,this.array,e.array),this._dirty=true,this},"transformMat3"),transformMat4:s(function(e){return g.transformMat4(this.array,this.array,e.array),this._dirty=true,this},"transformMat4"),transformQuat:s(function(e){return g.transformQuat(this.array,this.array,e.array),this._dirty=true,this},"transformQuat"),applyProjection:s(function(e){var t=this.array;if(e=e.array,e[15]===0){var r=-1/t[2];t[0]=e[0]*t[0]*r,t[1]=e[5]*t[1]*r,t[2]=(e[10]*t[2]+e[14])*r}else t[0]=e[0]*t[0]+e[12],t[1]=e[5]*t[1]+e[13],t[2]=e[10]*t[2]+e[14];return this._dirty=true,this},"applyProjection"),eulerFromQuat:s(function(e,t){w.eulerFromQuat(this,e,t)},"eulerFromQuat"),eulerFromMat3:s(function(e,t){w.eulerFromMat3(this,e,t)},"eulerFromMat3"),toString:s(function(){return"["+Array.prototype.join.call(this.array,",")+"]"},"toString"),toArray:s(function(){return Array.prototype.slice.call(this.array)},"toArray")};var tr=Object.defineProperty;if(tr){var Cr=w.prototype;tr(Cr,"x",{get:s(function(){return this.array[0]},"get"),set:s(function(e){this.array[0]=e,this._dirty=true},"set")}),tr(Cr,"y",{get:s(function(){return this.array[1]},"get"),set:s(function(e){this.array[1]=e,this._dirty=true},"set")}),tr(Cr,"z",{get:s(function(){return this.array[2]},"get"),set:s(function(e){this.array[2]=e,this._dirty=true},"set")})}w.add=function(e,t,r){return g.add(e.array,t.array,r.array),e._dirty=true,e};w.set=function(e,t,r,n){g.set(e.array,t,r,n),e._dirty=true};w.copy=function(e,t){return g.copy(e.array,t.array),e._dirty=true,e};w.cross=function(e,t,r){return g.cross(e.array,t.array,r.array),e._dirty=true,e};w.dist=function(e,t){return g.distance(e.array,t.array)};w.distance=w.dist;w.div=function(e,t,r){return g.divide(e.array,t.array,r.array),e._dirty=true,e};w.divide=w.div;w.dot=function(e,t){return g.dot(e.array,t.array)};w.len=function(e){return g.length(e.array)};w.lerp=function(e,t,r,n){return g.lerp(e.array,t.array,r.array,n),e._dirty=true,e};w.min=function(e,t,r){return g.min(e.array,t.array,r.array),e._dirty=true,e};w.max=function(e,t,r){return g.max(e.array,t.array,r.array),e._dirty=true,e};w.mul=function(e,t,r){return g.multiply(e.array,t.array,r.array),e._dirty=true,e};w.multiply=w.mul;w.negate=function(e,t){return g.negate(e.array,t.array),e._dirty=true,e};w.normalize=function(e,t){return g.normalize(e.array,t.array),e._dirty=true,e};w.random=function(e,t){return g.random(e.array,t),e._dirty=true,e};w.scale=function(e,t,r){return g.scale(e.array,t.array,r),e._dirty=true,e};w.scaleAndAdd=function(e,t,r,n){return g.scaleAndAdd(e.array,t.array,r.array,n),e._dirty=true,e};w.sqrDist=function(e,t){return g.sqrDist(e.array,t.array)};w.squaredDistance=w.sqrDist;w.sqrLen=function(e){return g.sqrLen(e.array)};w.squaredLength=w.sqrLen;w.sub=function(e,t,r){return g.subtract(e.array,t.array,r.array),e._dirty=true,e};w.subtract=w.sub;w.transformMat3=function(e,t,r){return g.transformMat3(e.array,t.array,r.array),e._dirty=true,e};w.transformMat4=function(e,t,r){return g.transformMat4(e.array,t.array,r.array),e._dirty=true,e};w.transformQuat=function(e,t,r){return g.transformQuat(e.array,t.array,r.array),e._dirty=true,e};function Ie(e,t,r){return e<t?t:e>r?r:e}s(Ie,"clamp");var te=Math.atan2,Be=Math.asin,_t=Math.abs;w.eulerFromQuat=function(e,t,v){e._dirty=true,t=t.array;var n=e.array,i=t[0],a=t[1],o=t[2],f=t[3],u=i*i,l=a*a,c=o*o,h=f*f,v=(v||"XYZ").toUpperCase();switch(v){case"XYZ":n[0]=te(2*(i*f-a*o),h-u-l+c),n[1]=Be(Ie(2*(i*o+a*f),-1,1)),n[2]=te(2*(o*f-i*a),h+u-l-c);break;case"YXZ":n[0]=Be(Ie(2*(i*f-a*o),-1,1)),n[1]=te(2*(i*o+a*f),h-u-l+c),n[2]=te(2*(i*a+o*f),h-u+l-c);break;case"ZXY":n[0]=Be(Ie(2*(i*f+a*o),-1,1)),n[1]=te(2*(a*f-o*i),h-u-l+c),n[2]=te(2*(o*f-i*a),h-u+l-c);break;case"ZYX":n[0]=te(2*(i*f+o*a),h-u-l+c),n[1]=Be(Ie(2*(a*f-i*o),-1,1)),n[2]=te(2*(i*a+o*f),h+u-l-c);break;case"YZX":n[0]=te(2*(i*f-o*a),h-u+l-c),n[1]=te(2*(a*f-i*o),h+u-l-c),n[2]=Be(Ie(2*(i*a+o*f),-1,1));break;case"XZY":n[0]=te(2*(i*f+a*o),h-u+l-c),n[1]=te(2*(i*o+a*f),h+u-l-c),n[2]=Be(Ie(2*(o*f-i*a),-1,1));break;default:console.warn("Unkown order: "+v)}return e};w.eulerFromMat3=function(e,t,p){var n=t.array,i=n[0],a=n[3],o=n[6],f=n[1],u=n[4],l=n[7],c=n[2],h=n[5],v=n[8],d=e.array,p=(p||"XYZ").toUpperCase();switch(p){case"XYZ":d[1]=Be(Ie(o,-1,1)),_t(o)<.99999?(d[0]=te(-l,v),d[2]=te(-a,i)):(d[0]=te(h,u),d[2]=0);break;case"YXZ":d[0]=Be(-Ie(l,-1,1)),_t(l)<.99999?(d[1]=te(o,v),d[2]=te(f,u)):(d[1]=te(-c,i),d[2]=0);break;case"ZXY":d[0]=Be(Ie(h,-1,1)),_t(h)<.99999?(d[1]=te(-c,v),d[2]=te(-a,u)):(d[1]=0,d[2]=te(f,i));break;case"ZYX":d[1]=Be(-Ie(c,-1,1)),_t(c)<.99999?(d[0]=te(h,v),d[2]=te(f,i)):(d[0]=0,d[2]=te(-a,u));break;case"YZX":d[2]=Be(Ie(f,-1,1)),_t(f)<.99999?(d[0]=te(-l,u),d[1]=te(-c,i)):(d[0]=0,d[1]=te(o,v));break;case"XZY":d[2]=Be(-Ie(a,-1,1)),_t(a)<.99999?(d[0]=te(h,u),d[1]=te(o,i)):(d[0]=te(-l,v),d[1]=0);break;default:console.warn("Unkown order: "+p)}return e._dirty=true,e};Object.defineProperties(w,{POSITIVE_X:{get:s(function(){return new w(1,0,0)},"get")},NEGATIVE_X:{get:s(function(){return new w(-1,0,0)},"get")},POSITIVE_Y:{get:s(function(){return new w(0,1,0)},"get")},NEGATIVE_Y:{get:s(function(){return new w(0,-1,0)},"get")},POSITIVE_Z:{get:s(function(){return new w(0,0,1)},"get")},NEGATIVE_Z:{get:s(function(){return new w(0,0,-1)},"get")},UP:{get:s(function(){return new w(0,1,0)},"get")},ZERO:{get:s(function(){return new w},"get")}});var b={};b.create=function(){var e=new Ee(4);return e[0]=0,e[1]=0,e[2]=0,e[3]=0,e};b.clone=function(e){var t=new Ee(4);return t[0]=e[0],t[1]=e[1],t[2]=e[2],t[3]=e[3],t};b.fromValues=function(e,t,r,n){var i=new Ee(4);return i[0]=e,i[1]=t,i[2]=r,i[3]=n,i};b.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e};b.set=function(e,t,r,n,i){return e[0]=t,e[1]=r,e[2]=n,e[3]=i,e};b.add=function(e,t,r){return e[0]=t[0]+r[0],e[1]=t[1]+r[1],e[2]=t[2]+r[2],e[3]=t[3]+r[3],e};b.subtract=function(e,t,r){return e[0]=t[0]-r[0],e[1]=t[1]-r[1],e[2]=t[2]-r[2],e[3]=t[3]-r[3],e};b.sub=b.subtract;b.multiply=function(e,t,r){return e[0]=t[0]*r[0],e[1]=t[1]*r[1],e[2]=t[2]*r[2],e[3]=t[3]*r[3],e};b.mul=b.multiply;b.divide=function(e,t,r){return e[0]=t[0]/r[0],e[1]=t[1]/r[1],e[2]=t[2]/r[2],e[3]=t[3]/r[3],e};b.div=b.divide;b.min=function(e,t,r){return e[0]=Math.min(t[0],r[0]),e[1]=Math.min(t[1],r[1]),e[2]=Math.min(t[2],r[2]),e[3]=Math.min(t[3],r[3]),e};b.max=function(e,t,r){return e[0]=Math.max(t[0],r[0]),e[1]=Math.max(t[1],r[1]),e[2]=Math.max(t[2],r[2]),e[3]=Math.max(t[3],r[3]),e};b.scale=function(e,t,r){return e[0]=t[0]*r,e[1]=t[1]*r,e[2]=t[2]*r,e[3]=t[3]*r,e};b.scaleAndAdd=function(e,t,r,n){return e[0]=t[0]+r[0]*n,e[1]=t[1]+r[1]*n,e[2]=t[2]+r[2]*n,e[3]=t[3]+r[3]*n,e};b.distance=function(e,t){var r=t[0]-e[0],n=t[1]-e[1],i=t[2]-e[2],a=t[3]-e[3];return Math.sqrt(r*r+n*n+i*i+a*a)};b.dist=b.distance;b.squaredDistance=function(e,t){var r=t[0]-e[0],n=t[1]-e[1],i=t[2]-e[2],a=t[3]-e[3];return r*r+n*n+i*i+a*a};b.sqrDist=b.squaredDistance;b.length=function(e){var t=e[0],r=e[1],n=e[2],i=e[3];return Math.sqrt(t*t+r*r+n*n+i*i)};b.len=b.length;b.squaredLength=function(e){var t=e[0],r=e[1],n=e[2],i=e[3];return t*t+r*r+n*n+i*i};b.sqrLen=b.squaredLength;b.negate=function(e,t){return e[0]=-t[0],e[1]=-t[1],e[2]=-t[2],e[3]=-t[3],e};b.inverse=function(e,t){return e[0]=1/t[0],e[1]=1/t[1],e[2]=1/t[2],e[3]=1/t[3],e};b.normalize=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=r*r+n*n+i*i+a*a;return o>0&&(o=1/Math.sqrt(o),e[0]=t[0]*o,e[1]=t[1]*o,e[2]=t[2]*o,e[3]=t[3]*o),e};b.dot=function(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]+e[3]*t[3]};b.lerp=function(e,t,r,n){var i=t[0],a=t[1],o=t[2],f=t[3];return e[0]=i+n*(r[0]-i),e[1]=a+n*(r[1]-a),e[2]=o+n*(r[2]-o),e[3]=f+n*(r[3]-f),e};b.random=function(e,t){return t=t||1,e[0]=St(),e[1]=St(),e[2]=St(),e[3]=St(),b.normalize(e,e),b.scale(e,e,t),e};b.transformMat4=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3];return e[0]=r[0]*n+r[4]*i+r[8]*a+r[12]*o,e[1]=r[1]*n+r[5]*i+r[9]*a+r[13]*o,e[2]=r[2]*n+r[6]*i+r[10]*a+r[14]*o,e[3]=r[3]*n+r[7]*i+r[11]*a+r[15]*o,e};b.transformQuat=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=r[0],f=r[1],u=r[2],l=r[3],c=l*n+f*a-u*i,h=l*i+u*n-o*a,v=l*a+o*i-f*n,d=-o*n-f*i-u*a;return e[0]=c*l+d*-o+h*-u-v*-f,e[1]=h*l+d*-f+v*-o-c*-u,e[2]=v*l+d*-u+c*-f-h*-o,e};b.forEach=function(){var e=b.create();return function(t,r,n,i,a,o){var f,u;for(r||(r=4),n||(n=0),i?u=Math.min(i*r+n,t.length):u=t.length,f=n;f<u;f+=r)e[0]=t[f],e[1]=t[f+1],e[2]=t[f+2],e[3]=t[f+3],a(e,e,o),t[f]=e[0],t[f+1]=e[1],t[f+2]=e[2],t[f+3]=e[3];return t}}();var H={};H.create=function(){var e=new Ee(9);return e[0]=1,e[1]=0,e[2]=0,e[3]=0,e[4]=1,e[5]=0,e[6]=0,e[7]=0,e[8]=1,e};H.fromMat4=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[4],e[4]=t[5],e[5]=t[6],e[6]=t[8],e[7]=t[9],e[8]=t[10],e};H.clone=function(e){var t=new Ee(9);return t[0]=e[0],t[1]=e[1],t[2]=e[2],t[3]=e[3],t[4]=e[4],t[5]=e[5],t[6]=e[6],t[7]=e[7],t[8]=e[8],t};H.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e[4]=t[4],e[5]=t[5],e[6]=t[6],e[7]=t[7],e[8]=t[8],e};H.identity=function(e){return e[0]=1,e[1]=0,e[2]=0,e[3]=0,e[4]=1,e[5]=0,e[6]=0,e[7]=0,e[8]=1,e};H.transpose=function(e,t){if(e===t){var r=t[1],n=t[2],i=t[5];e[1]=t[3],e[2]=t[6],e[3]=r,e[5]=t[7],e[6]=n,e[7]=i}else e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8];return e};H.invert=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=t[4],f=t[5],u=t[6],l=t[7],c=t[8],h=c*o-f*l,v=-c*a+f*u,d=l*a-o*u,p=r*h+n*v+i*d;return p?(p=1/p,e[0]=h*p,e[1]=(-c*n+i*l)*p,e[2]=(f*n-i*o)*p,e[3]=v*p,e[4]=(c*r-i*u)*p,e[5]=(-f*r+i*a)*p,e[6]=d*p,e[7]=(-l*r+n*u)*p,e[8]=(o*r-n*a)*p,e):null};H.adjoint=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=t[4],f=t[5],u=t[6],l=t[7],c=t[8];return e[0]=o*c-f*l,e[1]=i*l-n*c,e[2]=n*f-i*o,e[3]=f*u-a*c,e[4]=r*c-i*u,e[5]=i*a-r*f,e[6]=a*l-o*u,e[7]=n*u-r*l,e[8]=r*o-n*a,e};H.determinant=function(e){var t=e[0],r=e[1],n=e[2],i=e[3],a=e[4],o=e[5],f=e[6],u=e[7],l=e[8];return t*(l*a-o*u)+r*(-l*i+o*f)+n*(u*i-a*f)};H.multiply=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=t[4],u=t[5],l=t[6],c=t[7],h=t[8],v=r[0],d=r[1],p=r[2],m=r[3],_=r[4],y=r[5],E=r[6],T=r[7],x=r[8];return e[0]=v*n+d*o+p*l,e[1]=v*i+d*f+p*c,e[2]=v*a+d*u+p*h,e[3]=m*n+_*o+y*l,e[4]=m*i+_*f+y*c,e[5]=m*a+_*u+y*h,e[6]=E*n+T*o+x*l,e[7]=E*i+T*f+x*c,e[8]=E*a+T*u+x*h,e};H.mul=H.multiply;H.translate=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=t[4],u=t[5],l=t[6],c=t[7],h=t[8],v=r[0],d=r[1];return e[0]=n,e[1]=i,e[2]=a,e[3]=o,e[4]=f,e[5]=u,e[6]=v*n+d*o+l,e[7]=v*i+d*f+c,e[8]=v*a+d*u+h,e};H.rotate=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=t[4],u=t[5],l=t[6],c=t[7],h=t[8],v=Math.sin(r),d=Math.cos(r);return e[0]=d*n+v*o,e[1]=d*i+v*f,e[2]=d*a+v*u,e[3]=d*o-v*n,e[4]=d*f-v*i,e[5]=d*u-v*a,e[6]=l,e[7]=c,e[8]=h,e};H.scale=function(e,t,r){var n=r[0],i=r[1];return e[0]=n*t[0],e[1]=n*t[1],e[2]=n*t[2],e[3]=i*t[3],e[4]=i*t[4],e[5]=i*t[5],e[6]=t[6],e[7]=t[7],e[8]=t[8],e};H.fromMat2d=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=0,e[3]=t[2],e[4]=t[3],e[5]=0,e[6]=t[4],e[7]=t[5],e[8]=1,e};H.fromQuat=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=r+r,f=n+n,u=i+i,l=r*o,c=n*o,h=n*f,v=i*o,d=i*f,p=i*u,m=a*o,_=a*f,y=a*u;return e[0]=1-h-p,e[3]=c-y,e[6]=v+_,e[1]=c+y,e[4]=1-l-p,e[7]=d-m,e[2]=v-_,e[5]=d+m,e[8]=1-l-h,e};H.normalFromMat4=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=t[4],f=t[5],u=t[6],l=t[7],c=t[8],h=t[9],v=t[10],d=t[11],p=t[12],m=t[13],_=t[14],y=t[15],E=r*f-n*o,T=r*u-i*o,x=r*l-a*o,S=n*u-i*f,M=n*l-a*f,F=i*l-a*u,N=c*m-h*p,U=c*_-v*p,G=c*y-d*p,B=h*_-v*m,k=h*y-d*m,W=v*y-d*_,z=E*W-T*k+x*B+S*G-M*U+F*N;return z?(z=1/z,e[0]=(f*W-u*k+l*B)*z,e[1]=(u*G-o*W-l*U)*z,e[2]=(o*k-f*G+l*N)*z,e[3]=(i*k-n*W-a*B)*z,e[4]=(r*W-i*G+a*U)*z,e[5]=(n*G-r*k-a*N)*z,e[6]=(m*F-_*M+y*S)*z,e[7]=(_*x-p*F-y*T)*z,e[8]=(p*M-m*x+y*E)*z,e):null};H.frob=function(e){return Math.sqrt(Math.pow(e[0],2)+Math.pow(e[1],2)+Math.pow(e[2],2)+Math.pow(e[3],2)+Math.pow(e[4],2)+Math.pow(e[5],2)+Math.pow(e[6],2)+Math.pow(e[7],2)+Math.pow(e[8],2))};var D={};D.create=function(){var e=new Ee(4);return e[0]=0,e[1]=0,e[2]=0,e[3]=1,e};D.rotationTo=function(){var e=g.create(),t=g.fromValues(1,0,0),r=g.fromValues(0,1,0);return function(n,i,a){var o=g.dot(i,a);return o<-.999999?(g.cross(e,t,i),g.length(e)<1e-6&&g.cross(e,r,i),g.normalize(e,e),D.setAxisAngle(n,e,Math.PI),n):o>.999999?(n[0]=0,n[1]=0,n[2]=0,n[3]=1,n):(g.cross(e,i,a),n[0]=e[0],n[1]=e[1],n[2]=e[2],n[3]=1+o,D.normalize(n,n))}}();D.setAxes=function(){var e=H.create();return function(t,r,n,i){return e[0]=n[0],e[3]=n[1],e[6]=n[2],e[1]=i[0],e[4]=i[1],e[7]=i[2],e[2]=-r[0],e[5]=-r[1],e[8]=-r[2],D.normalize(t,D.fromMat3(t,e))}}();D.clone=b.clone;D.fromValues=b.fromValues;D.copy=b.copy;D.set=b.set;D.identity=function(e){return e[0]=0,e[1]=0,e[2]=0,e[3]=1,e};D.setAxisAngle=function(e,t,r){r=r*.5;var n=Math.sin(r);return e[0]=n*t[0],e[1]=n*t[1],e[2]=n*t[2],e[3]=Math.cos(r),e};D.add=b.add;D.multiply=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=r[0],u=r[1],l=r[2],c=r[3];return e[0]=n*c+o*f+i*l-a*u,e[1]=i*c+o*u+a*f-n*l,e[2]=a*c+o*l+n*u-i*f,e[3]=o*c-n*f-i*u-a*l,e};D.mul=D.multiply;D.scale=b.scale;D.rotateX=function(e,t,r){r*=.5;var n=t[0],i=t[1],a=t[2],o=t[3],f=Math.sin(r),u=Math.cos(r);return e[0]=n*u+o*f,e[1]=i*u+a*f,e[2]=a*u-i*f,e[3]=o*u-n*f,e};D.rotateY=function(e,t,r){r*=.5;var n=t[0],i=t[1],a=t[2],o=t[3],f=Math.sin(r),u=Math.cos(r);return e[0]=n*u-a*f,e[1]=i*u+o*f,e[2]=a*u+n*f,e[3]=o*u-i*f,e};D.rotateZ=function(e,t,r){r*=.5;var n=t[0],i=t[1],a=t[2],o=t[3],f=Math.sin(r),u=Math.cos(r);return e[0]=n*u+i*f,e[1]=i*u-n*f,e[2]=a*u+o*f,e[3]=o*u-a*f,e};D.calculateW=function(e,t){var r=t[0],n=t[1],i=t[2];return e[0]=r,e[1]=n,e[2]=i,e[3]=Math.sqrt(Math.abs(1-r*r-n*n-i*i)),e};D.dot=b.dot;D.lerp=b.lerp;D.slerp=function(e,t,r,n){var i=t[0],a=t[1],o=t[2],f=t[3],u=r[0],l=r[1],c=r[2],h=r[3],v,d,p,m,_;return d=i*u+a*l+o*c+f*h,d<0&&(d=-d,u=-u,l=-l,c=-c,h=-h),1-d>1e-6?(v=Math.acos(d),p=Math.sin(v),m=Math.sin((1-n)*v)/p,_=Math.sin(n*v)/p):(m=1-n,_=n),e[0]=m*i+_*u,e[1]=m*a+_*l,e[2]=m*o+_*c,e[3]=m*f+_*h,e};D.invert=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=r*r+n*n+i*i+a*a,f=o?1/o:0;return e[0]=-r*f,e[1]=-n*f,e[2]=-i*f,e[3]=a*f,e};D.conjugate=function(e,t){return e[0]=-t[0],e[1]=-t[1],e[2]=-t[2],e[3]=t[3],e};D.length=b.length;D.len=D.length;D.squaredLength=b.squaredLength;D.sqrLen=D.squaredLength;D.normalize=b.normalize;D.fromMat3=function(e,t){var r=t[0]+t[4]+t[8],n;if(r>0)n=Math.sqrt(r+1),e[3]=.5*n,n=.5/n,e[0]=(t[5]-t[7])*n,e[1]=(t[6]-t[2])*n,e[2]=(t[1]-t[3])*n;else{var i=0;t[4]>t[0]&&(i=1),t[8]>t[i*3+i]&&(i=2);var a=(i+1)%3,o=(i+2)%3;n=Math.sqrt(t[i*3+i]-t[a*3+a]-t[o*3+o]+1),e[i]=.5*n,n=.5/n,e[3]=(t[a*3+o]-t[o*3+a])*n,e[a]=(t[a*3+i]+t[i*3+a])*n,e[o]=(t[o*3+i]+t[i*3+o])*n}return e};var ee=s(function(e,t,r,n){e=e||0,t=t||0,r=r||0,n=n===void 0?1:n,this.array=D.fromValues(e,t,r,n),this._dirty=true},"Quaternion");ee.prototype={constructor:ee,add:s(function(e){return D.add(this.array,this.array,e.array),this._dirty=true,this},"add"),calculateW:s(function(){return D.calculateW(this.array,this.array),this._dirty=true,this},"calculateW"),set:s(function(e,t,r,n){return this.array[0]=e,this.array[1]=t,this.array[2]=r,this.array[3]=n,this._dirty=true,this},"set"),setArray:s(function(e){return this.array[0]=e[0],this.array[1]=e[1],this.array[2]=e[2],this.array[3]=e[3],this._dirty=true,this},"setArray"),clone:s(function(){return new ee(this.x,this.y,this.z,this.w)},"clone"),conjugate:s(function(){return D.conjugate(this.array,this.array),this._dirty=true,this},"conjugate"),copy:s(function(e){return D.copy(this.array,e.array),this._dirty=true,this},"copy"),dot:s(function(e){return D.dot(this.array,e.array)},"dot"),fromMat3:s(function(e){return D.fromMat3(this.array,e.array),this._dirty=true,this},"fromMat3"),fromMat4:function(){var e=H.create();return function(t){return H.fromMat4(e,t.array),H.transpose(e,e),D.fromMat3(this.array,e),this._dirty=true,this}}(),identity:s(function(){return D.identity(this.array),this._dirty=true,this},"identity"),invert:s(function(){return D.invert(this.array,this.array),this._dirty=true,this},"invert"),len:s(function(){return D.len(this.array)},"len"),length:s(function(){return D.length(this.array)},"length"),lerp:s(function(e,t,r){return D.lerp(this.array,e.array,t.array,r),this._dirty=true,this},"lerp"),mul:s(function(e){return D.mul(this.array,this.array,e.array),this._dirty=true,this},"mul"),mulLeft:s(function(e){return D.multiply(this.array,e.array,this.array),this._dirty=true,this},"mulLeft"),multiply:s(function(e){return D.multiply(this.array,this.array,e.array),this._dirty=true,this},"multiply"),multiplyLeft:s(function(e){return D.multiply(this.array,e.array,this.array),this._dirty=true,this},"multiplyLeft"),normalize:s(function(){return D.normalize(this.array,this.array),this._dirty=true,this},"normalize"),rotateX:s(function(e){return D.rotateX(this.array,this.array,e),this._dirty=true,this},"rotateX"),rotateY:s(function(e){return D.rotateY(this.array,this.array,e),this._dirty=true,this},"rotateY"),rotateZ:s(function(e){return D.rotateZ(this.array,this.array,e),this._dirty=true,this},"rotateZ"),rotationTo:s(function(e,t){return D.rotationTo(this.array,e.array,t.array),this._dirty=true,this},"rotationTo"),setAxes:s(function(e,t,r){return D.setAxes(this.array,e.array,t.array,r.array),this._dirty=true,this},"setAxes"),setAxisAngle:s(function(e,t){return D.setAxisAngle(this.array,e.array,t),this._dirty=true,this},"setAxisAngle"),slerp:s(function(e,t,r){return D.slerp(this.array,e.array,t.array,r),this._dirty=true,this},"slerp"),sqrLen:s(function(){return D.sqrLen(this.array)},"sqrLen"),squaredLength:s(function(){return D.squaredLength(this.array)},"squaredLength"),fromEuler:s(function(e,t){return ee.fromEuler(this,e,t)},"fromEuler"),toString:s(function(){return"["+Array.prototype.join.call(this.array,",")+"]"},"toString"),toArray:s(function(){return Array.prototype.slice.call(this.array)},"toArray")};var Ot=Object.defineProperty;if(Ot){var rr=ee.prototype;Ot(rr,"x",{get:s(function(){return this.array[0]},"get"),set:s(function(e){this.array[0]=e,this._dirty=true},"set")}),Ot(rr,"y",{get:s(function(){return this.array[1]},"get"),set:s(function(e){this.array[1]=e,this._dirty=true},"set")}),Ot(rr,"z",{get:s(function(){return this.array[2]},"get"),set:s(function(e){this.array[2]=e,this._dirty=true},"set")}),Ot(rr,"w",{get:s(function(){return this.array[3]},"get"),set:s(function(e){this.array[3]=e,this._dirty=true},"set")})}ee.add=function(e,t,r){return D.add(e.array,t.array,r.array),e._dirty=true,e};ee.set=function(e,t,r,n,i){D.set(e.array,t,r,n,i),e._dirty=true};ee.copy=function(e,t){return D.copy(e.array,t.array),e._dirty=true,e};ee.calculateW=function(e,t){return D.calculateW(e.array,t.array),e._dirty=true,e};ee.conjugate=function(e,t){return D.conjugate(e.array,t.array),e._dirty=true,e};ee.identity=function(e){return D.identity(e.array),e._dirty=true,e};ee.invert=function(e,t){return D.invert(e.array,t.array),e._dirty=true,e};ee.dot=function(e,t){return D.dot(e.array,t.array)};ee.len=function(e){return D.length(e.array)};ee.lerp=function(e,t,r,n){return D.lerp(e.array,t.array,r.array,n),e._dirty=true,e};ee.slerp=function(e,t,r,n){return D.slerp(e.array,t.array,r.array,n),e._dirty=true,e};ee.mul=function(e,t,r){return D.multiply(e.array,t.array,r.array),e._dirty=true,e};ee.multiply=ee.mul;ee.rotateX=function(e,t,r){return D.rotateX(e.array,t.array,r),e._dirty=true,e};ee.rotateY=function(e,t,r){return D.rotateY(e.array,t.array,r),e._dirty=true,e};ee.rotateZ=function(e,t,r){return D.rotateZ(e.array,t.array,r),e._dirty=true,e};ee.setAxisAngle=function(e,t,r){return D.setAxisAngle(e.array,t.array,r),e._dirty=true,e};ee.normalize=function(e,t){return D.normalize(e.array,t.array),e._dirty=true,e};ee.sqrLen=function(e){return D.sqrLen(e.array)};ee.squaredLength=ee.sqrLen;ee.fromMat3=function(e,t){return D.fromMat3(e.array,t.array),e._dirty=true,e};ee.setAxes=function(e,t,r,n){return D.setAxes(e.array,t.array,r.array,n.array),e._dirty=true,e};ee.rotationTo=function(e,t,r){return D.rotationTo(e.array,t.array,r.array),e._dirty=true,e};ee.fromEuler=function(e,t,c){e._dirty=true,t=t.array;var n=e.array,i=Math.cos(t[0]/2),a=Math.cos(t[1]/2),o=Math.cos(t[2]/2),f=Math.sin(t[0]/2),u=Math.sin(t[1]/2),l=Math.sin(t[2]/2),c=(c||"XYZ").toUpperCase();switch(c){case"XYZ":n[0]=f*a*o+i*u*l,n[1]=i*u*o-f*a*l,n[2]=i*a*l+f*u*o,n[3]=i*a*o-f*u*l;break;case"YXZ":n[0]=f*a*o+i*u*l,n[1]=i*u*o-f*a*l,n[2]=i*a*l-f*u*o,n[3]=i*a*o+f*u*l;break;case"ZXY":n[0]=f*a*o-i*u*l,n[1]=i*u*o+f*a*l,n[2]=i*a*l+f*u*o,n[3]=i*a*o-f*u*l;break;case"ZYX":n[0]=f*a*o-i*u*l,n[1]=i*u*o+f*a*l,n[2]=i*a*l-f*u*o,n[3]=i*a*o+f*u*l;break;case"YZX":n[0]=f*a*o+i*u*l,n[1]=i*u*o+f*a*l,n[2]=i*a*l-f*u*o,n[3]=i*a*o-f*u*l;break;case"XZY":n[0]=f*a*o-i*u*l,n[1]=i*u*o-f*a*l,n[2]=i*a*l+f*u*o,n[3]=i*a*o+f*u*l;break}};var C={};C.create=function(){var e=new Ee(16);return e[0]=1,e[1]=0,e[2]=0,e[3]=0,e[4]=0,e[5]=1,e[6]=0,e[7]=0,e[8]=0,e[9]=0,e[10]=1,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,e};C.clone=function(e){var t=new Ee(16);return t[0]=e[0],t[1]=e[1],t[2]=e[2],t[3]=e[3],t[4]=e[4],t[5]=e[5],t[6]=e[6],t[7]=e[7],t[8]=e[8],t[9]=e[9],t[10]=e[10],t[11]=e[11],t[12]=e[12],t[13]=e[13],t[14]=e[14],t[15]=e[15],t};C.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e[4]=t[4],e[5]=t[5],e[6]=t[6],e[7]=t[7],e[8]=t[8],e[9]=t[9],e[10]=t[10],e[11]=t[11],e[12]=t[12],e[13]=t[13],e[14]=t[14],e[15]=t[15],e};C.identity=function(e){return e[0]=1,e[1]=0,e[2]=0,e[3]=0,e[4]=0,e[5]=1,e[6]=0,e[7]=0,e[8]=0,e[9]=0,e[10]=1,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,e};C.transpose=function(e,t){if(e===t){var r=t[1],n=t[2],i=t[3],a=t[6],o=t[7],f=t[11];e[1]=t[4],e[2]=t[8],e[3]=t[12],e[4]=r,e[6]=t[9],e[7]=t[13],e[8]=n,e[9]=a,e[11]=t[14],e[12]=i,e[13]=o,e[14]=f}else e[0]=t[0],e[1]=t[4],e[2]=t[8],e[3]=t[12],e[4]=t[1],e[5]=t[5],e[6]=t[9],e[7]=t[13],e[8]=t[2],e[9]=t[6],e[10]=t[10],e[11]=t[14],e[12]=t[3],e[13]=t[7],e[14]=t[11],e[15]=t[15];return e};C.invert=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=t[4],f=t[5],u=t[6],l=t[7],c=t[8],h=t[9],v=t[10],d=t[11],p=t[12],m=t[13],_=t[14],y=t[15],E=r*f-n*o,T=r*u-i*o,x=r*l-a*o,S=n*u-i*f,M=n*l-a*f,F=i*l-a*u,N=c*m-h*p,U=c*_-v*p,G=c*y-d*p,B=h*_-v*m,k=h*y-d*m,W=v*y-d*_,z=E*W-T*k+x*B+S*G-M*U+F*N;return z?(z=1/z,e[0]=(f*W-u*k+l*B)*z,e[1]=(i*k-n*W-a*B)*z,e[2]=(m*F-_*M+y*S)*z,e[3]=(v*M-h*F-d*S)*z,e[4]=(u*G-o*W-l*U)*z,e[5]=(r*W-i*G+a*U)*z,e[6]=(_*x-p*F-y*T)*z,e[7]=(c*F-v*x+d*T)*z,e[8]=(o*k-f*G+l*N)*z,e[9]=(n*G-r*k-a*N)*z,e[10]=(p*M-m*x+y*E)*z,e[11]=(h*x-c*M-d*E)*z,e[12]=(f*U-o*B-u*N)*z,e[13]=(r*B-n*U+i*N)*z,e[14]=(m*T-p*S-_*E)*z,e[15]=(c*S-h*T+v*E)*z,e):null};C.adjoint=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=t[4],f=t[5],u=t[6],l=t[7],c=t[8],h=t[9],v=t[10],d=t[11],p=t[12],m=t[13],_=t[14],y=t[15];return e[0]=f*(v*y-d*_)-h*(u*y-l*_)+m*(u*d-l*v),e[1]=-(n*(v*y-d*_)-h*(i*y-a*_)+m*(i*d-a*v)),e[2]=n*(u*y-l*_)-f*(i*y-a*_)+m*(i*l-a*u),e[3]=-(n*(u*d-l*v)-f*(i*d-a*v)+h*(i*l-a*u)),e[4]=-(o*(v*y-d*_)-c*(u*y-l*_)+p*(u*d-l*v)),e[5]=r*(v*y-d*_)-c*(i*y-a*_)+p*(i*d-a*v),e[6]=-(r*(u*y-l*_)-o*(i*y-a*_)+p*(i*l-a*u)),e[7]=r*(u*d-l*v)-o*(i*d-a*v)+c*(i*l-a*u),e[8]=o*(h*y-d*m)-c*(f*y-l*m)+p*(f*d-l*h),e[9]=-(r*(h*y-d*m)-c*(n*y-a*m)+p*(n*d-a*h)),e[10]=r*(f*y-l*m)-o*(n*y-a*m)+p*(n*l-a*f),e[11]=-(r*(f*d-l*h)-o*(n*d-a*h)+c*(n*l-a*f)),e[12]=-(o*(h*_-v*m)-c*(f*_-u*m)+p*(f*v-u*h)),e[13]=r*(h*_-v*m)-c*(n*_-i*m)+p*(n*v-i*h),e[14]=-(r*(f*_-u*m)-o*(n*_-i*m)+p*(n*u-i*f)),e[15]=r*(f*v-u*h)-o*(n*v-i*h)+c*(n*u-i*f),e};C.determinant=function(e){var t=e[0],r=e[1],n=e[2],i=e[3],a=e[4],o=e[5],f=e[6],u=e[7],l=e[8],c=e[9],h=e[10],v=e[11],d=e[12],p=e[13],m=e[14],_=e[15],y=t*o-r*a,E=t*f-n*a,T=t*u-i*a,x=r*f-n*o,S=r*u-i*o,M=n*u-i*f,F=l*p-c*d,N=l*m-h*d,U=l*_-v*d,G=c*m-h*p,B=c*_-v*p,k=h*_-v*m;return y*k-E*B+T*G+x*U-S*N+M*F};C.multiply=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=t[4],u=t[5],l=t[6],c=t[7],h=t[8],v=t[9],d=t[10],p=t[11],m=t[12],_=t[13],y=t[14],E=t[15],T=r[0],x=r[1],S=r[2],M=r[3];return e[0]=T*n+x*f+S*h+M*m,e[1]=T*i+x*u+S*v+M*_,e[2]=T*a+x*l+S*d+M*y,e[3]=T*o+x*c+S*p+M*E,T=r[4],x=r[5],S=r[6],M=r[7],e[4]=T*n+x*f+S*h+M*m,e[5]=T*i+x*u+S*v+M*_,e[6]=T*a+x*l+S*d+M*y,e[7]=T*o+x*c+S*p+M*E,T=r[8],x=r[9],S=r[10],M=r[11],e[8]=T*n+x*f+S*h+M*m,e[9]=T*i+x*u+S*v+M*_,e[10]=T*a+x*l+S*d+M*y,e[11]=T*o+x*c+S*p+M*E,T=r[12],x=r[13],S=r[14],M=r[15],e[12]=T*n+x*f+S*h+M*m,e[13]=T*i+x*u+S*v+M*_,e[14]=T*a+x*l+S*d+M*y,e[15]=T*o+x*c+S*p+M*E,e};C.multiplyAffine=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[4],f=t[5],u=t[6],l=t[8],c=t[9],h=t[10],v=t[12],d=t[13],p=t[14],m=r[0],_=r[1],y=r[2];return e[0]=m*n+_*o+y*l,e[1]=m*i+_*f+y*c,e[2]=m*a+_*u+y*h,m=r[4],_=r[5],y=r[6],e[4]=m*n+_*o+y*l,e[5]=m*i+_*f+y*c,e[6]=m*a+_*u+y*h,m=r[8],_=r[9],y=r[10],e[8]=m*n+_*o+y*l,e[9]=m*i+_*f+y*c,e[10]=m*a+_*u+y*h,m=r[12],_=r[13],y=r[14],e[12]=m*n+_*o+y*l+v,e[13]=m*i+_*f+y*c+d,e[14]=m*a+_*u+y*h+p,e};C.mul=C.multiply;C.mulAffine=C.multiplyAffine;C.translate=function(e,t,r){var n=r[0],i=r[1],a=r[2],o,f,u,l,c,h,v,d,p,m,_,y;return t===e?(e[12]=t[0]*n+t[4]*i+t[8]*a+t[12],e[13]=t[1]*n+t[5]*i+t[9]*a+t[13],e[14]=t[2]*n+t[6]*i+t[10]*a+t[14],e[15]=t[3]*n+t[7]*i+t[11]*a+t[15]):(o=t[0],f=t[1],u=t[2],l=t[3],c=t[4],h=t[5],v=t[6],d=t[7],p=t[8],m=t[9],_=t[10],y=t[11],e[0]=o,e[1]=f,e[2]=u,e[3]=l,e[4]=c,e[5]=h,e[6]=v,e[7]=d,e[8]=p,e[9]=m,e[10]=_,e[11]=y,e[12]=o*n+c*i+p*a+t[12],e[13]=f*n+h*i+m*a+t[13],e[14]=u*n+v*i+_*a+t[14],e[15]=l*n+d*i+y*a+t[15]),e};C.scale=function(e,t,r){var n=r[0],i=r[1],a=r[2];return e[0]=t[0]*n,e[1]=t[1]*n,e[2]=t[2]*n,e[3]=t[3]*n,e[4]=t[4]*i,e[5]=t[5]*i,e[6]=t[6]*i,e[7]=t[7]*i,e[8]=t[8]*a,e[9]=t[9]*a,e[10]=t[10]*a,e[11]=t[11]*a,e[12]=t[12],e[13]=t[13],e[14]=t[14],e[15]=t[15],e};C.rotate=function(e,t,r,n){var i=n[0],a=n[1],o=n[2],f=Math.sqrt(i*i+a*a+o*o),u,l,c,h,v,d,p,m,_,y,E,T,x,S,M,F,N,U,G,B,k,W,z,X;return Math.abs(f)<hr?null:(f=1/f,i*=f,a*=f,o*=f,u=Math.sin(r),l=Math.cos(r),c=1-l,h=t[0],v=t[1],d=t[2],p=t[3],m=t[4],_=t[5],y=t[6],E=t[7],T=t[8],x=t[9],S=t[10],M=t[11],F=i*i*c+l,N=a*i*c+o*u,U=o*i*c-a*u,G=i*a*c-o*u,B=a*a*c+l,k=o*a*c+i*u,W=i*o*c+a*u,z=a*o*c-i*u,X=o*o*c+l,e[0]=h*F+m*N+T*U,e[1]=v*F+_*N+x*U,e[2]=d*F+y*N+S*U,e[3]=p*F+E*N+M*U,e[4]=h*G+m*B+T*k,e[5]=v*G+_*B+x*k,e[6]=d*G+y*B+S*k,e[7]=p*G+E*B+M*k,e[8]=h*W+m*z+T*X,e[9]=v*W+_*z+x*X,e[10]=d*W+y*z+S*X,e[11]=p*W+E*z+M*X,t!==e&&(e[12]=t[12],e[13]=t[13],e[14]=t[14],e[15]=t[15]),e)};C.rotateX=function(e,t,r){var n=Math.sin(r),i=Math.cos(r),a=t[4],o=t[5],f=t[6],u=t[7],l=t[8],c=t[9],h=t[10],v=t[11];return t!==e&&(e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e[12]=t[12],e[13]=t[13],e[14]=t[14],e[15]=t[15]),e[4]=a*i+l*n,e[5]=o*i+c*n,e[6]=f*i+h*n,e[7]=u*i+v*n,e[8]=l*i-a*n,e[9]=c*i-o*n,e[10]=h*i-f*n,e[11]=v*i-u*n,e};C.rotateY=function(e,t,r){var n=Math.sin(r),i=Math.cos(r),a=t[0],o=t[1],f=t[2],u=t[3],l=t[8],c=t[9],h=t[10],v=t[11];return t!==e&&(e[4]=t[4],e[5]=t[5],e[6]=t[6],e[7]=t[7],e[12]=t[12],e[13]=t[13],e[14]=t[14],e[15]=t[15]),e[0]=a*i-l*n,e[1]=o*i-c*n,e[2]=f*i-h*n,e[3]=u*i-v*n,e[8]=a*n+l*i,e[9]=o*n+c*i,e[10]=f*n+h*i,e[11]=u*n+v*i,e};C.rotateZ=function(e,t,r){var n=Math.sin(r),i=Math.cos(r),a=t[0],o=t[1],f=t[2],u=t[3],l=t[4],c=t[5],h=t[6],v=t[7];return t!==e&&(e[8]=t[8],e[9]=t[9],e[10]=t[10],e[11]=t[11],e[12]=t[12],e[13]=t[13],e[14]=t[14],e[15]=t[15]),e[0]=a*i+l*n,e[1]=o*i+c*n,e[2]=f*i+h*n,e[3]=u*i+v*n,e[4]=l*i-a*n,e[5]=c*i-o*n,e[6]=h*i-f*n,e[7]=v*i-u*n,e};C.fromRotationTranslation=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=n+n,u=i+i,l=a+a,c=n*f,h=n*u,v=n*l,d=i*u,p=i*l,m=a*l,_=o*f,y=o*u,E=o*l;return e[0]=1-(d+m),e[1]=h+E,e[2]=v-y,e[3]=0,e[4]=h-E,e[5]=1-(c+m),e[6]=p+_,e[7]=0,e[8]=v+y,e[9]=p-_,e[10]=1-(c+d),e[11]=0,e[12]=r[0],e[13]=r[1],e[14]=r[2],e[15]=1,e};C.fromQuat=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=r+r,f=n+n,u=i+i,l=r*o,c=n*o,h=n*f,v=i*o,d=i*f,p=i*u,m=a*o,_=a*f,y=a*u;return e[0]=1-h-p,e[1]=c+y,e[2]=v-_,e[3]=0,e[4]=c-y,e[5]=1-l-p,e[6]=d+m,e[7]=0,e[8]=v+_,e[9]=d-m,e[10]=1-l-h,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,e};C.frustum=function(e,t,r,n,i,a,o){var f=1/(r-t),u=1/(i-n),l=1/(a-o);return e[0]=a*2*f,e[1]=0,e[2]=0,e[3]=0,e[4]=0,e[5]=a*2*u,e[6]=0,e[7]=0,e[8]=(r+t)*f,e[9]=(i+n)*u,e[10]=(o+a)*l,e[11]=-1,e[12]=0,e[13]=0,e[14]=o*a*2*l,e[15]=0,e};C.perspective=function(e,t,r,n,i){var a=1/Math.tan(t/2),o=1/(n-i);return e[0]=a/r,e[1]=0,e[2]=0,e[3]=0,e[4]=0,e[5]=a,e[6]=0,e[7]=0,e[8]=0,e[9]=0,e[10]=(i+n)*o,e[11]=-1,e[12]=0,e[13]=0,e[14]=2*i*n*o,e[15]=0,e};C.ortho=function(e,t,r,n,i,a,o){var f=1/(t-r),u=1/(n-i),l=1/(a-o);return e[0]=-2*f,e[1]=0,e[2]=0,e[3]=0,e[4]=0,e[5]=-2*u,e[6]=0,e[7]=0,e[8]=0,e[9]=0,e[10]=2*l,e[11]=0,e[12]=(t+r)*f,e[13]=(i+n)*u,e[14]=(o+a)*l,e[15]=1,e};C.lookAt=function(e,t,r,n){var i,a,o,f,u,l,c,h,v,d,p=t[0],m=t[1],_=t[2],y=n[0],E=n[1],T=n[2],x=r[0],S=r[1],M=r[2];return Math.abs(p-x)<hr&&Math.abs(m-S)<hr&&Math.abs(_-M)<hr?C.identity(e):(c=p-x,h=m-S,v=_-M,d=1/Math.sqrt(c*c+h*h+v*v),c*=d,h*=d,v*=d,i=E*v-T*h,a=T*c-y*v,o=y*h-E*c,d=Math.sqrt(i*i+a*a+o*o),d?(d=1/d,i*=d,a*=d,o*=d):(i=0,a=0,o=0),f=h*o-v*a,u=v*i-c*o,l=c*a-h*i,d=Math.sqrt(f*f+u*u+l*l),d?(d=1/d,f*=d,u*=d,l*=d):(f=0,u=0,l=0),e[0]=i,e[1]=f,e[2]=c,e[3]=0,e[4]=a,e[5]=u,e[6]=h,e[7]=0,e[8]=o,e[9]=l,e[10]=v,e[11]=0,e[12]=-(i*p+a*m+o*_),e[13]=-(f*p+u*m+l*_),e[14]=-(c*p+h*m+v*_),e[15]=1,e)};C.frob=function(e){return Math.sqrt(Math.pow(e[0],2)+Math.pow(e[1],2)+Math.pow(e[2],2)+Math.pow(e[3],2)+Math.pow(e[4],2)+Math.pow(e[5],2)+Math.pow(e[6],2)+Math.pow(e[7],2)+Math.pow(e[8],2)+Math.pow(e[9],2)+Math.pow(e[10],2)+Math.pow(e[11],2)+Math.pow(e[12],2)+Math.pow(e[13],2)+Math.pow(e[14],2)+Math.pow(e[15],2))};var O=s(function(){this._axisX=new w,this._axisY=new w,this._axisZ=new w,this.array=C.create(),this._dirty=true},"Matrix4");O.prototype={constructor:O,setArray:s(function(e){for(var t=0;t<this.array.length;t++)this.array[t]=e[t];return this._dirty=true,this},"setArray"),adjoint:s(function(){return C.adjoint(this.array,this.array),this._dirty=true,this},"adjoint"),clone:s(function(){return new O().copy(this)},"clone"),copy:s(function(e){return C.copy(this.array,e.array),this._dirty=true,this},"copy"),determinant:s(function(){return C.determinant(this.array)},"determinant"),fromQuat:s(function(e){return C.fromQuat(this.array,e.array),this._dirty=true,this},"fromQuat"),fromRotationTranslation:s(function(e,t){return C.fromRotationTranslation(this.array,e.array,t.array),this._dirty=true,this},"fromRotationTranslation"),fromMat2d:s(function(e){return O.fromMat2d(this,e),this},"fromMat2d"),frustum:s(function(e,t,r,n,i,a){return C.frustum(this.array,e,t,r,n,i,a),this._dirty=true,this},"frustum"),identity:s(function(){return C.identity(this.array),this._dirty=true,this},"identity"),invert:s(function(){return C.invert(this.array,this.array),this._dirty=true,this},"invert"),lookAt:s(function(e,t,r){return C.lookAt(this.array,e.array,t.array,r.array),this._dirty=true,this},"lookAt"),mul:s(function(e){return C.mul(this.array,this.array,e.array),this._dirty=true,this},"mul"),mulLeft:s(function(e){return C.mul(this.array,e.array,this.array),this._dirty=true,this},"mulLeft"),multiply:s(function(e){return C.multiply(this.array,this.array,e.array),this._dirty=true,this},"multiply"),multiplyLeft:s(function(e){return C.multiply(this.array,e.array,this.array),this._dirty=true,this},"multiplyLeft"),ortho:s(function(e,t,r,n,i,a){return C.ortho(this.array,e,t,r,n,i,a),this._dirty=true,this},"ortho"),perspective:s(function(e,t,r,n){return C.perspective(this.array,e,t,r,n),this._dirty=true,this},"perspective"),rotate:s(function(e,t){return C.rotate(this.array,this.array,e,t.array),this._dirty=true,this},"rotate"),rotateX:s(function(e){return C.rotateX(this.array,this.array,e),this._dirty=true,this},"rotateX"),rotateY:s(function(e){return C.rotateY(this.array,this.array,e),this._dirty=true,this},"rotateY"),rotateZ:s(function(e){return C.rotateZ(this.array,this.array,e),this._dirty=true,this},"rotateZ"),scale:s(function(e){return C.scale(this.array,this.array,e.array),this._dirty=true,this},"scale"),translate:s(function(e){return C.translate(this.array,this.array,e.array),this._dirty=true,this},"translate"),transpose:s(function(){return C.transpose(this.array,this.array),this._dirty=true,this},"transpose"),decomposeMatrix:function(){var e=g.create(),t=g.create(),r=g.create(),n=H.create();return function(i,a,o){var f=this.array;g.set(e,f[0],f[1],f[2]),g.set(t,f[4],f[5],f[6]),g.set(r,f[8],f[9],f[10]);var u=g.length(e),l=g.length(t),c=g.length(r),h=this.determinant();h<0&&(u=-u),i&&i.set(u,l,c),o.set(f[12],f[13],f[14]),H.fromMat4(n,f),n[0]/=u,n[1]/=u,n[2]/=u,n[3]/=l,n[4]/=l,n[5]/=l,n[6]/=c,n[7]/=c,n[8]/=c,D.fromMat3(a.array,n),D.normalize(a.array,a.array),a._dirty=true,o._dirty=true}}(),toString:s(function(){return"["+Array.prototype.join.call(this.array,",")+"]"},"toString"),toArray:s(function(){return Array.prototype.slice.call(this.array)},"toArray")};var nr=Object.defineProperty;if(nr){var Mr=O.prototype;nr(Mr,"z",{get:s(function(){var e=this.array;return this._axisZ.set(e[8],e[9],e[10]),this._axisZ},"get"),set:s(function(e){var t=this.array;e=e.array,t[8]=e[0],t[9]=e[1],t[10]=e[2],this._dirty=true},"set")}),nr(Mr,"y",{get:s(function(){var e=this.array;return this._axisY.set(e[4],e[5],e[6]),this._axisY},"get"),set:s(function(e){var t=this.array;e=e.array,t[4]=e[0],t[5]=e[1],t[6]=e[2],this._dirty=true},"set")}),nr(Mr,"x",{get:s(function(){var e=this.array;return this._axisX.set(e[0],e[1],e[2]),this._axisX},"get"),set:s(function(e){var t=this.array;e=e.array,t[0]=e[0],t[1]=e[1],t[2]=e[2],this._dirty=true},"set")})}O.adjoint=function(e,t){return C.adjoint(e.array,t.array),e._dirty=true,e};O.copy=function(e,t){return C.copy(e.array,t.array),e._dirty=true,e};O.determinant=function(e){return C.determinant(e.array)};O.identity=function(e){return C.identity(e.array),e._dirty=true,e};O.ortho=function(e,t,r,n,i,a,o){return C.ortho(e.array,t,r,n,i,a,o),e._dirty=true,e};O.perspective=function(e,t,r,n,i){return C.perspective(e.array,t,r,n,i),e._dirty=true,e};O.lookAt=function(e,t,r,n){return C.lookAt(e.array,t.array,r.array,n.array),e._dirty=true,e};O.invert=function(e,t){return C.invert(e.array,t.array),e._dirty=true,e};O.mul=function(e,t,r){return C.mul(e.array,t.array,r.array),e._dirty=true,e};O.multiply=O.mul;O.fromQuat=function(e,t){return C.fromQuat(e.array,t.array),e._dirty=true,e};O.fromRotationTranslation=function(e,t,r){return C.fromRotationTranslation(e.array,t.array,r.array),e._dirty=true,e};O.fromMat2d=function(n,r){n._dirty=true;var r=r.array,n=n.array;return n[0]=r[0],n[4]=r[2],n[12]=r[4],n[1]=r[1],n[5]=r[3],n[13]=r[5],n};O.rotate=function(e,t,r,n){return C.rotate(e.array,t.array,r,n.array),e._dirty=true,e};O.rotateX=function(e,t,r){return C.rotateX(e.array,t.array,r),e._dirty=true,e};O.rotateY=function(e,t,r){return C.rotateY(e.array,t.array,r),e._dirty=true,e};O.rotateZ=function(e,t,r){return C.rotateZ(e.array,t.array,r),e._dirty=true,e};O.scale=function(e,t,r){return C.scale(e.array,t.array,r.array),e._dirty=true,e};O.transpose=function(e,t){return C.transpose(e.array,t.array),e._dirty=true,e};O.translate=function(e,t,r){return C.translate(e.array,t.array,r.array),e._dirty=true,e};var et=g.set,ir=g.copy,Te=s(function(e,t){this.min=e||new w(1/0,1/0,1/0),this.max=t||new w(-1/0,-1/0,-1/0),this.vertices=null},"BoundingBox");Te.prototype={constructor:Te,updateFromVertices:s(function(e){if(e.length>0){var t=this.min,r=this.max,n=t.array,i=r.array;ir(n,e[0]),ir(i,e[0]);for(var a=1;a<e.length;a++){var o=e[a];o[0]<n[0]&&(n[0]=o[0]),o[1]<n[1]&&(n[1]=o[1]),o[2]<n[2]&&(n[2]=o[2]),o[0]>i[0]&&(i[0]=o[0]),o[1]>i[1]&&(i[1]=o[1]),o[2]>i[2]&&(i[2]=o[2])}t._dirty=true,r._dirty=true}},"updateFromVertices"),union:s(function(e){var t=this.min,r=this.max;return g.min(t.array,t.array,e.min.array),g.max(r.array,r.array,e.max.array),t._dirty=true,r._dirty=true,this},"union"),intersection:s(function(e){var t=this.min,r=this.max;return g.max(t.array,t.array,e.min.array),g.min(r.array,r.array,e.max.array),t._dirty=true,r._dirty=true,this},"intersection"),intersectBoundingBox:s(function(e){var t=this.min.array,r=this.max.array,n=e.min.array,i=e.max.array;return!(t[0]>i[0]||t[1]>i[1]||t[2]>i[2]||r[0]<n[0]||r[1]<n[1]||r[2]<n[2])},"intersectBoundingBox"),containBoundingBox:s(function(e){var t=this.min.array,r=this.max.array,n=e.min.array,i=e.max.array;return t[0]<=n[0]&&t[1]<=n[1]&&t[2]<=n[2]&&r[0]>=i[0]&&r[1]>=i[1]&&r[2]>=i[2]},"containBoundingBox"),containPoint:s(function(e){var t=this.min.array,r=this.max.array,n=e.array;return t[0]<=n[0]&&t[1]<=n[1]&&t[2]<=n[2]&&r[0]>=n[0]&&r[1]>=n[1]&&r[2]>=n[2]},"containPoint"),isFinite:s(function(){var e=this.min.array,t=this.max.array;return isFinite(e[0])&&isFinite(e[1])&&isFinite(e[2])&&isFinite(t[0])&&isFinite(t[1])&&isFinite(t[2])},"isFinite"),applyTransform:s(function(e){this.transformFrom(this,e)},"applyTransform"),transformFrom:function(){var e=g.create(),t=g.create(),r=g.create(),n=g.create(),i=g.create(),a=g.create();return function(o,f){var u=o.min.array,l=o.max.array,c=f.array;return e[0]=c[0]*u[0],e[1]=c[1]*u[0],e[2]=c[2]*u[0],t[0]=c[0]*l[0],t[1]=c[1]*l[0],t[2]=c[2]*l[0],r[0]=c[4]*u[1],r[1]=c[5]*u[1],r[2]=c[6]*u[1],n[0]=c[4]*l[1],n[1]=c[5]*l[1],n[2]=c[6]*l[1],i[0]=c[8]*u[2],i[1]=c[9]*u[2],i[2]=c[10]*u[2],a[0]=c[8]*l[2],a[1]=c[9]*l[2],a[2]=c[10]*l[2],u=this.min.array,l=this.max.array,u[0]=Math.min(e[0],t[0])+Math.min(r[0],n[0])+Math.min(i[0],a[0])+c[12],u[1]=Math.min(e[1],t[1])+Math.min(r[1],n[1])+Math.min(i[1],a[1])+c[13],u[2]=Math.min(e[2],t[2])+Math.min(r[2],n[2])+Math.min(i[2],a[2])+c[14],l[0]=Math.max(e[0],t[0])+Math.max(r[0],n[0])+Math.max(i[0],a[0])+c[12],l[1]=Math.max(e[1],t[1])+Math.max(r[1],n[1])+Math.max(i[1],a[1])+c[13],l[2]=Math.max(e[2],t[2])+Math.max(r[2],n[2])+Math.max(i[2],a[2])+c[14],this.min._dirty=true,this.max._dirty=true,this}}(),applyProjection:s(function(e){var t=this.min.array,r=this.max.array,n=e.array,i=t[0],a=t[1],o=t[2],f=r[0],u=r[1],l=t[2],c=r[0],h=r[1],v=r[2];if(n[15]===1)t[0]=n[0]*i+n[12],t[1]=n[5]*a+n[13],r[2]=n[10]*o+n[14],r[0]=n[0]*c+n[12],r[1]=n[5]*h+n[13],t[2]=n[10]*v+n[14];else{var d=-1/o;t[0]=n[0]*i*d,t[1]=n[5]*a*d,r[2]=(n[10]*o+n[14])*d,d=-1/l,r[0]=n[0]*f*d,r[1]=n[5]*u*d,d=-1/v,t[2]=(n[10]*v+n[14])*d}return this.min._dirty=true,this.max._dirty=true,this},"applyProjection"),updateVertices:s(function(){var e=this.vertices;if(!e){e=[];for(var t=0;t<8;t++)e[t]=g.fromValues(0,0,0);this.vertices=e}var r=this.min.array,n=this.max.array;return et(e[0],r[0],r[1],r[2]),et(e[1],r[0],n[1],r[2]),et(e[2],n[0],r[1],r[2]),et(e[3],n[0],n[1],r[2]),et(e[4],r[0],r[1],n[2]),et(e[5],r[0],n[1],n[2]),et(e[6],n[0],r[1],n[2]),et(e[7],n[0],n[1],n[2]),this},"updateVertices"),copy:s(function(e){var t=this.min,r=this.max;return ir(t.array,e.min.array),ir(r.array,e.max.array),t._dirty=true,r._dirty=true,this},"copy"),clone:s(function(){var e=new Te;return e.copy(this),e},"clone")};var zo=0,je=Ae.extend({name:"",position:null,rotation:null,scale:null,worldTransform:null,localTransform:null,autoUpdateLocalTransform:true,_parent:null,_scene:null,_needsUpdateWorldTransform:true,_inIterating:false,__depth:0},function(){this.name||(this.name=(this.type||"NODE")+"_"+zo++),this.position||(this.position=new w),this.rotation||(this.rotation=new ee),this.scale||(this.scale=new w(1,1,1)),this.worldTransform=new O,this.localTransform=new O,this._children=[]},{target:null,invisible:false,isSkinnedMesh:s(function(){return false},"isSkinnedMesh"),isRenderable:s(function(){return false},"isRenderable"),setName:s(function(e){var t=this._scene;if(t){var r=t._nodeRepository;delete r[this.name],r[e]=this}this.name=e},"setName"),add:s(function(e){var t=e._parent;if(t!==this){t&&t.remove(e),e._parent=this,this._children.push(e);var r=this._scene;r&&r!==e.scene&&e.traverse(this._addSelfToScene,this),e._needsUpdateWorldTransform=true}},"add"),remove:s(function(e){var t=this._children,r=t.indexOf(e);r<0||(t.splice(r,1),e._parent=null,this._scene&&e.traverse(this._removeSelfFromScene,this))},"remove"),removeAll:s(function(){for(var e=this._children,t=0;t<e.length;t++)e[t]._parent=null,this._scene&&e[t].traverse(this._removeSelfFromScene,this);this._children=[]},"removeAll"),getScene:s(function(){return this._scene},"getScene"),getParent:s(function(){return this._parent},"getParent"),_removeSelfFromScene:s(function(e){e._scene.removeFromScene(e),e._scene=null},"_removeSelfFromScene"),_addSelfToScene:s(function(e){this._scene.addToScene(e),e._scene=this._scene},"_addSelfToScene"),isAncestor:s(function(e){for(var t=e._parent;t;){if(t===this)return true;t=t._parent}return false},"isAncestor"),children:s(function(){return this._children.slice()},"children"),childAt:s(function(e){return this._children[e]},"childAt"),getChildByName:s(function(e){for(var t=this._children,r=0;r<t.length;r++)if(t[r].name===e)return t[r]},"getChildByName"),getDescendantByName:s(function(e){for(var t=this._children,r=0;r<t.length;r++){var n=t[r];if(n.name===e)return n;var i=n.getDescendantByName(e);if(i)return i}},"getDescendantByName"),queryNode:s(function(e){if(e){for(var t=e.split("/"),r=this,n=0;n<t.length;n++){var i=t[n];if(i){for(var a=false,o=r._children,f=0;f<o.length;f++){var u=o[f];if(u.name===i){r=u,a=true;break}}if(!a)return}}return r}},"queryNode"),getPath:s(function(e){if(!this._parent)return"/";for(var t=this._parent,r=this.name;t._parent&&(r=t.name+"/"+r,t._parent!=e);)t=t._parent;return!t._parent&&e?null:r},"getPath"),traverse:s(function(e,t){e.call(t,this);for(var r=this._children,n=0,i=r.length;n<i;n++)r[n].traverse(e,t)},"traverse"),eachChild:s(function(e,t){for(var r=this._children,n=0,i=r.length;n<i;n++){var a=r[n];e.call(t,a,n)}},"eachChild"),setLocalTransform:s(function(e){C.copy(this.localTransform.array,e.array),this.decomposeLocalTransform()},"setLocalTransform"),decomposeLocalTransform:s(function(e){var t=e?null:this.scale;this.localTransform.decomposeMatrix(t,this.rotation,this.position)},"decomposeLocalTransform"),setWorldTransform:s(function(e){C.copy(this.worldTransform.array,e.array),this.decomposeWorldTransform()},"setWorldTransform"),decomposeWorldTransform:function(){var e=C.create();return function(t){var r=this.localTransform,n=this.worldTransform;this._parent?(C.invert(e,this._parent.worldTransform.array),C.multiply(r.array,e,n.array)):C.copy(r.array,n.array);var i=t?null:this.scale;r.decomposeMatrix(i,this.rotation,this.position)}}(),transformNeedsUpdate:s(function(){return this.position._dirty||this.rotation._dirty||this.scale._dirty},"transformNeedsUpdate"),updateLocalTransform:s(function(){var e=this.position,t=this.rotation,r=this.scale;if(this.transformNeedsUpdate()){var n=this.localTransform.array;C.fromRotationTranslation(n,t.array,e.array),C.scale(n,n,r.array),t._dirty=false,r._dirty=false,e._dirty=false,this._needsUpdateWorldTransform=true}},"updateLocalTransform"),_updateWorldTransformTopDown:s(function(){var e=this.localTransform.array,t=this.worldTransform.array;this._parent?C.multiplyAffine(t,this._parent.worldTransform.array,e):C.copy(t,e)},"_updateWorldTransformTopDown"),updateWorldTransform:s(function(){for(var e=this;e&&e.getParent()&&e.getParent().transformNeedsUpdate();)e=e.getParent();e.update()},"updateWorldTransform"),update:s(function(e){this.autoUpdateLocalTransform?this.updateLocalTransform():e=true,(e||this._needsUpdateWorldTransform)&&(this._updateWorldTransformTopDown(),e=true,this._needsUpdateWorldTransform=false);for(var t=this._children,r=0,n=t.length;r<n;r++)t[r].update(e)},"update"),getBoundingBox:function(){function e(i){return!i.invisible&&i.geometry}s(e,"defaultFilter");var t=new Te,r=new O,n=new O;return function(i,a){return a=a||new Te,this._parent?O.invert(n,this._parent.worldTransform):O.identity(n),this.traverse(function(o){o.geometry&&o.geometry.boundingBox&&(t.copy(o.geometry.boundingBox),O.multiply(r,n,o.worldTransform),t.applyTransform(r),a.union(t))},this,e),a}}(),getWorldPosition:s(function(e){this.transformNeedsUpdate()&&this.updateWorldTransform();var t=this.worldTransform.array;if(e){var r=e.array;return r[0]=t[12],r[1]=t[13],r[2]=t[14],e}else return new w(t[12],t[13],t[14])},"getWorldPosition"),clone:s(function(){var e=new this.constructor,t=this._children;e.setName(this.name),e.position.copy(this.position),e.rotation.copy(this.rotation),e.scale.copy(this.scale);for(var r=0;r<t.length;r++)e.add(t[r].clone());return e},"clone"),rotateAround:function(){var e=new w,t=new O;return function(r,n,i){e.copy(this.position).subtract(r);var a=this.localTransform;a.identity(),a.translate(r),a.rotate(i,n),t.fromRotationTranslation(this.rotation,e),a.multiply(t),a.scale(this.scale),this.decomposeLocalTransform(),this._needsUpdateWorldTransform=true}}(),lookAt:function(){var e=new O;return function(t,r){e.lookAt(this.position,t,r||this.localTransform.y).invert(),this.setLocalTransform(e),this.target=t}}()});const A={DEPTH_BUFFER_BIT:256,STENCIL_BUFFER_BIT:1024,COLOR_BUFFER_BIT:16384,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,STREAM_DRAW:35040,STATIC_DRAW:35044,DYNAMIC_DRAW:35048,FRONT:1028,BACK:1029,FRONT_AND_BACK:1032,CW:2304,CCW:2305,BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,INT:5124,UNSIGNED_INT:5125,FLOAT:5126,DEPTH_COMPONENT:6402,ALPHA:6406,RGB:6407,RGBA:6408,LUMINANCE:6409,LUMINANCE_ALPHA:6410,NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987,TEXTURE_2D:3553,TEXTURE_CUBE_MAP:34067,REPEAT:10497,CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,FRAMEBUFFER:36160,RENDERBUFFER:36161,DEPTH_STENCIL:34041,COLOR_ATTACHMENT0:36064,DEPTH_ATTACHMENT:36096,STENCIL_ATTACHMENT:36128,DEPTH_STENCIL_ATTACHMENT:33306};var Le=je.extend({material:null,geometry:null,mode:A.TRIANGLES,_renderInfo:null},{__program:null,lightGroup:0,renderOrder:0,culling:true,cullFace:A.BACK,frontFace:A.CCW,frustumCulling:true,receiveShadow:true,castShadow:true,ignorePicking:false,ignorePreZ:false,ignoreGBuffer:false,isRenderable:s(function(){return this.geometry&&this.material&&this.material.shader&&!this.invisible&&this.geometry.vertexCount>0},"isRenderable"),beforeRender:s(function(e){},"beforeRender"),afterRender:s(function(e,t){},"afterRender"),getBoundingBox:s(function(e,t){return t=je.prototype.getBoundingBox.call(this,e,t),this.geometry&&this.geometry.boundingBox&&t.union(this.geometry.boundingBox),t},"getBoundingBox"),clone:function(){var e=["castShadow","receiveShadow","mode","culling","cullFace","frontFace","frustumCulling","renderOrder","lineWidth","ignorePicking","ignorePreZ","ignoreGBuffer"];return function(){var t=je.prototype.clone.call(this);t.geometry=this.geometry,t.material=this.material;for(var r=0;r<e.length;r++){var n=e[r];t[n]!==this[n]&&(t[n]=this[n])}return t}}()});Le.POINTS=A.POINTS;Le.LINES=A.LINES;Le.LINE_LOOP=A.LINE_LOOP;Le.LINE_STRIP=A.LINE_STRIP;Le.TRIANGLES=A.TRIANGLES;Le.TRIANGLE_STRIP=A.TRIANGLE_STRIP;Le.TRIANGLE_FAN=A.TRIANGLE_FAN;Le.BACK=A.BACK;Le.FRONT=A.FRONT;Le.FRONT_AND_BACK=A.FRONT_AND_BACK;Le.CW=A.CW;Le.CCW=A.CCW;var Ne=Le.extend({skeleton:null,joints:null},function(){this.joints||(this.joints=[])},{offsetMatrix:null,isInstancedMesh:s(function(){return false},"isInstancedMesh"),isSkinnedMesh:s(function(){return!!(this.skeleton&&this.joints&&this.joints.length>0)},"isSkinnedMesh"),clone:s(function(){var e=Le.prototype.clone.call(this);return e.skeleton=this.skeleton,this.joints&&(e.joints=this.joints.slice()),e},"clone")});Ne.POINTS=A.POINTS;Ne.LINES=A.LINES;Ne.LINE_LOOP=A.LINE_LOOP;Ne.LINE_STRIP=A.LINE_STRIP;Ne.TRIANGLES=A.TRIANGLES;Ne.TRIANGLE_STRIP=A.TRIANGLE_STRIP;Ne.TRIANGLE_FAN=A.TRIANGLE_FAN;Ne.BACK=A.BACK;Ne.FRONT=A.FRONT;Ne.FRONT_AND_BACK=A.FRONT_AND_BACK;Ne.CW=A.CW;Ne.CCW=A.CCW;var Mn=["OES_texture_float","OES_texture_half_float","OES_texture_float_linear","OES_texture_half_float_linear","OES_standard_derivatives","OES_vertex_array_object","OES_element_index_uint","WEBGL_compressed_texture_s3tc","WEBGL_depth_texture","EXT_texture_filter_anisotropic","EXT_shader_texture_lod","WEBGL_draw_buffers","EXT_frag_depth","EXT_sRGB","ANGLE_instanced_arrays"],Ln=["MAX_TEXTURE_SIZE","MAX_CUBE_MAP_TEXTURE_SIZE"];function Ho(e){for(var t={},r={},n=0;n<Mn.length;n++){var i=Mn[n];o(i)}for(var n=0;n<Ln.length;n++){var a=Ln[n];r[a]=e.getParameter(e[a])}this.getExtension=function(f){return f in t||o(f),t[f]},this.getParameter=function(f){return r[f]};function o(f){if(e.getExtension){var u=e.getExtension(f);u||(u=e.getExtension("MOZ_"+f)),u||(u=e.getExtension("WEBKIT_"+f)),t[f]=u}}s(o,"createExtension")}s(Ho,"GLInfo");function Go(e){var t=new XMLHttpRequest;t.open("get",e.url),t.responseType=e.responseType||"text",e.onprogress&&(t.onprogress=function(r){if(r.lengthComputable){var n=r.loaded/r.total;e.onprogress(n,r.loaded,r.total)}else e.onprogress(null)}),t.onload=function(r){t.status>=400?e.onerror&&e.onerror():e.onload&&e.onload(t.response)},e.onerror&&(t.onerror=e.onerror),t.send(null)}s(Go,"get");const Vo={get:Go};var Lr,J={};J.supportWebGL=function(){if(Lr==null)try{var e=document.createElement("canvas"),t=e.getContext("webgl")||e.getContext("experimental-webgl");if(!t)throw new Error}catch{Lr=false}return Lr};J.Int8Array=typeof Int8Array>"u"?Array:Int8Array;J.Uint8Array=typeof Uint8Array>"u"?Array:Uint8Array;J.Uint16Array=typeof Uint16Array>"u"?Array:Uint16Array;J.Uint32Array=typeof Uint32Array>"u"?Array:Uint32Array;J.Int16Array=typeof Int16Array>"u"?Array:Int16Array;J.Float32Array=typeof Float32Array>"u"?Array:Float32Array;J.Float64Array=typeof Float64Array>"u"?Array:Float64Array;var ct={};typeof window<"u"?ct=window:typeof global<"u"&&(ct=global);J.requestAnimationFrame=ct.requestAnimationFrame||ct.msRequestAnimationFrame||ct.mozRequestAnimationFrame||ct.webkitRequestAnimationFrame||function(e){setTimeout(e,16)};J.createCanvas=function(){return document.createElement("canvas")};J.createImage=function(){return new ct.Image};J.request={get:Vo.get};J.addEventListener=function(e,t,r,n){e.addEventListener(t,r,n)};J.removeEventListener=function(e,t,r){e.removeEventListener(t,r)};var ge=s(function(){this.head=null,this.tail=null,this._length=0},"LinkedList");ge.prototype.insert=function(e){var t=new ge.Entry(e);return this.insertEntry(t),t};ge.prototype.insertAt=function(e,t){if(!(e<0)){for(var r=this.head,n=0;r&&n!=e;)r=r.next,n++;if(r){var i=new ge.Entry(t),a=r.prev;a?(a.next=i,i.prev=a):this.head=i,i.next=r,r.prev=i}else this.insert(t)}};ge.prototype.insertBeforeEntry=function(e,t){var r=new ge.Entry(e),n=t.prev;n?(n.next=r,r.prev=n):this.head=r,r.next=t,t.prev=r,this._length++};ge.prototype.insertEntry=function(e){this.head?(this.tail.next=e,e.prev=this.tail,this.tail=e):this.head=this.tail=e,this._length++};ge.prototype.remove=function(e){var t=e.prev,r=e.next;t?t.next=r:this.head=r,r?r.prev=t:this.tail=t,e.next=e.prev=null,this._length--};ge.prototype.removeAt=function(e){if(!(e<0)){for(var t=this.head,r=0;t&&r!=e;)t=t.next,r++;if(t)return this.remove(t),t.value}};ge.prototype.getHead=function(){if(this.head)return this.head.value};ge.prototype.getTail=function(){if(this.tail)return this.tail.value};ge.prototype.getAt=function(e){if(!(e<0)){for(var t=this.head,r=0;t&&r!=e;)t=t.next,r++;return t.value}};ge.prototype.indexOf=function(e){for(var t=this.head,r=0;t;){if(t.value===e)return r;t=t.next,r++}};ge.prototype.length=function(){return this._length};ge.prototype.isEmpty=function(){return this._length===0};ge.prototype.forEach=function(e,t){for(var r=this.head,n=0,i=typeof t<"u";r;)i?e.call(t,r.value,n):e(r.value,n),r=r.next,n++};ge.prototype.clear=function(){this.tail=this.head=null,this._length=0};ge.Entry=function(e){this.value=e,this.next=null,this.prev=null};var pt=s(function(e){this._list=new ge,this._map={},this._maxSize=e||10},"LRU");pt.prototype.setMaxSize=function(e){this._maxSize=e};pt.prototype.put=function(e,t){if(!this._map.hasOwnProperty(e)){var r=this._list.length();if(r>=this._maxSize&&r>0){var n=this._list.head;this._list.remove(n),delete this._map[n.key]}var i=this._list.insert(t);i.key=e,this._map[e]=i}};pt.prototype.get=function(e){var t=this._map[e];if(this._map.hasOwnProperty(e))return t!==this._list.tail&&(this._list.remove(t),this._list.insertEntry(t)),t.value};pt.prototype.remove=function(e){var t=this._map[e];typeof t<"u"&&(delete this._map[e],this._list.remove(t))};pt.prototype.clear=function(){this._list.clear(),this._map={}};var se={},Pn={transparent:[0,0,0,0],aliceblue:[240,248,255,1],antiquewhite:[250,235,215,1],aqua:[0,255,255,1],aquamarine:[127,255,212,1],azure:[240,255,255,1],beige:[245,245,220,1],bisque:[255,228,196,1],black:[0,0,0,1],blanchedalmond:[255,235,205,1],blue:[0,0,255,1],blueviolet:[138,43,226,1],brown:[165,42,42,1],burlywood:[222,184,135,1],cadetblue:[95,158,160,1],chartreuse:[127,255,0,1],chocolate:[210,105,30,1],coral:[255,127,80,1],cornflowerblue:[100,149,237,1],cornsilk:[255,248,220,1],crimson:[220,20,60,1],cyan:[0,255,255,1],darkblue:[0,0,139,1],darkcyan:[0,139,139,1],darkgoldenrod:[184,134,11,1],darkgray:[169,169,169,1],darkgreen:[0,100,0,1],darkgrey:[169,169,169,1],darkkhaki:[189,183,107,1],darkmagenta:[139,0,139,1],darkolivegreen:[85,107,47,1],darkorange:[255,140,0,1],darkorchid:[153,50,204,1],darkred:[139,0,0,1],darksalmon:[233,150,122,1],darkseagreen:[143,188,143,1],darkslateblue:[72,61,139,1],darkslategray:[47,79,79,1],darkslategrey:[47,79,79,1],darkturquoise:[0,206,209,1],darkviolet:[148,0,211,1],deeppink:[255,20,147,1],deepskyblue:[0,191,255,1],dimgray:[105,105,105,1],dimgrey:[105,105,105,1],dodgerblue:[30,144,255,1],firebrick:[178,34,34,1],floralwhite:[255,250,240,1],forestgreen:[34,139,34,1],fuchsia:[255,0,255,1],gainsboro:[220,220,220,1],ghostwhite:[248,248,255,1],gold:[255,215,0,1],goldenrod:[218,165,32,1],gray:[128,128,128,1],green:[0,128,0,1],greenyellow:[173,255,47,1],grey:[128,128,128,1],honeydew:[240,255,240,1],hotpink:[255,105,180,1],indianred:[205,92,92,1],indigo:[75,0,130,1],ivory:[255,255,240,1],khaki:[240,230,140,1],lavender:[230,230,250,1],lavenderblush:[255,240,245,1],lawngreen:[124,252,0,1],lemonchiffon:[255,250,205,1],lightblue:[173,216,230,1],lightcoral:[240,128,128,1],lightcyan:[224,255,255,1],lightgoldenrodyellow:[250,250,210,1],lightgray:[211,211,211,1],lightgreen:[144,238,144,1],lightgrey:[211,211,211,1],lightpink:[255,182,193,1],lightsalmon:[255,160,122,1],lightseagreen:[32,178,170,1],lightskyblue:[135,206,250,1],lightslategray:[119,136,153,1],lightslategrey:[119,136,153,1],lightsteelblue:[176,196,222,1],lightyellow:[255,255,224,1],lime:[0,255,0,1],limegreen:[50,205,50,1],linen:[250,240,230,1],magenta:[255,0,255,1],maroon:[128,0,0,1],mediumaquamarine:[102,205,170,1],mediumblue:[0,0,205,1],mediumorchid:[186,85,211,1],mediumpurple:[147,112,219,1],mediumseagreen:[60,179,113,1],mediumslateblue:[123,104,238,1],mediumspringgreen:[0,250,154,1],mediumturquoise:[72,209,204,1],mediumvioletred:[199,21,133,1],midnightblue:[25,25,112,1],mintcream:[245,255,250,1],mistyrose:[255,228,225,1],moccasin:[255,228,181,1],navajowhite:[255,222,173,1],navy:[0,0,128,1],oldlace:[253,245,230,1],olive:[128,128,0,1],olivedrab:[107,142,35,1],orange:[255,165,0,1],orangered:[255,69,0,1],orchid:[218,112,214,1],palegoldenrod:[238,232,170,1],palegreen:[152,251,152,1],paleturquoise:[175,238,238,1],palevioletred:[219,112,147,1],papayawhip:[255,239,213,1],peachpuff:[255,218,185,1],peru:[205,133,63,1],pink:[255,192,203,1],plum:[221,160,221,1],powderblue:[176,224,230,1],purple:[128,0,128,1],red:[255,0,0,1],rosybrown:[188,143,143,1],royalblue:[65,105,225,1],saddlebrown:[139,69,19,1],salmon:[250,128,114,1],sandybrown:[244,164,96,1],seagreen:[46,139,87,1],seashell:[255,245,238,1],sienna:[160,82,45,1],silver:[192,192,192,1],skyblue:[135,206,235,1],slateblue:[106,90,205,1],slategray:[112,128,144,1],slategrey:[112,128,144,1],snow:[255,250,250,1],springgreen:[0,255,127,1],steelblue:[70,130,180,1],tan:[210,180,140,1],teal:[0,128,128,1],thistle:[216,191,216,1],tomato:[255,99,71,1],turquoise:[64,224,208,1],violet:[238,130,238,1],wheat:[245,222,179,1],white:[255,255,255,1],whitesmoke:[245,245,245,1],yellow:[255,255,0,1],yellowgreen:[154,205,50,1]};function Ge(e){return e=Math.round(e),e<0?0:e>255?255:e}s(Ge,"clampCssByte");function ko(e){return e=Math.round(e),e<0?0:e>360?360:e}s(ko,"clampCssAngle");function Xt(e){return e<0?0:e>1?1:e}s(Xt,"clampCssFloat");function Pr(e){return e.length&&e.charAt(e.length-1)==="%"?Ge(parseFloat(e)/100*255):Ge(parseInt(e,10))}s(Pr,"parseCssInt");function bt(e){return e.length&&e.charAt(e.length-1)==="%"?Xt(parseFloat(e)/100):Xt(parseFloat(e))}s(bt,"parseCssFloat");function Nr(e,t,r){return r<0?r+=1:r>1&&(r-=1),r*6<1?e+(t-e)*r*6:r*2<1?t:r*3<2?e+(t-e)*(2/3-r)*6:e}s(Nr,"cssHueToRgb");function rt(e,t,r){return e+(t-e)*r}s(rt,"lerpNumber");function He(e,t,r,n,i){return e[0]=t,e[1]=r,e[2]=n,e[3]=i,e}s(He,"setRgba");function Jr(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e}s(Jr,"copyRgba");var Ci=new pt(20),ar=null;function gt(e,t){ar&&Jr(ar,t),ar=Ci.put(e,ar||t.slice())}s(gt,"putToCache");se.parse=function(e,t){if(e){t=t||[];var r=Ci.get(e);if(r)return Jr(t,r);e=e+"";var n=e.replace(/ /g,"").toLowerCase();if(n in Pn)return Jr(t,Pn[n]),gt(e,t),t;if(n.charAt(0)==="#"){if(n.length===4){var i=parseInt(n.substr(1),16);if(!(i>=0&&i<=4095)){He(t,0,0,0,1);return}return He(t,(i&3840)>>4|(i&3840)>>8,i&240|(i&240)>>4,i&15|(i&15)<<4,1),gt(e,t),t}else if(n.length===7){var i=parseInt(n.substr(1),16);if(!(i>=0&&i<=16777215)){He(t,0,0,0,1);return}return He(t,(i&16711680)>>16,(i&65280)>>8,i&255,1),gt(e,t),t}return}var a=n.indexOf("("),o=n.indexOf(")");if(a!==-1&&o+1===n.length){var f=n.substr(0,a),u=n.substr(a+1,o-(a+1)).split(","),l=1;switch(f){case"rgba":if(u.length!==4){He(t,0,0,0,1);return}l=bt(u.pop());case"rgb":if(u.length!==3){He(t,0,0,0,1);return}return He(t,Pr(u[0]),Pr(u[1]),Pr(u[2]),l),gt(e,t),t;case"hsla":if(u.length!==4){He(t,0,0,0,1);return}return u[3]=bt(u[3]),$r(u,t),gt(e,t),t;case"hsl":if(u.length!==3){He(t,0,0,0,1);return}return $r(u,t),gt(e,t),t;default:return}}He(t,0,0,0,1)}};se.parseToFloat=function(e,t){if(t=se.parse(e,t),!!t)return t[0]/=255,t[1]/=255,t[2]/=255,t};function $r(e,t){var r=(parseFloat(e[0])%360+360)%360/360,n=bt(e[1]),i=bt(e[2]),a=i<=.5?i*(n+1):i+n-i*n,o=i*2-a;return t=t||[],He(t,Ge(Nr(o,a,r+1/3)*255),Ge(Nr(o,a,r)*255),Ge(Nr(o,a,r-1/3)*255),1),e.length===4&&(t[3]=e[3]),t}s($r,"hsla2rgba");function Wo(e){if(e){var t=e[0]/255,r=e[1]/255,n=e[2]/255,i=Math.min(t,r,n),a=Math.max(t,r,n),o=a-i,f=(a+i)/2,u,l;if(o===0)u=0,l=0;else{f<.5?l=o/(a+i):l=o/(2-a-i);var c=((a-t)/6+o/2)/o,h=((a-r)/6+o/2)/o,v=((a-n)/6+o/2)/o;t===a?u=v-h:r===a?u=1/3+c-v:n===a&&(u=2/3+h-c),u<0&&(u+=1),u>1&&(u-=1)}var d=[u*360,l,f];return e[3]!=null&&d.push(e[3]),d}}s(Wo,"rgba2hsla");se.lift=function(e,t){var r=se.parse(e);if(r){for(var n=0;n<3;n++)t<0?r[n]=r[n]*(1-t)|0:r[n]=(255-r[n])*t+r[n]|0;return se.stringify(r,r.length===4?"rgba":"rgb")}};se.toHex=function(e){var t=se.parse(e);if(t)return((1<<24)+(t[0]<<16)+(t[1]<<8)+ +t[2]).toString(16).slice(1)};se.fastLerp=function(e,t,r){if(!(!(t&&t.length)||!(e>=0&&e<=1))){r=r||[];var n=e*(t.length-1),i=Math.floor(n),a=Math.ceil(n),o=t[i],f=t[a],u=n-i;return r[0]=Ge(rt(o[0],f[0],u)),r[1]=Ge(rt(o[1],f[1],u)),r[2]=Ge(rt(o[2],f[2],u)),r[3]=Xt(rt(o[3],f[3],u)),r}};se.fastMapToColor=se.fastLerp;se.lerp=function(e,t,r){if(!(!(t&&t.length)||!(e>=0&&e<=1))){var n=e*(t.length-1),i=Math.floor(n),a=Math.ceil(n),o=se.parse(t[i]),f=se.parse(t[a]),u=n-i,l=se.stringify([Ge(rt(o[0],f[0],u)),Ge(rt(o[1],f[1],u)),Ge(rt(o[2],f[2],u)),Xt(rt(o[3],f[3],u))],"rgba");return r?{color:l,leftIndex:i,rightIndex:a,value:n}:l}};se.mapToColor=se.lerp;se.modifyHSL=function(e,t,r,n){if(e=se.parse(e),e)return e=Wo(e),t!=null&&(e[0]=ko(t)),r!=null&&(e[1]=bt(r)),n!=null&&(e[2]=bt(n)),se.stringify($r(e),"rgba")};se.modifyAlpha=function(e,t){if(e=se.parse(e),e&&t!=null)return e[3]=Xt(t),se.stringify(e,"rgba")};se.stringify=function(e,t){if(!(!e||!e.length)){var r=e[0]+","+e[1]+","+e[2];return(t==="rgba"||t==="hsva"||t==="hsla")&&(r+=","+e[3]),t+"("+r+")"}};var Xo=se.parseToFloat,Rr={};function Nn(e){var t=Object.keys(e);t.sort();for(var r=[],n=0;n<t.length;n++){var i=t[n],a=e[i];a===null?r.push(i):r.push(i+" "+a.toString())}return r.join(`
`)}s(Nn,"getDefineCode$1");function jo(e,t,r){r.sort();for(var n=[],i=0;i<r.length;i++){var a=r[i];n.push(a)}var o=Nn(e)+`
`+Nn(t)+`
`+n.join(`
`);if(Rr[o])return Rr[o];var f=ce.genGUID();return Rr[o]=f,f}s(jo,"getProgramKey$1");var Qe=Ae.extend(function(){return{name:"",depthTest:true,depthMask:true,transparent:false,blend:null,autoUpdateTextureStatus:true,uniforms:{},vertexDefines:{},fragmentDefines:{},_textureStatus:{},_enabledUniforms:null}},function(){this.name||(this.name="MATERIAL_"+this.__uid__),this.shader&&this.attachShader(this.shader,true)},{precision:"highp",setUniform:s(function(e,t){t===void 0&&console.warn('Uniform value "'+e+'" is undefined');var r=this.uniforms[e];r&&(typeof t=="string"&&(t=Xo(t)||t),r.value=t,this.autoUpdateTextureStatus&&r.type==="t"&&(t?this.enableTexture(e):this.disableTexture(e)))},"setUniform"),setUniforms:s(function(e){for(var t in e){var r=e[t];this.setUniform(t,r)}},"setUniforms"),isUniformEnabled:s(function(e){return this._enabledUniforms.indexOf(e)>=0},"isUniformEnabled"),getEnabledUniforms:s(function(){return this._enabledUniforms},"getEnabledUniforms"),getTextureUniforms:s(function(){return this._textureUniforms},"getTextureUniforms"),set:s(function(e,t){if(typeof e=="object")for(var r in e){var n=e[r];this.setUniform(r,n)}else this.setUniform(e,t)},"set"),get:s(function(e){var t=this.uniforms[e];if(t)return t.value},"get"),attachShader:s(function(e,t){var r=this.uniforms;this.uniforms=e.createUniforms(),this.shader=e;var n=this.uniforms;this._enabledUniforms=Object.keys(n),this._enabledUniforms.sort(),this._textureUniforms=this._enabledUniforms.filter(function(l){var c=this.uniforms[l].type;return c==="t"||c==="tv"},this);var i=this.vertexDefines,a=this.fragmentDefines;if(this.vertexDefines=ce.clone(e.vertexDefines),this.fragmentDefines=ce.clone(e.fragmentDefines),t){for(var o in r)n[o]&&(n[o].value=r[o].value);ce.defaults(this.vertexDefines,i),ce.defaults(this.fragmentDefines,a)}var f={};for(var u in e.textures)f[u]={shaderType:e.textures[u].shaderType,type:e.textures[u].type,enabled:t&&this._textureStatus[u]?this._textureStatus[u].enabled:false};this._textureStatus=f,this._programKey=""},"attachShader"),clone:s(function(){var e=new this.constructor({name:this.name,shader:this.shader});for(var t in this.uniforms)e.uniforms[t].value=this.uniforms[t].value;return e.depthTest=this.depthTest,e.depthMask=this.depthMask,e.transparent=this.transparent,e.blend=this.blend,e.vertexDefines=ce.clone(this.vertexDefines),e.fragmentDefines=ce.clone(this.fragmentDefines),e.enableTexture(this.getEnabledTextures()),e.precision=this.precision,e},"clone"),define:s(function(e,t,r){var n=this.vertexDefines,i=this.fragmentDefines;e!=="vertex"&&e!=="fragment"&&e!=="both"&&arguments.length<3&&(r=t,t=e,e="both"),r=r??null,(e==="vertex"||e==="both")&&n[t]!==r&&(n[t]=r,this._programKey=""),(e==="fragment"||e==="both")&&i[t]!==r&&(i[t]=r,e!=="both"&&(this._programKey=""))},"define"),undefine:s(function(e,t){e!=="vertex"&&e!=="fragment"&&e!=="both"&&arguments.length<2&&(t=e,e="both"),(e==="vertex"||e==="both")&&this.isDefined("vertex",t)&&(delete this.vertexDefines[t],this._programKey=""),(e==="fragment"||e==="both")&&this.isDefined("fragment",t)&&(delete this.fragmentDefines[t],e!=="both"&&(this._programKey=""))},"undefine"),isDefined:s(function(e,t){switch(e){case"vertex":return this.vertexDefines[t]!==void 0;case"fragment":return this.fragmentDefines[t]!==void 0}},"isDefined"),getDefine:s(function(e,t){switch(e){case"vertex":return this.vertexDefines[t];case"fragment":return this.fragmentDefines[t]}},"getDefine"),enableTexture:s(function(e){if(Array.isArray(e)){for(var t=0;t<e.length;t++)this.enableTexture(e[t]);return}var r=this._textureStatus[e];if(r){var n=r.enabled;n||(r.enabled=true,this._programKey="")}},"enableTexture"),enableTexturesAll:s(function(){var e=this._textureStatus;for(var t in e)e[t].enabled=true;this._programKey=""},"enableTexturesAll"),disableTexture:s(function(e){if(Array.isArray(e)){for(var t=0;t<e.length;t++)this.disableTexture(e[t]);return}var r=this._textureStatus[e];if(r){var n=!r.enabled;n||(r.enabled=false,this._programKey="")}},"disableTexture"),disableTexturesAll:s(function(){var e=this._textureStatus;for(var t in e)e[t].enabled=false;this._programKey=""},"disableTexturesAll"),isTextureEnabled:s(function(e){var t=this._textureStatus;return!!t[e]&&t[e].enabled},"isTextureEnabled"),getEnabledTextures:s(function(){var e=[],t=this._textureStatus;for(var r in t)t[r].enabled&&e.push(r);return e},"getEnabledTextures"),dirtyDefines:s(function(){this._programKey=""},"dirtyDefines"),getProgramKey:s(function(){return this._programKey||(this._programKey=jo(this.vertexDefines,this.fragmentDefines,this.getEnabledTextures())),this._programKey},"getProgramKey")}),L={};L.create=function(){var e=new Ee(2);return e[0]=0,e[1]=0,e};L.clone=function(e){var t=new Ee(2);return t[0]=e[0],t[1]=e[1],t};L.fromValues=function(e,t){var r=new Ee(2);return r[0]=e,r[1]=t,r};L.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e};L.set=function(e,t,r){return e[0]=t,e[1]=r,e};L.add=function(e,t,r){return e[0]=t[0]+r[0],e[1]=t[1]+r[1],e};L.subtract=function(e,t,r){return e[0]=t[0]-r[0],e[1]=t[1]-r[1],e};L.sub=L.subtract;L.multiply=function(e,t,r){return e[0]=t[0]*r[0],e[1]=t[1]*r[1],e};L.mul=L.multiply;L.divide=function(e,t,r){return e[0]=t[0]/r[0],e[1]=t[1]/r[1],e};L.div=L.divide;L.min=function(e,t,r){return e[0]=Math.min(t[0],r[0]),e[1]=Math.min(t[1],r[1]),e};L.max=function(e,t,r){return e[0]=Math.max(t[0],r[0]),e[1]=Math.max(t[1],r[1]),e};L.scale=function(e,t,r){return e[0]=t[0]*r,e[1]=t[1]*r,e};L.scaleAndAdd=function(e,t,r,n){return e[0]=t[0]+r[0]*n,e[1]=t[1]+r[1]*n,e};L.distance=function(e,t){var r=t[0]-e[0],n=t[1]-e[1];return Math.sqrt(r*r+n*n)};L.dist=L.distance;L.squaredDistance=function(e,t){var r=t[0]-e[0],n=t[1]-e[1];return r*r+n*n};L.sqrDist=L.squaredDistance;L.length=function(e){var t=e[0],r=e[1];return Math.sqrt(t*t+r*r)};L.len=L.length;L.squaredLength=function(e){var t=e[0],r=e[1];return t*t+r*r};L.sqrLen=L.squaredLength;L.negate=function(e,t){return e[0]=-t[0],e[1]=-t[1],e};L.inverse=function(e,t){return e[0]=1/t[0],e[1]=1/t[1],e};L.normalize=function(e,t){var r=t[0],n=t[1],i=r*r+n*n;return i>0&&(i=1/Math.sqrt(i),e[0]=t[0]*i,e[1]=t[1]*i),e};L.dot=function(e,t){return e[0]*t[0]+e[1]*t[1]};L.cross=function(e,t,r){var n=t[0]*r[1]-t[1]*r[0];return e[0]=e[1]=0,e[2]=n,e};L.lerp=function(e,t,r,n){var i=t[0],a=t[1];return e[0]=i+n*(r[0]-i),e[1]=a+n*(r[1]-a),e};L.random=function(e,t){t=t||1;var r=GLMAT_RANDOM()*2*Math.PI;return e[0]=Math.cos(r)*t,e[1]=Math.sin(r)*t,e};L.transformMat2=function(e,t,r){var n=t[0],i=t[1];return e[0]=r[0]*n+r[2]*i,e[1]=r[1]*n+r[3]*i,e};L.transformMat2d=function(e,t,r){var n=t[0],i=t[1];return e[0]=r[0]*n+r[2]*i+r[4],e[1]=r[1]*n+r[3]*i+r[5],e};L.transformMat3=function(e,t,r){var n=t[0],i=t[1];return e[0]=r[0]*n+r[3]*i+r[6],e[1]=r[1]*n+r[4]*i+r[7],e};L.transformMat4=function(e,t,r){var n=t[0],i=t[1];return e[0]=r[0]*n+r[4]*i+r[12],e[1]=r[1]*n+r[5]*i+r[13],e};L.forEach=function(){var e=L.create();return function(t,r,n,i,a,o){var f,u;for(r||(r=2),n||(n=0),i?u=Math.min(i*r+n,t.length):u=t.length,f=n;f<u;f+=r)e[0]=t[f],e[1]=t[f+1],a(e,e,o),t[f]=e[0],t[f+1]=e[1];return t}}();var V=s(function(e,t){e=e||0,t=t||0,this.array=L.fromValues(e,t),this._dirty=true},"Vector2");V.prototype={constructor:V,add:s(function(e){return L.add(this.array,this.array,e.array),this._dirty=true,this},"add"),set:s(function(e,t){return this.array[0]=e,this.array[1]=t,this._dirty=true,this},"set"),setArray:s(function(e){return this.array[0]=e[0],this.array[1]=e[1],this._dirty=true,this},"setArray"),clone:s(function(){return new V(this.x,this.y)},"clone"),copy:s(function(e){return L.copy(this.array,e.array),this._dirty=true,this},"copy"),cross:s(function(e,t){return L.cross(e.array,this.array,t.array),e._dirty=true,this},"cross"),dist:s(function(e){return L.dist(this.array,e.array)},"dist"),distance:s(function(e){return L.distance(this.array,e.array)},"distance"),div:s(function(e){return L.div(this.array,this.array,e.array),this._dirty=true,this},"div"),divide:s(function(e){return L.divide(this.array,this.array,e.array),this._dirty=true,this},"divide"),dot:s(function(e){return L.dot(this.array,e.array)},"dot"),len:s(function(){return L.len(this.array)},"len"),length:s(function(){return L.length(this.array)},"length"),lerp:s(function(e,t,r){return L.lerp(this.array,e.array,t.array,r),this._dirty=true,this},"lerp"),min:s(function(e){return L.min(this.array,this.array,e.array),this._dirty=true,this},"min"),max:s(function(e){return L.max(this.array,this.array,e.array),this._dirty=true,this},"max"),mul:s(function(e){return L.mul(this.array,this.array,e.array),this._dirty=true,this},"mul"),multiply:s(function(e){return L.multiply(this.array,this.array,e.array),this._dirty=true,this},"multiply"),negate:s(function(){return L.negate(this.array,this.array),this._dirty=true,this},"negate"),normalize:s(function(){return L.normalize(this.array,this.array),this._dirty=true,this},"normalize"),random:s(function(e){return L.random(this.array,e),this._dirty=true,this},"random"),scale:s(function(e){return L.scale(this.array,this.array,e),this._dirty=true,this},"scale"),scaleAndAdd:s(function(e,t){return L.scaleAndAdd(this.array,this.array,e.array,t),this._dirty=true,this},"scaleAndAdd"),sqrDist:s(function(e){return L.sqrDist(this.array,e.array)},"sqrDist"),squaredDistance:s(function(e){return L.squaredDistance(this.array,e.array)},"squaredDistance"),sqrLen:s(function(){return L.sqrLen(this.array)},"sqrLen"),squaredLength:s(function(){return L.squaredLength(this.array)},"squaredLength"),sub:s(function(e){return L.sub(this.array,this.array,e.array),this._dirty=true,this},"sub"),subtract:s(function(e){return L.subtract(this.array,this.array,e.array),this._dirty=true,this},"subtract"),transformMat2:s(function(e){return L.transformMat2(this.array,this.array,e.array),this._dirty=true,this},"transformMat2"),transformMat2d:s(function(e){return L.transformMat2d(this.array,this.array,e.array),this._dirty=true,this},"transformMat2d"),transformMat3:s(function(e){return L.transformMat3(this.array,this.array,e.array),this._dirty=true,this},"transformMat3"),transformMat4:s(function(e){return L.transformMat4(this.array,this.array,e.array),this._dirty=true,this},"transformMat4"),toString:s(function(){return"["+Array.prototype.join.call(this.array,",")+"]"},"toString"),toArray:s(function(){return Array.prototype.slice.call(this.array)},"toArray")};if(Object.defineProperty){var Rn=V.prototype;Object.defineProperty(Rn,"x",{get:s(function(){return this.array[0]},"get"),set:s(function(e){this.array[0]=e,this._dirty=true},"set")}),Object.defineProperty(Rn,"y",{get:s(function(){return this.array[1]},"get"),set:s(function(e){this.array[1]=e,this._dirty=true},"set")})}V.add=function(e,t,r){return L.add(e.array,t.array,r.array),e._dirty=true,e};V.set=function(e,t,r){return L.set(e.array,t,r),e._dirty=true,e};V.copy=function(e,t){return L.copy(e.array,t.array),e._dirty=true,e};V.cross=function(e,t,r){return L.cross(e.array,t.array,r.array),e._dirty=true,e};V.dist=function(e,t){return L.distance(e.array,t.array)};V.distance=V.dist;V.div=function(e,t,r){return L.divide(e.array,t.array,r.array),e._dirty=true,e};V.divide=V.div;V.dot=function(e,t){return L.dot(e.array,t.array)};V.len=function(e){return L.length(e.array)};V.lerp=function(e,t,r,n){return L.lerp(e.array,t.array,r.array,n),e._dirty=true,e};V.min=function(e,t,r){return L.min(e.array,t.array,r.array),e._dirty=true,e};V.max=function(e,t,r){return L.max(e.array,t.array,r.array),e._dirty=true,e};V.mul=function(e,t,r){return L.multiply(e.array,t.array,r.array),e._dirty=true,e};V.multiply=V.mul;V.negate=function(e,t){return L.negate(e.array,t.array),e._dirty=true,e};V.normalize=function(e,t){return L.normalize(e.array,t.array),e._dirty=true,e};V.random=function(e,t){return L.random(e.array,t),e._dirty=true,e};V.scale=function(e,t,r){return L.scale(e.array,t.array,r),e._dirty=true,e};V.scaleAndAdd=function(e,t,r,n){return L.scaleAndAdd(e.array,t.array,r.array,n),e._dirty=true,e};V.sqrDist=function(e,t){return L.sqrDist(e.array,t.array)};V.squaredDistance=V.sqrDist;V.sqrLen=function(e){return L.sqrLen(e.array)};V.squaredLength=V.sqrLen;V.sub=function(e,t,r){return L.subtract(e.array,t.array,r.array),e._dirty=true,e};V.subtract=V.sub;V.transformMat2=function(e,t,r){return L.transformMat2(e.array,t.array,r.array),e._dirty=true,e};V.transformMat2d=function(e,t,r){return L.transformMat2d(e.array,t.array,r.array),e._dirty=true,e};V.transformMat3=function(e,t,r){return L.transformMat3(e.array,t.array,r.array),e._dirty=true,e};V.transformMat4=function(e,t,r){return L.transformMat4(e.array,t.array,r.array),e._dirty=true,e};var Dn=1,On=2,Dr=3,In={};function qo(e){for(var t=e.split(`
`),r=0,n=t.length;r<n;r++)t[r]=r+1+": "+t[r];return t.join(`
`)}s(qo,"addLineNumbers");function Bn(e,t,r){if(!e.getShaderParameter(t,e.COMPILE_STATUS))return[e.getShaderInfoLog(t),qo(r)].join(`
`)}s(Bn,"checkShaderErrorMsg");var Fn=new J.Float32Array(16),Yo=Ae.extend({uniformSemantics:{},attributes:{}},function(){this._locations={},this._textureSlot=0,this._program=null},{bind:s(function(e){this._textureSlot=0,e.gl.useProgram(this._program)},"bind"),hasUniform:s(function(e){var t=this._locations[e];return t!=null},"hasUniform"),useTextureSlot:s(function(e,t,r){t&&(e.gl.activeTexture(e.gl.TEXTURE0+r),t.isRenderable()?t.bind(e):t.unbind(e))},"useTextureSlot"),currentTextureSlot:s(function(){return this._textureSlot},"currentTextureSlot"),resetTextureSlot:s(function(e){this._textureSlot=e||0},"resetTextureSlot"),takeCurrentTextureSlot:s(function(e,t){var r=this._textureSlot;return this.useTextureSlot(e,t,r),this._textureSlot++,r},"takeCurrentTextureSlot"),setUniform:s(function(e,t,r,n){var i=this._locations,a=i[r];if(a==null)return false;switch(t){case"m4":if(!(n instanceof Float32Array)){for(var o=0;o<n.length;o++)Fn[o]=n[o];n=Fn}e.uniformMatrix4fv(a,false,n);break;case"2i":e.uniform2i(a,n[0],n[1]);break;case"2f":e.uniform2f(a,n[0],n[1]);break;case"3i":e.uniform3i(a,n[0],n[1],n[2]);break;case"3f":e.uniform3f(a,n[0],n[1],n[2]);break;case"4i":e.uniform4i(a,n[0],n[1],n[2],n[3]);break;case"4f":e.uniform4f(a,n[0],n[1],n[2],n[3]);break;case"1i":e.uniform1i(a,n);break;case"1f":e.uniform1f(a,n);break;case"1fv":e.uniform1fv(a,n);break;case"1iv":e.uniform1iv(a,n);break;case"2iv":e.uniform2iv(a,n);break;case"2fv":e.uniform2fv(a,n);break;case"3iv":e.uniform3iv(a,n);break;case"3fv":e.uniform3fv(a,n);break;case"4iv":e.uniform4iv(a,n);break;case"4fv":e.uniform4fv(a,n);break;case"m2":case"m2v":e.uniformMatrix2fv(a,false,n);break;case"m3":case"m3v":e.uniformMatrix3fv(a,false,n);break;case"m4v":if(Array.isArray(n)&&Array.isArray(n[0])){for(var f=new J.Float32Array(n.length*16),u=0,o=0;o<n.length;o++)for(var l=n[o],c=0;c<16;c++)f[u++]=l[c];e.uniformMatrix4fv(a,false,f)}else e.uniformMatrix4fv(a,false,n);break}return true},"setUniform"),setUniformOfSemantic:s(function(e,t,r){var n=this.uniformSemantics[t];return n?this.setUniform(e,n.type,n.symbol,r):false},"setUniformOfSemantic"),enableAttributes:s(function(e,t,r){var n=e.gl,i=this._program,a=this._locations,o;r?o=r.__enabledAttributeList:o=In[e.__uid__],o||(r?o=r.__enabledAttributeList=[]:o=In[e.__uid__]=[]);for(var f=[],u=0;u<t.length;u++){var l=t[u];if(!this.attributes[l]){f[u]=-1;continue}var c=a[l];if(c==null){if(c=n.getAttribLocation(i,l),c===-1){f[u]=-1;continue}a[l]=c}f[u]=c,o[c]?o[c]=On:o[c]=Dn}for(var u=0;u<o.length;u++)switch(o[u]){case Dn:n.enableVertexAttribArray(u),o[u]=Dr;break;case On:o[u]=Dr;break;case Dr:n.disableVertexAttribArray(u),o[u]=0;break}return f},"enableAttributes"),getAttribLocation:s(function(e,t){var r=this._locations,n=r[t];return n==null&&(n=e.getAttribLocation(this._program,t),r[t]=n),n},"getAttribLocation"),buildProgram:s(function(e,t,r,n){var i=e.createShader(e.VERTEX_SHADER),a=e.createProgram();e.shaderSource(i,r),e.compileShader(i);var o=e.createShader(e.FRAGMENT_SHADER);e.shaderSource(o,n),e.compileShader(o);var f=Bn(e,i,r);if(f||(f=Bn(e,o,n),f))return f;if(e.attachShader(a,i),e.attachShader(a,o),t.attributeSemantics.POSITION)e.bindAttribLocation(a,0,t.attributeSemantics.POSITION.symbol);else{var u=Object.keys(this.attributes);e.bindAttribLocation(a,0,u[0])}if(e.linkProgram(a),e.deleteShader(i),e.deleteShader(o),this._program=a,this.vertexCode=r,this.fragmentCode=n,!e.getProgramParameter(a,e.LINK_STATUS))return`Could not link program
`+e.getProgramInfoLog(a);for(var l=0;l<t.uniforms.length;l++){var c=t.uniforms[l];this._locations[c]=e.getUniformLocation(a,c)}},"buildProgram")}),Zo=/for\s*?\(int\s*?_idx_\s*\=\s*([\w-]+)\;\s*_idx_\s*<\s*([\w-]+);\s*_idx_\s*\+\+\s*\)\s*\{\{([\s\S]+?)(?=\}\})\}\}/g;function Un(e,t,r){function n(o,f,u,l){var c="";isNaN(f)&&(f in t?f=t[f]:f=i[f]),isNaN(u)&&(u in t?u=t[u]:u=i[u]);for(var h=parseInt(f);h<parseInt(u);h++)c+="{"+l.replace(/float\s*\(\s*_idx_\s*\)/g,h.toFixed(1)).replace(/_idx_/g,h)+"}";return c}s(n,"replace");var i={};for(var a in r)i[a+"_COUNT"]=r[a];return e.replace(Zo,n)}s(Un,"unrollLoop");function Or(e,t,r){var n=[];if(t)for(var i in t){var a=t[i];a>0&&n.push("#define "+i.toUpperCase()+"_COUNT "+a)}if(r)for(var o=0;o<r.length;o++){var f=r[o];n.push("#define "+f.toUpperCase()+"_ENABLED")}for(var f in e){var u=e[f];u===null?n.push("#define "+f):n.push("#define "+f+" "+u.toString())}return n.join(`
`)}s(Or,"getDefineCode");function Ko(e){for(var t=[],r=0;r<e.length;r++)t.push("#extension GL_"+e[r]+" : enable");return t.join(`
`)}s(Ko,"getExtensionCode");function Qo(e){return["precision",e,"float"].join(" ")+`;
`+["precision",e,"int"].join(" ")+`;
`+["precision",e,"sampler2D"].join(" ")+`;
`}s(Qo,"getPrecisionCode");function Mi(e){this._renderer=e,this._cache={}}s(Mi,"ProgramManager");Mi.prototype.getProgram=function(e,t,r){var n=this._cache,i=e.isSkinnedMesh&&e.isSkinnedMesh(),a=e.isInstancedMesh&&e.isInstancedMesh(),o="s"+t.shader.shaderID+"m"+t.getProgramKey();r&&(o+="se"+r.getProgramKey(e.lightGroup)),i&&(o+=",sk"+e.joints.length),a&&(o+=",is");var x=n[o];if(x)return x;var f=r?r.getLightsNumbers(e.lightGroup):{},u=this._renderer,l=u.gl,c=t.getEnabledTextures(),h="";if(i){var v={SKINNING:null,JOINT_COUNT:e.joints.length};e.joints.length>u.getMaxJointNumber()&&(v.USE_SKIN_MATRICES_TEXTURE=null),h+=`
`+Or(v)+`
`}a&&(h+=`
#define INSTANCING
`);var d=h+Or(t.vertexDefines,f,c),p=h+Or(t.fragmentDefines,f,c),m=d+`
`+t.shader.vertex,_=["OES_standard_derivatives","EXT_shader_texture_lod"].filter(function(M){return u.getGLExtension(M)!=null});_.indexOf("EXT_shader_texture_lod")>=0&&(p+=`
#define SUPPORT_TEXTURE_LOD`),_.indexOf("OES_standard_derivatives")>=0&&(p+=`
#define SUPPORT_STANDARD_DERIVATIVES`);var y=Ko(_)+`
`+Qo(t.precision)+`
`+p+`
`+t.shader.fragment,E=Un(m,t.vertexDefines,f),T=Un(y,t.fragmentDefines,f),x=new Yo;x.uniformSemantics=t.shader.uniformSemantics,x.attributes=t.shader.attributes;var S=x.buildProgram(l,t.shader,E,T);return x.__error=S,n[o]=x,x};var zn=/uniform\s+(bool|float|int|vec2|vec3|vec4|ivec2|ivec3|ivec4|mat2|mat3|mat4|sampler2D|samplerCube)\s+([\s\S]*?);/g,Jo=/attribute\s+(float|int|vec2|vec3|vec4)\s+([\s\S]*?);/g,Hn=/#define\s+(\w+)?(\s+[\d-.]+)?\s*;?\s*\n/g,$o={bool:"1i",int:"1i",sampler2D:"t",samplerCube:"t",float:"1f",vec2:"2f",vec3:"3f",vec4:"4f",ivec2:"2i",ivec3:"3i",ivec4:"4i",mat2:"m2",mat3:"m3",mat4:"m4"};function Ze(e){for(var t=[],r=0;r<e;r++)t[r]=0;return t}s(Ze,"createZeroArray");var Gn={bool:s(function(){return true},"bool"),int:s(function(){return 0},"int"),float:s(function(){return 0},"float"),sampler2D:s(function(){return null},"sampler2D"),samplerCube:s(function(){return null},"samplerCube"),vec2:s(function(){return Ze(2)},"vec2"),vec3:s(function(){return Ze(3)},"vec3"),vec4:s(function(){return Ze(4)},"vec4"),ivec2:s(function(){return Ze(2)},"ivec2"),ivec3:s(function(){return Ze(3)},"ivec3"),ivec4:s(function(){return Ze(4)},"ivec4"),mat2:s(function(){return Ze(4)},"mat2"),mat3:s(function(){return Ze(9)},"mat3"),mat4:s(function(){return Ze(16)},"mat4"),array:s(function(){return[]},"array")},en=["POSITION","NORMAL","BINORMAL","TANGENT","TEXCOORD","TEXCOORD_0","TEXCOORD_1","COLOR","JOINT","WEIGHT"],Li=["SKIN_MATRIX","VIEWPORT_SIZE","VIEWPORT","DEVICEPIXELRATIO","WINDOW_SIZE","NEAR","FAR","TIME"],Pi=["WORLD","VIEW","PROJECTION","WORLDVIEW","VIEWPROJECTION","WORLDVIEWPROJECTION","WORLDINVERSE","VIEWINVERSE","PROJECTIONINVERSE","WORLDVIEWINVERSE","VIEWPROJECTIONINVERSE","WORLDVIEWPROJECTIONINVERSE","WORLDTRANSPOSE","VIEWTRANSPOSE","PROJECTIONTRANSPOSE","WORLDVIEWTRANSPOSE","VIEWPROJECTIONTRANSPOSE","WORLDVIEWPROJECTIONTRANSPOSE","WORLDINVERSETRANSPOSE","VIEWINVERSETRANSPOSE","PROJECTIONINVERSETRANSPOSE","WORLDVIEWINVERSETRANSPOSE","VIEWPROJECTIONINVERSETRANSPOSE","WORLDVIEWPROJECTIONINVERSETRANSPOSE"],es={vec4:4,vec3:3,vec2:2,float:1},Ir={},Ni={};function ts(e,t){var r="vertex:"+e+"fragment:"+t;if(Ir[r])return Ir[r];var n=ce.genGUID();return Ir[r]=n,Ni[n]={vertex:e,fragment:t},n}s(ts,"getShaderID");function Vn(e){return e.replace(/[ \t]*\/\/.*\n/g,"").replace(/[ \t]*\/\*[\s\S]*?\*\//g,"")}s(Vn,"removeComment");function yt(){console.error("Wrong uniform/attributes syntax")}s(yt,"logSyntaxError");function kn(e,t){for(var r=/[,=\(\):]/,n=t.replace(/:\s*\[\s*(.*)\s*\]/g,"="+e+"($1)").replace(/\s+/g,"").split(/(?=[,=\(\):])/g),i=[],a=0;a<n.length;a++)n[a].match(r)?i.push(n[a].charAt(0),n[a].slice(1)):i.push(n[a]);n=i;var o=0,f=1,u=2,l=3,c=4,h=5,v=o,d={},p=null,m;_(n[0]);function _(T){T||yt();var x=T.match(/\[(.*?)\]/);m=T.replace(/\[(.*?)\]/,""),d[m]={},x&&(d[m].isArray=true,d[m].arraySize=x[1])}s(_,"addSymbol");for(var a=1;a<n.length;a++){var y=n[a];if(y){if(y==="="){if(v!==o&&v!==l){yt();break}v=f;continue}else if(y===":"){v=c;continue}else if(y===","){if(v===u){if(!(p instanceof Array)){yt();break}p.push(+n[++a])}else v=h;continue}else if(y===")"){d[m].value=new J.Float32Array(p),p=null,v=h;continue}else if(y==="("){if(v!==u){yt();break}if(!(p instanceof Array)){yt();break}p.push(+n[++a]);continue}else if(y.indexOf("vec")>=0){if(v!==f&&v!==c){yt();break}v=u,p=[];continue}else if(v===f){e==="bool"?d[m].value=y==="true":d[m].value=parseFloat(y),p=null;continue}else if(v===c){var E=y;en.indexOf(E)>=0||Li.indexOf(E)>=0||Pi.indexOf(E)>=0?d[m].semantic=E:E==="ignore"||E==="unconfigurable"?d[m].ignore=true:e==="bool"?d[m].value=E==="true":d[m].value=parseFloat(E);continue}_(y),v=o}}return d}s(kn,"parseDeclarations");function I(e,t){typeof e=="object"&&(t=e.fragment,e=e.vertex),e=Vn(e),t=Vn(t),this._shaderID=ts(e,t),this._vertexCode=I.parseImport(e),this._fragmentCode=I.parseImport(t),this.attributeSemantics={},this.matrixSemantics={},this.uniformSemantics={},this.matrixSemanticKeys=[],this.uniformTemplates={},this.attributes={},this.textures={},this.vertexDefines={},this.fragmentDefines={},this._parseAttributes(),this._parseUniforms(),this._parseDefines()}s(I,"Shader");I.prototype={constructor:I,createUniforms:s(function(){var e={};for(var t in this.uniformTemplates){var r=this.uniformTemplates[t];e[t]={type:r.type,value:r.value()}}return e},"createUniforms"),_parseImport:s(function(){this._vertexCode=I.parseImport(this.vertex),this._fragmentCode=I.parseImport(this.fragment)},"_parseImport"),_addSemanticUniform:s(function(e,t,r){if(en.indexOf(r)>=0)this.attributeSemantics[r]={symbol:e,type:t};else if(Pi.indexOf(r)>=0){var n=false,i=r;r.match(/TRANSPOSE$/)&&(n=true,i=r.slice(0,-9)),this.matrixSemantics[r]={symbol:e,type:t,isTranspose:n,semanticNoTranspose:i}}else Li.indexOf(r)>=0&&(this.uniformSemantics[r]={symbol:e,type:t})},"_addSemanticUniform"),_addMaterialUniform:s(function(e,t,r,n,i,a){a[e]={type:r,value:i?Gn.array:n||Gn[t],semantic:null}},"_addMaterialUniform"),_parseUniforms:s(function(){var e={},t=this,r="vertex";this._uniformList=[],this._vertexCode=this._vertexCode.replace(zn,i),r="fragment",this._fragmentCode=this._fragmentCode.replace(zn,i),t.matrixSemanticKeys=Object.keys(this.matrixSemantics);function n(a){return a!=null?function(){return a}:null}s(n,"makeDefaultValueFunc");function i(a,o,f){var u=kn(o,f),l=[];for(var c in u){var h=u[c],v=h.semantic,d=c,p=$o[o],m=n(u[c].value);u[c].isArray&&(d+="["+u[c].arraySize+"]",p+="v"),l.push(d),t._uniformList.push(c),h.ignore||((o==="sampler2D"||o==="samplerCube")&&(t.textures[c]={shaderType:r,type:o}),v?t._addSemanticUniform(c,p,v):t._addMaterialUniform(c,o,p,m,u[c].isArray,e))}return l.length>0?"uniform "+o+" "+l.join(",")+`;
`:""}s(i,"_uniformParser"),this.uniformTemplates=e},"_parseUniforms"),_parseAttributes:s(function(){var e={},t=this;this._vertexCode=this._vertexCode.replace(Jo,r);function r(n,i,a){var o=kn(i,a),f=es[i]||1,u=[];for(var l in o){var c=o[l].semantic;if(e[l]={type:"float",size:f,semantic:c||null},c){if(en.indexOf(c)<0)throw new Error('Unkown semantic "'+c+'"');t.attributeSemantics[c]={symbol:l,type:i}}u.push(l)}return"attribute "+i+" "+u.join(",")+`;
`}s(r,"_attributeParser"),this.attributes=e},"_parseAttributes"),_parseDefines:s(function(){var e=this,t="vertex";this._vertexCode=this._vertexCode.replace(Hn,r),t="fragment",this._fragmentCode=this._fragmentCode.replace(Hn,r);function r(n,i,a){var o=t==="vertex"?e.vertexDefines:e.fragmentDefines;return o[i]||(a==="false"?o[i]=false:a==="true"?o[i]=true:o[i]=a?isNaN(parseFloat(a))?a.trim():parseFloat(a):null),""}s(r,"_defineParser")},"_parseDefines"),clone:s(function(){var e=Ni[this._shaderID],t=new I(e.vertex,e.fragment);return t},"clone")};Object.defineProperty&&(Object.defineProperty(I.prototype,"shaderID",{get:s(function(){return this._shaderID},"get")}),Object.defineProperty(I.prototype,"vertex",{get:s(function(){return this._vertexCode},"get")}),Object.defineProperty(I.prototype,"fragment",{get:s(function(){return this._fragmentCode},"get")}),Object.defineProperty(I.prototype,"uniforms",{get:s(function(){return this._uniformList},"get")}));var rs=/(@import)\s*([0-9a-zA-Z_\-\.]*)/g;I.parseImport=function(e){return e=e.replace(rs,function(i,r,n){var i=I.source(n);return i?I.parseImport(i):(console.error('Shader chunk "'+n+'" not existed in library'),"")}),e};var ns=/(@export)\s*([0-9a-zA-Z_\-\.]*)\s*\n([\s\S]*?)@end/g;I.import=function(e){e.replace(ns,function(t,r,n,a){var a=a.replace(/(^[\s\t\xa0\u3000]+)|([\u3000\xa0\s\t]+\x24)/g,"");if(a){for(var o=n.split("."),f=I.codes,u=0,l;u<o.length-1;)l=o[u++],f[l]||(f[l]={}),f=f[l];l=o[u],f[l]=a}return a})};I.codes={};I.source=function(e){for(var t=e.split("."),r=I.codes,n=0;r&&n<t.length;){var i=t[n++];r=r[i]}return typeof r!="string"?(console.error('Shader "'+e+'" not existed in library'),""):r};const Ri=`@export clay.prez.vertex
uniform mat4 WVP : WORLDVIEWPROJECTION;
attribute vec3 pos : POSITION;
attribute vec2 uv : TEXCOORD_0;
uniform vec2 uvRepeat : [1.0, 1.0];
uniform vec2 uvOffset : [0.0, 0.0];
@import clay.chunk.skinning_header
@import clay.chunk.instancing_header
varying vec2 v_Texcoord;
void main()
{
 vec4 P = vec4(pos, 1.0);
#ifdef SKINNING
 @import clay.chunk.skin_matrix
 P = skinMatrixWS * P;
#endif
#ifdef INSTANCING
 @import clay.chunk.instancing_matrix
 P = instanceMat * P;
#endif
 gl_Position = WVP * P;
 v_Texcoord = uv * uvRepeat + uvOffset;
}
@end
@export clay.prez.fragment
uniform sampler2D alphaMap;
uniform float alphaCutoff: 0.0;
varying vec2 v_Texcoord;
void main()
{
 if (alphaCutoff > 0.0) {
 if (texture2D(alphaMap, v_Texcoord).a <= alphaCutoff) {
 discard;
 }
 }
 gl_FragColor = vec4(0.0,0.0,0.0,1.0);
}
@end`;I.import(Ri);var oe=C.create,Wn={};function Xn(e){return e.material}s(Xn,"defaultGetMaterial");function is(e,t,r){return t.uniforms[r].value}s(is,"defaultGetUniform");function as(e,t,r,n){return r!==n}s(as,"defaultIsMaterialChanged");function os(e){return true}s(os,"defaultIfRender");function jn(){}s(jn,"noop");var qn={float:A.FLOAT,byte:A.BYTE,ubyte:A.UNSIGNED_BYTE,short:A.SHORT,ushort:A.UNSIGNED_SHORT};function ss(e,t,r){this.availableAttributes=e,this.availableAttributeSymbols=t,this.indicesBuffer=r,this.vao=null}s(ss,"VertexArrayObject");function fs(e){var t,r;this.bind=function(n){t||(t=J.createCanvas(),t.width=t.height=1,t.getContext("2d"));var i=n.gl,a=!r;a&&(r=i.createTexture()),i.bindTexture(i.TEXTURE_2D,r),a&&i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,t)},this.unbind=function(n){n.gl.bindTexture(n.gl.TEXTURE_2D,null)},this.isRenderable=function(){return true}}s(fs,"PlaceHolderTexture");var Ue=Ae.extend(function(){return{canvas:null,_width:100,_height:100,devicePixelRatio:typeof window<"u"&&window.devicePixelRatio||1,clearColor:[0,0,0,0],clearBit:17664,alpha:true,depth:true,stencil:false,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false,throwError:true,gl:null,viewport:{},maxJointNumber:20,__currentFrameBuffer:null,_viewportStack:[],_clearStack:[],_sceneRendering:null}},function(){this.canvas||(this.canvas=J.createCanvas());var e=this.canvas;try{var t={alpha:this.alpha,depth:this.depth,stencil:this.stencil,antialias:this.antialias,premultipliedAlpha:this.premultipliedAlpha,preserveDrawingBuffer:this.preserveDrawingBuffer};if(this.gl=e.getContext("webgl",t)||e.getContext("experimental-webgl",t),!this.gl)throw new Error;this._glinfo=new Ho(this.gl),this.gl.targetRenderer&&console.error("Already created a renderer"),this.gl.targetRenderer=this,this.resize()}catch(r){throw"Error creating WebGL Context "+r}this._programMgr=new Mi(this),this._placeholderTexture=new fs},{resize:s(function(e,t){var r=this.canvas,n=this.devicePixelRatio;e!=null?(r.style&&(r.style.width=e+"px",r.style.height=t+"px"),r.width=e*n,r.height=t*n,this._width=e,this._height=t):(this._width=r.width/n,this._height=r.height/n),this.setViewport(0,0,this._width,this._height)},"resize"),getWidth:s(function(){return this._width},"getWidth"),getHeight:s(function(){return this._height},"getHeight"),getViewportAspect:s(function(){var e=this.viewport;return e.width/e.height},"getViewportAspect"),setDevicePixelRatio:s(function(e){this.devicePixelRatio=e,this.resize(this._width,this._height)},"setDevicePixelRatio"),getDevicePixelRatio:s(function(){return this.devicePixelRatio},"getDevicePixelRatio"),getGLExtension:s(function(e){return this._glinfo.getExtension(e)},"getGLExtension"),getGLParameter:s(function(e){return this._glinfo.getParameter(e)},"getGLParameter"),setViewport:s(function(e,t,r,n,i){if(typeof e=="object"){var a=e;e=a.x,t=a.y,r=a.width,n=a.height,i=a.devicePixelRatio}i=i||this.devicePixelRatio,this.gl.viewport(e*i,t*i,r*i,n*i),this.viewport={x:e,y:t,width:r,height:n,devicePixelRatio:i}},"setViewport"),saveViewport:s(function(){this._viewportStack.push(this.viewport)},"saveViewport"),restoreViewport:s(function(){this._viewportStack.length>0&&this.setViewport(this._viewportStack.pop())},"restoreViewport"),saveClear:s(function(){this._clearStack.push({clearBit:this.clearBit,clearColor:this.clearColor})},"saveClear"),restoreClear:s(function(){if(this._clearStack.length>0){var e=this._clearStack.pop();this.clearColor=e.clearColor,this.clearBit=e.clearBit}},"restoreClear"),bindSceneRendering:s(function(e){this._sceneRendering=e},"bindSceneRendering"),render:s(function(e,t,r,n){var i=this.gl,a=this.clearColor;if(this.clearBit){i.colorMask(true,true,true,true),i.depthMask(true);var o=this.viewport,f=false,u=o.devicePixelRatio;(o.width!==this._width||o.height!==this._height||u&&u!==this.devicePixelRatio||o.x||o.y)&&(f=true,i.enable(i.SCISSOR_TEST),i.scissor(o.x*u,o.y*u,o.width*u,o.height*u)),i.clearColor(a[0],a[1],a[2],a[3]),i.clear(this.clearBit),f&&i.disable(i.SCISSOR_TEST)}if(r||e.update(false),e.updateLights(),t=t||e.getMainCamera(),!t){console.error("Can't find camera in the scene.");return}t.update();var l=e.updateRenderList(t,true);this._sceneRendering=e;var c=l.opaque,h=l.transparent,v=e.material;e.trigger("beforerender",this,e,t,l),n?(this.renderPreZ(c,e,t),i.depthFunc(i.LEQUAL)):i.depthFunc(i.LESS);for(var d=oe(),p=g.create(),m=0;m<h.length;m++){var _=h[m];C.multiplyAffine(d,t.viewMatrix.array,_.worldTransform.array),g.transformMat4(p,_.position.array,d),_.__depth=p[2]}this.renderPass(c,t,{getMaterial:s(function(y){return v||y.material},"getMaterial"),sortCompare:this.opaqueSortCompare}),this.renderPass(h,t,{getMaterial:s(function(y){return v||y.material},"getMaterial"),sortCompare:this.transparentSortCompare}),e.trigger("afterrender",this,e,t,l),this._sceneRendering=null},"render"),getProgram:s(function(e,t,r){return t=t||e.material,this._programMgr.getProgram(e,t,r)},"getProgram"),validateProgram:s(function(e){if(e.__error){var t=e.__error;if(Wn[e.__uid__])return;if(Wn[e.__uid__]=true,this.throwError)throw new Error(t);this.trigger("error",t)}},"validateProgram"),updatePrograms:s(function(e,t,r){var n=r&&r.getMaterial||Xn;t=t||null;for(var i=0;i<e.length;i++){var a=e[i],o=n.call(this,a);if(i>0){var f=e[i-1],u=f.joints?f.joints.length:0,l=a.joints?a.joints.length:0;if(l===u&&a.material===f.material&&a.lightGroup===f.lightGroup){a.__program=f.__program;continue}}var c=this._programMgr.getProgram(a,o,t);this.validateProgram(c),a.__program=c}},"updatePrograms"),renderPass:s(function(e,t,r){this.trigger("beforerenderpass",this,e,t,r),r=r||{},r.getMaterial=r.getMaterial||Xn,r.getUniform=r.getUniform||is,r.isMaterialChanged=r.isMaterialChanged||as,r.beforeRender=r.beforeRender||jn,r.afterRender=r.afterRender||jn;var n=r.ifRender||os;this.updatePrograms(e,this._sceneRendering,r),r.sortCompare&&e.sort(r.sortCompare);var i=this.viewport,a=i.devicePixelRatio,o=[i.x*a,i.y*a,i.width*a,i.height*a],f=this.devicePixelRatio,u=this.__currentFrameBuffer?[this.__currentFrameBuffer.getTextureWidth(),this.__currentFrameBuffer.getTextureHeight()]:[this._width*f,this._height*f],l=[o[2],o[3]],c=Date.now();t?(C.copy(ae.VIEW,t.viewMatrix.array),C.copy(ae.PROJECTION,t.projectionMatrix.array),C.copy(ae.VIEWINVERSE,t.worldTransform.array)):(C.identity(ae.VIEW),C.identity(ae.PROJECTION),C.identity(ae.VIEWINVERSE)),C.multiply(ae.VIEWPROJECTION,ae.PROJECTION,ae.VIEW),C.invert(ae.PROJECTIONINVERSE,ae.PROJECTION),C.invert(ae.VIEWPROJECTIONINVERSE,ae.VIEWPROJECTION);for(var h=this.gl,v=this._sceneRendering,d,p,m,_,y,E,T,x,S,M,F,N,U=null,G=0;G<e.length;G++){var B=e[G],k=B.worldTransform!=null,W;if(n(B)){k&&(W=B.isSkinnedMesh&&B.isSkinnedMesh()?B.offsetMatrix?B.offsetMatrix.array:ae.IDENTITY:B.worldTransform.array);var z=B.geometry,X=r.getMaterial.call(this,B),j=B.__program,Q=X.shader,ie=z.__uid__+"-"+j.__uid__,me=ie!==M;M=ie,k&&(C.copy(ae.WORLD,W),C.multiply(ae.WORLDVIEWPROJECTION,ae.VIEWPROJECTION,W),C.multiplyAffine(ae.WORLDVIEW,ae.VIEW,W),(Q.matrixSemantics.WORLDINVERSE||Q.matrixSemantics.WORLDINVERSETRANSPOSE)&&C.invert(ae.WORLDINVERSE,W),(Q.matrixSemantics.WORLDVIEWINVERSE||Q.matrixSemantics.WORLDVIEWINVERSETRANSPOSE)&&C.invert(ae.WORLDVIEWINVERSE,ae.WORLDVIEW),(Q.matrixSemantics.WORLDVIEWPROJECTIONINVERSE||Q.matrixSemantics.WORLDVIEWPROJECTIONINVERSETRANSPOSE)&&C.invert(ae.WORLDVIEWPROJECTIONINVERSE,ae.WORLDVIEWPROJECTION)),B.beforeRender&&B.beforeRender(this),r.beforeRender.call(this,B,X,d);var we=j!==p;we?(j.bind(this),j.setUniformOfSemantic(h,"VIEWPORT",o),j.setUniformOfSemantic(h,"WINDOW_SIZE",u),t&&(j.setUniformOfSemantic(h,"NEAR",t.near),j.setUniformOfSemantic(h,"FAR",t.far)),j.setUniformOfSemantic(h,"DEVICEPIXELRATIO",a),j.setUniformOfSemantic(h,"TIME",c),j.setUniformOfSemantic(h,"VIEWPORT_SIZE",l),v&&v.setLightUniforms(j,B.lightGroup,this)):j=p,(we||r.isMaterialChanged(B,m,X,d))&&(X.depthTest!==_&&(X.depthTest?h.enable(h.DEPTH_TEST):h.disable(h.DEPTH_TEST),_=X.depthTest),X.depthMask!==y&&(h.depthMask(X.depthMask),y=X.depthMask),X.transparent!==S&&(X.transparent?h.enable(h.BLEND):h.disable(h.BLEND),S=X.transparent),X.transparent&&(X.blend?X.blend(h):(h.blendEquationSeparate(h.FUNC_ADD,h.FUNC_ADD),h.blendFuncSeparate(h.SRC_ALPHA,h.ONE_MINUS_SRC_ALPHA,h.ONE,h.ONE_MINUS_SRC_ALPHA))),N=this._bindMaterial(B,X,j,m||null,d||null,p||null,r.getUniform),d=X);var he=Q.matrixSemanticKeys;if(k)for(var ye=0;ye<he.length;ye++){var de=he[ye],Se=Q.matrixSemantics[de],Oe=ae[de];if(Se.isTranspose){var Re=ae[Se.semanticNoTranspose];C.transpose(Oe,Re)}j.setUniform(h,Se.type,Se.symbol,Oe)}B.cullFace!==T&&(T=B.cullFace,h.cullFace(T)),B.frontFace!==x&&(x=B.frontFace,h.frontFace(x)),B.culling!==E&&(E=B.culling,E?h.enable(h.CULL_FACE):h.disable(h.CULL_FACE)),this._updateSkeleton(B,j,N),me&&(F=this._bindVAO(U,Q,z,j)),this._renderObject(B,F,j),r.afterRender(this,B),B.afterRender&&B.afterRender(this),p=j,m=B}}this.trigger("afterrenderpass",this,e,t,r)},"renderPass"),getMaxJointNumber:s(function(){return this.maxJointNumber},"getMaxJointNumber"),_updateSkeleton:s(function(e,t,r){var n=this.gl,i=e.skeleton;if(i)if(i.update(),e.joints.length>this.getMaxJointNumber()){var a=i.getSubSkinMatricesTexture(e.__uid__,e.joints);t.useTextureSlot(this,a,r),t.setUniform(n,"1i","skinMatricesTexture",r),t.setUniform(n,"1f","skinMatricesTextureSize",a.width)}else{var o=i.getSubSkinMatrices(e.__uid__,e.joints);t.setUniformOfSemantic(n,"SKIN_MATRIX",o)}},"_updateSkeleton"),_renderObject:s(function(e,t,r){var n=this.gl,i=e.geometry,a=e.mode;a==null&&(a=4);var o=null,f=e.isInstancedMesh&&e.isInstancedMesh();if(f&&(o=this.getGLExtension("ANGLE_instanced_arrays"),!o)){console.warn("Device not support ANGLE_instanced_arrays extension");return}var u;if(f&&(u=this._bindInstancedAttributes(e,r,o)),t.indicesBuffer){var l=this.getGLExtension("OES_element_index_uint"),c=l&&i.indices instanceof Uint32Array,h=c?n.UNSIGNED_INT:n.UNSIGNED_SHORT;f?o.drawElementsInstancedANGLE(a,t.indicesBuffer.count,h,0,e.getInstanceCount()):n.drawElements(a,t.indicesBuffer.count,h,0)}else f?o.drawArraysInstancedANGLE(a,0,i.vertexCount,e.getInstanceCount()):n.drawArrays(a,0,i.vertexCount);if(f)for(var v=0;v<u.length;v++)n.disableVertexAttribArray(u[v])},"_renderObject"),_bindInstancedAttributes:s(function(e,t,r){for(var n=this.gl,i=e.getInstancedAttributesBuffers(this),a=[],o=0;o<i.length;o++){var f=i[o],u=t.getAttribLocation(n,f.symbol);if(!(u<0)){var l=qn[f.type]||n.FLOAT;n.enableVertexAttribArray(u),n.bindBuffer(n.ARRAY_BUFFER,f.buffer),n.vertexAttribPointer(u,f.size,l,false,0,0),r.vertexAttribDivisorANGLE(u,f.divisor),a.push(u)}}return a},"_bindInstancedAttributes"),_bindMaterial:s(function(e,t,r,n,i,a,o){for(var f=this.gl,u=a===r,l=r.currentTextureSlot(),c=t.getEnabledUniforms(),h=t.getTextureUniforms(),v=this._placeholderTexture,d=0;d<h.length;d++){var p=h[d],m=o(e,t,p),_=t.uniforms[p].type;if(_==="t"&&m)m.__slot=-1;else if(_==="tv")for(var y=0;y<m.length;y++)m[y]&&(m[y].__slot=-1)}v.__slot=-1;for(var d=0;d<c.length;d++){var p=c[d],E=t.uniforms[p],m=o(e,t,p),_=E.type,T=_==="t";if(T&&(!m||!m.isRenderable())&&(m=v),i&&u){var x=o(n,i,p);if(T&&(!x||!x.isRenderable())&&(x=v),x===m){if(T)r.takeCurrentTextureSlot(this,null);else if(_==="tv"&&m)for(var y=0;y<m.length;y++)r.takeCurrentTextureSlot(this,null);continue}}if(m!=null)if(T)if(m.__slot<0){var S=r.currentTextureSlot(),M=r.setUniform(f,"1i",p,S);M&&(r.takeCurrentTextureSlot(this,m),m.__slot=S)}else r.setUniform(f,"1i",p,m.__slot);else if(Array.isArray(m)){if(m.length===0)continue;if(_==="tv"){if(!r.hasUniform(p))continue;for(var F=[],y=0;y<m.length;y++){var N=m[y];if(N.__slot<0){var S=r.currentTextureSlot();F.push(S),r.takeCurrentTextureSlot(this,N),N.__slot=S}else F.push(N.__slot)}r.setUniform(f,"1iv",p,F)}else r.setUniform(f,E.type,p,m)}else r.setUniform(f,E.type,p,m)}var U=r.currentTextureSlot();return r.resetTextureSlot(l),U},"_bindMaterial"),_bindVAO:s(function(e,t,r,n){var i=!r.dynamic,a=this.gl,o=this.__uid__+"-"+n.__uid__,f=r.__vaoCache[o];if(!f){var u=r.getBufferChunks(this);if(!u||!u.length)return;for(var l=u[0],c=l.attributeBuffers,x=l.indicesBuffer,T=[],h=[],v=0;v<c.length;v++){var d=c[v],p=d.name,m=d.semantic,_;if(m){var y=t.attributeSemantics[m];_=y&&y.symbol}else _=p;_&&n.attributes[_]&&(T.push(d),h.push(_))}f=new ss(T,h,x),i&&(r.__vaoCache[o]=f)}var E=true;e&&i&&(f.vao==null?f.vao=e.createVertexArrayOES():E=false,e.bindVertexArrayOES(f.vao));var T=f.availableAttributes,x=f.indicesBuffer;if(E){for(var S=n.enableAttributes(this,f.availableAttributeSymbols,e&&i&&f),v=0;v<T.length;v++){var M=S[v];if(M!==-1){var d=T[v],F=d.buffer,N=d.size,U=qn[d.type]||a.FLOAT;a.bindBuffer(a.ARRAY_BUFFER,F),a.vertexAttribPointer(M,N,U,false,0,0)}}r.isUseIndices()&&a.bindBuffer(a.ELEMENT_ARRAY_BUFFER,x.buffer)}return f},"_bindVAO"),renderPreZ:s(function(e,t,r){var n=this.gl,i=this._prezMaterial||new Qe({shader:new I(I.source("clay.prez.vertex"),I.source("clay.prez.fragment"))});this._prezMaterial=i,n.colorMask(false,false,false,false),n.depthMask(true),this.renderPass(e,r,{ifRender:s(function(a){return!a.ignorePreZ},"ifRender"),isMaterialChanged:s(function(a,o){var f=a.material,u=o.material;return f.get("diffuseMap")!==u.get("diffuseMap")||(f.get("alphaCutoff")||0)!==(u.get("alphaCutoff")||0)},"isMaterialChanged"),getUniform:s(function(a,o,f){if(f==="alphaMap")return a.material.get("diffuseMap");if(f==="alphaCutoff"){if(a.material.isDefined("fragment","ALPHA_TEST")&&a.material.get("diffuseMap")){var u=a.material.get("alphaCutoff");return u||0}return 0}else return f==="uvRepeat"?a.material.get("uvRepeat"):f==="uvOffset"?a.material.get("uvOffset"):o.get(f)},"getUniform"),getMaterial:s(function(){return i},"getMaterial"),sort:this.opaqueSortCompare}),n.colorMask(true,true,true,true),n.depthMask(true)},"renderPreZ"),disposeScene:s(function(e){this.disposeNode(e,true,true),e.dispose()},"disposeScene"),disposeNode:s(function(e,t,r){e.getParent()&&e.getParent().remove(e);var n={};e.traverse(function(i){var a=i.material;if(i.geometry&&t&&i.geometry.dispose(this),r&&a&&!n[a.__uid__]){for(var o=a.getTextureUniforms(),f=0;f<o.length;f++){var u=o[f],l=a.uniforms[u].value,c=a.uniforms[u].type;if(l){if(c==="t")l.dispose&&l.dispose(this);else if(c==="tv")for(var h=0;h<l.length;h++)l[h]&&l[h].dispose&&l[h].dispose(this)}}n[a.__uid__]=true}i.dispose&&i.dispose(this)},this)},"disposeNode"),disposeGeometry:s(function(e){e.dispose(this)},"disposeGeometry"),disposeTexture:s(function(e){e.dispose(this)},"disposeTexture"),disposeFrameBuffer:s(function(e){e.dispose(this)},"disposeFrameBuffer"),dispose:s(function(){},"dispose"),screenToNDC:s(function(e,t,r){r||(r=new V),t=this._height-t;var n=this.viewport,i=r.array;return i[0]=(e-n.x)/n.width,i[0]=i[0]*2-1,i[1]=(t-n.y)/n.height,i[1]=i[1]*2-1,r},"screenToNDC")});Ue.opaqueSortCompare=Ue.prototype.opaqueSortCompare=function(e,t){return e.renderOrder===t.renderOrder?e.__program===t.__program?e.material===t.material?e.geometry.__uid__-t.geometry.__uid__:e.material.__uid__-t.material.__uid__:e.__program&&t.__program?e.__program.__uid__-t.__program.__uid__:0:e.renderOrder-t.renderOrder};Ue.transparentSortCompare=Ue.prototype.transparentSortCompare=function(e,t){return e.renderOrder===t.renderOrder?e.__depth===t.__depth?e.__program===t.__program?e.material===t.material?e.geometry.__uid__-t.geometry.__uid__:e.material.__uid__-t.material.__uid__:e.__program&&t.__program?e.__program.__uid__-t.__program.__uid__:0:e.__depth-t.__depth:e.renderOrder-t.renderOrder};var ae={IDENTITY:oe(),WORLD:oe(),VIEW:oe(),PROJECTION:oe(),WORLDVIEW:oe(),VIEWPROJECTION:oe(),WORLDVIEWPROJECTION:oe(),WORLDINVERSE:oe(),VIEWINVERSE:oe(),PROJECTIONINVERSE:oe(),WORLDVIEWINVERSE:oe(),VIEWPROJECTIONINVERSE:oe(),WORLDVIEWPROJECTIONINVERSE:oe(),WORLDTRANSPOSE:oe(),VIEWTRANSPOSE:oe(),PROJECTIONTRANSPOSE:oe(),WORLDVIEWTRANSPOSE:oe(),VIEWPROJECTIONTRANSPOSE:oe(),WORLDVIEWPROJECTIONTRANSPOSE:oe(),WORLDINVERSETRANSPOSE:oe(),VIEWINVERSETRANSPOSE:oe(),PROJECTIONINVERSETRANSPOSE:oe(),WORLDVIEWINVERSETRANSPOSE:oe(),VIEWPROJECTIONINVERSETRANSPOSE:oe(),WORLDVIEWPROJECTIONINVERSETRANSPOSE:oe()};Ue.COLOR_BUFFER_BIT=A.COLOR_BUFFER_BIT;Ue.DEPTH_BUFFER_BIT=A.DEPTH_BUFFER_BIT;Ue.STENCIL_BUFFER_BIT=A.STENCIL_BUFFER_BIT;var It="__dt__",Ct=s(function(){this._contextId=0,this._caches=[],this._context={}},"Cache");Ct.prototype={use:s(function(e,t){var r=this._caches;r[e]||(r[e]={},t&&(r[e]=t())),this._contextId=e,this._context=r[e]},"use"),put:s(function(e,t){this._context[e]=t},"put"),get:s(function(e){return this._context[e]},"get"),dirty:s(function(e){e=e||"";var t=It+e;this.put(t,true)},"dirty"),dirtyAll:s(function(e){e=e||"";for(var t=It+e,r=this._caches,n=0;n<r.length;n++)r[n]&&(r[n][t]=true)},"dirtyAll"),fresh:s(function(e){e=e||"";var t=It+e;this.put(t,false)},"fresh"),freshAll:s(function(e){e=e||"";for(var t=It+e,r=this._caches,n=0;n<r.length;n++)r[n]&&(r[n][t]=false)},"freshAll"),isDirty:s(function(e){e=e||"";var t=It+e,r=this._context;return!r.hasOwnProperty(t)||r[t]===true},"isDirty"),deleteContext:s(function(e){delete this._caches[e],this._context={}},"deleteContext"),delete:s(function(e){delete this._context[e]},"delete"),clearAll:s(function(){this._caches={}},"clearAll"),getContext:s(function(){return this._context},"getContext"),eachContext:s(function(e,t){var r=Object.keys(this._caches);r.forEach(function(n){e&&e.call(t,n)})},"eachContext"),miss:s(function(e){return!this._context.hasOwnProperty(e)},"miss")};Ct.prototype.constructor=Ct;var R=Ae.extend({width:512,height:512,type:A.UNSIGNED_BYTE,format:A.RGBA,wrapS:A.REPEAT,wrapT:A.REPEAT,minFilter:A.LINEAR_MIPMAP_LINEAR,magFilter:A.LINEAR,useMipmap:true,anisotropic:1,flipY:true,sRGB:true,unpackAlignment:4,premultiplyAlpha:false,dynamic:false,NPOT:false,__used:0},function(){this._cache=new Ct},{getWebGLTexture:s(function(e){var t=e.gl,r=this._cache;return r.use(e.__uid__),r.miss("webgl_texture")&&r.put("webgl_texture",t.createTexture()),this.dynamic?this.update(e):r.isDirty()&&(this.update(e),r.fresh()),r.get("webgl_texture")},"getWebGLTexture"),bind:s(function(){},"bind"),unbind:s(function(){},"unbind"),dirty:s(function(){this._cache&&this._cache.dirtyAll()},"dirty"),update:s(function(e){},"update"),updateCommon:s(function(e){var t=e.gl;t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,this.flipY),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,this.premultiplyAlpha),t.pixelStorei(t.UNPACK_ALIGNMENT,this.unpackAlignment),this.format===A.DEPTH_COMPONENT&&(this.useMipmap=false);var r=e.getGLExtension("EXT_sRGB");this.format===R.SRGB&&!r&&(this.format=R.RGB),this.format===R.SRGB_ALPHA&&!r&&(this.format=R.RGBA),this.NPOT=!this.isPowerOfTwo()},"updateCommon"),getAvailableWrapS:s(function(){return this.NPOT?A.CLAMP_TO_EDGE:this.wrapS},"getAvailableWrapS"),getAvailableWrapT:s(function(){return this.NPOT?A.CLAMP_TO_EDGE:this.wrapT},"getAvailableWrapT"),getAvailableMinFilter:s(function(){var e=this.minFilter;return this.NPOT||!this.useMipmap?e===A.NEAREST_MIPMAP_NEAREST||e===A.NEAREST_MIPMAP_LINEAR?A.NEAREST:e===A.LINEAR_MIPMAP_LINEAR||e===A.LINEAR_MIPMAP_NEAREST?A.LINEAR:e:e},"getAvailableMinFilter"),getAvailableMagFilter:s(function(){return this.magFilter},"getAvailableMagFilter"),nextHighestPowerOfTwo:s(function(e){--e;for(var t=1;t<32;t<<=1)e=e|e>>t;return e+1},"nextHighestPowerOfTwo"),dispose:s(function(e){var t=this._cache;t.use(e.__uid__);var r=t.get("webgl_texture");r&&e.gl.deleteTexture(r),t.deleteContext(e.__uid__)},"dispose"),isRenderable:s(function(){},"isRenderable"),isPowerOfTwo:s(function(){},"isPowerOfTwo")});Object.defineProperty(R.prototype,"width",{get:s(function(){return this._width},"get"),set:s(function(e){this._width=e},"set")});Object.defineProperty(R.prototype,"height",{get:s(function(){return this._height},"get"),set:s(function(e){this._height=e},"set")});R.BYTE=A.BYTE;R.UNSIGNED_BYTE=A.UNSIGNED_BYTE;R.SHORT=A.SHORT;R.UNSIGNED_SHORT=A.UNSIGNED_SHORT;R.INT=A.INT;R.UNSIGNED_INT=A.UNSIGNED_INT;R.FLOAT=A.FLOAT;R.HALF_FLOAT=36193;R.UNSIGNED_INT_24_8_WEBGL=34042;R.DEPTH_COMPONENT=A.DEPTH_COMPONENT;R.DEPTH_STENCIL=A.DEPTH_STENCIL;R.ALPHA=A.ALPHA;R.RGB=A.RGB;R.RGBA=A.RGBA;R.LUMINANCE=A.LUMINANCE;R.LUMINANCE_ALPHA=A.LUMINANCE_ALPHA;R.SRGB=35904;R.SRGB_ALPHA=35906;R.COMPRESSED_RGB_S3TC_DXT1_EXT=33776;R.COMPRESSED_RGBA_S3TC_DXT1_EXT=33777;R.COMPRESSED_RGBA_S3TC_DXT3_EXT=33778;R.COMPRESSED_RGBA_S3TC_DXT5_EXT=33779;R.NEAREST=A.NEAREST;R.LINEAR=A.LINEAR;R.NEAREST_MIPMAP_NEAREST=A.NEAREST_MIPMAP_NEAREST;R.LINEAR_MIPMAP_NEAREST=A.LINEAR_MIPMAP_NEAREST;R.NEAREST_MIPMAP_LINEAR=A.NEAREST_MIPMAP_LINEAR;R.LINEAR_MIPMAP_LINEAR=A.LINEAR_MIPMAP_LINEAR;R.REPEAT=A.REPEAT;R.CLAMP_TO_EDGE=A.CLAMP_TO_EDGE;R.MIRRORED_REPEAT=A.MIRRORED_REPEAT;var Qt={};Qt.isPowerOfTwo=function(e){return(e&e-1)===0};Qt.nextPowerOfTwo=function(e){return e--,e|=e>>1,e|=e>>2,e|=e>>4,e|=e>>8,e|=e>>16,e++,e};Qt.nearestPowerOfTwo=function(e){return Math.pow(2,Math.round(Math.log(e)/Math.LN2))};var Yn=Qt.isPowerOfTwo;function Zn(e){return Math.pow(2,Math.round(Math.log(e)/Math.LN2))}s(Zn,"nearestPowerOfTwo$1");function us(e,t){var r=Zn(e.width),n=Zn(e.height);t=t||document.createElement("canvas"),t.width=r,t.height=n;var i=t.getContext("2d");return i.drawImage(e.image,0,0,r,n),t}s(us,"convertTextureToPowerOfTwo$1");var K=R.extend(function(){return{image:null,pixels:null,mipmaps:[],convertToPOT:false}},{textureType:"texture2D",update:s(function(e){var t=e.gl;t.bindTexture(t.TEXTURE_2D,this._cache.get("webgl_texture")),this.updateCommon(e);var r=this.format,n=this.type,i=!!(this.convertToPOT&&!this.mipmaps.length&&this.image&&(this.wrapS===R.REPEAT||this.wrapT===R.REPEAT)&&this.NPOT);t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,i?this.wrapS:this.getAvailableWrapS()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,i?this.wrapT:this.getAvailableWrapT()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,i?this.magFilter:this.getAvailableMagFilter()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,i?this.minFilter:this.getAvailableMinFilter());var a=e.getGLExtension("EXT_texture_filter_anisotropic");if(a&&this.anisotropic>1&&t.texParameterf(t.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,this.anisotropic),n===36193){var o=e.getGLExtension("OES_texture_half_float");o||(n=A.FLOAT)}if(this.mipmaps.length)for(var f=this.width,u=this.height,l=0;l<this.mipmaps.length;l++){var c=this.mipmaps[l];this._updateTextureData(t,c,l,f,u,r,n,false),f/=2,u/=2}else this._updateTextureData(t,this,0,this.width,this.height,r,n,i),this.useMipmap&&(!this.NPOT||i)&&t.generateMipmap(t.TEXTURE_2D);t.bindTexture(t.TEXTURE_2D,null)},"update"),_updateTextureData:s(function(e,t,r,n,i,a,o,f){if(t.image){var u=t.image;f&&(this._potCanvas=us(this,this._potCanvas),u=this._potCanvas),e.texImage2D(e.TEXTURE_2D,r,a,a,o,u)}else a<=R.COMPRESSED_RGBA_S3TC_DXT5_EXT&&a>=R.COMPRESSED_RGB_S3TC_DXT1_EXT?e.compressedTexImage2D(e.TEXTURE_2D,r,a,n,i,0,t.pixels):e.texImage2D(e.TEXTURE_2D,r,a,n,i,0,a,o,t.pixels)},"_updateTextureData"),generateMipmap:s(function(e){var t=e.gl;this.useMipmap&&!this.NPOT&&(t.bindTexture(t.TEXTURE_2D,this._cache.get("webgl_texture")),t.generateMipmap(t.TEXTURE_2D))},"generateMipmap"),isPowerOfTwo:s(function(){return Yn(this.width)&&Yn(this.height)},"isPowerOfTwo"),isRenderable:s(function(){return this.image?this.image.width>0&&this.image.height>0:!!(this.width&&this.height)},"isRenderable"),bind:s(function(e){e.gl.bindTexture(e.gl.TEXTURE_2D,this.getWebGLTexture(e))},"bind"),unbind:s(function(e){e.gl.bindTexture(e.gl.TEXTURE_2D,null)},"unbind"),load:s(function(e,t){var r=J.createImage();t&&(r.crossOrigin=t);var n=this;return r.onload=function(){n.dirty(),n.trigger("success",n)},r.onerror=function(){n.trigger("error",n)},r.src=e,this.image=r,this},"load")});Object.defineProperty(K.prototype,"width",{get:s(function(){return this.image?this.image.width:this._width},"get"),set:s(function(e){this.image?console.warn("Texture from image can't set width"):(this._width!==e&&this.dirty(),this._width=e)},"set")});Object.defineProperty(K.prototype,"height",{get:s(function(){return this.image?this.image.height:this._height},"get"),set:s(function(e){this.image?console.warn("Texture from image can't set height"):(this._height!==e&&this.dirty(),this._height=e)},"set")});function Di(e){return{byte:J.Int8Array,ubyte:J.Uint8Array,short:J.Int16Array,ushort:J.Uint16Array}[e]||J.Float32Array}s(Di,"getArrayCtorByType");function Br(e){return"attr_"+e}s(Br,"makeAttrKey");function Mt(e,t,r,n){switch(this.name=e,this.type=t,this.size=r,this.semantic=n||"",this.value=null,r){case 1:this.get=function(i){return this.value[i]},this.set=function(i,a){this.value[i]=a},this.copy=function(i,a){this.value[i]=this.value[i]};break;case 2:this.get=function(i,a){var o=this.value;return a[0]=o[i*2],a[1]=o[i*2+1],a},this.set=function(i,a){var o=this.value;o[i*2]=a[0],o[i*2+1]=a[1]},this.copy=function(i,a){var o=this.value;a*=2,i*=2,o[i]=o[a],o[i+1]=o[a+1]};break;case 3:this.get=function(i,a){var o=i*3,f=this.value;return a[0]=f[o],a[1]=f[o+1],a[2]=f[o+2],a},this.set=function(i,a){var o=i*3,f=this.value;f[o]=a[0],f[o+1]=a[1],f[o+2]=a[2]},this.copy=function(i,a){var o=this.value;a*=3,i*=3,o[i]=o[a],o[i+1]=o[a+1],o[i+2]=o[a+2]};break;case 4:this.get=function(i,a){var o=this.value,f=i*4;return a[0]=o[f],a[1]=o[f+1],a[2]=o[f+2],a[3]=o[f+3],a},this.set=function(i,a){var o=this.value,f=i*4;o[f]=a[0],o[f+1]=a[1],o[f+2]=a[2],o[f+3]=a[3]},this.copy=function(i,a){var o=this.value;a*=4,i*=4,o[i]=o[a],o[i+1]=o[a+1],o[i+2]=o[a+2],o[i+3]=o[a+3]}}}s(Mt,"Attribute$1");Mt.prototype.init=function(e){if(!this.value||this.value.length!==e*this.size){var t=Di(this.type);this.value=new t(e*this.size)}};Mt.prototype.fromArray=function(e){var t=Di(this.type),r;if(e[0]&&e[0].length){var n=0,i=this.size;r=new t(e.length*i);for(var a=0;a<e.length;a++)for(var o=0;o<i;o++)r[n++]=e[a][o]}else r=new t(e);this.value=r};Mt.prototype.clone=function(e){var t=new Mt(this.name,this.type,this.size,this.semantic);return e&&console.warn("todo"),t};function Oi(e,t,r,n,i){this.name=e,this.type=t,this.buffer=r,this.size=n,this.semantic=i,this.symbol="",this.needsRemove=false}s(Oi,"AttributeBuffer");function Ii(e){this.buffer=e,this.count=0}s(Ii,"IndicesBuffer");var Pe=Ae.extend(function(){return{attributes:{},indices:null,dynamic:true,_enabledAttributes:null,__used:0}},function(){this._cache=new Ct,this._attributeList=Object.keys(this.attributes),this.__vaoCache={}},{mainAttribute:"",pick:null,pickByRay:null,dirty:s(function(){for(var e=this.getEnabledAttributes(),t=0;t<e.length;t++)this.dirtyAttribute(e[t]);this.dirtyIndices(),this._enabledAttributes=null,this._cache.dirty("any")},"dirty"),dirtyIndices:s(function(){this._cache.dirtyAll("indices")},"dirtyIndices"),dirtyAttribute:s(function(e){this._cache.dirtyAll(Br(e)),this._cache.dirtyAll("attributes")},"dirtyAttribute"),getTriangleIndices:s(function(e,t){if(e<this.triangleCount&&e>=0){t||(t=[]);var r=this.indices;return t[0]=r[e*3],t[1]=r[e*3+1],t[2]=r[e*3+2],t}},"getTriangleIndices"),setTriangleIndices:s(function(e,t){var r=this.indices;r[e*3]=t[0],r[e*3+1]=t[1],r[e*3+2]=t[2]},"setTriangleIndices"),isUseIndices:s(function(){return!!this.indices},"isUseIndices"),initIndicesFromArray:s(function(e){var t,r=this.vertexCount>65535?J.Uint32Array:J.Uint16Array;if(e[0]&&e[0].length){var n=0,i=3;t=new r(e.length*i);for(var a=0;a<e.length;a++)for(var o=0;o<i;o++)t[n++]=e[a][o]}else t=new r(e);this.indices=t},"initIndicesFromArray"),createAttribute:s(function(e,t,r,n){var i=new Mt(e,t,r,n);return this.attributes[e]&&this.removeAttribute(e),this.attributes[e]=i,this._attributeList.push(e),i},"createAttribute"),removeAttribute:s(function(e){var t=this._attributeList,r=t.indexOf(e);return r>=0?(t.splice(r,1),delete this.attributes[e],true):false},"removeAttribute"),getAttribute:s(function(e){return this.attributes[e]},"getAttribute"),getEnabledAttributes:s(function(){var e=this._enabledAttributes,t=this._attributeList;if(e)return e;for(var r=[],n=this.vertexCount,i=0;i<t.length;i++){var a=t[i],o=this.attributes[a];o.value&&o.value.length===n*o.size&&r.push(a)}return this._enabledAttributes=r,r},"getEnabledAttributes"),getBufferChunks:s(function(e){var t=this._cache;t.use(e.__uid__);var r=t.isDirty("attributes"),n=t.isDirty("indices");if(r||n){this._updateBuffer(e.gl,r,n);for(var i=this.getEnabledAttributes(),a=0;a<i.length;a++)t.fresh(Br(i[a]));t.fresh("attributes"),t.fresh("indices")}return t.fresh("any"),t.get("chunks")},"getBufferChunks"),_updateBuffer:s(function(e,t,r){var n=this._cache,i=n.get("chunks"),a=false;i||(i=[],i[0]={attributeBuffers:[],indicesBuffer:null},n.put("chunks",i),a=true);var o=i[0],f=o.attributeBuffers,u=o.indicesBuffer;if(t||a){var l=this.getEnabledAttributes(),c={};if(!a)for(var h=0;h<f.length;h++)c[f[h].name]=f[h];for(var v=0;v<l.length;v++){var d=l[v],p=this.attributes[d],m;a||(m=c[d]);var _;m?_=m.buffer:_=e.createBuffer(),n.isDirty(Br(d))&&(e.bindBuffer(e.ARRAY_BUFFER,_),e.bufferData(e.ARRAY_BUFFER,p.value,this.dynamic?e.DYNAMIC_DRAW:e.STATIC_DRAW)),f[v]=new Oi(d,p.type,_,p.size,p.semantic)}for(var h=v;h<f.length;h++)e.deleteBuffer(f[h].buffer);f.length=v}this.isUseIndices()&&(r||a)&&(u||(u=new Ii(e.createBuffer()),o.indicesBuffer=u),u.count=this.indices.length,e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,u.buffer),e.bufferData(e.ELEMENT_ARRAY_BUFFER,this.indices,this.dynamic?e.DYNAMIC_DRAW:e.STATIC_DRAW))},"_updateBuffer"),dispose:s(function(e){var t=this._cache;t.use(e.__uid__);var r=t.get("chunks");if(r)for(var n=0;n<r.length;n++){for(var i=r[n],a=0;a<i.attributeBuffers.length;a++){var o=i.attributeBuffers[a];e.gl.deleteBuffer(o.buffer)}i.indicesBuffer&&e.gl.deleteBuffer(i.indicesBuffer.buffer)}if(this.__vaoCache){var f=e.getGLExtension("OES_vertex_array_object");for(var u in this.__vaoCache){var l=this.__vaoCache[u].vao;l&&f.deleteVertexArrayOES(l)}}this.__vaoCache={},t.deleteContext(e.__uid__)},"dispose")});Object.defineProperty&&(Object.defineProperty(Pe.prototype,"vertexCount",{enumerable:false,get:s(function(){var e=this.attributes[this.mainAttribute];return e||(e=this.attributes[this._attributeList[0]]),!e||!e.value?0:e.value.length/e.size},"get")}),Object.defineProperty(Pe.prototype,"triangleCount",{enumerable:false,get:s(function(){var e=this.indices;return e?e.length/3:0},"get")}));Pe.STATIC_DRAW=A.STATIC_DRAW;Pe.DYNAMIC_DRAW=A.DYNAMIC_DRAW;Pe.STREAM_DRAW=A.STREAM_DRAW;Pe.AttributeBuffer=Oi;Pe.IndicesBuffer=Ii;Pe.Attribute=Mt;var be=g.create,xt=g.add,at=g.set,We=Pe.Attribute,ne=Pe.extend(function(){return{attributes:{position:new We("position","float",3,"POSITION"),texcoord0:new We("texcoord0","float",2,"TEXCOORD_0"),texcoord1:new We("texcoord1","float",2,"TEXCOORD_1"),normal:new We("normal","float",3,"NORMAL"),tangent:new We("tangent","float",4,"TANGENT"),color:new We("color","float",4,"COLOR"),weight:new We("weight","float",3,"WEIGHT"),joint:new We("joint","float",4,"JOINT"),barycentric:new We("barycentric","float",3,null)},boundingBox:null}},{mainAttribute:"position",updateBoundingBox:s(function(){var e=this.boundingBox;e||(e=this.boundingBox=new Te);var t=this.attributes.position.value;if(t&&t.length){var r=e.min,n=e.max,i=r.array,a=n.array;g.set(i,t[0],t[1],t[2]),g.set(a,t[0],t[1],t[2]);for(var o=3;o<t.length;){var f=t[o++],u=t[o++],l=t[o++];f<i[0]&&(i[0]=f),u<i[1]&&(i[1]=u),l<i[2]&&(i[2]=l),f>a[0]&&(a[0]=f),u>a[1]&&(a[1]=u),l>a[2]&&(a[2]=l)}r._dirty=true,n._dirty=true}},"updateBoundingBox"),generateVertexNormals:s(function(){if(this.vertexCount){var e=this.indices,t=this.attributes,r=t.position.value,n=t.normal.value;if(!n||n.length!==r.length)n=t.normal.value=new J.Float32Array(r.length);else for(var i=0;i<n.length;i++)n[i]=0;for(var a=be(),o=be(),f=be(),u=be(),l=be(),c=be(),h=e?e.length:this.vertexCount,v,d,p,m=0;m<h;){e?(v=e[m++],d=e[m++],p=e[m++]):(v=m++,d=m++,p=m++),at(a,r[v*3],r[v*3+1],r[v*3+2]),at(o,r[d*3],r[d*3+1],r[d*3+2]),at(f,r[p*3],r[p*3+1],r[p*3+2]),g.sub(u,a,o),g.sub(l,o,f),g.cross(c,u,l);for(var i=0;i<3;i++)n[v*3+i]=n[v*3+i]+c[i],n[d*3+i]=n[d*3+i]+c[i],n[p*3+i]=n[p*3+i]+c[i]}for(var i=0;i<n.length;)at(c,n[i],n[i+1],n[i+2]),g.normalize(c,c),n[i++]=c[0],n[i++]=c[1],n[i++]=c[2];this.dirty()}},"generateVertexNormals"),generateFaceNormals:s(function(){if(this.vertexCount){this.isUniqueVertex()||this.generateUniqueVertex();var e=this.indices,t=this.attributes,r=t.position.value,n=t.normal.value,i=be(),a=be(),o=be(),f=be(),u=be(),l=be();n||(n=t.normal.value=new Float32Array(r.length));for(var c=e?e.length:this.vertexCount,h,v,d,p=0;p<c;){e?(h=e[p++],v=e[p++],d=e[p++]):(h=p++,v=p++,d=p++),at(i,r[h*3],r[h*3+1],r[h*3+2]),at(a,r[v*3],r[v*3+1],r[v*3+2]),at(o,r[d*3],r[d*3+1],r[d*3+2]),g.sub(f,i,a),g.sub(u,a,o),g.cross(l,f,u),g.normalize(l,l);for(var m=0;m<3;m++)n[h*3+m]=l[m],n[v*3+m]=l[m],n[d*3+m]=l[m]}this.dirty()}},"generateFaceNormals"),generateTangents:s(function(){if(this.vertexCount){var e=this.vertexCount,t=this.attributes;t.tangent.value||(t.tangent.value=new Float32Array(e*4));var r=t.texcoord0.value,n=t.position.value,i=t.tangent.value,a=t.normal.value;if(!r){console.warn("Geometry without texcoords can't generate tangents.");return}for(var o=[],f=[],u=0;u<e;u++)o[u]=[0,0,0],f[u]=[0,0,0];for(var l=[0,0,0],c=[0,0,0],h=this.indices,v=h?h.length:this.vertexCount,d,p,m,u=0;u<v;){h?(d=h[u++],p=h[u++],m=h[u++]):(d=u++,p=u++,m=u++);var _=r[d*2],y=r[p*2],E=r[m*2],T=r[d*2+1],x=r[p*2+1],S=r[m*2+1],M=n[d*3],F=n[p*3],N=n[m*3],U=n[d*3+1],G=n[p*3+1],B=n[m*3+1],k=n[d*3+2],W=n[p*3+2],z=n[m*3+2],X=F-M,j=N-M,Q=G-U,ie=B-U,me=W-k,we=z-k,he=y-_,ye=E-_,de=x-T,Se=S-T,Oe=1/(he*Se-de*ye);l[0]=(Se*X-de*j)*Oe,l[1]=(Se*Q-de*ie)*Oe,l[2]=(Se*me-de*we)*Oe,c[0]=(he*j-ye*X)*Oe,c[1]=(he*ie-ye*Q)*Oe,c[2]=(he*we-ye*me)*Oe,xt(o[d],o[d],l),xt(o[p],o[p],l),xt(o[m],o[m],l),xt(f[d],f[d],c),xt(f[p],f[p],c),xt(f[m],f[m],c)}for(var Re=be(),Rt=be(),ke=be(),u=0;u<e;u++){ke[0]=a[u*3],ke[1]=a[u*3+1],ke[2]=a[u*3+2];var mt=o[u];g.scale(Re,ke,g.dot(ke,mt)),g.sub(Re,mt,Re),g.normalize(Re,Re),g.cross(Rt,ke,mt),i[u*4]=Re[0],i[u*4+1]=Re[1],i[u*4+2]=Re[2],i[u*4+3]=g.dot(Rt,f[u])<0?-1:1}this.dirty()}},"generateTangents"),isUniqueVertex:s(function(){return this.isUseIndices()?this.vertexCount===this.indices.length:true},"isUniqueVertex"),generateUniqueVertex:s(function(){if(!(!this.vertexCount||!this.indices)){this.indices.length>65535&&(this.indices=new J.Uint32Array(this.indices));for(var e=this.attributes,t=this.indices,r=this.getEnabledAttributes(),n={},i=0;i<r.length;i++){var a=r[i];n[a]=e[a].value,e[a].init(this.indices.length)}for(var o=0,f=0;f<t.length;f++){for(var u=t[f],i=0;i<r.length;i++)for(var a=r[i],l=e[a].value,c=e[a].size,h=0;h<c;h++)l[o*c+h]=n[a][u*c+h];t[f]=o,o++}this.dirty()}},"generateUniqueVertex"),generateBarycentric:s(function(){if(this.vertexCount){this.isUniqueVertex()||this.generateUniqueVertex();var e=this.attributes,t=e.barycentric.value,r=this.indices;if(!(t&&t.length===r.length*3)){t=e.barycentric.value=new Float32Array(r.length*3);for(var n=0;n<(r?r.length:this.vertexCount/3);)for(var i=0;i<3;i++){var a=r?r[n++]:n*3+i;t[a*3+i]=1}this.dirty()}}},"generateBarycentric"),applyTransform:s(function(e){var t=this.attributes,r=t.position.value,n=t.normal.value,i=t.tangent.value;e=e.array;var a=C.create();C.invert(a,e),C.transpose(a,a);var o=g.transformMat4,f=g.forEach;f(r,3,0,null,o,e),n&&f(n,3,0,null,o,a),i&&f(i,4,0,null,o,a),this.boundingBox&&this.updateBoundingBox()},"applyTransform"),dispose:s(function(e){var t=this._cache;t.use(e.__uid__);var r=t.get("chunks");if(r)for(var n=0;n<r.length;n++){for(var i=r[n],a=0;a<i.attributeBuffers.length;a++){var o=i.attributeBuffers[a];e.gl.deleteBuffer(o.buffer)}i.indicesBuffer&&e.gl.deleteBuffer(i.indicesBuffer.buffer)}if(this.__vaoCache){var f=e.getGLExtension("OES_vertex_array_object");for(var u in this.__vaoCache){var l=this.__vaoCache[u].vao;l&&f.deleteVertexArrayOES(l)}}this.__vaoCache={},t.deleteContext(e.__uid__)},"dispose")});ne.STATIC_DRAW=Pe.STATIC_DRAW;ne.DYNAMIC_DRAW=Pe.DYNAMIC_DRAW;ne.STREAM_DRAW=Pe.STREAM_DRAW;ne.AttributeBuffer=Pe.AttributeBuffer;ne.IndicesBuffer=Pe.IndicesBuffer;ne.Attribute=We;const ls=`vec3 calcAmbientSHLight(int idx, vec3 N) {
 int offset = 9 * idx;
 return ambientSHLightCoefficients[0]
 + ambientSHLightCoefficients[1] * N.x
 + ambientSHLightCoefficients[2] * N.y
 + ambientSHLightCoefficients[3] * N.z
 + ambientSHLightCoefficients[4] * N.x * N.z
 + ambientSHLightCoefficients[5] * N.z * N.y
 + ambientSHLightCoefficients[6] * N.y * N.x
 + ambientSHLightCoefficients[7] * (3.0 * N.z * N.z - 1.0)
 + ambientSHLightCoefficients[8] * (N.x * N.x - N.y * N.y);
}`;var ze="uniform vec3 ",Bt="uniform float ",Tt="@export clay.header.",Et="@end",xe=":unconfigurable;";const cs=[Tt+"directional_light",ze+"directionalLightDirection[DIRECTIONAL_LIGHT_COUNT]"+xe,ze+"directionalLightColor[DIRECTIONAL_LIGHT_COUNT]"+xe,Et,Tt+"ambient_light",ze+"ambientLightColor[AMBIENT_LIGHT_COUNT]"+xe,Et,Tt+"ambient_sh_light",ze+"ambientSHLightColor[AMBIENT_SH_LIGHT_COUNT]"+xe,ze+"ambientSHLightCoefficients[AMBIENT_SH_LIGHT_COUNT * 9]"+xe,ls,Et,Tt+"ambient_cubemap_light",ze+"ambientCubemapLightColor[AMBIENT_CUBEMAP_LIGHT_COUNT]"+xe,"uniform samplerCube ambientCubemapLightCubemap[AMBIENT_CUBEMAP_LIGHT_COUNT]"+xe,"uniform sampler2D ambientCubemapLightBRDFLookup[AMBIENT_CUBEMAP_LIGHT_COUNT]"+xe,Et,Tt+"point_light",ze+"pointLightPosition[POINT_LIGHT_COUNT]"+xe,Bt+"pointLightRange[POINT_LIGHT_COUNT]"+xe,ze+"pointLightColor[POINT_LIGHT_COUNT]"+xe,Et,Tt+"spot_light",ze+"spotLightPosition[SPOT_LIGHT_COUNT]"+xe,ze+"spotLightDirection[SPOT_LIGHT_COUNT]"+xe,Bt+"spotLightRange[SPOT_LIGHT_COUNT]"+xe,Bt+"spotLightUmbraAngleCosine[SPOT_LIGHT_COUNT]"+xe,Bt+"spotLightPenumbraAngleCosine[SPOT_LIGHT_COUNT]"+xe,Bt+"spotLightFalloffFactor[SPOT_LIGHT_COUNT]"+xe,ze+"spotLightColor[SPOT_LIGHT_COUNT]"+xe,Et].join(`
`);I.import(cs);var Ve=je.extend(function(){return{color:[1,1,1],intensity:1,castShadow:true,shadowResolution:512,group:0}},{type:"",clone:s(function(){var e=je.prototype.clone.call(this);return e.color=Array.prototype.slice.call(this.color),e.intensity=this.intensity,e.castShadow=this.castShadow,e.shadowResolution=this.shadowResolution,e},"clone")}),Vt=s(function(e,t){this.normal=e||new w(0,1,0),this.distance=t||0},"Plane$1");Vt.prototype={constructor:Vt,distanceToPoint:s(function(e){return g.dot(e.array,this.normal.array)-this.distance},"distanceToPoint"),projectPoint:s(function(e,t){t||(t=new w);var r=this.distanceToPoint(e);return g.scaleAndAdd(t.array,e.array,this.normal.array,-r),t._dirty=true,t},"projectPoint"),normalize:s(function(){var e=1/g.len(this.normal.array);g.scale(this.normal.array,e),this.distance*=e},"normalize"),intersectFrustum:s(function(e){for(var t=e.vertices,r=this.normal.array,n=g.dot(t[0].array,r)>this.distance,i=1;i<8;i++)if(g.dot(t[i].array,r)>this.distance!=n)return true},"intersectFrustum"),intersectLine:function(){var e=g.create();return function(t,r,n){var i=this.distanceToPoint(t),a=this.distanceToPoint(r);if(i>0&&a>0||i<0&&a<0)return null;var o=this.normal.array,f=this.distance,u=t.array;g.sub(e,r.array,t.array),g.normalize(e,e);var l=g.dot(o,e);if(l===0)return null;n||(n=new w);var c=(g.dot(o,u)-f)/l;return g.scaleAndAdd(n.array,u,e,-c),n._dirty=true,n}}(),applyTransform:function(){var e=C.create(),t=b.create(),r=b.create();return r[3]=1,function(n){n=n.array,g.scale(r,this.normal.array,this.distance),b.transformMat4(r,r,n),this.distance=g.dot(r,this.normal.array),C.invert(e,n),C.transpose(e,e),t[3]=0,g.copy(t,this.normal.array),b.transformMat4(t,t,e),g.copy(this.normal.array,t)}}(),copy:s(function(e){g.copy(this.normal.array,e.normal.array),this.normal._dirty=true,this.distance=e.distance},"copy"),clone:s(function(){var e=new Vt;return e.copy(this),e},"clone")};var le=g.set,Kn=g.copy,Qn=g.transformMat4,Fr=Math.min,Ur=Math.max,Tr=s(function(){this.planes=[];for(var e=0;e<6;e++)this.planes.push(new Vt);this.boundingBox=new Te,this.vertices=[];for(var e=0;e<8;e++)this.vertices[e]=g.fromValues(0,0,0)},"Frustum");Tr.prototype={setFromProjection:s(function(e){var t=this.planes,r=e.array,n=r[0],i=r[1],a=r[2],o=r[3],f=r[4],u=r[5],l=r[6],c=r[7],h=r[8],v=r[9],d=r[10],p=r[11],m=r[12],_=r[13],y=r[14],E=r[15];le(t[0].normal.array,o-n,c-f,p-h),t[0].distance=-(E-m),t[0].normalize(),le(t[1].normal.array,o+n,c+f,p+h),t[1].distance=-(E+m),t[1].normalize(),le(t[2].normal.array,o+i,c+u,p+v),t[2].distance=-(E+_),t[2].normalize(),le(t[3].normal.array,o-i,c-u,p-v),t[3].distance=-(E-_),t[3].normalize(),le(t[4].normal.array,o-a,c-l,p-d),t[4].distance=-(E-y),t[4].normalize(),le(t[5].normal.array,o+a,c+l,p+d),t[5].distance=-(E+y),t[5].normalize();var T=this.boundingBox,x=this.vertices;if(E===0){var S=u/n,M=-y/(d-1),F=-y/(d+1),N=-F/u,U=-M/u;T.min.set(-N*S,-N,F),T.max.set(N*S,N,M),le(x[0],-N*S,-N,F),le(x[1],-N*S,N,F),le(x[2],N*S,-N,F),le(x[3],N*S,N,F),le(x[4],-U*S,-U,M),le(x[5],-U*S,U,M),le(x[6],U*S,-U,M),le(x[7],U*S,U,M)}else{var G=(-1-m)/n,B=(1-m)/n,k=(1-_)/u,W=(-1-_)/u,z=(-1-y)/d,X=(1-y)/d;T.min.set(Math.min(G,B),Math.min(W,k),Math.min(X,z)),T.max.set(Math.max(B,G),Math.max(k,W),Math.max(z,X));var j=T.min.array,Q=T.max.array;le(x[0],j[0],j[1],j[2]),le(x[1],j[0],Q[1],j[2]),le(x[2],Q[0],j[1],j[2]),le(x[3],Q[0],Q[1],j[2]),le(x[4],j[0],j[1],Q[2]),le(x[5],j[0],Q[1],Q[2]),le(x[6],Q[0],j[1],Q[2]),le(x[7],Q[0],Q[1],Q[2])}},"setFromProjection"),getTransformedBoundingBox:function(){var e=g.create();return function(t,r){var n=this.vertices,i=r.array,a=t.min,o=t.max,f=a.array,u=o.array,l=n[0];Qn(e,l,i),Kn(f,e),Kn(u,e);for(var c=1;c<8;c++)l=n[c],Qn(e,l,i),f[0]=Fr(e[0],f[0]),f[1]=Fr(e[1],f[1]),f[2]=Fr(e[2],f[2]),u[0]=Ur(e[0],u[0]),u[1]=Ur(e[1],u[1]),u[2]=Ur(e[2],u[2]);return a._dirty=true,o._dirty=true,t}}()};var zr=1e-5,dt=s(function(e,t){this.origin=e||new w,this.direction=t||new w},"Ray");dt.prototype={constructor:dt,intersectPlane:s(function(e,t){var r=e.normal.array,n=e.distance,i=this.origin.array,a=this.direction.array,o=g.dot(r,a);if(o===0)return null;t||(t=new w);var f=(g.dot(r,i)-n)/o;return g.scaleAndAdd(t.array,i,a,-f),t._dirty=true,t},"intersectPlane"),mirrorAgainstPlane:s(function(e){var t=g.dot(e.normal.array,this.direction.array);g.scaleAndAdd(this.direction.array,this.direction.array,e.normal.array,-t*2),this.direction._dirty=true},"mirrorAgainstPlane"),distanceToPoint:function(){var e=g.create();return function(t){g.sub(e,t,this.origin.array);var r=g.dot(e,this.direction.array);if(r<0)return g.distance(this.origin.array,t);var n=g.lenSquared(e);return Math.sqrt(n-r*r)}}(),intersectSphere:function(){var e=g.create();return function(t,r,n){var i=this.origin.array,a=this.direction.array;t=t.array,g.sub(e,t,i);var o=g.dot(e,a),f=g.squaredLength(e),u=f-o*o,l=r*r;if(!(u>l)){var c=Math.sqrt(l-u),h=o-c,v=o+c;return n||(n=new w),h<0?v<0?null:(g.scaleAndAdd(n.array,i,a,v),n):(g.scaleAndAdd(n.array,i,a,h),n)}}}(),intersectBoundingBox:s(function(e,t){var r=this.direction.array,n=this.origin.array,i=e.min.array,a=e.max.array,o=1/r[0],f=1/r[1],u=1/r[2],l,c,h,v,d,p;if(o>=0?(l=(i[0]-n[0])*o,c=(a[0]-n[0])*o):(c=(i[0]-n[0])*o,l=(a[0]-n[0])*o),f>=0?(h=(i[1]-n[1])*f,v=(a[1]-n[1])*f):(v=(i[1]-n[1])*f,h=(a[1]-n[1])*f),l>v||h>c||((h>l||l!==l)&&(l=h),(v<c||c!==c)&&(c=v),u>=0?(d=(i[2]-n[2])*u,p=(a[2]-n[2])*u):(p=(i[2]-n[2])*u,d=(a[2]-n[2])*u),l>p||d>c)||((d>l||l!==l)&&(l=d),(p<c||c!==c)&&(c=p),c<0))return null;var m=l>=0?l:c;return t||(t=new w),g.scaleAndAdd(t.array,n,r,m),t},"intersectBoundingBox"),intersectTriangle:function(){var e=g.create(),t=g.create(),r=g.create(),n=g.create();return function(i,a,o,f,u,l){var c=this.direction.array,h=this.origin.array;i=i.array,a=a.array,o=o.array,g.sub(e,a,i),g.sub(t,o,i),g.cross(n,t,c);var v=g.dot(e,n);if(f){if(v>-zr)return null}else if(v>-zr&&v<zr)return null;g.sub(r,h,i);var d=g.dot(n,r)/v;if(d<0||d>1)return null;g.cross(n,e,r);var p=g.dot(c,n)/v;if(p<0||p>1||d+p>1)return null;g.cross(n,e,t);var m=-g.dot(r,n)/v;return m<0?null:(u||(u=new w),l&&w.set(l,1-d-p,d,p),g.scaleAndAdd(u.array,h,c,m),u)}}(),applyTransform:s(function(e){w.add(this.direction,this.direction,this.origin),w.transformMat4(this.origin,this.origin,e),w.transformMat4(this.direction,this.direction,e),w.sub(this.direction,this.direction,this.origin),w.normalize(this.direction,this.direction)},"applyTransform"),copy:s(function(e){w.copy(this.origin,e.origin),w.copy(this.direction,e.direction)},"copy"),clone:s(function(){var e=new dt;return e.copy(this),e},"clone")};var Lt=je.extend(function(){return{projectionMatrix:new O,invProjectionMatrix:new O,viewMatrix:new O,frustum:new Tr}},function(){this.update(true)},{update:s(function(e){je.prototype.update.call(this,e),O.invert(this.viewMatrix,this.worldTransform),this.updateProjectionMatrix(),O.invert(this.invProjectionMatrix,this.projectionMatrix),this.frustum.setFromProjection(this.projectionMatrix)},"update"),setViewMatrix:s(function(e){O.copy(this.viewMatrix,e),O.invert(this.worldTransform,e),this.decomposeWorldTransform()},"setViewMatrix"),decomposeProjectionMatrix:s(function(){},"decomposeProjectionMatrix"),setProjectionMatrix:s(function(e){O.copy(this.projectionMatrix,e),O.invert(this.invProjectionMatrix,e),this.decomposeProjectionMatrix()},"setProjectionMatrix"),updateProjectionMatrix:s(function(){},"updateProjectionMatrix"),castRay:function(){var e=b.create();return function(t,r){var n=r!==void 0?r:new dt,i=t.array[0],a=t.array[1];return b.set(e,i,a,-1,1),b.transformMat4(e,e,this.invProjectionMatrix.array),b.transformMat4(e,e,this.worldTransform.array),g.scale(n.origin.array,e,1/e[3]),b.set(e,i,a,1,1),b.transformMat4(e,e,this.invProjectionMatrix.array),b.transformMat4(e,e,this.worldTransform.array),g.scale(e,e,1/e[3]),g.sub(n.direction.array,e,n.origin.array),g.normalize(n.direction.array,n.direction.array),n.direction._dirty=true,n.origin._dirty=true,n}}()}),hs=C.create(),Jn=C.create(),Hr={};function ds(e){var t=[],r=Object.keys(e);r.sort();for(var n=0;n<r.length;n++){var i=r[n];t.push(i+" "+e[i])}var a=t.join(`
`);if(Hr[a])return Hr[a];var o=ce.genGUID();return Hr[a]=o,o}s(ds,"getProgramKey");function Er(){this.opaque=[],this.transparent=[],this._opaqueCount=0,this._transparentCount=0}s(Er,"RenderList");Er.prototype.startCount=function(){this._opaqueCount=0,this._transparentCount=0};Er.prototype.add=function(e,t){t?this.transparent[this._transparentCount++]=e:this.opaque[this._opaqueCount++]=e};Er.prototype.endCount=function(){this.transparent.length=this._transparentCount,this.opaque.length=this._opaqueCount};var it=je.extend(function(){return{material:null,lights:[],viewBoundingBoxLastFrame:new Te,shadowUniforms:{},_cameraList:[],_lightUniforms:{},_previousLightNumber:{},_lightNumber:{},_lightProgramKeys:{},_nodeRepository:{},_renderLists:new pt(20)}},function(){this._scene=this},{addToScene:s(function(e){e instanceof Lt?(this._cameraList.length>0&&console.warn("Found multiple camera in one scene. Use the fist one."),this._cameraList.push(e)):e instanceof Ve&&this.lights.push(e),e.name&&(this._nodeRepository[e.name]=e)},"addToScene"),removeFromScene:s(function(e){var t;e instanceof Lt?(t=this._cameraList.indexOf(e),t>=0&&this._cameraList.splice(t,1)):e instanceof Ve&&(t=this.lights.indexOf(e),t>=0&&this.lights.splice(t,1)),e.name&&delete this._nodeRepository[e.name]},"removeFromScene"),getNode:s(function(e){return this._nodeRepository[e]},"getNode"),setMainCamera:s(function(e){var t=this._cameraList.indexOf(e);t>=0&&this._cameraList.splice(t,1),this._cameraList.unshift(e)},"setMainCamera"),getMainCamera:s(function(){return this._cameraList[0]},"getMainCamera"),getLights:s(function(){return this.lights},"getLights"),updateLights:s(function(){var e=this.lights;this._previousLightNumber=this._lightNumber;for(var t={},r=0;r<e.length;r++){var n=e[r];if(!n.invisible){var i=n.group;t[i]||(t[i]={}),t[i][n.type]=t[i][n.type]||0,t[i][n.type]++}}this._lightNumber=t;for(var a in t)this._lightProgramKeys[a]=ds(t[a]);this._updateLightUniforms()},"updateLights"),cloneNode:s(function(e){var t=e.clone(),r={};function n(i,a){r[i.__uid__]=a;for(var o=0;o<i._children.length;o++){var f=i._children[o],u=a._children[o];n(f,u)}}return s(n,"buildNodesMap"),n(e,t),t.traverse(function(i){i.skeleton&&(i.skeleton=i.skeleton.clone(r)),i.material&&(i.material=i.material.clone())}),t},"cloneNode"),updateRenderList:s(function(e,t){var r=e.__uid__,n=this._renderLists.get(r);n||(n=new Er,this._renderLists.put(r,n)),n.startCount(),t&&(this.viewBoundingBoxLastFrame.min.set(1/0,1/0,1/0),this.viewBoundingBoxLastFrame.max.set(-1/0,-1/0,-1/0));var i=this.material&&this.material.transparent||false;return this._doUpdateRenderList(this,e,i,n,t),n.endCount(),n},"updateRenderList"),getRenderList:s(function(e){return this._renderLists.get(e.__uid__)},"getRenderList"),_doUpdateRenderList:s(function(e,t,r,n,i){if(!e.invisible)for(var a=0;a<e._children.length;a++){var o=e._children[a];if(o.isRenderable()){var f=o.isSkinnedMesh()?hs:o.worldTransform.array,u=o.geometry;C.multiplyAffine(Jn,t.viewMatrix.array,f),(i&&!u.boundingBox||!this.isFrustumCulled(o,t,Jn))&&n.add(o,o.material.transparent||r)}o._children.length>0&&this._doUpdateRenderList(o,t,r,n,i)}},"_doUpdateRenderList"),isFrustumCulled:function(){var e=new Te,t=new O;return function(r,n,i){var a=r.boundingBox;if(a||(r.skeleton&&r.skeleton.boundingBox?a=r.skeleton.boundingBox:a=r.geometry.boundingBox),!a)return false;if(t.array=i,e.transformFrom(a,t),r.castShadow&&this.viewBoundingBoxLastFrame.union(e),r.frustumCulling){if(!e.intersectBoundingBox(n.frustum.boundingBox))return true;t.array=n.projectionMatrix.array,e.max.array[2]>0&&e.min.array[2]<0&&(e.max.array[2]=-1e-20),e.applyProjection(t);var o=e.min.array,f=e.max.array;if(f[0]<-1||o[0]>1||f[1]<-1||o[1]>1||f[2]<-1||o[2]>1)return true}return false}}(),_updateLightUniforms:s(function(){var e=this.lights;e.sort(vs);var t=this._lightUniforms;for(var r in t)for(var n in t[r])t[r][n].value.length=0;for(var i=0;i<e.length;i++){var a=e[i];if(!a.invisible){var r=a.group;for(var n in a.uniformTemplates){var o=a.uniformTemplates[n],f=o.value(a);if(f!=null){t[r]||(t[r]={}),t[r][n]||(t[r][n]={type:"",value:[]});var u=t[r][n];switch(u.type=o.type+"v",o.type){case"1i":case"1f":case"t":u.value.push(f);break;case"2f":case"3f":case"4f":for(var l=0;l<f.length;l++)u.value.push(f[l]);break;default:console.error("Unkown light uniform type "+o.type)}}}}}},"_updateLightUniforms"),getLightGroups:s(function(){var e=[];for(var t in this._lightNumber)e.push(t);return e},"getLightGroups"),getNumberChangedLightGroups:s(function(){var e=[];for(var t in this._lightNumber)this.isLightNumberChanged(t)&&e.push(t);return e},"getNumberChangedLightGroups"),isLightNumberChanged:s(function(e){var t=this._previousLightNumber,r=this._lightNumber;for(var n in r[e])if(!t[e]||r[e][n]!==t[e][n])return true;for(var n in t[e])if(!r[e]||r[e][n]!==t[e][n])return true;return false},"isLightNumberChanged"),getLightsNumbers:s(function(e){return this._lightNumber[e]},"getLightsNumbers"),getProgramKey:s(function(e){return this._lightProgramKeys[e]},"getProgramKey"),setLightUniforms:function(){function e(t,r,n){for(var i in t){var a=t[i];if(a.type==="tv"){if(!r.hasUniform(i))continue;for(var o=[],f=0;f<a.value.length;f++){var u=a.value[f],l=r.takeCurrentTextureSlot(n,u);o.push(l)}r.setUniform(n.gl,"1iv",i,o)}else r.setUniform(n.gl,a.type,i,a.value)}}return s(e,"setUniforms"),function(t,r,n){e(this._lightUniforms[r],t,n),e(this.shadowUniforms,t,n)}}(),dispose:s(function(){this.material=null,this._opaqueList=[],this._transparentList=[],this.lights=[],this._lightUniforms={},this._lightNumber={},this._nodeRepository={}},"dispose")});function vs(e,t){if(t.castShadow&&!e.castShadow)return true}s(vs,"lightSortFunc");var or=Qt.isPowerOfTwo,ps=["px","nx","py","ny","pz","nz"],vt=R.extend(function(){return{image:{px:null,nx:null,py:null,ny:null,pz:null,nz:null},pixels:{px:null,nx:null,py:null,ny:null,pz:null,nz:null},mipmaps:[]}},{textureType:"textureCube",update:s(function(e){var t=e.gl;t.bindTexture(t.TEXTURE_CUBE_MAP,this._cache.get("webgl_texture")),this.updateCommon(e);var r=this.format,n=this.type;t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_S,this.getAvailableWrapS()),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_T,this.getAvailableWrapT()),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MAG_FILTER,this.getAvailableMagFilter()),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MIN_FILTER,this.getAvailableMinFilter());var i=e.getGLExtension("EXT_texture_filter_anisotropic");if(i&&this.anisotropic>1&&t.texParameterf(t.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_ANISOTROPY_EXT,this.anisotropic),n===36193){var a=e.getGLExtension("OES_texture_half_float");a||(n=A.FLOAT)}if(this.mipmaps.length)for(var o=this.width,f=this.height,u=0;u<this.mipmaps.length;u++){var l=this.mipmaps[u];this._updateTextureData(t,l,u,o,f,r,n),o/=2,f/=2}else this._updateTextureData(t,this,0,this.width,this.height,r,n),!this.NPOT&&this.useMipmap&&t.generateMipmap(t.TEXTURE_CUBE_MAP);t.bindTexture(t.TEXTURE_CUBE_MAP,null)},"update"),_updateTextureData:s(function(e,t,r,n,i,a,o){for(var f=0;f<6;f++){var u=ps[f],l=t.image&&t.image[u];l?e.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+f,r,a,a,o,l):e.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+f,r,a,n,i,0,a,o,t.pixels&&t.pixels[u])}},"_updateTextureData"),generateMipmap:s(function(e){var t=e.gl;this.useMipmap&&!this.NPOT&&(t.bindTexture(t.TEXTURE_CUBE_MAP,this._cache.get("webgl_texture")),t.generateMipmap(t.TEXTURE_CUBE_MAP))},"generateMipmap"),bind:s(function(e){e.gl.bindTexture(e.gl.TEXTURE_CUBE_MAP,this.getWebGLTexture(e))},"bind"),unbind:s(function(e){e.gl.bindTexture(e.gl.TEXTURE_CUBE_MAP,null)},"unbind"),isPowerOfTwo:s(function(){return this.image.px?or(this.image.px.width)&&or(this.image.px.height):or(this.width)&&or(this.height)},"isPowerOfTwo"),isRenderable:s(function(){return this.image.px?wt(this.image.px)&&wt(this.image.nx)&&wt(this.image.py)&&wt(this.image.ny)&&wt(this.image.pz)&&wt(this.image.nz):!!(this.width&&this.height)},"isRenderable"),load:s(function(e,t){var r=0,n=this;return ce.each(e,function(i,a){var o=J.createImage();t&&(o.crossOrigin=t),o.onload=function(){r--,r===0&&(n.dirty(),n.trigger("success",n))},o.onerror=function(){r--},r++,o.src=i,n.image[a]=o}),this},"load")});Object.defineProperty(vt.prototype,"width",{get:s(function(){return this.image&&this.image.px?this.image.px.width:this._width},"get"),set:s(function(e){this.image&&this.image.px?console.warn("Texture from image can't set width"):(this._width!==e&&this.dirty(),this._width=e)},"set")});Object.defineProperty(vt.prototype,"height",{get:s(function(){return this.image&&this.image.px?this.image.px.height:this._height},"get"),set:s(function(e){this.image&&this.image.px?console.warn("Texture from image can't set height"):(this._height!==e&&this.dirty(),this._height=e)},"set")});function wt(e){return e.width>0&&e.height>0}s(wt,"isImageRenderable");var _e=Lt.extend({fov:50,aspect:1,near:.1,far:2e3},{updateProjectionMatrix:s(function(){var e=this.fov/180*Math.PI;this.projectionMatrix.perspective(e,this.aspect,this.near,this.far)},"updateProjectionMatrix"),decomposeProjectionMatrix:s(function(){var e=this.projectionMatrix.array,t=Math.atan(1/e[5])*2;this.fov=t/Math.PI*180,this.aspect=e[5]/e[0],this.near=e[14]/(e[10]-1),this.far=e[14]/(e[10]+1)},"decomposeProjectionMatrix"),clone:s(function(){var e=Lt.prototype.clone.call(this);return e.fov=this.fov,e.aspect=this.aspect,e.near=this.near,e.far=this.far,e},"clone")}),sr="framebuffer",Ke="renderbuffer",$n=Ke+"_width",ei=Ke+"_height",Gr=Ke+"_attached",Vr="depthtexture_attached",ot=A.FRAMEBUFFER,Ft=A.RENDERBUFFER,Ht=A.DEPTH_ATTACHMENT,Bi=A.COLOR_ATTACHMENT0,pe=Ae.extend({depthBuffer:true,viewport:null,_width:0,_height:0,_textures:null,_boundRenderer:null},function(){this._cache=new Ct,this._textures={}},{getTextureWidth:s(function(){return this._width},"getTextureWidth"),getTextureHeight:s(function(){return this._height},"getTextureHeight"),bind:s(function(e){if(e.__currentFrameBuffer){if(e.__currentFrameBuffer===this)return;console.warn("Renderer already bound with another framebuffer. Unbind it first")}e.__currentFrameBuffer=this;var t=e.gl;t.bindFramebuffer(ot,this._getFrameBufferGL(e)),this._boundRenderer=e;var r=this._cache;r.put("viewport",e.viewport);var n=false,i,a;for(var o in this._textures){n=true;var f=this._textures[o];f&&(i=f.texture.width,a=f.texture.height,this._doAttach(e,f.texture,o,f.target))}this._width=i,this._height=a,!n&&this.depthBuffer&&console.error("Must attach texture before bind, or renderbuffer may have incorrect width and height."),this.viewport?e.setViewport(this.viewport):e.setViewport(0,0,i,a,1);var u=r.get("attached_textures");if(u){for(var o in u)if(!this._textures[o]){var l=u[o];this._doDetach(t,o,l)}}if(!r.get(Vr)&&this.depthBuffer){r.miss(Ke)&&r.put(Ke,t.createRenderbuffer());var c=r.get(Ke);(i!==r.get($n)||a!==r.get(ei))&&(t.bindRenderbuffer(Ft,c),t.renderbufferStorage(Ft,t.DEPTH_COMPONENT16,i,a),r.put($n,i),r.put(ei,a),t.bindRenderbuffer(Ft,null)),r.get(Gr)||(t.framebufferRenderbuffer(ot,Ht,Ft,c),r.put(Gr,true))}},"bind"),unbind:s(function(e){e.__currentFrameBuffer=null;var t=e.gl;t.bindFramebuffer(ot,null),this._boundRenderer=null,this._cache.use(e.__uid__);var r=this._cache.get("viewport");r&&e.setViewport(r),this.updateMipmap(e)},"unbind"),updateMipmap:s(function(e){var t=e.gl;for(var r in this._textures){var n=this._textures[r];if(n){var i=n.texture;if(!i.NPOT&&i.useMipmap&&i.minFilter===R.LINEAR_MIPMAP_LINEAR){var a=i.textureType==="textureCube"?A.TEXTURE_CUBE_MAP:A.TEXTURE_2D;t.bindTexture(a,i.getWebGLTexture(e)),t.generateMipmap(a),t.bindTexture(a,null)}}}},"updateMipmap"),checkStatus:s(function(e){return e.checkFramebufferStatus(ot)},"checkStatus"),_getFrameBufferGL:s(function(e){var t=this._cache;return t.use(e.__uid__),t.miss(sr)&&t.put(sr,e.gl.createFramebuffer()),t.get(sr)},"_getFrameBufferGL"),attach:s(function(e,t,r){if(!e.width)throw new Error("The texture attached to color buffer is not a valid.");t=t||Bi,r=r||A.TEXTURE_2D;var n=this._boundRenderer,i=n&&n.gl,a;if(i){var o=this._cache;o.use(n.__uid__),a=o.get("attached_textures")}var f=this._textures[t];if(!(f&&f.target===r&&f.texture===e&&a&&a[t]!=null)){var u=true;n&&(u=this._doAttach(n,e,t,r),this.viewport||n.setViewport(0,0,e.width,e.height,1)),u&&(this._textures[t]=this._textures[t]||{},this._textures[t].texture=e,this._textures[t].target=r)}},"attach"),_doAttach:s(function(e,t,r,n){var i=e.gl,a=t.getWebGLTexture(e),o=this._cache.get("attached_textures");if(o&&o[r]){var f=o[r];if(f.texture===t&&f.target===n)return}r=+r;var u=true;if(r===Ht||r===A.DEPTH_STENCIL_ATTACHMENT){var l=e.getGLExtension("WEBGL_depth_texture");if(l||(console.error("Depth texture is not supported by the browser"),u=false),t.format!==A.DEPTH_COMPONENT&&t.format!==A.DEPTH_STENCIL&&(console.error("The texture attached to depth buffer is not a valid."),u=false),u){var c=this._cache.get(Ke);c&&(i.framebufferRenderbuffer(ot,Ht,Ft,null),i.deleteRenderbuffer(c),this._cache.put(Ke,false)),this._cache.put(Gr,false),this._cache.put(Vr,true)}}return i.framebufferTexture2D(ot,r,n,a,0),o||(o={},this._cache.put("attached_textures",o)),o[r]=o[r]||{},o[r].texture=t,o[r].target=n,u},"_doAttach"),_doDetach:s(function(e,t,r){e.framebufferTexture2D(ot,t,r,null,0);var n=this._cache.get("attached_textures");n&&n[t]&&(n[t]=null),(t===Ht||t===A.DEPTH_STENCIL_ATTACHMENT)&&this._cache.put(Vr,false)},"_doDetach"),detach:s(function(e,t){if(this._textures[e]=null,this._boundRenderer){var r=this._cache;r.use(this._boundRenderer.__uid__),this._doDetach(this._boundRenderer.gl,e,t)}},"detach"),dispose:s(function(e){var t=e.gl,r=this._cache;r.use(e.__uid__);var n=r.get(Ke);n&&t.deleteRenderbuffer(n);var i=r.get(sr);i&&t.deleteFramebuffer(i),r.deleteContext(e.__uid__),this._textures={}},"dispose")});pe.DEPTH_ATTACHMENT=Ht;pe.COLOR_ATTACHMENT0=Bi;pe.STENCIL_ATTACHMENT=A.STENCIL_ATTACHMENT;pe.DEPTH_STENCIL_ATTACHMENT=A.DEPTH_STENCIL_ATTACHMENT;var ms=["px","nx","py","ny","pz","nz"],dn=Ae.extend(function(){var e={position:new w,far:1e3,near:.1,texture:null,shadowMapPass:null},t=e._cameras={px:new _e({fov:90}),nx:new _e({fov:90}),py:new _e({fov:90}),ny:new _e({fov:90}),pz:new _e({fov:90}),nz:new _e({fov:90})};return t.px.lookAt(w.POSITIVE_X,w.NEGATIVE_Y),t.nx.lookAt(w.NEGATIVE_X,w.NEGATIVE_Y),t.py.lookAt(w.POSITIVE_Y,w.POSITIVE_Z),t.ny.lookAt(w.NEGATIVE_Y,w.NEGATIVE_Z),t.pz.lookAt(w.POSITIVE_Z,w.NEGATIVE_Y),t.nz.lookAt(w.NEGATIVE_Z,w.NEGATIVE_Y),e._frameBuffer=new pe,e},{getCamera:s(function(e){return this._cameras[e]},"getCamera"),render:s(function(e,t,r){var n=e.gl;r||t.update();for(var i=this.texture.width,a=2*Math.atan(i/(i-.5))/Math.PI*180,o=0;o<6;o++){var f=ms[o],u=this._cameras[f];if(w.copy(u.position,this.position),u.far=this.far,u.near=this.near,u.fov=a,this.shadowMapPass){u.update();var l=t.getBoundingBox();l.applyTransform(u.viewMatrix),t.viewBoundingBoxLastFrame.copy(l),this.shadowMapPass.render(e,t,u,true)}this._frameBuffer.attach(this.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+o),this._frameBuffer.bind(e),e.render(t,u,true),this._frameBuffer.unbind(e)}},"render"),dispose:s(function(e){this._frameBuffer.dispose(e)},"dispose")}),vn=ne.extend({dynamic:false,widthSegments:1,heightSegments:1},function(){this.build()},{build:s(function(){for(var e=this.heightSegments,t=this.widthSegments,r=this.attributes,n=[],i=[],a=[],o=[],f=0;f<=e;f++)for(var u=f/e,l=0;l<=t;l++){var c=l/t;if(n.push([2*c-1,2*u-1,0]),i&&i.push([c,u]),a&&a.push([0,0,1]),l<t&&f<e){var h=l+f*(t+1);o.push([h,h+1,h+t+1]),o.push([h+t+1,h+1,h+t+2])}}r.position.fromArray(n),r.texcoord0.fromArray(i),r.normal.fromArray(a),this.initIndicesFromArray(o),this.boundingBox=new Te,this.boundingBox.min.set(-1,-1,0),this.boundingBox.max.set(1,1,0)},"build")}),ue=new O,Fi=ne.extend({dynamic:false,widthSegments:1,heightSegments:1,depthSegments:1,inside:false},function(){this.build()},{build:s(function(){var e={px:At("px",this.depthSegments,this.heightSegments),nx:At("nx",this.depthSegments,this.heightSegments),py:At("py",this.widthSegments,this.depthSegments),ny:At("ny",this.widthSegments,this.depthSegments),pz:At("pz",this.widthSegments,this.heightSegments),nz:At("nz",this.widthSegments,this.heightSegments)},t=["position","texcoord0","normal"],r=0,n=0;for(var i in e)r+=e[i].vertexCount,n+=e[i].indices.length;for(var a=0;a<t.length;a++)this.attributes[t[a]].init(r);this.indices=new J.Uint16Array(n);var o=0,f=0;for(var i in e){for(var u=e[i],a=0;a<t.length;a++)for(var l=t[a],c=u.attributes[l].value,h=u.attributes[l].size,v=l==="normal",d=0;d<c.length;d++){var p=c[d];this.inside&&v&&(p=-p),this.attributes[l].value[d+h*f]=p}for(var m=u.indices.length,d=0;d<u.indices.length;d++)this.indices[d+o]=f+u.indices[this.inside?m-d-1:d];o+=u.indices.length,f+=u.vertexCount}this.boundingBox=new Te,this.boundingBox.max.set(1,1,1),this.boundingBox.min.set(-1,-1,-1)},"build")});function At(e,t,r){ue.identity();var n=new vn({widthSegments:t,heightSegments:r});switch(e){case"px":O.translate(ue,ue,w.POSITIVE_X),O.rotateY(ue,ue,Math.PI/2);break;case"nx":O.translate(ue,ue,w.NEGATIVE_X),O.rotateY(ue,ue,-Math.PI/2);break;case"py":O.translate(ue,ue,w.POSITIVE_Y),O.rotateX(ue,ue,-Math.PI/2);break;case"ny":O.translate(ue,ue,w.NEGATIVE_Y),O.rotateX(ue,ue,Math.PI/2);break;case"pz":O.translate(ue,ue,w.POSITIVE_Z);break;case"nz":O.translate(ue,ue,w.NEGATIVE_Z),O.rotateY(ue,ue,Math.PI);break}return n.applyTransform(ue),n}s(At,"createPlane");const _s=`@export clay.skybox.vertex
#define SHADER_NAME skybox
uniform mat4 world : WORLD;
uniform mat4 worldViewProjection : WORLDVIEWPROJECTION;
attribute vec3 position : POSITION;
varying vec3 v_WorldPosition;
void main()
{
 v_WorldPosition = (world * vec4(position, 1.0)).xyz;
 gl_Position = worldViewProjection * vec4(position, 1.0);
}
@end
@export clay.skybox.fragment
#define PI 3.1415926
uniform mat4 viewInverse : VIEWINVERSE;
#ifdef EQUIRECTANGULAR
uniform sampler2D environmentMap;
#else
uniform samplerCube environmentMap;
#endif
uniform float lod: 0.0;
varying vec3 v_WorldPosition;
@import clay.util.rgbm
@import clay.util.srgb
@import clay.util.ACES
void main()
{
 vec3 eyePos = viewInverse[3].xyz;
 vec3 V = normalize(v_WorldPosition - eyePos);
#ifdef EQUIRECTANGULAR
 float phi = acos(V.y);
 float theta = atan(-V.x, V.z) + PI * 0.5;
 vec2 uv = vec2(theta / 2.0 / PI, phi / PI);
 vec4 texel = decodeHDR(texture2D(environmentMap, fract(uv)));
#else
 #if defined(LOD) || defined(SUPPORT_TEXTURE_LOD)
 vec4 texel = decodeHDR(textureCubeLodEXT(environmentMap, V, lod));
 #else
 vec4 texel = decodeHDR(textureCube(environmentMap, V));
 #endif
#endif
#ifdef SRGB_DECODE
 texel = sRGBToLinear(texel);
#endif
#ifdef TONEMAPPING
 texel.rgb = ACESToneMapping(texel.rgb);
#endif
#ifdef SRGB_ENCODE
 texel = linearTosRGB(texel);
#endif
 gl_FragColor = encodeHDR(vec4(texel.rgb, 1.0));
}
@end`;I.import(_s);var jt=Ne.extend(function(){var e=new I({vertex:I.source("clay.skybox.vertex"),fragment:I.source("clay.skybox.fragment")}),t=new Qe({shader:e,depthMask:false});return{scene:null,geometry:new Fi,material:t,environmentMap:null,culling:false,_dummyCamera:new _e}},function(){var e=this.scene;e&&this.attachScene(e),this.environmentMap&&this.setEnvironmentMap(this.environmentMap)},{attachScene:s(function(e){this.scene&&this.detachScene(),e.skybox=this,this.scene=e,e.on("beforerender",this._beforeRenderScene,this)},"attachScene"),detachScene:s(function(){this.scene&&(this.scene.off("beforerender",this._beforeRenderScene),this.scene.skybox=null),this.scene=null},"detachScene"),dispose:s(function(e){this.detachScene(),this.geometry.dispose(e)},"dispose"),setEnvironmentMap:s(function(e){e.textureType==="texture2D"?(this.material.define("EQUIRECTANGULAR"),e.minFilter=R.LINEAR):this.material.undefine("EQUIRECTANGULAR"),this.material.set("environmentMap",e)},"setEnvironmentMap"),getEnvironmentMap:s(function(){return this.material.get("environmentMap")},"getEnvironmentMap"),_beforeRenderScene:s(function(e,t,r){this.renderSkybox(e,r)},"_beforeRenderScene"),renderSkybox:s(function(e,t){var r=this._dummyCamera;r.aspect=e.getViewportAspect(),r.fov=t.fov||50,r.updateProjectionMatrix(),O.invert(r.invProjectionMatrix,r.projectionMatrix),r.worldTransform.copy(t.worldTransform),r.viewMatrix.copy(t.viewMatrix),this.position.copy(t.getWorldPosition()),this.update(),e.gl.disable(e.gl.BLEND),this.material.get("lod")>0?this.material.define("fragment","LOD"):this.material.undefine("fragment","LOD"),e.renderPass([this],r)},"renderSkybox")}),gs=542327876,ys=131072,xs=512,Ts=4;function pn(e){return e.charCodeAt(0)+(e.charCodeAt(1)<<8)+(e.charCodeAt(2)<<16)+(e.charCodeAt(3)<<24)}s(pn,"fourCCToInt32");var Es=31,ws=pn("DXT1"),As=pn("DXT3"),Ss=pn("DXT5"),bs=0,Cs=1,Ms=2,Ls=3,Ps=4,Ns=7,Rs=20,Ds=21,Os=28,Is={parse:s(function(e,t){var r=new Int32Array(e,0,Es);if(r[bs]!==gs||!r(Rs)&Ts)return null;var n=r(Ds),i=r[Ps],a=r[Ls],o=r[Os]&xs,f=r[Ms]&ys,u,l;switch(n){case ws:u=8,l=R.COMPRESSED_RGB_S3TC_DXT1_EXT;break;case As:u=16,l=R.COMPRESSED_RGBA_S3TC_DXT3_EXT;break;case Ss:u=16,l=R.COMPRESSED_RGBA_S3TC_DXT5_EXT;break;default:return null}var c=r[Cs]+4,h=o?6:1,v=1;f&&(v=Math.max(1,r[Ns]));for(var d=[],p=0;p<h;p++){var m=i,_=a;d[p]=new K({width:m,height:_,format:l});for(var y=[],E=0;E<v;E++){var T=Math.max(4,m)/4*Math.max(4,_)/4*u,x=new Uint8Array(e,c,T);c+=T,m*=.5,_*=.5,y[E]=x}d[p].pixels=y[0],f&&(d[p].mipmaps=y)}if(t)t.width=d[0].width,t.height=d[0].height,t.format=d[0].format,t.pixels=d[0].pixels,t.mipmaps=d[0].mipmaps;else return d[0]},"parse")},dr=String.fromCharCode,Bs=8,Fs=32767;function Us(e,t,r,n){if(e[3]>0){var i=Math.pow(2,e[3]-128-8+n);t[r+0]=e[0]*i,t[r+1]=e[1]*i,t[r+2]=e[2]*i}else t[r+0]=0,t[r+1]=0,t[r+2]=0;return t[r+3]=1,t}s(Us,"rgbe2float");function zs(e,t,r){for(var n="",i=t;i<r;i++)n+=dr(e[i]);return n}s(zs,"uint82string");function Hs(e,t){t[0]=e[0],t[1]=e[1],t[2]=e[2],t[3]=e[3]}s(Hs,"copyrgbe");function ti(e,t,r,n){for(var i=0,a=0,o=n;o>0;)if(e[a][0]=t[r++],e[a][1]=t[r++],e[a][2]=t[r++],e[a][3]=t[r++],e[a][0]===1&&e[a][1]===1&&e[a][2]===1){for(var f=e[a][3]<<i>>>0;f>0;f--)Hs(e[a-1],e[a]),a++,o--;i+=8}else a++,o--,i=0;return r}s(ti,"oldReadColors");function Gs(e,t,r,n){if(n<Bs|n>Fs)return ti(e,t,r,n);var i=t[r++];if(i!=2)return ti(e,t,r-1,n);if(e[0][1]=t[r++],e[0][2]=t[r++],i=t[r++],(e[0][2]<<8>>>0|i)>>>0!==n)return null;for(var i=0;i<4;i++)for(var a=0;a<n;){var o=t[r++];if(o>128){o=(o&127)>>>0;for(var f=t[r++];o--;)e[a++][i]=f}else for(;o--;)e[a++][i]=t[r++]}return r}s(Gs,"readColors");var Vs={parseRGBE:s(function(e,t,r){r==null&&(r=0);var n=new Uint8Array(e),i=n.length;if(zs(n,0,2)==="#?"){for(var a=2;a<i&&!(dr(n[a])===`
`&&dr(n[a+1])===`
`);a++);if(!(a>=i)){a+=2;for(var o="";a<i;a++){var f=dr(n[a]);if(f===`
`)break;o+=f}var u=o.split(" "),l=parseInt(u[1]),c=parseInt(u[3]);if(!(!c||!l)){for(var h=a+1,v=[],d=0;d<c;d++){v[d]=[];for(var p=0;p<4;p++)v[d][p]=0}for(var m=new Float32Array(c*l*4),_=0,y=0;y<l;y++){var h=Gs(v,n,h,c);if(!h)return null;for(var d=0;d<c;d++)Us(v[d],m,_,r),_+=4}return t||(t=new K),t.width=c,t.height=l,t.pixels=m,t.type=R.FLOAT,t}}}},"parseRGBE"),parseRGBEFromPNG:s(function(e){},"parseRGBEFromPNG")},qe={loadTexture:s(function(e,t,r,n){var i;if(typeof t=="function"?(r=t,n=r,t={}):t=t||{},typeof e=="string"){if(e.match(/.hdr$/)||t.fileType==="hdr")return i=new K({width:0,height:0,sRGB:false}),qe._fetchTexture(e,function(a){Vs.parseRGBE(a,i,t.exposure),i.dirty(),r&&r(i)},n),i;e.match(/.dds$/)||t.fileType==="dds"?(i=new K({width:0,height:0}),qe._fetchTexture(e,function(a){Is.parse(a,i),i.dirty(),r&&r(i)},n)):(i=new K,i.load(e),i.success(r),i.error(n))}else typeof e=="object"&&typeof e.px<"u"&&(i=new vt,i.load(e),i.success(r),i.error(n));return i},"loadTexture"),loadPanorama:s(function(e,t,r,n,i,a){var o=this;typeof n=="function"?(i=n,a=i,n={}):n=n||{},qe.loadTexture(t,n,function(f){f.flipY=n.flipY||false,o.panoramaToCubeMap(e,f,r,n),f.dispose(e),i&&i(r)},a)},"loadPanorama"),panoramaToCubeMap:s(function(e,t,r,n){var i=new dn,a=new jt({scene:new it});return a.setEnvironmentMap(t),n=n||{},n.encodeRGBM&&a.material.define("fragment","RGBM_ENCODE"),r.sRGB=t.sRGB,i.texture=r,i.render(e,a.scene),i.texture=null,i.dispose(e),r},"panoramaToCubeMap"),heightToNormal:s(function(e,t){var r=document.createElement("canvas"),n=r.width=e.width,i=r.height=e.height,a=r.getContext("2d");a.drawImage(e,0,0,n,i),t=t||false;for(var o=a.getImageData(0,0,n,i),f=a.createImageData(n,i),u=0;u<o.data.length;u+=4){if(t){var l=o.data[u],c=o.data[u+1],h=o.data[u+2],v=Math.abs(l-c)+Math.abs(c-h);if(v>20)return console.warn("Given image is not a height map"),e}var d,p,m,_;u%(n*4)===0?(d=o.data[u],m=o.data[u+4]):u%(n*4)===(n-1)*4?(d=o.data[u-4],m=o.data[u]):(d=o.data[u-4],m=o.data[u+4]),u<n*4?(p=o.data[u],_=o.data[u+n*4]):u>n*(i-1)*4?(p=o.data[u-n*4],_=o.data[u]):(p=o.data[u-n*4],_=o.data[u+n*4]),f.data[u]=d-m+127,f.data[u+1]=p-_+127,f.data[u+2]=255,f.data[u+3]=255}return a.putImageData(f,0,0),r},"heightToNormal"),isHeightImage:s(function(e,t,r){if(!e||!e.width||!e.height)return false;var n=document.createElement("canvas"),i=n.getContext("2d"),a=t||32;r=r||20,n.width=n.height=a,i.drawImage(e,0,0,a,a);for(var o=i.getImageData(0,0,a,a),f=0;f<o.data.length;f+=4){var u=o.data[f],l=o.data[f+1],c=o.data[f+2],h=Math.abs(u-l)+Math.abs(l-c);if(h>r)return false}return true},"isHeightImage"),_fetchTexture:s(function(e,t,r){J.request.get({url:e,responseType:"arraybuffer",onload:t,onerror:r})},"_fetchTexture"),createChessboard:s(function(e,t,r,n){e=e||512,t=t||64,r=r||"black",n=n||"white";var i=Math.ceil(e/t),a=document.createElement("canvas");a.width=e,a.height=e;var o=a.getContext("2d");o.fillStyle=n,o.fillRect(0,0,e,e),o.fillStyle=r;for(var f=0;f<i;f++)for(var u=0;u<i;u++){var l=u%2?f%2:f%2-1;l&&o.fillRect(f*t,u*t,t,t)}var c=new K({image:a,anisotropic:8});return c},"createChessboard"),createBlank:s(function(e){var t=document.createElement("canvas");t.width=1,t.height=1;var r=t.getContext("2d");r.fillStyle=e,r.fillRect(0,0,1,1);var n=new K({image:t});return n},"createBlank")};function Ui(e,t){if(!e.__ECGLOnRefresh){e.__ECGLOnRefresh=true;var r=e._refresh?"_refresh":"refreshImmediately",n=e[r];e[r]=function(){n.apply(this,arguments),t()}}}s(Ui,"zrRefreshMonkeyPatch");var tn=["mousedown","mouseup","mousemove","mouseover","mouseout","click","dblclick","contextmenu"];function rn(e){return"_on"+e}s(rn,"makeHandlerName");var nn=s(function(e){var t=this;this._texture=new K({anisotropic:32,flipY:false,surface:this,dispose:s(function(r){t.dispose(),K.prototype.dispose.call(this,r)},"dispose")}),tn.forEach(function(r){this[rn(r)]=function(n){n.triangle&&this._meshes.forEach(function(i){this.dispatchEvent(r,i,n.triangle,n.point)},this)}},this),this._meshes=[],e&&this.setECharts(e),this.onupdate=null},"EChartsSurface");nn.prototype={constructor:nn,getTexture:s(function(){return this._texture},"getTexture"),setECharts:s(function(e){this._chart=e;var t=e.getDom();if(!(t instanceof HTMLCanvasElement))console.error("ECharts must init on canvas if it is used as texture."),t=document.createElement("canvas");else{var r=this;Ui(e.getZr(),function(){r._texture.dirty(),r.onupdate&&r.onupdate()})}this._texture.image=t,this._texture.dirty(),this.onupdate&&this.onupdate()},"setECharts"),dispatchEvent:function(){var e=new w,t=new w,r=new w,n=new V,i=new V,a=new V,o=new V,f=new w;return function(u,l,c,h){var v=l.geometry,d=v.attributes.position,p=v.attributes.texcoord0,m=w.dot,_=w.cross;d.get(c[0],e.array),d.get(c[1],t.array),d.get(c[2],r.array),p.get(c[0],n.array),p.get(c[1],i.array),p.get(c[2],a.array),_(f,t,r);var y=m(e,f),E=m(h,f)/y;_(f,r,e);var T=m(h,f)/y;_(f,e,t);var x=m(h,f)/y;V.scale(o,n,E),V.scaleAndAdd(o,o,i,T),V.scaleAndAdd(o,o,a,x);var S=o.x*this._chart.getWidth(),M=o.y*this._chart.getHeight();this._chart.getZr().handler.dispatch(u,{zrX:S,zrY:M})}}(),attachToMesh:s(function(e){this._meshes.indexOf(e)>=0||(tn.forEach(function(t){e.on(t,this[rn(t)],this)},this),this._meshes.push(e))},"attachToMesh"),detachFromMesh:s(function(e){var t=this._meshes.indexOf(e);t>=0&&this._meshes.splice(t,1),tn.forEach(function(r){e.off(r,this[rn(r)])},this)},"detachFromMesh"),dispose:s(function(){this._meshes.forEach(function(e){this.detachFromMesh(e)},this)},"dispose")};var qt=Lt.extend({left:-1,right:1,near:-1,far:1,top:1,bottom:-1},{updateProjectionMatrix:s(function(){this.projectionMatrix.ortho(this.left,this.right,this.bottom,this.top,this.near,this.far)},"updateProjectionMatrix"),decomposeProjectionMatrix:s(function(){var e=this.projectionMatrix.array;this.left=(-1-e[12])/e[0],this.right=(1-e[12])/e[0],this.top=(1-e[13])/e[5],this.bottom=(-1-e[13])/e[5],this.near=-(-1-e[14])/e[10],this.far=-(1-e[14])/e[10]},"decomposeProjectionMatrix"),clone:s(function(){var e=Lt.prototype.clone.call(this);return e.left=this.left,e.right=this.right,e.near=this.near,e.far=this.far,e.top=this.top,e.bottom=this.bottom,e},"clone")});const ks=`
@export clay.compositor.vertex
uniform mat4 worldViewProjection : WORLDVIEWPROJECTION;
attribute vec3 position : POSITION;
attribute vec2 texcoord : TEXCOORD_0;
varying vec2 v_Texcoord;
void main()
{
 v_Texcoord = texcoord;
 gl_Position = worldViewProjection * vec4(position, 1.0);
}
@end`;I.import(ks);var Ws=new vn,ri=new Ne({geometry:Ws,frustumCulling:false}),Xs=new qt,Ce=Ae.extend(function(){return{fragment:"",outputs:null,material:null,blendWithPrevious:false,clearColor:false,clearDepth:true}},function(){var e=new I(I.source("clay.compositor.vertex"),this.fragment),t=new Qe({shader:e});t.enableTexturesAll(),this.material=t},{setUniform:s(function(e,t){this.material.setUniform(e,t)},"setUniform"),getUniform:s(function(e){var t=this.material.uniforms[e];if(t)return t.value},"getUniform"),attachOutput:s(function(e,t){this.outputs||(this.outputs={}),t=t||A.COLOR_ATTACHMENT0,this.outputs[t]=e},"attachOutput"),detachOutput:s(function(e){for(var t in this.outputs)this.outputs[t]===e&&(this.outputs[t]=null)},"detachOutput"),bind:s(function(e,t){if(this.outputs)for(var r in this.outputs){var n=this.outputs[r];n&&t.attach(n,r)}t&&t.bind(e)},"bind"),unbind:s(function(e,t){t.unbind(e)},"unbind"),render:s(function(e,t){var r=e.gl;if(t){this.bind(e,t);var n=e.getGLExtension("EXT_draw_buffers");if(n&&this.outputs){var i=[];for(var a in this.outputs)a=+a,a>=r.COLOR_ATTACHMENT0&&a<=r.COLOR_ATTACHMENT0+8&&i.push(a);n.drawBuffersEXT(i)}}this.trigger("beforerender",this,e);var o=this.clearDepth?r.DEPTH_BUFFER_BIT:0;if(r.depthMask(true),this.clearColor){o=o|r.COLOR_BUFFER_BIT,r.colorMask(true,true,true,true);var f=this.clearColor;Array.isArray(f)&&r.clearColor(f[0],f[1],f[2],f[3])}r.clear(o),this.blendWithPrevious?(r.enable(r.BLEND),this.material.transparent=true):(r.disable(r.BLEND),this.material.transparent=false),this.renderQuad(e),this.trigger("afterrender",this,e),t&&this.unbind(e,t)},"render"),renderQuad:s(function(e){ri.material=this.material,e.renderPass([ri],Xs)},"renderQuad"),dispose:s(function(e){},"dispose")});const js=`#define SAMPLE_NUMBER 1024
#define PI 3.14159265358979
uniform sampler2D normalDistribution;
uniform vec2 viewportSize : [512, 256];
const vec3 N = vec3(0.0, 0.0, 1.0);
const float fSampleNumber = float(SAMPLE_NUMBER);
vec3 importanceSampleNormal(float i, float roughness, vec3 N) {
 vec3 H = texture2D(normalDistribution, vec2(roughness, i)).rgb;
 vec3 upVector = abs(N.y) > 0.999 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
 vec3 tangentX = normalize(cross(N, upVector));
 vec3 tangentZ = cross(N, tangentX);
 return normalize(tangentX * H.x + N * H.y + tangentZ * H.z);
}
float G_Smith(float roughness, float NoV, float NoL) {
 float k = roughness * roughness / 2.0;
 float G1V = NoV / (NoV * (1.0 - k) + k);
 float G1L = NoL / (NoL * (1.0 - k) + k);
 return G1L * G1V;
}
void main() {
 vec2 uv = gl_FragCoord.xy / viewportSize;
 float NoV = uv.x;
 float roughness = uv.y;
 vec3 V;
 V.x = sqrt(1.0 - NoV * NoV);
 V.y = 0.0;
 V.z = NoV;
 float A = 0.0;
 float B = 0.0;
 for (int i = 0; i < SAMPLE_NUMBER; i++) {
 vec3 H = importanceSampleNormal(float(i) / fSampleNumber, roughness, N);
 vec3 L = reflect(-V, H);
 float NoL = clamp(L.z, 0.0, 1.0);
 float NoH = clamp(H.z, 0.0, 1.0);
 float VoH = clamp(dot(V, H), 0.0, 1.0);
 if (NoL > 0.0) {
 float G = G_Smith(roughness, NoV, NoL);
 float G_Vis = G * VoH / (NoH * NoV);
 float Fc = pow(1.0 - VoH, 5.0);
 A += (1.0 - Fc) * G_Vis;
 B += Fc * G_Vis;
 }
 }
 gl_FragColor = vec4(vec2(A, B) / fSampleNumber, 0.0, 1.0);
}
`,qs=`#define SHADER_NAME prefilter
#define SAMPLE_NUMBER 1024
#define PI 3.14159265358979
uniform mat4 viewInverse : VIEWINVERSE;
uniform samplerCube environmentMap;
uniform sampler2D normalDistribution;
uniform float roughness : 0.5;
varying vec2 v_Texcoord;
varying vec3 v_WorldPosition;
@import clay.util.rgbm
vec3 importanceSampleNormal(float i, float roughness, vec3 N) {
 vec3 H = texture2D(normalDistribution, vec2(roughness, i)).rgb;
 vec3 upVector = abs(N.y) > 0.999 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
 vec3 tangentX = normalize(cross(N, upVector));
 vec3 tangentZ = cross(N, tangentX);
 return normalize(tangentX * H.x + N * H.y + tangentZ * H.z);
}
void main() {
 vec3 eyePos = viewInverse[3].xyz;
 vec3 V = normalize(v_WorldPosition - eyePos);
 vec3 N = V;
 vec3 prefilteredColor = vec3(0.0);
 float totalWeight = 0.0;
 float fMaxSampleNumber = float(SAMPLE_NUMBER);
 for (int i = 0; i < SAMPLE_NUMBER; i++) {
 vec3 H = importanceSampleNormal(float(i) / fMaxSampleNumber, roughness, N);
 vec3 L = reflect(-V, H);
 float NoL = clamp(dot(N, L), 0.0, 1.0);
 if (NoL > 0.0) {
 prefilteredColor += decodeHDR(textureCube(environmentMap, L)).rgb * NoL;
 totalWeight += NoL;
 }
 }
 gl_FragColor = encodeHDR(vec4(prefilteredColor / totalWeight, 1.0));
}
`;var Ye={},kr=["px","nx","py","ny","pz","nz"];Ye.prefilterEnvironmentMap=function(e,t,r,n,i){(!i||!n)&&(n=Ye.generateNormalDistribution(),i=Ye.integrateBRDF(e,n)),r=r||{};var a=r.width||64,o=r.height||64,f=r.type||t.type,u=new vt({width:a,height:o,type:f,flipY:false,mipmaps:[]});u.isPowerOfTwo()||console.warn("Width and height must be power of two to enable mipmap.");var l=Math.min(a,o),c=Math.log(l)/Math.log(2)+1,h=new Qe({shader:new I({vertex:I.source("clay.skybox.vertex"),fragment:qs})});h.set("normalDistribution",n),r.encodeRGBM&&h.define("fragment","RGBM_ENCODE"),r.decodeRGBM&&h.define("fragment","RGBM_DECODE");var v=new it,d;if(t.textureType==="texture2D"){var p=new vt({width:a,height:o,type:f===R.FLOAT?R.HALF_FLOAT:f});qe.panoramaToCubeMap(e,t,p,{encodeRGBM:r.decodeRGBM}),t=p}d=new jt({scene:v,material:h}),d.material.set("environmentMap",t);var m=new dn({texture:u});r.encodeRGBM&&(f=u.type=R.UNSIGNED_BYTE);for(var _=new K({width:a,height:o,type:f}),y=new pe({depthBuffer:false}),E=J[f===R.UNSIGNED_BYTE?"Uint8Array":"Float32Array"],T=0;T<c;T++){u.mipmaps[T]={pixels:{}},d.material.set("roughness",T/(c-1));for(var x=_.width,S=2*Math.atan(x/(x-.5))/Math.PI*180,M=0;M<kr.length;M++){var F=new E(_.width*_.height*4);y.attach(_),y.bind(e);var N=m.getCamera(kr[M]);N.fov=S,e.render(v,N),e.gl.readPixels(0,0,_.width,_.height,R.RGBA,f,F),y.unbind(e),u.mipmaps[T].pixels[kr[M]]=F}_.width/=2,_.height/=2,_.dirty()}return y.dispose(e),_.dispose(e),d.dispose(e),n.dispose(e),{environmentMap:u,brdfLookup:i,normalDistribution:n,maxMipmapLevel:c}};Ye.integrateBRDF=function(e,t){t=t||Ye.generateNormalDistribution();var r=new pe({depthBuffer:false}),n=new Ce({fragment:js}),i=new K({width:512,height:256,type:R.HALF_FLOAT,wrapS:R.CLAMP_TO_EDGE,wrapT:R.CLAMP_TO_EDGE,minFilter:R.NEAREST,magFilter:R.NEAREST,useMipmap:false});return n.setUniform("normalDistribution",t),n.setUniform("viewportSize",[512,256]),n.attachOutput(i),n.render(e,r),r.dispose(e),i};Ye.generateNormalDistribution=function(r,n){for(var r=r||256,n=n||1024,i=new K({width:r,height:n,type:R.FLOAT,minFilter:R.NEAREST,magFilter:R.NEAREST,wrapS:R.CLAMP_TO_EDGE,wrapT:R.CLAMP_TO_EDGE,useMipmap:false}),a=new Float32Array(n*r*4),o=[],f=0;f<r;f++){for(var u=f/r,l=u*u,c=0;c<n;c++){var h=(c<<16|c>>>16)>>>0;h=((h&1431655765)<<1|(h&2863311530)>>>1)>>>0,h=((h&858993459)<<2|(h&3435973836)>>>2)>>>0,h=((h&252645135)<<4|(h&4042322160)>>>4)>>>0,h=(((h&16711935)<<8|(h&4278255360)>>>8)>>>0)/4294967296;var v=Math.sqrt((1-h)/(1+(l*l-1)*h));o[c]=v}for(var c=0;c<n;c++){var d=(c*r+f)*4,v=o[c],p=Math.sqrt(1-v*v),m=c/n,_=2*Math.PI*m;a[d]=p*Math.cos(_),a[d+1]=v,a[d+2]=p*Math.sin(_),a[d+3]=1}}return i.pixels=a,i};var Ys=Ve.extend({cubemap:null,castShadow:false,_normalDistribution:null,_brdfLookup:null},{type:"AMBIENT_CUBEMAP_LIGHT",prefilter:s(function(e,t){if(!e.getGLExtension("EXT_shader_texture_lod")){console.warn("Device not support textureCubeLodEXT");return}this._brdfLookup||(this._normalDistribution=Ye.generateNormalDistribution(),this._brdfLookup=Ye.integrateBRDF(e,this._normalDistribution));var r=this.cubemap;if(!r.__prefiltered){var n=Ye.prefilterEnvironmentMap(e,r,{encodeRGBM:true,width:t,height:t},this._normalDistribution,this._brdfLookup);this.cubemap=n.environmentMap,this.cubemap.__prefiltered=true,r.dispose(e)}},"prefilter"),getBRDFLookup:s(function(){return this._brdfLookup},"getBRDFLookup"),uniformTemplates:{ambientCubemapLightColor:{type:"3f",value:s(function(e){var t=e.color,r=e.intensity;return[t[0]*r,t[1]*r,t[2]*r]},"value")},ambientCubemapLightCubemap:{type:"t",value:s(function(e){return e.cubemap},"value")},ambientCubemapLightBRDFLookup:{type:"t",value:s(function(e){return e._brdfLookup},"value")}}}),Zs=Ve.extend({castShadow:false,coefficients:[]},function(){this._coefficientsTmpArr=new J.Float32Array(9*3)},{type:"AMBIENT_SH_LIGHT",uniformTemplates:{ambientSHLightColor:{type:"3f",value:s(function(e){var t=e.color,r=e.intensity;return[t[0]*r,t[1]*r,t[2]*r]},"value")},ambientSHLightCoefficients:{type:"3f",value:s(function(e){for(var t=e._coefficientsTmpArr,r=0;r<e.coefficients.length;r++)t[r]=e.coefficients[r];return t},"value")}}}),zi={},ht=["px","nx","py","ny","pz","nz"];function Ks(e,t){var r=e[0],n=e[1],i=e[2];return t===0?1:t===1?r:t===2?n:t===3?i:t===4?r*i:t===5?n*i:t===6?r*n:t===7?3*i*i-1:r*r-n*n}s(Ks,"harmonics");var Qs={px:[2,1,0,-1,-1,1],nx:[2,1,0,1,-1,-1],py:[0,2,1,1,-1,-1],ny:[0,2,1,1,1,1],pz:[0,1,2,-1,-1,-1],nz:[0,1,2,1,-1,1]};function Js(e,t,r,n){for(var i=new J.Float32Array(27),a=g.create(),o=g.create(),f=g.create(),u=0;u<9;u++){for(var l=g.create(),c=0;c<ht.length;c++){for(var h=t[ht[c]],v=g.create(),d=0,p=0,m=Qs[ht[c]],_=0;_<n;_++)for(var y=0;y<r;y++){a[0]=y/(r-1)*2-1,a[1]=_/(n-1)*2-1,a[2]=-1,g.normalize(a,a),f[0]=a[m[0]]*m[3],f[1]=a[m[1]]*m[4],f[2]=a[m[2]]*m[5],o[0]=h[p++]/255,o[1]=h[p++]/255,o[2]=h[p++]/255;var E=h[p++]/255*8.12;o[0]*=E,o[1]*=E,o[2]*=E,g.scaleAndAdd(v,v,o,Ks(f,u)*-a[2]),d+=-a[2]}g.scaleAndAdd(l,l,v,1/d)}i[u*3]=l[0]/6,i[u*3+1]=l[1]/6,i[u*3+2]=l[2]/6}return i}s(Js,"projectEnvironmentMapCPU");zi.projectEnvironmentMap=function(e,t,r){r=r||{},r.lod=r.lod||0;var n,i=new it,a=64;t.textureType==="texture2D"?n=new jt({scene:i,environmentMap:t}):(a=t.image&&t.image.px?t.image.px.width:t.width,n=new jt({scene:i,environmentMap:t}));var o=Math.ceil(a/Math.pow(2,r.lod)),f=Math.ceil(a/Math.pow(2,r.lod)),u=new K({width:o,height:f}),l=new pe;n.material.define("fragment","RGBM_ENCODE"),r.decodeRGBM&&n.material.define("fragment","RGBM_DECODE"),n.material.set("lod",r.lod);for(var c=new dn({texture:u}),h={},v=0;v<ht.length;v++){h[ht[v]]=new Uint8Array(o*f*4);var d=c.getCamera(ht[v]);d.fov=90,l.attach(u),l.bind(e),e.render(i,d),e.gl.readPixels(0,0,o,f,R.RGBA,R.UNSIGNED_BYTE,h[ht[v]]),l.unbind(e)}return n.dispose(e),l.dispose(e),u.dispose(e),Js(e,h,o,f)};var Fe={firstNotNull:s(function(){for(var e=0,t=arguments.length;e<t;e++)if(arguments[e]!=null)return arguments[e]},"firstNotNull"),queryDataIndex:s(function(e,t){if(t.dataIndexInside!=null)return t.dataIndexInside;if(t.dataIndex!=null)return kt(t.dataIndex)?wn(t.dataIndex,function(r){return e.indexOfRawIndex(r)}):e.indexOfRawIndex(t.dataIndex);if(t.name!=null)return kt(t.name)?wn(t.name,function(r){return e.indexOfName(r)}):e.indexOfName(t.name)},"queryDataIndex")},$s=ne.extend({dynamic:false,widthSegments:40,heightSegments:20,phiStart:0,phiLength:Math.PI*2,thetaStart:0,thetaLength:Math.PI,radius:1},function(){this.build()},{build:s(function(){var e=this.heightSegments,t=this.widthSegments,r=this.attributes.position,n=this.attributes.texcoord0,i=this.attributes.normal,a=(t+1)*(e+1);r.init(a),n.init(a),i.init(a);var o=a>65535?Uint32Array:Uint16Array,f=this.indices=new o(t*e*6),u,l,c,h,v,d,p,T=this.radius,m=this.phiStart,_=this.phiLength,y=this.thetaStart,E=this.thetaLength,T=this.radius,x=[],S=[],M=0,F=1/T;for(p=0;p<=e;p++)for(d=0;d<=t;d++)h=d/t,v=p/e,u=-T*Math.cos(m+h*_)*Math.sin(y+v*E),l=T*Math.cos(y+v*E),c=T*Math.sin(m+h*_)*Math.sin(y+v*E),x[0]=u,x[1]=l,x[2]=c,S[0]=h,S[1]=v,r.set(M,x),n.set(M,S),x[0]*=F,x[1]*=F,x[2]*=F,i.set(M,x),M++;var N,U,G,B,k=t+1,W=0;for(p=0;p<e;p++)for(d=0;d<t;d++)U=p*k+d,N=p*k+d+1,B=(p+1)*k+d+1,G=(p+1)*k+d,f[W++]=N,f[W++]=U,f[W++]=B,f[W++]=U,f[W++]=G,f[W++]=B;this.boundingBox=new Te,this.boundingBox.max.set(T,T,T),this.boundingBox.min.set(-T,-T,-T)},"build")}),ef=Ve.extend({castShadow:false},{type:"AMBIENT_LIGHT",uniformTemplates:{ambientLightColor:{type:"3f",value:s(function(e){var t=e.color,r=e.intensity;return[t[0]*r,t[1]*r,t[2]*r]},"value")}}}),tf=Ve.extend({shadowBias:.001,shadowSlopeScale:2,shadowCascade:1,cascadeSplitLogFactor:.2},{type:"DIRECTIONAL_LIGHT",uniformTemplates:{directionalLightDirection:{type:"3f",value:s(function(e){return e.__dir=e.__dir||new w,e.__dir.copy(e.worldTransform.z).normalize().negate().array},"value")},directionalLightColor:{type:"3f",value:s(function(e){var t=e.color,r=e.intensity;return[t[0]*r,t[1]*r,t[2]*r]},"value")}},clone:s(function(){var e=Ve.prototype.clone.call(this);return e.shadowBias=this.shadowBias,e.shadowSlopeScale=this.shadowSlopeScale,e},"clone")}),rf=Ve.extend({range:100,castShadow:false},{type:"POINT_LIGHT",uniformTemplates:{pointLightPosition:{type:"3f",value:s(function(e){return e.getWorldPosition().array},"value")},pointLightRange:{type:"1f",value:s(function(e){return e.range},"value")},pointLightColor:{type:"3f",value:s(function(e){var t=e.color,r=e.intensity;return[t[0]*r,t[1]*r,t[2]*r]},"value")}},clone:s(function(){var e=Ve.prototype.clone.call(this);return e.range=this.range,e},"clone")}),nf=Ve.extend({range:20,umbraAngle:30,penumbraAngle:45,falloffFactor:2,shadowBias:.001,shadowSlopeScale:2},{type:"SPOT_LIGHT",uniformTemplates:{spotLightPosition:{type:"3f",value:s(function(e){return e.getWorldPosition().array},"value")},spotLightRange:{type:"1f",value:s(function(e){return e.range},"value")},spotLightUmbraAngleCosine:{type:"1f",value:s(function(e){return Math.cos(e.umbraAngle*Math.PI/180)},"value")},spotLightPenumbraAngleCosine:{type:"1f",value:s(function(e){return Math.cos(e.penumbraAngle*Math.PI/180)},"value")},spotLightFalloffFactor:{type:"1f",value:s(function(e){return e.falloffFactor},"value")},spotLightDirection:{type:"3f",value:s(function(e){return e.__dir=e.__dir||new w,e.__dir.copy(e.worldTransform.z).negate().array},"value")},spotLightColor:{type:"3f",value:s(function(e){var t=e.color,r=e.intensity;return[t[0]*r,t[1]*r,t[2]*r]},"value")}},clone:s(function(){var e=Ve.prototype.clone.call(this);return e.range=this.range,e.umbraAngle=this.umbraAngle,e.penumbraAngle=this.penumbraAngle,e.falloffFactor=this.falloffFactor,e.shadowBias=this.shadowBias,e.shadowSlopeScale=this.shadowSlopeScale,e},"clone")}),Y=s(function(e,t,r,n){e=e||0,t=t||0,r=r||0,n=n||0,this.array=b.fromValues(e,t,r,n),this._dirty=true},"Vector4");Y.prototype={constructor:Y,add:s(function(e){return b.add(this.array,this.array,e.array),this._dirty=true,this},"add"),set:s(function(e,t,r,n){return this.array[0]=e,this.array[1]=t,this.array[2]=r,this.array[3]=n,this._dirty=true,this},"set"),setArray:s(function(e){return this.array[0]=e[0],this.array[1]=e[1],this.array[2]=e[2],this.array[3]=e[3],this._dirty=true,this},"setArray"),clone:s(function(){return new Y(this.x,this.y,this.z,this.w)},"clone"),copy:s(function(e){return b.copy(this.array,e.array),this._dirty=true,this},"copy"),dist:s(function(e){return b.dist(this.array,e.array)},"dist"),distance:s(function(e){return b.distance(this.array,e.array)},"distance"),div:s(function(e){return b.div(this.array,this.array,e.array),this._dirty=true,this},"div"),divide:s(function(e){return b.divide(this.array,this.array,e.array),this._dirty=true,this},"divide"),dot:s(function(e){return b.dot(this.array,e.array)},"dot"),len:s(function(){return b.len(this.array)},"len"),length:s(function(){return b.length(this.array)},"length"),lerp:s(function(e,t,r){return b.lerp(this.array,e.array,t.array,r),this._dirty=true,this},"lerp"),min:s(function(e){return b.min(this.array,this.array,e.array),this._dirty=true,this},"min"),max:s(function(e){return b.max(this.array,this.array,e.array),this._dirty=true,this},"max"),mul:s(function(e){return b.mul(this.array,this.array,e.array),this._dirty=true,this},"mul"),multiply:s(function(e){return b.multiply(this.array,this.array,e.array),this._dirty=true,this},"multiply"),negate:s(function(){return b.negate(this.array,this.array),this._dirty=true,this},"negate"),normalize:s(function(){return b.normalize(this.array,this.array),this._dirty=true,this},"normalize"),random:s(function(e){return b.random(this.array,e),this._dirty=true,this},"random"),scale:s(function(e){return b.scale(this.array,this.array,e),this._dirty=true,this},"scale"),scaleAndAdd:s(function(e,t){return b.scaleAndAdd(this.array,this.array,e.array,t),this._dirty=true,this},"scaleAndAdd"),sqrDist:s(function(e){return b.sqrDist(this.array,e.array)},"sqrDist"),squaredDistance:s(function(e){return b.squaredDistance(this.array,e.array)},"squaredDistance"),sqrLen:s(function(){return b.sqrLen(this.array)},"sqrLen"),squaredLength:s(function(){return b.squaredLength(this.array)},"squaredLength"),sub:s(function(e){return b.sub(this.array,this.array,e.array),this._dirty=true,this},"sub"),subtract:s(function(e){return b.subtract(this.array,this.array,e.array),this._dirty=true,this},"subtract"),transformMat4:s(function(e){return b.transformMat4(this.array,this.array,e.array),this._dirty=true,this},"transformMat4"),transformQuat:s(function(e){return b.transformQuat(this.array,this.array,e.array),this._dirty=true,this},"transformQuat"),toString:s(function(){return"["+Array.prototype.join.call(this.array,",")+"]"},"toString"),toArray:s(function(){return Array.prototype.slice.call(this.array)},"toArray")};var Ut=Object.defineProperty;if(Ut){var fr=Y.prototype;Ut(fr,"x",{get:s(function(){return this.array[0]},"get"),set:s(function(e){this.array[0]=e,this._dirty=true},"set")}),Ut(fr,"y",{get:s(function(){return this.array[1]},"get"),set:s(function(e){this.array[1]=e,this._dirty=true},"set")}),Ut(fr,"z",{get:s(function(){return this.array[2]},"get"),set:s(function(e){this.array[2]=e,this._dirty=true},"set")}),Ut(fr,"w",{get:s(function(){return this.array[3]},"get"),set:s(function(e){this.array[3]=e,this._dirty=true},"set")})}Y.add=function(e,t,r){return b.add(e.array,t.array,r.array),e._dirty=true,e};Y.set=function(e,t,r,n,i){b.set(e.array,t,r,n,i),e._dirty=true};Y.copy=function(e,t){return b.copy(e.array,t.array),e._dirty=true,e};Y.dist=function(e,t){return b.distance(e.array,t.array)};Y.distance=Y.dist;Y.div=function(e,t,r){return b.divide(e.array,t.array,r.array),e._dirty=true,e};Y.divide=Y.div;Y.dot=function(e,t){return b.dot(e.array,t.array)};Y.len=function(e){return b.length(e.array)};Y.lerp=function(e,t,r,n){return b.lerp(e.array,t.array,r.array,n),e._dirty=true,e};Y.min=function(e,t,r){return b.min(e.array,t.array,r.array),e._dirty=true,e};Y.max=function(e,t,r){return b.max(e.array,t.array,r.array),e._dirty=true,e};Y.mul=function(e,t,r){return b.multiply(e.array,t.array,r.array),e._dirty=true,e};Y.multiply=Y.mul;Y.negate=function(e,t){return b.negate(e.array,t.array),e._dirty=true,e};Y.normalize=function(e,t){return b.normalize(e.array,t.array),e._dirty=true,e};Y.random=function(e,t){return b.random(e.array,t),e._dirty=true,e};Y.scale=function(e,t,r){return b.scale(e.array,t.array,r),e._dirty=true,e};Y.scaleAndAdd=function(e,t,r,n){return b.scaleAndAdd(e.array,t.array,r.array,n),e._dirty=true,e};Y.sqrDist=function(e,t){return b.sqrDist(e.array,t.array)};Y.squaredDistance=Y.sqrDist;Y.sqrLen=function(e){return b.sqrLen(e.array)};Y.squaredLength=Y.sqrLen;Y.sub=function(e,t,r){return b.subtract(e.array,t.array,r.array),e._dirty=true,e};Y.subtract=Y.sub;Y.transformMat4=function(e,t,r){return b.transformMat4(e.array,t.array,r.array),e._dirty=true,e};Y.transformQuat=function(e,t,r){return b.transformQuat(e.array,t.array,r.array),e._dirty=true,e};var Z={};Z.create=function(){var e=new Ee(4);return e[0]=1,e[1]=0,e[2]=0,e[3]=1,e};Z.clone=function(e){var t=new Ee(4);return t[0]=e[0],t[1]=e[1],t[2]=e[2],t[3]=e[3],t};Z.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e};Z.identity=function(e){return e[0]=1,e[1]=0,e[2]=0,e[3]=1,e};Z.transpose=function(e,t){if(e===t){var r=t[1];e[1]=t[2],e[2]=r}else e[0]=t[0],e[1]=t[2],e[2]=t[1],e[3]=t[3];return e};Z.invert=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=r*a-i*n;return o?(o=1/o,e[0]=a*o,e[1]=-n*o,e[2]=-i*o,e[3]=r*o,e):null};Z.adjoint=function(e,t){var r=t[0];return e[0]=t[3],e[1]=-t[1],e[2]=-t[2],e[3]=r,e};Z.determinant=function(e){return e[0]*e[3]-e[2]*e[1]};Z.multiply=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=r[0],u=r[1],l=r[2],c=r[3];return e[0]=n*f+a*u,e[1]=i*f+o*u,e[2]=n*l+a*c,e[3]=i*l+o*c,e};Z.mul=Z.multiply;Z.rotate=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=Math.sin(r),u=Math.cos(r);return e[0]=n*u+a*f,e[1]=i*u+o*f,e[2]=n*-f+a*u,e[3]=i*-f+o*u,e};Z.scale=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=r[0],u=r[1];return e[0]=n*f,e[1]=i*f,e[2]=a*u,e[3]=o*u,e};Z.frob=function(e){return Math.sqrt(Math.pow(e[0],2)+Math.pow(e[1],2)+Math.pow(e[2],2)+Math.pow(e[3],2))};Z.LDU=function(e,t,r,n){return e[2]=n[2]/n[0],r[0]=n[0],r[1]=n[1],r[3]=n[3]-e[2]*r[1],[e,t,r]};var Me=s(function(){this.array=Z.create(),this._dirty=true},"Matrix2");Me.prototype={constructor:Me,setArray:s(function(e){for(var t=0;t<this.array.length;t++)this.array[t]=e[t];return this._dirty=true,this},"setArray"),clone:s(function(){return new Me().copy(this)},"clone"),copy:s(function(e){return Z.copy(this.array,e.array),this._dirty=true,this},"copy"),adjoint:s(function(){return Z.adjoint(this.array,this.array),this._dirty=true,this},"adjoint"),determinant:s(function(){return Z.determinant(this.array)},"determinant"),identity:s(function(){return Z.identity(this.array),this._dirty=true,this},"identity"),invert:s(function(){return Z.invert(this.array,this.array),this._dirty=true,this},"invert"),mul:s(function(e){return Z.mul(this.array,this.array,e.array),this._dirty=true,this},"mul"),mulLeft:s(function(e){return Z.mul(this.array,e.array,this.array),this._dirty=true,this},"mulLeft"),multiply:s(function(e){return Z.multiply(this.array,this.array,e.array),this._dirty=true,this},"multiply"),multiplyLeft:s(function(e){return Z.multiply(this.array,e.array,this.array),this._dirty=true,this},"multiplyLeft"),rotate:s(function(e){return Z.rotate(this.array,this.array,e),this._dirty=true,this},"rotate"),scale:s(function(e){return Z.scale(this.array,this.array,e.array),this._dirty=true,this},"scale"),transpose:s(function(){return Z.transpose(this.array,this.array),this._dirty=true,this},"transpose"),toString:s(function(){return"["+Array.prototype.join.call(this.array,",")+"]"},"toString"),toArray:s(function(){return Array.prototype.slice.call(this.array)},"toArray")};Me.adjoint=function(e,t){return Z.adjoint(e.array,t.array),e._dirty=true,e};Me.copy=function(e,t){return Z.copy(e.array,t.array),e._dirty=true,e};Me.determinant=function(e){return Z.determinant(e.array)};Me.identity=function(e){return Z.identity(e.array),e._dirty=true,e};Me.invert=function(e,t){return Z.invert(e.array,t.array),e._dirty=true,e};Me.mul=function(e,t,r){return Z.mul(e.array,t.array,r.array),e._dirty=true,e};Me.multiply=Me.mul;Me.rotate=function(e,t,r){return Z.rotate(e.array,t.array,r),e._dirty=true,e};Me.scale=function(e,t,r){return Z.scale(e.array,t.array,r.array),e._dirty=true,e};Me.transpose=function(e,t){return Z.transpose(e.array,t.array),e._dirty=true,e};var $={};$.create=function(){var e=new Ee(6);return e[0]=1,e[1]=0,e[2]=0,e[3]=1,e[4]=0,e[5]=0,e};$.clone=function(e){var t=new Ee(6);return t[0]=e[0],t[1]=e[1],t[2]=e[2],t[3]=e[3],t[4]=e[4],t[5]=e[5],t};$.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e[4]=t[4],e[5]=t[5],e};$.identity=function(e){return e[0]=1,e[1]=0,e[2]=0,e[3]=1,e[4]=0,e[5]=0,e};$.invert=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=t[4],f=t[5],u=r*a-n*i;return u?(u=1/u,e[0]=a*u,e[1]=-n*u,e[2]=-i*u,e[3]=r*u,e[4]=(i*f-a*o)*u,e[5]=(n*o-r*f)*u,e):null};$.determinant=function(e){return e[0]*e[3]-e[1]*e[2]};$.multiply=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=t[4],u=t[5],l=r[0],c=r[1],h=r[2],v=r[3],d=r[4],p=r[5];return e[0]=n*l+a*c,e[1]=i*l+o*c,e[2]=n*h+a*v,e[3]=i*h+o*v,e[4]=n*d+a*p+f,e[5]=i*d+o*p+u,e};$.mul=$.multiply;$.rotate=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=t[4],u=t[5],l=Math.sin(r),c=Math.cos(r);return e[0]=n*c+a*l,e[1]=i*c+o*l,e[2]=n*-l+a*c,e[3]=i*-l+o*c,e[4]=f,e[5]=u,e};$.scale=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=t[4],u=t[5],l=r[0],c=r[1];return e[0]=n*l,e[1]=i*l,e[2]=a*c,e[3]=o*c,e[4]=f,e[5]=u,e};$.translate=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],f=t[4],u=t[5],l=r[0],c=r[1];return e[0]=n,e[1]=i,e[2]=a,e[3]=o,e[4]=n*l+a*c+f,e[5]=i*l+o*c+u,e};$.frob=function(e){return Math.sqrt(Math.pow(e[0],2)+Math.pow(e[1],2)+Math.pow(e[2],2)+Math.pow(e[3],2)+Math.pow(e[4],2)+Math.pow(e[5],2)+1)};var De=s(function(){this.array=$.create(),this._dirty=true},"Matrix2d");De.prototype={constructor:De,setArray:s(function(e){for(var t=0;t<this.array.length;t++)this.array[t]=e[t];return this._dirty=true,this},"setArray"),clone:s(function(){return new De().copy(this)},"clone"),copy:s(function(e){return $.copy(this.array,e.array),this._dirty=true,this},"copy"),determinant:s(function(){return $.determinant(this.array)},"determinant"),identity:s(function(){return $.identity(this.array),this._dirty=true,this},"identity"),invert:s(function(){return $.invert(this.array,this.array),this._dirty=true,this},"invert"),mul:s(function(e){return $.mul(this.array,this.array,e.array),this._dirty=true,this},"mul"),mulLeft:s(function(e){return $.mul(this.array,e.array,this.array),this._dirty=true,this},"mulLeft"),multiply:s(function(e){return $.multiply(this.array,this.array,e.array),this._dirty=true,this},"multiply"),multiplyLeft:s(function(e){return $.multiply(this.array,e.array,this.array),this._dirty=true,this},"multiplyLeft"),rotate:s(function(e){return $.rotate(this.array,this.array,e),this._dirty=true,this},"rotate"),scale:s(function(e){return $.scale(this.array,this.array,e.array),this._dirty=true,this},"scale"),translate:s(function(e){return $.translate(this.array,this.array,e.array),this._dirty=true,this},"translate"),toString:s(function(){return"["+Array.prototype.join.call(this.array,",")+"]"},"toString"),toArray:s(function(){return Array.prototype.slice.call(this.array)},"toArray")};De.copy=function(e,t){return $.copy(e.array,t.array),e._dirty=true,e};De.determinant=function(e){return $.determinant(e.array)};De.identity=function(e){return $.identity(e.array),e._dirty=true,e};De.invert=function(e,t){return $.invert(e.array,t.array),e._dirty=true,e};De.mul=function(e,t,r){return $.mul(e.array,t.array,r.array),e._dirty=true,e};De.multiply=De.mul;De.rotate=function(e,t,r){return $.rotate(e.array,t.array,r),e._dirty=true,e};De.scale=function(e,t,r){return $.scale(e.array,t.array,r.array),e._dirty=true,e};De.translate=function(e,t,r){return $.translate(e.array,t.array,r.array),e._dirty=true,e};var ve=s(function(){this.array=H.create(),this._dirty=true},"Matrix3");ve.prototype={constructor:ve,setArray:s(function(e){for(var t=0;t<this.array.length;t++)this.array[t]=e[t];return this._dirty=true,this},"setArray"),adjoint:s(function(){return H.adjoint(this.array,this.array),this._dirty=true,this},"adjoint"),clone:s(function(){return new ve().copy(this)},"clone"),copy:s(function(e){return H.copy(this.array,e.array),this._dirty=true,this},"copy"),determinant:s(function(){return H.determinant(this.array)},"determinant"),fromMat2d:s(function(e){return H.fromMat2d(this.array,e.array),this._dirty=true,this},"fromMat2d"),fromMat4:s(function(e){return H.fromMat4(this.array,e.array),this._dirty=true,this},"fromMat4"),fromQuat:s(function(e){return H.fromQuat(this.array,e.array),this._dirty=true,this},"fromQuat"),identity:s(function(){return H.identity(this.array),this._dirty=true,this},"identity"),invert:s(function(){return H.invert(this.array,this.array),this._dirty=true,this},"invert"),mul:s(function(e){return H.mul(this.array,this.array,e.array),this._dirty=true,this},"mul"),mulLeft:s(function(e){return H.mul(this.array,e.array,this.array),this._dirty=true,this},"mulLeft"),multiply:s(function(e){return H.multiply(this.array,this.array,e.array),this._dirty=true,this},"multiply"),multiplyLeft:s(function(e){return H.multiply(this.array,e.array,this.array),this._dirty=true,this},"multiplyLeft"),rotate:s(function(e){return H.rotate(this.array,this.array,e),this._dirty=true,this},"rotate"),scale:s(function(e){return H.scale(this.array,this.array,e.array),this._dirty=true,this},"scale"),translate:s(function(e){return H.translate(this.array,this.array,e.array),this._dirty=true,this},"translate"),normalFromMat4:s(function(e){return H.normalFromMat4(this.array,e.array),this._dirty=true,this},"normalFromMat4"),transpose:s(function(){return H.transpose(this.array,this.array),this._dirty=true,this},"transpose"),toString:s(function(){return"["+Array.prototype.join.call(this.array,",")+"]"},"toString"),toArray:s(function(){return Array.prototype.slice.call(this.array)},"toArray")};ve.adjoint=function(e,t){return H.adjoint(e.array,t.array),e._dirty=true,e};ve.copy=function(e,t){return H.copy(e.array,t.array),e._dirty=true,e};ve.determinant=function(e){return H.determinant(e.array)};ve.identity=function(e){return H.identity(e.array),e._dirty=true,e};ve.invert=function(e,t){return H.invert(e.array,t.array),e};ve.mul=function(e,t,r){return H.mul(e.array,t.array,r.array),e._dirty=true,e};ve.multiply=ve.mul;ve.fromMat2d=function(e,t){return H.fromMat2d(e.array,t.array),e._dirty=true,e};ve.fromMat4=function(e,t){return H.fromMat4(e.array,t.array),e._dirty=true,e};ve.fromQuat=function(e,t){return H.fromQuat(e.array,t.array),e._dirty=true,e};ve.normalFromMat4=function(e,t){return H.normalFromMat4(e.array,t.array),e._dirty=true,e};ve.rotate=function(e,t,r){return H.rotate(e.array,t.array,r),e._dirty=true,e};ve.scale=function(e,t,r){return H.scale(e.array,t.array,r.array),e._dirty=true,e};ve.transpose=function(e,t){return H.transpose(e.array,t.array),e._dirty=true,e};ve.translate=function(e,t,r){return H.translate(e.array,t.array,r.array),e._dirty=true,e};var af={_animators:null,getAnimators:s(function(){return this._animators=this._animators||[],this._animators},"getAnimators"),animate:s(function(e,t){this._animators=this._animators||[];var r=this,n;if(e){for(var i=e.split("."),a=r,o=0,f=i.length;o<f;o++)a&&(a=a[i[o]]);a&&(n=a)}else n=r;if(n==null)throw new Error("Target "+e+" not exists");var u=this._animators,l=new Ja(n,t),c=this;return l.during(function(){c.__zr&&c.__zr.refresh()}).done(function(){var h=u.indexOf(l);h>=0&&u.splice(h,1)}),u.push(l),this.__zr&&this.__zr.animation.addAnimator(l),l},"animate"),stopAnimation:s(function(e){this._animators=this._animators||[];for(var t=this._animators,r=t.length,n=0;n<r;n++)t[n].stop(e);return t.length=0,this},"stopAnimation"),addAnimatorsToZr:s(function(e){if(this._animators)for(var t=0;t<this._animators.length;t++)e.animation.addAnimator(this._animators[t])},"addAnimatorsToZr"),removeAnimatorsFromZr:s(function(e){if(this._animators)for(var t=0;t<this._animators.length;t++)e.animation.removeAnimator(this._animators[t])},"removeAnimatorsFromZr")};const of=`
@export clay.util.rand
highp float rand(vec2 uv) {
 const highp float a = 12.9898, b = 78.233, c = 43758.5453;
 highp float dt = dot(uv.xy, vec2(a,b)), sn = mod(dt, 3.141592653589793);
 return fract(sin(sn) * c);
}
@end
@export clay.util.calculate_attenuation
uniform float attenuationFactor : 5.0;
float lightAttenuation(float dist, float range)
{
 float attenuation = 1.0;
 attenuation = dist*dist/(range*range+1.0);
 float att_s = attenuationFactor;
 attenuation = 1.0/(attenuation*att_s+1.0);
 att_s = 1.0/(att_s+1.0);
 attenuation = attenuation - att_s;
 attenuation /= 1.0 - att_s;
 return clamp(attenuation, 0.0, 1.0);
}
@end
@export clay.util.edge_factor
#ifdef SUPPORT_STANDARD_DERIVATIVES
float edgeFactor(float width)
{
 vec3 d = fwidth(v_Barycentric);
 vec3 a3 = smoothstep(vec3(0.0), d * width, v_Barycentric);
 return min(min(a3.x, a3.y), a3.z);
}
#else
float edgeFactor(float width)
{
 return 1.0;
}
#endif
@end
@export clay.util.encode_float
vec4 encodeFloat(const in float depth)
{
 const vec4 bitShifts = vec4(256.0*256.0*256.0, 256.0*256.0, 256.0, 1.0);
 const vec4 bit_mask = vec4(0.0, 1.0/256.0, 1.0/256.0, 1.0/256.0);
 vec4 res = fract(depth * bitShifts);
 res -= res.xxyz * bit_mask;
 return res;
}
@end
@export clay.util.decode_float
float decodeFloat(const in vec4 color)
{
 const vec4 bitShifts = vec4(1.0/(256.0*256.0*256.0), 1.0/(256.0*256.0), 1.0/256.0, 1.0);
 return dot(color, bitShifts);
}
@end
@export clay.util.float
@import clay.util.encode_float
@import clay.util.decode_float
@end
@export clay.util.rgbm_decode
vec3 RGBMDecode(vec4 rgbm, float range) {
 return range * rgbm.rgb * rgbm.a;
}
@end
@export clay.util.rgbm_encode
vec4 RGBMEncode(vec3 color, float range) {
 if (dot(color, color) == 0.0) {
 return vec4(0.0);
 }
 vec4 rgbm;
 color /= range;
 rgbm.a = clamp(max(max(color.r, color.g), max(color.b, 1e-6)), 0.0, 1.0);
 rgbm.a = ceil(rgbm.a * 255.0) / 255.0;
 rgbm.rgb = color / rgbm.a;
 return rgbm;
}
@end
@export clay.util.rgbm
@import clay.util.rgbm_decode
@import clay.util.rgbm_encode
vec4 decodeHDR(vec4 color)
{
#if defined(RGBM_DECODE) || defined(RGBM)
 return vec4(RGBMDecode(color, 8.12), 1.0);
#else
 return color;
#endif
}
vec4 encodeHDR(vec4 color)
{
#if defined(RGBM_ENCODE) || defined(RGBM)
 return RGBMEncode(color.xyz, 8.12);
#else
 return color;
#endif
}
@end
@export clay.util.srgb
vec4 sRGBToLinear(in vec4 value) {
 return vec4(mix(pow(value.rgb * 0.9478672986 + vec3(0.0521327014), vec3(2.4)), value.rgb * 0.0773993808, vec3(lessThanEqual(value.rgb, vec3(0.04045)))), value.w);
}
vec4 linearTosRGB(in vec4 value) {
 return vec4(mix(pow(value.rgb, vec3(0.41666)) * 1.055 - vec3(0.055), value.rgb * 12.92, vec3(lessThanEqual(value.rgb, vec3(0.0031308)))), value.w);
}
@end
@export clay.chunk.skinning_header
#ifdef SKINNING
attribute vec3 weight : WEIGHT;
attribute vec4 joint : JOINT;
#ifdef USE_SKIN_MATRICES_TEXTURE
uniform sampler2D skinMatricesTexture : ignore;
uniform float skinMatricesTextureSize: ignore;
mat4 getSkinMatrix(sampler2D tex, float idx) {
 float j = idx * 4.0;
 float x = mod(j, skinMatricesTextureSize);
 float y = floor(j / skinMatricesTextureSize) + 0.5;
 vec2 scale = vec2(skinMatricesTextureSize);
 return mat4(
 texture2D(tex, vec2(x + 0.5, y) / scale),
 texture2D(tex, vec2(x + 1.5, y) / scale),
 texture2D(tex, vec2(x + 2.5, y) / scale),
 texture2D(tex, vec2(x + 3.5, y) / scale)
 );
}
mat4 getSkinMatrix(float idx) {
 return getSkinMatrix(skinMatricesTexture, idx);
}
#else
uniform mat4 skinMatrix[JOINT_COUNT] : SKIN_MATRIX;
mat4 getSkinMatrix(float idx) {
 return skinMatrix[int(idx)];
}
#endif
#endif
@end
@export clay.chunk.skin_matrix
mat4 skinMatrixWS = getSkinMatrix(joint.x) * weight.x;
if (weight.y > 1e-4)
{
 skinMatrixWS += getSkinMatrix(joint.y) * weight.y;
}
if (weight.z > 1e-4)
{
 skinMatrixWS += getSkinMatrix(joint.z) * weight.z;
}
float weightW = 1.0-weight.x-weight.y-weight.z;
if (weightW > 1e-4)
{
 skinMatrixWS += getSkinMatrix(joint.w) * weightW;
}
@end
@export clay.chunk.instancing_header
#ifdef INSTANCING
attribute vec4 instanceMat1;
attribute vec4 instanceMat2;
attribute vec4 instanceMat3;
#endif
@end
@export clay.chunk.instancing_matrix
mat4 instanceMat = mat4(
 vec4(instanceMat1.xyz, 0.0),
 vec4(instanceMat2.xyz, 0.0),
 vec4(instanceMat3.xyz, 0.0),
 vec4(instanceMat1.w, instanceMat2.w, instanceMat3.w, 1.0)
);
@end
@export clay.util.parallax_correct
vec3 parallaxCorrect(in vec3 dir, in vec3 pos, in vec3 boxMin, in vec3 boxMax) {
 vec3 first = (boxMax - pos) / dir;
 vec3 second = (boxMin - pos) / dir;
 vec3 further = max(first, second);
 float dist = min(further.x, min(further.y, further.z));
 vec3 fixedPos = pos + dir * dist;
 vec3 boxCenter = (boxMax + boxMin) * 0.5;
 return normalize(fixedPos - boxCenter);
}
@end
@export clay.util.clamp_sample
vec4 clampSample(const in sampler2D texture, const in vec2 coord)
{
#ifdef STEREO
 float eye = step(0.5, coord.x) * 0.5;
 vec2 coordClamped = clamp(coord, vec2(eye, 0.0), vec2(0.5 + eye, 1.0));
#else
 vec2 coordClamped = clamp(coord, vec2(0.0), vec2(1.0));
#endif
 return texture2D(texture, coordClamped);
}
@end
@export clay.util.ACES
vec3 ACESToneMapping(vec3 color)
{
 const float A = 2.51;
 const float B = 0.03;
 const float C = 2.43;
 const float D = 0.59;
 const float E = 0.14;
 return (color * (A * color + B)) / (color * (C * color + D) + E);
}
@end`,sf=`
@export ecgl.common.transformUniforms
uniform mat4 worldViewProjection : WORLDVIEWPROJECTION;
uniform mat4 worldInverseTranspose : WORLDINVERSETRANSPOSE;
uniform mat4 world : WORLD;
@end

@export ecgl.common.attributes
attribute vec3 position : POSITION;
attribute vec2 texcoord : TEXCOORD_0;
attribute vec3 normal : NORMAL;
@end

@export ecgl.common.uv.header
uniform vec2 uvRepeat : [1.0, 1.0];
uniform vec2 uvOffset : [0.0, 0.0];
uniform vec2 detailUvRepeat : [1.0, 1.0];
uniform vec2 detailUvOffset : [0.0, 0.0];

varying vec2 v_Texcoord;
varying vec2 v_DetailTexcoord;
@end

@export ecgl.common.uv.main
v_Texcoord = texcoord * uvRepeat + uvOffset;
v_DetailTexcoord = texcoord * detailUvRepeat + detailUvOffset;
@end

@export ecgl.common.uv.fragmentHeader
varying vec2 v_Texcoord;
varying vec2 v_DetailTexcoord;
@end


@export ecgl.common.albedo.main

 vec4 albedoTexel = vec4(1.0);
#ifdef DIFFUSEMAP_ENABLED
 albedoTexel = texture2D(diffuseMap, v_Texcoord);
 #ifdef SRGB_DECODE
 albedoTexel = sRGBToLinear(albedoTexel);
 #endif
#endif

#ifdef DETAILMAP_ENABLED
 vec4 detailTexel = texture2D(detailMap, v_DetailTexcoord);
 #ifdef SRGB_DECODE
 detailTexel = sRGBToLinear(detailTexel);
 #endif
 albedoTexel.rgb = mix(albedoTexel.rgb, detailTexel.rgb, detailTexel.a);
 albedoTexel.a = detailTexel.a + (1.0 - detailTexel.a) * albedoTexel.a;
#endif

@end

@export ecgl.common.wireframe.vertexHeader

#ifdef WIREFRAME_QUAD
attribute vec4 barycentric;
varying vec4 v_Barycentric;
#elif defined(WIREFRAME_TRIANGLE)
attribute vec3 barycentric;
varying vec3 v_Barycentric;
#endif

@end

@export ecgl.common.wireframe.vertexMain

#if defined(WIREFRAME_QUAD) || defined(WIREFRAME_TRIANGLE)
 v_Barycentric = barycentric;
#endif

@end


@export ecgl.common.wireframe.fragmentHeader

uniform float wireframeLineWidth : 1;
uniform vec4 wireframeLineColor: [0, 0, 0, 0.5];

#ifdef WIREFRAME_QUAD
varying vec4 v_Barycentric;
float edgeFactor () {
 vec4 d = fwidth(v_Barycentric);
 vec4 a4 = smoothstep(vec4(0.0), d * wireframeLineWidth, v_Barycentric);
 return min(min(min(a4.x, a4.y), a4.z), a4.w);
}
#elif defined(WIREFRAME_TRIANGLE)
varying vec3 v_Barycentric;
float edgeFactor () {
 vec3 d = fwidth(v_Barycentric);
 vec3 a3 = smoothstep(vec3(0.0), d * wireframeLineWidth, v_Barycentric);
 return min(min(a3.x, a3.y), a3.z);
}
#endif

@end


@export ecgl.common.wireframe.fragmentMain

#if defined(WIREFRAME_QUAD) || defined(WIREFRAME_TRIANGLE)
 if (wireframeLineWidth > 0.) {
 vec4 lineColor = wireframeLineColor;
#ifdef SRGB_DECODE
 lineColor = sRGBToLinear(lineColor);
#endif

 gl_FragColor.rgb = mix(gl_FragColor.rgb, lineColor.rgb, (1.0 - edgeFactor()) * lineColor.a);
 }
#endif
@end




@export ecgl.common.bumpMap.header

#ifdef BUMPMAP_ENABLED
uniform sampler2D bumpMap;
uniform float bumpScale : 1.0;


vec3 bumpNormal(vec3 surfPos, vec3 surfNormal, vec3 baseNormal)
{
 vec2 dSTdx = dFdx(v_Texcoord);
 vec2 dSTdy = dFdy(v_Texcoord);

 float Hll = bumpScale * texture2D(bumpMap, v_Texcoord).x;
 float dHx = bumpScale * texture2D(bumpMap, v_Texcoord + dSTdx).x - Hll;
 float dHy = bumpScale * texture2D(bumpMap, v_Texcoord + dSTdy).x - Hll;

 vec3 vSigmaX = dFdx(surfPos);
 vec3 vSigmaY = dFdy(surfPos);
 vec3 vN = surfNormal;

 vec3 R1 = cross(vSigmaY, vN);
 vec3 R2 = cross(vN, vSigmaX);

 float fDet = dot(vSigmaX, R1);

 vec3 vGrad = sign(fDet) * (dHx * R1 + dHy * R2);
 return normalize(abs(fDet) * baseNormal - vGrad);

}
#endif

@end

@export ecgl.common.normalMap.vertexHeader

#ifdef NORMALMAP_ENABLED
attribute vec4 tangent : TANGENT;
varying vec3 v_Tangent;
varying vec3 v_Bitangent;
#endif

@end

@export ecgl.common.normalMap.vertexMain

#ifdef NORMALMAP_ENABLED
 if (dot(tangent, tangent) > 0.0) {
 v_Tangent = normalize((worldInverseTranspose * vec4(tangent.xyz, 0.0)).xyz);
 v_Bitangent = normalize(cross(v_Normal, v_Tangent) * tangent.w);
 }
#endif

@end


@export ecgl.common.normalMap.fragmentHeader

#ifdef NORMALMAP_ENABLED
uniform sampler2D normalMap;
varying vec3 v_Tangent;
varying vec3 v_Bitangent;
#endif

@end

@export ecgl.common.normalMap.fragmentMain
#ifdef NORMALMAP_ENABLED
 if (dot(v_Tangent, v_Tangent) > 0.0) {
 vec3 normalTexel = texture2D(normalMap, v_DetailTexcoord).xyz;
 if (dot(normalTexel, normalTexel) > 0.0) { N = normalTexel * 2.0 - 1.0;
 mat3 tbn = mat3(v_Tangent, v_Bitangent, v_Normal);
 N = normalize(tbn * N);
 }
 }
#endif
@end



@export ecgl.common.vertexAnimation.header

#ifdef VERTEX_ANIMATION
attribute vec3 prevPosition;
attribute vec3 prevNormal;
uniform float percent;
#endif

@end

@export ecgl.common.vertexAnimation.main

#ifdef VERTEX_ANIMATION
 vec3 pos = mix(prevPosition, position, percent);
 vec3 norm = mix(prevNormal, normal, percent);
#else
 vec3 pos = position;
 vec3 norm = normal;
#endif

@end


@export ecgl.common.ssaoMap.header
#ifdef SSAOMAP_ENABLED
uniform sampler2D ssaoMap;
uniform vec4 viewport : VIEWPORT;
#endif
@end

@export ecgl.common.ssaoMap.main
 float ao = 1.0;
#ifdef SSAOMAP_ENABLED
 ao = texture2D(ssaoMap, (gl_FragCoord.xy - viewport.xy) / viewport.zw).r;
#endif
@end




@export ecgl.common.diffuseLayer.header

#if (LAYER_DIFFUSEMAP_COUNT > 0)
uniform float layerDiffuseIntensity[LAYER_DIFFUSEMAP_COUNT];
uniform sampler2D layerDiffuseMap[LAYER_DIFFUSEMAP_COUNT];
#endif

@end

@export ecgl.common.emissiveLayer.header

#if (LAYER_EMISSIVEMAP_COUNT > 0)
uniform float layerEmissionIntensity[LAYER_EMISSIVEMAP_COUNT];
uniform sampler2D layerEmissiveMap[LAYER_EMISSIVEMAP_COUNT];
#endif

@end

@export ecgl.common.layers.header
@import ecgl.common.diffuseLayer.header
@import ecgl.common.emissiveLayer.header
@end

@export ecgl.common.diffuseLayer.main

#if (LAYER_DIFFUSEMAP_COUNT > 0)
 for (int _idx_ = 0; _idx_ < LAYER_DIFFUSEMAP_COUNT; _idx_++) {{
 float intensity = layerDiffuseIntensity[_idx_];
 vec4 texel2 = texture2D(layerDiffuseMap[_idx_], v_Texcoord);
 #ifdef SRGB_DECODE
 texel2 = sRGBToLinear(texel2);
 #endif
 albedoTexel.rgb = mix(albedoTexel.rgb, texel2.rgb * intensity, texel2.a);
 albedoTexel.a = texel2.a + (1.0 - texel2.a) * albedoTexel.a;
 }}
#endif

@end

@export ecgl.common.emissiveLayer.main

#if (LAYER_EMISSIVEMAP_COUNT > 0)
 for (int _idx_ = 0; _idx_ < LAYER_EMISSIVEMAP_COUNT; _idx_++)
 {{
 vec4 texel2 = texture2D(layerEmissiveMap[_idx_], v_Texcoord) * layerEmissionIntensity[_idx_];
 #ifdef SRGB_DECODE
 texel2 = sRGBToLinear(texel2);
 #endif
 float intensity = layerEmissionIntensity[_idx_];
 gl_FragColor.rgb += texel2.rgb * texel2.a * intensity;
 }}
#endif

@end
`,ff=`@export ecgl.color.vertex

uniform mat4 worldViewProjection : WORLDVIEWPROJECTION;

@import ecgl.common.uv.header

attribute vec2 texcoord : TEXCOORD_0;
attribute vec3 position: POSITION;

@import ecgl.common.wireframe.vertexHeader

#ifdef VERTEX_COLOR
attribute vec4 a_Color : COLOR;
varying vec4 v_Color;
#endif

#ifdef VERTEX_ANIMATION
attribute vec3 prevPosition;
uniform float percent : 1.0;
#endif

#ifdef ATMOSPHERE_ENABLED
attribute vec3 normal: NORMAL;
uniform mat4 worldInverseTranspose : WORLDINVERSETRANSPOSE;
varying vec3 v_Normal;
#endif

void main()
{
#ifdef VERTEX_ANIMATION
 vec3 pos = mix(prevPosition, position, percent);
#else
 vec3 pos = position;
#endif

 gl_Position = worldViewProjection * vec4(pos, 1.0);

 @import ecgl.common.uv.main

#ifdef VERTEX_COLOR
 v_Color = a_Color;
#endif

#ifdef ATMOSPHERE_ENABLED
 v_Normal = normalize((worldInverseTranspose * vec4(normal, 0.0)).xyz);
#endif

 @import ecgl.common.wireframe.vertexMain

}

@end

@export ecgl.color.fragment

#define LAYER_DIFFUSEMAP_COUNT 0
#define LAYER_EMISSIVEMAP_COUNT 0

uniform sampler2D diffuseMap;
uniform sampler2D detailMap;

uniform vec4 color : [1.0, 1.0, 1.0, 1.0];

#ifdef ATMOSPHERE_ENABLED
uniform mat4 viewTranspose: VIEWTRANSPOSE;
uniform vec3 glowColor;
uniform float glowPower;
varying vec3 v_Normal;
#endif

#ifdef VERTEX_COLOR
varying vec4 v_Color;
#endif

@import ecgl.common.layers.header

@import ecgl.common.uv.fragmentHeader

@import ecgl.common.wireframe.fragmentHeader

@import clay.util.srgb

void main()
{
#ifdef SRGB_DECODE
 gl_FragColor = sRGBToLinear(color);
#else
 gl_FragColor = color;
#endif

#ifdef VERTEX_COLOR
 gl_FragColor *= v_Color;
#endif

 @import ecgl.common.albedo.main

 @import ecgl.common.diffuseLayer.main

 gl_FragColor *= albedoTexel;

#ifdef ATMOSPHERE_ENABLED
 float atmoIntensity = pow(1.0 - dot(v_Normal, (viewTranspose * vec4(0.0, 0.0, 1.0, 0.0)).xyz), glowPower);
 gl_FragColor.rgb += glowColor * atmoIntensity;
#endif

 @import ecgl.common.emissiveLayer.main

 @import ecgl.common.wireframe.fragmentMain

}
@end`,uf=`/**
 * http: */

@export ecgl.lambert.vertex

@import ecgl.common.transformUniforms

@import ecgl.common.uv.header


@import ecgl.common.attributes

@import ecgl.common.wireframe.vertexHeader

#ifdef VERTEX_COLOR
attribute vec4 a_Color : COLOR;
varying vec4 v_Color;
#endif


@import ecgl.common.vertexAnimation.header


varying vec3 v_Normal;
varying vec3 v_WorldPosition;

void main()
{
 @import ecgl.common.uv.main

 @import ecgl.common.vertexAnimation.main


 gl_Position = worldViewProjection * vec4(pos, 1.0);

 v_Normal = normalize((worldInverseTranspose * vec4(norm, 0.0)).xyz);
 v_WorldPosition = (world * vec4(pos, 1.0)).xyz;

#ifdef VERTEX_COLOR
 v_Color = a_Color;
#endif

 @import ecgl.common.wireframe.vertexMain
}

@end


@export ecgl.lambert.fragment

#define LAYER_DIFFUSEMAP_COUNT 0
#define LAYER_EMISSIVEMAP_COUNT 0

#define NORMAL_UP_AXIS 1
#define NORMAL_FRONT_AXIS 2

@import ecgl.common.uv.fragmentHeader

varying vec3 v_Normal;
varying vec3 v_WorldPosition;

uniform sampler2D diffuseMap;
uniform sampler2D detailMap;

@import ecgl.common.layers.header

uniform float emissionIntensity: 1.0;

uniform vec4 color : [1.0, 1.0, 1.0, 1.0];

uniform mat4 viewInverse : VIEWINVERSE;

#ifdef ATMOSPHERE_ENABLED
uniform mat4 viewTranspose: VIEWTRANSPOSE;
uniform vec3 glowColor;
uniform float glowPower;
#endif

#ifdef AMBIENT_LIGHT_COUNT
@import clay.header.ambient_light
#endif
#ifdef AMBIENT_SH_LIGHT_COUNT
@import clay.header.ambient_sh_light
#endif

#ifdef DIRECTIONAL_LIGHT_COUNT
@import clay.header.directional_light
#endif

#ifdef VERTEX_COLOR
varying vec4 v_Color;
#endif


@import ecgl.common.ssaoMap.header

@import ecgl.common.bumpMap.header

@import clay.util.srgb

@import ecgl.common.wireframe.fragmentHeader

@import clay.plugin.compute_shadow_map

void main()
{
#ifdef SRGB_DECODE
 gl_FragColor = sRGBToLinear(color);
#else
 gl_FragColor = color;
#endif

#ifdef VERTEX_COLOR
 #ifdef SRGB_DECODE
 gl_FragColor *= sRGBToLinear(v_Color);
 #else
 gl_FragColor *= v_Color;
 #endif
#endif

 @import ecgl.common.albedo.main

 @import ecgl.common.diffuseLayer.main

 gl_FragColor *= albedoTexel;

 vec3 N = v_Normal;
#ifdef DOUBLE_SIDED
 vec3 eyePos = viewInverse[3].xyz;
 vec3 V = normalize(eyePos - v_WorldPosition);

 if (dot(N, V) < 0.0) {
 N = -N;
 }
#endif

 float ambientFactor = 1.0;

#ifdef BUMPMAP_ENABLED
 N = bumpNormal(v_WorldPosition, v_Normal, N);
 ambientFactor = dot(v_Normal, N);
#endif

 vec3 N2 = vec3(N.x, N[NORMAL_UP_AXIS], N[NORMAL_FRONT_AXIS]);

 vec3 diffuseColor = vec3(0.0, 0.0, 0.0);

 @import ecgl.common.ssaoMap.main

#ifdef AMBIENT_LIGHT_COUNT
 for(int i = 0; i < AMBIENT_LIGHT_COUNT; i++)
 {
 diffuseColor += ambientLightColor[i] * ambientFactor * ao;
 }
#endif
#ifdef AMBIENT_SH_LIGHT_COUNT
 for(int _idx_ = 0; _idx_ < AMBIENT_SH_LIGHT_COUNT; _idx_++)
 {{
 diffuseColor += calcAmbientSHLight(_idx_, N2) * ambientSHLightColor[_idx_] * ao;
 }}
#endif
#ifdef DIRECTIONAL_LIGHT_COUNT
#if defined(DIRECTIONAL_LIGHT_SHADOWMAP_COUNT)
 float shadowContribsDir[DIRECTIONAL_LIGHT_COUNT];
 if(shadowEnabled)
 {
 computeShadowOfDirectionalLights(v_WorldPosition, shadowContribsDir);
 }
#endif
 for(int i = 0; i < DIRECTIONAL_LIGHT_COUNT; i++)
 {
 vec3 lightDirection = -directionalLightDirection[i];
 vec3 lightColor = directionalLightColor[i];

 float shadowContrib = 1.0;
#if defined(DIRECTIONAL_LIGHT_SHADOWMAP_COUNT)
 if (shadowEnabled)
 {
 shadowContrib = shadowContribsDir[i];
 }
#endif

 float ndl = dot(N, normalize(lightDirection)) * shadowContrib;

 diffuseColor += lightColor * clamp(ndl, 0.0, 1.0);
 }
#endif

 gl_FragColor.rgb *= diffuseColor;

#ifdef ATMOSPHERE_ENABLED
 float atmoIntensity = pow(1.0 - dot(v_Normal, (viewTranspose * vec4(0.0, 0.0, 1.0, 0.0)).xyz), glowPower);
 gl_FragColor.rgb += glowColor * atmoIntensity;
#endif

 @import ecgl.common.emissiveLayer.main

 @import ecgl.common.wireframe.fragmentMain
}

@end`,lf=`@export ecgl.realistic.vertex

@import ecgl.common.transformUniforms

@import ecgl.common.uv.header

@import ecgl.common.attributes


@import ecgl.common.wireframe.vertexHeader

#ifdef VERTEX_COLOR
attribute vec4 a_Color : COLOR;
varying vec4 v_Color;
#endif

#ifdef NORMALMAP_ENABLED
attribute vec4 tangent : TANGENT;
varying vec3 v_Tangent;
varying vec3 v_Bitangent;
#endif

@import ecgl.common.vertexAnimation.header

varying vec3 v_Normal;
varying vec3 v_WorldPosition;

void main()
{

 @import ecgl.common.uv.main

 @import ecgl.common.vertexAnimation.main

 gl_Position = worldViewProjection * vec4(pos, 1.0);

 v_Normal = normalize((worldInverseTranspose * vec4(norm, 0.0)).xyz);
 v_WorldPosition = (world * vec4(pos, 1.0)).xyz;

#ifdef VERTEX_COLOR
 v_Color = a_Color;
#endif

#ifdef NORMALMAP_ENABLED
 v_Tangent = normalize((worldInverseTranspose * vec4(tangent.xyz, 0.0)).xyz);
 v_Bitangent = normalize(cross(v_Normal, v_Tangent) * tangent.w);
#endif

 @import ecgl.common.wireframe.vertexMain

}

@end



@export ecgl.realistic.fragment

#define LAYER_DIFFUSEMAP_COUNT 0
#define LAYER_EMISSIVEMAP_COUNT 0
#define PI 3.14159265358979
#define ROUGHNESS_CHANEL 0
#define METALNESS_CHANEL 1

#define NORMAL_UP_AXIS 1
#define NORMAL_FRONT_AXIS 2

#ifdef VERTEX_COLOR
varying vec4 v_Color;
#endif

@import ecgl.common.uv.fragmentHeader

varying vec3 v_Normal;
varying vec3 v_WorldPosition;

uniform sampler2D diffuseMap;

uniform sampler2D detailMap;
uniform sampler2D metalnessMap;
uniform sampler2D roughnessMap;

@import ecgl.common.layers.header

uniform float emissionIntensity: 1.0;

uniform vec4 color : [1.0, 1.0, 1.0, 1.0];

uniform float metalness : 0.0;
uniform float roughness : 0.5;

uniform mat4 viewInverse : VIEWINVERSE;

#ifdef ATMOSPHERE_ENABLED
uniform mat4 viewTranspose: VIEWTRANSPOSE;
uniform vec3 glowColor;
uniform float glowPower;
#endif

#ifdef AMBIENT_LIGHT_COUNT
@import clay.header.ambient_light
#endif

#ifdef AMBIENT_SH_LIGHT_COUNT
@import clay.header.ambient_sh_light
#endif

#ifdef AMBIENT_CUBEMAP_LIGHT_COUNT
@import clay.header.ambient_cubemap_light
#endif

#ifdef DIRECTIONAL_LIGHT_COUNT
@import clay.header.directional_light
#endif

@import ecgl.common.normalMap.fragmentHeader

@import ecgl.common.ssaoMap.header

@import ecgl.common.bumpMap.header

@import clay.util.srgb

@import clay.util.rgbm

@import ecgl.common.wireframe.fragmentHeader

@import clay.plugin.compute_shadow_map

vec3 F_Schlick(float ndv, vec3 spec) {
 return spec + (1.0 - spec) * pow(1.0 - ndv, 5.0);
}

float D_Phong(float g, float ndh) {
 float a = pow(8192.0, g);
 return (a + 2.0) / 8.0 * pow(ndh, a);
}

void main()
{
 vec4 albedoColor = color;

 vec3 eyePos = viewInverse[3].xyz;
 vec3 V = normalize(eyePos - v_WorldPosition);
#ifdef VERTEX_COLOR
 #ifdef SRGB_DECODE
 albedoColor *= sRGBToLinear(v_Color);
 #else
 albedoColor *= v_Color;
 #endif
#endif

 @import ecgl.common.albedo.main

 @import ecgl.common.diffuseLayer.main

 albedoColor *= albedoTexel;

 float m = metalness;

#ifdef METALNESSMAP_ENABLED
 float m2 = texture2D(metalnessMap, v_DetailTexcoord)[METALNESS_CHANEL];
 m = clamp(m2 + (m - 0.5) * 2.0, 0.0, 1.0);
#endif

 vec3 baseColor = albedoColor.rgb;
 albedoColor.rgb = baseColor * (1.0 - m);
 vec3 specFactor = mix(vec3(0.04), baseColor, m);

 float g = 1.0 - roughness;

#ifdef ROUGHNESSMAP_ENABLED
 float g2 = 1.0 - texture2D(roughnessMap, v_DetailTexcoord)[ROUGHNESS_CHANEL];
 g = clamp(g2 + (g - 0.5) * 2.0, 0.0, 1.0);
#endif

 vec3 N = v_Normal;

#ifdef DOUBLE_SIDED
 if (dot(N, V) < 0.0) {
 N = -N;
 }
#endif

 float ambientFactor = 1.0;

#ifdef BUMPMAP_ENABLED
 N = bumpNormal(v_WorldPosition, v_Normal, N);
 ambientFactor = dot(v_Normal, N);
#endif

@import ecgl.common.normalMap.fragmentMain

 vec3 N2 = vec3(N.x, N[NORMAL_UP_AXIS], N[NORMAL_FRONT_AXIS]);

 vec3 diffuseTerm = vec3(0.0);
 vec3 specularTerm = vec3(0.0);

 float ndv = clamp(dot(N, V), 0.0, 1.0);
 vec3 fresnelTerm = F_Schlick(ndv, specFactor);

 @import ecgl.common.ssaoMap.main

#ifdef AMBIENT_LIGHT_COUNT
 for(int _idx_ = 0; _idx_ < AMBIENT_LIGHT_COUNT; _idx_++)
 {{
 diffuseTerm += ambientLightColor[_idx_] * ambientFactor * ao;
 }}
#endif

#ifdef AMBIENT_SH_LIGHT_COUNT
 for(int _idx_ = 0; _idx_ < AMBIENT_SH_LIGHT_COUNT; _idx_++)
 {{
 diffuseTerm += calcAmbientSHLight(_idx_, N2) * ambientSHLightColor[_idx_] * ao;
 }}
#endif

#ifdef DIRECTIONAL_LIGHT_COUNT
#if defined(DIRECTIONAL_LIGHT_SHADOWMAP_COUNT)
 float shadowContribsDir[DIRECTIONAL_LIGHT_COUNT];
 if(shadowEnabled)
 {
 computeShadowOfDirectionalLights(v_WorldPosition, shadowContribsDir);
 }
#endif
 for(int _idx_ = 0; _idx_ < DIRECTIONAL_LIGHT_COUNT; _idx_++)
 {{
 vec3 L = -directionalLightDirection[_idx_];
 vec3 lc = directionalLightColor[_idx_];

 vec3 H = normalize(L + V);
 float ndl = clamp(dot(N, normalize(L)), 0.0, 1.0);
 float ndh = clamp(dot(N, H), 0.0, 1.0);

 float shadowContrib = 1.0;
#if defined(DIRECTIONAL_LIGHT_SHADOWMAP_COUNT)
 if (shadowEnabled)
 {
 shadowContrib = shadowContribsDir[_idx_];
 }
#endif

 vec3 li = lc * ndl * shadowContrib;

 diffuseTerm += li;
 specularTerm += li * fresnelTerm * D_Phong(g, ndh);
 }}
#endif


#ifdef AMBIENT_CUBEMAP_LIGHT_COUNT
 vec3 L = reflect(-V, N);
 L = vec3(L.x, L[NORMAL_UP_AXIS], L[NORMAL_FRONT_AXIS]);
 float rough2 = clamp(1.0 - g, 0.0, 1.0);
 float bias2 = rough2 * 5.0;
 vec2 brdfParam2 = texture2D(ambientCubemapLightBRDFLookup[0], vec2(rough2, ndv)).xy;
 vec3 envWeight2 = specFactor * brdfParam2.x + brdfParam2.y;
 vec3 envTexel2;
 for(int _idx_ = 0; _idx_ < AMBIENT_CUBEMAP_LIGHT_COUNT; _idx_++)
 {{
 envTexel2 = RGBMDecode(textureCubeLodEXT(ambientCubemapLightCubemap[_idx_], L, bias2), 8.12);
 specularTerm += ambientCubemapLightColor[_idx_] * envTexel2 * envWeight2 * ao;
 }}
#endif

 gl_FragColor.rgb = albedoColor.rgb * diffuseTerm + specularTerm;
 gl_FragColor.a = albedoColor.a;

#ifdef ATMOSPHERE_ENABLED
 float atmoIntensity = pow(1.0 - dot(v_Normal, (viewTranspose * vec4(0.0, 0.0, 1.0, 0.0)).xyz), glowPower);
 gl_FragColor.rgb += glowColor * atmoIntensity;
#endif

#ifdef SRGB_ENCODE
 gl_FragColor = linearTosRGB(gl_FragColor);
#endif

 @import ecgl.common.emissiveLayer.main

 @import ecgl.common.wireframe.fragmentMain
}

@end`,cf=`@export ecgl.hatching.vertex

@import ecgl.realistic.vertex

@end


@export ecgl.hatching.fragment

#define NORMAL_UP_AXIS 1
#define NORMAL_FRONT_AXIS 2

@import ecgl.common.uv.fragmentHeader

varying vec3 v_Normal;
varying vec3 v_WorldPosition;

uniform vec4 color : [0.0, 0.0, 0.0, 1.0];
uniform vec4 paperColor : [1.0, 1.0, 1.0, 1.0];

uniform mat4 viewInverse : VIEWINVERSE;

#ifdef AMBIENT_LIGHT_COUNT
@import clay.header.ambient_light
#endif
#ifdef AMBIENT_SH_LIGHT_COUNT
@import clay.header.ambient_sh_light
#endif

#ifdef DIRECTIONAL_LIGHT_COUNT
@import clay.header.directional_light
#endif

#ifdef VERTEX_COLOR
varying vec4 v_Color;
#endif


@import ecgl.common.ssaoMap.header

@import ecgl.common.bumpMap.header

@import clay.util.srgb

@import ecgl.common.wireframe.fragmentHeader

@import clay.plugin.compute_shadow_map

uniform sampler2D hatch1;
uniform sampler2D hatch2;
uniform sampler2D hatch3;
uniform sampler2D hatch4;
uniform sampler2D hatch5;
uniform sampler2D hatch6;

float shade(in float tone) {
 vec4 c = vec4(1. ,1., 1., 1.);
 float step = 1. / 6.;
 vec2 uv = v_DetailTexcoord;
 if (tone <= step / 2.0) {
 c = mix(vec4(0.), texture2D(hatch6, uv), 12. * tone);
 }
 else if (tone <= step) {
 c = mix(texture2D(hatch6, uv), texture2D(hatch5, uv), 6. * tone);
 }
 if(tone > step && tone <= 2. * step){
 c = mix(texture2D(hatch5, uv), texture2D(hatch4, uv) , 6. * (tone - step));
 }
 if(tone > 2. * step && tone <= 3. * step){
 c = mix(texture2D(hatch4, uv), texture2D(hatch3, uv), 6. * (tone - 2. * step));
 }
 if(tone > 3. * step && tone <= 4. * step){
 c = mix(texture2D(hatch3, uv), texture2D(hatch2, uv), 6. * (tone - 3. * step));
 }
 if(tone > 4. * step && tone <= 5. * step){
 c = mix(texture2D(hatch2, uv), texture2D(hatch1, uv), 6. * (tone - 4. * step));
 }
 if(tone > 5. * step){
 c = mix(texture2D(hatch1, uv), vec4(1.), 6. * (tone - 5. * step));
 }

 return c.r;
}

const vec3 w = vec3(0.2125, 0.7154, 0.0721);

void main()
{
#ifdef SRGB_DECODE
 vec4 inkColor = sRGBToLinear(color);
#else
 vec4 inkColor = color;
#endif

#ifdef VERTEX_COLOR
 #ifdef SRGB_DECODE
 inkColor *= sRGBToLinear(v_Color);
 #else
 inkColor *= v_Color;
 #endif
#endif

 vec3 N = v_Normal;
#ifdef DOUBLE_SIDED
 vec3 eyePos = viewInverse[3].xyz;
 vec3 V = normalize(eyePos - v_WorldPosition);

 if (dot(N, V) < 0.0) {
 N = -N;
 }
#endif

 float tone = 0.0;

 float ambientFactor = 1.0;

#ifdef BUMPMAP_ENABLED
 N = bumpNormal(v_WorldPosition, v_Normal, N);
 ambientFactor = dot(v_Normal, N);
#endif

 vec3 N2 = vec3(N.x, N[NORMAL_UP_AXIS], N[NORMAL_FRONT_AXIS]);

 @import ecgl.common.ssaoMap.main

#ifdef AMBIENT_LIGHT_COUNT
 for(int i = 0; i < AMBIENT_LIGHT_COUNT; i++)
 {
 tone += dot(ambientLightColor[i], w) * ambientFactor * ao;
 }
#endif
#ifdef AMBIENT_SH_LIGHT_COUNT
 for(int _idx_ = 0; _idx_ < AMBIENT_SH_LIGHT_COUNT; _idx_++)
 {{
 tone += dot(calcAmbientSHLight(_idx_, N2) * ambientSHLightColor[_idx_], w) * ao;
 }}
#endif
#ifdef DIRECTIONAL_LIGHT_COUNT
#if defined(DIRECTIONAL_LIGHT_SHADOWMAP_COUNT)
 float shadowContribsDir[DIRECTIONAL_LIGHT_COUNT];
 if(shadowEnabled)
 {
 computeShadowOfDirectionalLights(v_WorldPosition, shadowContribsDir);
 }
#endif
 for(int i = 0; i < DIRECTIONAL_LIGHT_COUNT; i++)
 {
 vec3 lightDirection = -directionalLightDirection[i];
 float lightTone = dot(directionalLightColor[i], w);

 float shadowContrib = 1.0;
#if defined(DIRECTIONAL_LIGHT_SHADOWMAP_COUNT)
 if (shadowEnabled)
 {
 shadowContrib = shadowContribsDir[i];
 }
#endif

 float ndl = dot(N, normalize(lightDirection)) * shadowContrib;

 tone += lightTone * clamp(ndl, 0.0, 1.0);
 }
#endif

 gl_FragColor = mix(inkColor, paperColor, shade(clamp(tone, 0.0, 1.0)));
 }
@end
`,hf=`@export ecgl.sm.depth.vertex

uniform mat4 worldViewProjection : WORLDVIEWPROJECTION;

attribute vec3 position : POSITION;
attribute vec2 texcoord : TEXCOORD_0;

#ifdef VERTEX_ANIMATION
attribute vec3 prevPosition;
uniform float percent : 1.0;
#endif

varying vec4 v_ViewPosition;
varying vec2 v_Texcoord;

void main(){

#ifdef VERTEX_ANIMATION
 vec3 pos = mix(prevPosition, position, percent);
#else
 vec3 pos = position;
#endif

 v_ViewPosition = worldViewProjection * vec4(pos, 1.0);
 gl_Position = v_ViewPosition;

 v_Texcoord = texcoord;

}
@end



@export ecgl.sm.depth.fragment

@import clay.sm.depth.fragment

@end`;Object.assign(je.prototype,af);I.import(of);I.import(Ri);I.import(sf);I.import(ff);I.import(uf);I.import(lf);I.import(cf);I.import(hf);function df(e){return!e||e==="none"}s(df,"isValueNone");function Hi(e){return e instanceof HTMLCanvasElement||e instanceof HTMLImageElement||e instanceof Image}s(Hi,"isValueImage");function vf(e){return e.getZr&&e.setOption}s(vf,"isECharts");var pf=it.prototype.addToScene,mf=it.prototype.removeFromScene;it.prototype.addToScene=function(e){if(pf.call(this,e),this.__zr){var t=this.__zr;e.traverse(function(r){r.__zr=t,r.addAnimatorsToZr&&r.addAnimatorsToZr(t)})}};it.prototype.removeFromScene=function(e){mf.call(this,e),e.traverse(function(t){var r=t.__zr;t.__zr=null,r&&t.removeAnimatorsFromZr&&t.removeAnimatorsFromZr(r)})};Qe.prototype.setTextureImage=function(e,t,r,n){if(this.shader){var i=r.getZr(),a=this,o;return a.autoUpdateTextureStatus=false,a.disableTexture(e),df(t)||(o=P.loadTexture(t,r,n,function(f){a.enableTexture(e),i&&i.refresh()}),a.set(e,o)),o}};var P={};P.Renderer=Ue;P.Node=je;P.Mesh=Ne;P.Shader=I;P.Material=Qe;P.Texture=R;P.Texture2D=K;P.Geometry=ne;P.SphereGeometry=$s;P.PlaneGeometry=vn;P.CubeGeometry=Fi;P.AmbientLight=ef;P.DirectionalLight=tf;P.PointLight=rf;P.SpotLight=nf;P.PerspectiveCamera=_e;P.OrthographicCamera=qt;P.Vector2=V;P.Vector3=w;P.Vector4=Y;P.Quaternion=ee;P.Matrix2=Me;P.Matrix2d=De;P.Matrix3=ve;P.Matrix4=O;P.Plane=Vt;P.Ray=dt;P.BoundingBox=Te;P.Frustum=Tr;var ur=null;function _f(){return ur!==null||(ur=qe.createBlank("rgba(255,255,255,0)").image),ur}s(_f,"getBlankImage");function ni(e){return Math.pow(2,Math.round(Math.log(e)/Math.LN2))}s(ni,"nearestPowerOfTwo");function ii(e){if((e.wrapS===R.REPEAT||e.wrapT===R.REPEAT)&&e.image){var t=ni(e.width),r=ni(e.height);if(t!==e.width||r!==e.height){var n=document.createElement("canvas");n.width=t,n.height=r;var i=n.getContext("2d");i.drawImage(e.image,0,0,t,r),e.image=n}}}s(ii,"convertTextureToPowerOfTwo");P.loadTexture=function(e,t,r,n){typeof r=="function"&&(n=r,r={}),r=r||{};for(var i=Object.keys(r).sort(),a="",o=0;o<i.length;o++)a+=i[o]+"_"+r[i[o]]+"_";var f=t.__textureCache=t.__textureCache||new $a(20);if(vf(e)){var u=e.__textureid__,l=f.get(a+u);if(l)l.texture.surface.setECharts(e),n&&n(l.texture);else{var c=new nn(e);c.onupdate=function(){t.getZr().refresh()},l={texture:c.getTexture()};for(var o=0;o<i.length;o++)l.texture[i[o]]=r[i[o]];u=e.__textureid__||"__ecgl_ec__"+l.texture.__uid__,e.__textureid__=u,f.put(a+u,l),n&&n(l.texture)}return l.texture}else if(Hi(e)){var u=e.__textureid__,l=f.get(a+u);if(!l){l={texture:new P.Texture2D({image:e})};for(var o=0;o<i.length;o++)l.texture[i[o]]=r[i[o]];u=e.__textureid__||"__ecgl_image__"+l.texture.__uid__,e.__textureid__=u,f.put(a+u,l),ii(l.texture),n&&n(l.texture)}return l.texture}else{var l=f.get(a+e);if(l)l.callbacks?l.callbacks.push(n):n&&n(l.texture);else if(e.match(/.hdr$|^data:application\/octet-stream/)){l={callbacks:[n]};var h=qe.loadTexture(e,{exposure:r.exposure,fileType:"hdr"},function(){h.dirty(),l.callbacks.forEach(function(p){p&&p(h)}),l.callbacks=null});l.texture=h,f.put(a+e,l)}else{for(var h=new P.Texture2D({image:new Image}),o=0;o<i.length;o++)h[i[o]]=r[i[o]];l={texture:h,callbacks:[n]};var v=h.image;v.onload=function(){h.image=v,ii(h),h.dirty(),l.callbacks.forEach(function(m){m&&m(h)}),l.callbacks=null},v.crossOrigin="Anonymous",v.src=e,h.image=_f(),f.put(a+e,l)}return l.texture}};P.createAmbientCubemap=function(e,t,r,n){e=e||{};var i=e.texture,a=Fe.firstNotNull(e.exposure,1),o=new Ys({intensity:Fe.firstNotNull(e.specularIntensity,1)}),f=new Zs({intensity:Fe.firstNotNull(e.diffuseIntensity,1),coefficients:[.844,.712,.691,-.037,.083,.167,.343,.288,.299,-.041,-.021,-.009,-.003,-.041,-.064,-.011,-.007,-.004,-.031,.034,.081,-.06,-.049,-.06,.046,.056,.05]});return o.cubemap=P.loadTexture(i,r,{exposure:a},function(){o.cubemap.flipY=false,o.prefilter(t,32),f.coefficients=zi.projectEnvironmentMap(t,o.cubemap,{lod:1}),n&&n()}),{specular:o,diffuse:f}};P.createBlankTexture=qe.createBlank;P.isImage=Hi;P.additiveBlend=function(e){e.blendEquation(e.FUNC_ADD),e.blendFunc(e.SRC_ALPHA,e.ONE)};P.parseColor=function(e,t){return e instanceof Array?(t||(t=[]),t[0]=e[0],t[1]=e[1],t[2]=e[2],e.length>3?t[3]=e[3]:t[3]=1,t):(t=Ti(e||"#000",t)||[0,0,0,0],t[0]/=255,t[1]/=255,t[2]/=255,t)};P.directionFromAlphaBeta=function(e,t){var r=e/180*Math.PI+Math.PI/2,n=-t/180*Math.PI+Math.PI/2,i=[],a=Math.sin(r);return i[0]=a*Math.cos(n),i[1]=-Math.cos(r),i[2]=a*Math.sin(n),i};P.getShadowResolution=function(e){var t=1024;switch(e){case"low":t=512;break;case"medium":break;case"high":t=2048;break;case"ultra":t=4096;break}return t};P.COMMON_SHADERS=["lambert","color","realistic","hatching","shadow"];P.createShader=function(e){e==="ecgl.shadow"&&(e="ecgl.displayShadow");var t=I.source(e+".vertex"),r=I.source(e+".fragment");t||console.error("Vertex shader of '%s' not exits",e),r||console.error("Fragment shader of '%s' not exits",e);var n=new I(t,r);return n.name=e,n};P.createMaterial=function(e,t){t instanceof Array||(t=[t]);var r=P.createShader(e),n=new Qe({shader:r});return t.forEach(function(i){typeof i=="string"&&n.define(i)}),n};P.setMaterialFromModel=function(e,t,r,n){t.autoUpdateTextureStatus=false;var i=r.getModel(e+"Material"),a=i.get("detailTexture"),o=Fe.firstNotNull(i.get("textureTiling"),1),f=Fe.firstNotNull(i.get("textureOffset"),0);typeof o=="number"&&(o=[o,o]),typeof f=="number"&&(f=[f,f]);var u=o[0]>1||o[1]>1?P.Texture.REPEAT:P.Texture.CLAMP_TO_EDGE,l={anisotropic:8,wrapS:u,wrapT:u};if(e==="realistic"){var c=i.get("roughness"),h=i.get("metalness");h!=null?isNaN(h)&&(t.setTextureImage("metalnessMap",h,n,l),h=Fe.firstNotNull(i.get("metalnessAdjust"),.5)):h=0,c!=null?isNaN(c)&&(t.setTextureImage("roughnessMap",c,n,l),c=Fe.firstNotNull(i.get("roughnessAdjust"),.5)):c=.5;var v=i.get("normalTexture");t.setTextureImage("detailMap",a,n,l),t.setTextureImage("normalMap",v,n,l),t.set({roughness:c,metalness:h,detailUvRepeat:o,detailUvOffset:f})}else if(e==="lambert")t.setTextureImage("detailMap",a,n,l),t.set({detailUvRepeat:o,detailUvOffset:f});else if(e==="color")t.setTextureImage("detailMap",a,n,l),t.set({detailUvRepeat:o,detailUvOffset:f});else if(e==="hatching"){var d=i.get("hatchingTextures")||[];d.length<6;for(var p=0;p<6;p++)t.setTextureImage("hatch"+(p+1),d[p],n,{anisotropic:8,wrapS:P.Texture.REPEAT,wrapT:P.Texture.REPEAT});t.set({detailUvRepeat:o,detailUvOffset:f})}};P.updateVertexAnimation=function(e,t,r,n){var i=n.get("animation"),a=n.get("animationDurationUpdate"),o=n.get("animationEasingUpdate"),f=r.shadowDepthMaterial;if(i&&t&&a>0&&t.geometry.vertexCount===r.geometry.vertexCount){r.material.define("vertex","VERTEX_ANIMATION"),r.ignorePreZ=true,f&&f.define("vertex","VERTEX_ANIMATION");for(var u=0;u<e.length;u++)r.geometry.attributes[e[u][0]].value=t.geometry.attributes[e[u][1]].value;r.geometry.dirty(),r.__percent=0,r.material.set("percent",0),r.stopAnimation(),r.animate().when(a,{__percent:1}).during(function(){r.material.set("percent",r.__percent),f&&f.set("percent",r.__percent)}).done(function(){r.ignorePreZ=false,r.material.undefine("vertex","VERTEX_ANIMATION"),f&&f.undefine("vertex","VERTEX_ANIMATION")}).start(o)}else r.material.undefine("vertex","VERTEX_ANIMATION"),f&&f.undefine("vertex","VERTEX_ANIMATION")};var mn=Ae.extend({scene:null,camera:null,renderer:null},function(){this._ray=new dt,this._ndc=new V},{pick:s(function(e,t,r){var n=this.pickAll(e,t,[],r);return n[0]||null},"pick"),pickAll:s(function(e,t,r,n){return this.renderer.screenToNDC(e,t,this._ndc),this.camera.castRay(this._ndc,this._ray),r=r||[],this._intersectNode(this.scene,r,n||false),r.sort(this._intersectionCompareFunc),r},"pickAll"),_intersectNode:s(function(e,t,r){e instanceof Le&&e.isRenderable()&&(!e.ignorePicking||r)&&(e.mode===A.TRIANGLES&&e.geometry.isUseIndices()||e.geometry.pickByRay||e.geometry.pick)&&this._intersectRenderable(e,t);for(var n=0;n<e._children.length;n++)this._intersectNode(e._children[n],t,r)},"_intersectNode"),_intersectRenderable:function(){var e=new w,t=new w,r=new w,n=new dt,i=new O;return function(a,o){var f=a.isSkinnedMesh();n.copy(this._ray),O.invert(i,a.worldTransform),f||n.applyTransform(i);var u=a.geometry,l=f?a.skeleton.boundingBox:u.boundingBox;if(!(l&&!n.intersectBoundingBox(l))){if(u.pick){u.pick(this._ndc.x,this._ndc.y,this.renderer,this.camera,a,o);return}else if(u.pickByRay){u.pickByRay(n,a,o);return}var c=a.cullFace===A.BACK&&a.frontFace===A.CCW||a.cullFace===A.FRONT&&a.frontFace===A.CW,h,v=u.indices,d=u.attributes.position,p=u.attributes.weight,m=u.attributes.joint,_,y=[];if(!(!d||!d.value||!v)){if(f){_=a.skeleton.getSubSkinMatrices(a.__uid__,a.joints);for(var E=0;E<a.joints.length;E++){y[E]=y[E]||[];for(var T=0;T<16;T++)y[E][T]=_[E*16+T]}var x=[],S=[],M=[],F=[],N=[],U=u.attributes.skinnedPosition;(!U||!U.value)&&(u.createAttribute("skinnedPosition","f",3),U=u.attributes.skinnedPosition,U.init(u.vertexCount));for(var E=0;E<u.vertexCount;E++){d.get(E,x),p.get(E,S),m.get(E,M),S[3]=1-S[0]-S[1]-S[2],g.set(F,0,0,0);for(var T=0;T<4;T++)M[T]>=0&&S[T]>1e-4&&(g.transformMat4(N,x,y[M[T]]),g.scaleAndAdd(F,F,N,S[T]));U.set(E,F)}}for(var E=0;E<v.length;E+=3){var G=v[E],B=v[E+1],k=v[E+2],W=f?u.attributes.skinnedPosition:d;if(W.get(G,e.array),W.get(B,t.array),W.get(k,r.array),c?h=n.intersectTriangle(e,t,r,a.culling):h=n.intersectTriangle(e,r,t,a.culling),h){var z=new w;f?w.copy(z,h):w.transformMat4(z,h,a.worldTransform),o.push(new mn.Intersection(h,z,a,[G,B,k],E/3,w.dist(z,this._ray.origin)))}}}}}}(),_intersectionCompareFunc:s(function(e,t){return e.distance-t.distance},"_intersectionCompareFunc")});mn.Intersection=function(e,t,r,n,i,a){this.point=e,this.pointWorld=t,this.target=r,this.triangle=n,this.triangleIndex=i,this.distance=a};var re=s(function(e,t){this.id=e,this.zr=t;try{this.renderer=new Ue({clearBit:0,devicePixelRatio:t.painter.dpr,preserveDrawingBuffer:true,premultipliedAlpha:true}),this.renderer.resize(t.painter.getWidth(),t.painter.getHeight())}catch(n){this.renderer=null,this.dom=document.createElement("div"),this.dom.style.cssText="position:absolute; left: 0; top: 0; right: 0; bottom: 0;",this.dom.className="ecgl-nowebgl",this.dom.innerHTML="Sorry, your browser does not support WebGL",console.error(n);return}this.onglobalout=this.onglobalout.bind(this),t.on("globalout",this.onglobalout),this.dom=this.renderer.canvas;var r=this.dom.style;r.position="absolute",r.left="0",r.top="0",this.views=[],this._picking=new mn({renderer:this.renderer}),this._viewsToDispose=[],this._accumulatingId=0,this._zrEventProxy=new Ei({shape:{x:-1,y:-1,width:2,height:2},__isGLToZRProxy:true}),this._backgroundColor=null,this._disposed=false},"LayerGL");re.prototype.setUnpainted=function(){};re.prototype.addView=function(e){if(e.layer!==this){var t=this._viewsToDispose.indexOf(e);t>=0&&this._viewsToDispose.splice(t,1),this.views.push(e),e.layer=this;var r=this.zr;e.scene.traverse(function(n){n.__zr=r,n.addAnimatorsToZr&&n.addAnimatorsToZr(r)})}};function Gi(e){var t=e.__zr;e.__zr=null,t&&e.removeAnimatorsFromZr&&e.removeAnimatorsFromZr(t)}s(Gi,"removeFromZr");re.prototype.removeView=function(e){if(e.layer===this){var t=this.views.indexOf(e);t>=0&&(this.views.splice(t,1),e.scene.traverse(Gi,this),e.layer=null,this._viewsToDispose.push(e))}};re.prototype.removeViewsAll=function(){this.views.forEach(function(e){e.scene.traverse(Gi,this),e.layer=null,this._viewsToDispose.push(e)},this),this.views.length=0};re.prototype.resize=function(e,t){var r=this.renderer;r.resize(e,t)};re.prototype.clear=function(){var e=this.renderer.gl,t=this._backgroundColor||[0,0,0,0];e.clearColor(t[0],t[1],t[2],t[3]),e.depthMask(true),e.colorMask(true,true,true,true),e.clear(e.DEPTH_BUFFER_BIT|e.COLOR_BUFFER_BIT)};re.prototype.clearDepth=function(){var e=this.renderer.gl;e.clear(e.DEPTH_BUFFER_BIT)};re.prototype.clearColor=function(){var e=this.renderer.gl;e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT)};re.prototype.needsRefresh=function(){this.zr.refresh()};re.prototype.refresh=function(e){this._backgroundColor=e?P.parseColor(e):[0,0,0,0],this.renderer.clearColor=this._backgroundColor;for(var t=0;t<this.views.length;t++)this.views[t].prepareRender(this.renderer);this._doRender(false),this._trackAndClean();for(var t=0;t<this._viewsToDispose.length;t++)this._viewsToDispose[t].dispose(this.renderer);this._viewsToDispose.length=0,this._startAccumulating()};re.prototype.renderToCanvas=function(e){this._startAccumulating(true),e.drawImage(this.dom,0,0,e.canvas.width,e.canvas.height)};re.prototype._doRender=function(e){this.clear(),this.renderer.saveViewport();for(var t=0;t<this.views.length;t++)this.views[t].render(this.renderer,e);this.renderer.restoreViewport()};re.prototype._stopAccumulating=function(){this._accumulatingId=0,clearTimeout(this._accumulatingTimeout)};var gf=1;re.prototype._startAccumulating=function(e){var t=this;this._stopAccumulating();for(var r=false,n=0;n<this.views.length;n++)r=this.views[n].needsAccumulate()||r;if(!r)return;function i(a){if(!(!t._accumulatingId||a!==t._accumulatingId)){for(var o=true,f=0;f<t.views.length;f++)o=t.views[f].isAccumulateFinished()&&r;o||(t._doRender(true),e?i(a):to(function(){i(a)}))}}s(i,"accumulate"),this._accumulatingId=gf++,e?i(t._accumulatingId):this._accumulatingTimeout=setTimeout(function(){i(t._accumulatingId)},50)};re.prototype._trackAndClean=function(){var e=[],t=[];this._textureList&&(vr(this._textureList),vr(this._geometriesList));for(var r=0;r<this.views.length;r++)yf(this.views[r].scene,e,t);this._textureList&&(pr(this.renderer,this._textureList),pr(this.renderer,this._geometriesList)),this._textureList=e,this._geometriesList=t};function vr(e){for(var t=0;t<e.length;t++)e[t].__used__=0}s(vr,"markUnused");function pr(e,t){for(var r=0;r<t.length;r++)t[r].__used__||t[r].dispose(e)}s(pr,"checkAndDispose");function lr(e,t){e.__used__=e.__used__||0,e.__used__++,e.__used__===1&&t.push(e)}s(lr,"updateUsed");function yf(e,t,r){var n,i;e.traverse(function(o){if(o.isRenderable()){var f=o.geometry,u=o.material;if(u!==n)for(var l=u.getTextureUniforms(),c=0;c<l.length;c++){var h=l[c],v=u.uniforms[h].value;if(v){if(v instanceof R)lr(v,t);else if(v instanceof Array)for(var d=0;d<v.length;d++)v[d]instanceof R&&lr(v[d],t)}}f!==i&&lr(f,r),n=u,i=f}});for(var a=0;a<e.lights.length;a++)e.lights[a].cubemap&&lr(e.lights[a].cubemap,t)}s(yf,"collectResources");re.prototype.dispose=function(){this._disposed||(this._stopAccumulating(),this._textureList&&(vr(this._textureList),vr(this._geometriesList),pr(this.renderer,this._textureList),pr(this.renderer,this._geometriesList)),this.zr.off("globalout",this.onglobalout),this._disposed=true)};re.prototype.onmousedown=function(e){if(!(e.target&&e.target.__isGLToZRProxy)){e=e.event;var t=this.pickObject(e.offsetX,e.offsetY);t&&(this._dispatchEvent("mousedown",e,t),this._dispatchDataEvent("mousedown",e,t)),this._downX=e.offsetX,this._downY=e.offsetY}};re.prototype.onmousemove=function(e){if(!(e.target&&e.target.__isGLToZRProxy)){e=e.event;var t=this.pickObject(e.offsetX,e.offsetY),r=t&&t.target,n=this._hovered;this._hovered=t,n&&r!==n.target&&(n.relatedTarget=r,this._dispatchEvent("mouseout",e,n),this.zr.setCursorStyle("default")),this._dispatchEvent("mousemove",e,t),t&&(this.zr.setCursorStyle("pointer"),(!n||r!==n.target)&&this._dispatchEvent("mouseover",e,t)),this._dispatchDataEvent("mousemove",e,t)}};re.prototype.onmouseup=function(e){if(!(e.target&&e.target.__isGLToZRProxy)){e=e.event;var t=this.pickObject(e.offsetX,e.offsetY);t&&(this._dispatchEvent("mouseup",e,t),this._dispatchDataEvent("mouseup",e,t)),this._upX=e.offsetX,this._upY=e.offsetY}};re.prototype.onclick=re.prototype.dblclick=function(e){if(!(e.target&&e.target.__isGLToZRProxy)){var t=this._upX-this._downX,r=this._upY-this._downY;if(!(Math.sqrt(t*t+r*r)>20)){e=e.event;var n=this.pickObject(e.offsetX,e.offsetY);n&&(this._dispatchEvent(e.type,e,n),this._dispatchDataEvent(e.type,e,n));var i=this._clickToSetFocusPoint(e);if(i){var a=i.view.setDOFFocusOnPoint(i.distance);a&&this.zr.refresh()}}}};re.prototype._clickToSetFocusPoint=function(e){for(var t=this.renderer,r=t.viewport,n=this.views.length-1;n>=0;n--){var i=this.views[n];if(i.hasDOF()&&i.containPoint(e.offsetX,e.offsetY)){this._picking.scene=i.scene,this._picking.camera=i.camera,t.viewport=i.viewport;var a=this._picking.pick(e.offsetX,e.offsetY,true);if(a)return a.view=i,a}}t.viewport=r};re.prototype.onglobalout=function(e){var t=this._hovered;t&&this._dispatchEvent("mouseout",e,{target:t.target})};re.prototype.pickObject=function(e,t){for(var r=[],n=this.renderer,i=n.viewport,a=0;a<this.views.length;a++){var o=this.views[a];o.containPoint(e,t)&&(this._picking.scene=o.scene,this._picking.camera=o.camera,n.viewport=o.viewport,this._picking.pickAll(e,t,r))}return n.viewport=i,r.sort(function(f,u){return f.distance-u.distance}),r[0]};re.prototype._dispatchEvent=function(e,t,r){r||(r={});var n=r.target;for(r.cancelBubble=false,r.event=t,r.type=e,r.offsetX=t.offsetX,r.offsetY=t.offsetY;n&&(n.trigger(e,r),n=n.getParent(),!r.cancelBubble););this._dispatchToView(e,r)};re.prototype._dispatchDataEvent=function(e,t,r){var n=r&&r.target,i=n&&n.dataIndex,a=n&&n.seriesIndex,o=n&&n.eventData,f=false,u=this._zrEventProxy;u.x=t.offsetX,u.y=t.offsetY,u.update();var l={target:u};const c=eo(u);e==="mousemove"&&(i!=null?i!==this._lastDataIndex&&(parseInt(this._lastDataIndex,10)>=0&&(c.dataIndex=this._lastDataIndex,c.seriesIndex=this._lastSeriesIndex,this.zr.handler.dispatchToElement(l,"mouseout",t)),f=true):o!=null&&o!==this._lastEventData&&(this._lastEventData!=null&&(c.eventData=this._lastEventData,this.zr.handler.dispatchToElement(l,"mouseout",t)),f=true),this._lastEventData=o,this._lastDataIndex=i,this._lastSeriesIndex=a),c.eventData=o,c.dataIndex=i,c.seriesIndex=a,(o!=null||parseInt(i,10)>=0&&parseInt(a,10)>=0)&&(this.zr.handler.dispatchToElement(l,e,t),f&&this.zr.handler.dispatchToElement(l,"mouseover",t))};re.prototype._dispatchToView=function(e,t){for(var r=0;r<this.views.length;r++)this.views[r].containPoint(t.offsetX,t.offsetY)&&this.views[r].trigger(e,t)};Object.assign(re.prototype,hn);var xf=["bar3D","line3D","map3D","scatter3D","surface","lines3D","scatterGL","scatter3D"];function Gt(e,t){if(e&&e[t]&&(e[t].normal||e[t].emphasis)){var r=e[t].normal,n=e[t].emphasis;r&&(e[t]=r),n&&(e.emphasis=e.emphasis||{},e.emphasis[t]=n)}}s(Gt,"convertNormalEmphasis");function Tf(e){Gt(e,"itemStyle"),Gt(e,"lineStyle"),Gt(e,"areaStyle"),Gt(e,"label")}s(Tf,"convertNormalEmphasisForEach");function cr(e){e&&(e instanceof Array||(e=[e]),Wt(e,function(t){if(t.axisLabel){var r=t.axisLabel;Object.assign(r,r.textStyle),r.textStyle=null}}))}s(cr,"removeTextStyleInAxis");function Ef(e){Wt(e.series,function(t){ro(xf,t.type)>=0&&(Tf(t),t.coordinateSystem==="mapbox"&&(t.coordinateSystem="mapbox3D",e.mapbox3D=e.mapbox))}),cr(e.xAxis3D),cr(e.yAxis3D),cr(e.zAxis3D),cr(e.grid3D),Gt(e.geo3D)}s(Ef,"backwardCompat");function wf(e,t,r){try{return Object.defineProperty(e,t,{value:r,configurable:true,writable:true}),true}catch{}try{return Reflect.set(e,t,r)}catch{}return false}s(wf,"mountEChartsNamespace");var Jt=Ro;wf(Jt,"graphicGL",P);function Vi(e){this._layers={},this._zr=e}s(Vi,"EChartsGL");Vi.prototype.update=function(e,t){var r=this,n=t.getZr();if(!n.getWidth()||!n.getHeight()){console.warn("Dom has no width or height");return}function i(f){n.setSleepAfterStill(0);var u;f.coordinateSystem&&f.coordinateSystem.model,u=f.get("zlevel");var l=r._layers,c=l[u];if(!c){if(c=l[u]=new re("gl-"+u,n),n.painter.isSingleCanvas()){c.virtual=true;var h=new Jt.graphic.Image({z:1e4,style:{image:c.renderer.canvas},silent:true});c.__hostImage=h,n.add(h)}n.painter.insertLayer(u,c)}return c.__hostImage&&c.__hostImage.setStyle({width:c.renderer.getWidth(),height:c.renderer.getHeight()}),c}s(i,"getLayerGL");function a(f,u){f&&f.traverse(function(l){l.isRenderable&&l.isRenderable()&&(l.ignorePicking=l.$ignorePicking!=null?l.$ignorePicking:u)})}s(a,"setSilent");for(var o in this._layers)this._layers[o].removeViewsAll();e.eachComponent(function(f,u){if(f!=="series"){var l=t.getViewOfComponentModel(u),c=u.coordinateSystem;if(l.__ecgl__){var h;if(c){if(!c.viewGL){console.error("Can't find viewGL in coordinateSystem of component "+u.id);return}h=c.viewGL}else{if(!u.viewGL){console.error("Can't find viewGL of component "+u.id);return}h=c.viewGL}var h=c.viewGL,v=i(u);v.addView(h),l.afterRender&&l.afterRender(u,e,t,v),a(l.groupGL,u.get("silent"))}}}),e.eachSeries(function(f){var u=t.getViewOfSeriesModel(f),l=f.coordinateSystem;if(u.__ecgl__){if(l&&!l.viewGL&&!u.viewGL){console.error("Can't find viewGL of series "+u.id);return}var c=l&&l.viewGL||u.viewGL,h=i(f);h.addView(c),u.afterRender&&u.afterRender(f,e,t,h),a(u.groupGL,f.get("silent"))}})};Jt.registerPostInit(function(e){var t=e.getZr(),r=t.painter.dispose;t.painter.dispose=function(){typeof this.eachOtherLayer=="function"&&this.eachOtherLayer(function(n){n instanceof re&&n.dispose()}),r.call(this)}});Jt.registerPostUpdate(function(e,t){var r=t.getZr(),n=r.__egl=r.__egl||new Vi(r);n.update(e,t)});Jt.registerPreprocessor(Ef);const ki={vec3:g,vec4:b,mat3:H};function wu(e){const t=e.getVisual("style");if(t){const r=e.getVisual("drawType");return t[r]}}s(wu,"getVisualColor");function Au(e){return e.getVisual("style").opacity}s(Au,"getVisualOpacity");function Af(e,t){const r=e.getItemVisual(t,"style");if(r){const n=e.getVisual("drawType");return r[n]}}s(Af,"getItemVisualColor");function Su(e,t){const r=e.getItemVisual(t,"style");return r&&r.opacity}s(Su,"getItemVisualOpacity");function Sf(e,t){var r=[];return Wt(e.dimensions,function(n){var i=e.getDimensionInfo(n),a=i.otherDims,o=a[t];o!=null&&o!==false&&(r[o]=i.name)}),r}s(Sf,"otherDimToDataDim");function bu(e,t,r){function n(h){var v=[],d=Sf(i,"tooltip");d.length?Wt(d,function(m){p(i.get(m,t),m)}):Wt(h,p);function p(m,_){var y=i.getDimensionInfo(_);if(!(!y||y.otherDims.tooltip===false)){var E=y.type,T="- "+(y.tooltipName||y.name)+": "+(E==="ordinal"?m+"":E==="time"?io("yyyy/MM/dd hh:mm:ss",m):An(m));T&&v.push(er(T))}}return s(p,"setEachItem"),"<br/>"+v.join("<br/>")}s(n,"formatArrayValue");var i=e.getData(),a=e.getRawValue(t),o=kt(a)?n(a):er(An(a)),f=i.getName(t),u=Af(i,t);wi(u)&&u.colorStops&&(u=(u.colorStops[0]||{}).color),u=u||"transparent";var l=no(u),c=e.name;return c==="\0-"&&(c=""),c=c?er(c)+"<br/>":"",c+l+(f?er(f)+": "+o:o)}s(bu,"formatTooltip");function Cu(e,t,r){r=r||e.getSource();var n=t||yi(e.get("coordinateSystem"))||["x","y","z"],i=lo(r,{dimensionsDefine:r.dimensionsDefine||e.get("dimensions"),encodeDefine:r.encodeDefine||e.get("encode"),coordDimensions:n.map(function(f){var u=e.getReferringComponents(f+"Axis3D").models[0];return{type:u&&u.get("type")==="category"?"ordinal":"float",name:f}})});e.get("coordinateSystem")==="cartesian3D"&&i.forEach(function(f){if(n.indexOf(f.coordDim)>=0){var u=e.getReferringComponents(f.coordDim+"Axis3D").models[0];u&&u.get("type")==="category"&&(f.ordinalMeta=u.getOrdinalMeta())}});var a=Ao.enableDataStack(e,i,{byIndex:true,stackedCoordDimension:"z"}),o=new Si(i,e);return o.setCalculationInfo(a),o.initData(r),o}s(Cu,"createList");const _n={convertToDynamicArray:s(function(e){e&&this.resetOffset();var t=this.attributes;for(var r in t)e||!t[r].value?t[r].value=[]:t[r].value=Array.prototype.slice.call(t[r].value);e||!this.indices?this.indices=[]:this.indices=Array.prototype.slice.call(this.indices)},"convertToDynamicArray"),convertToTypedArray:s(function(){var e=this.attributes;for(var t in e)e[t].value&&e[t].value.length>0?e[t].value=new Float32Array(e[t].value):e[t].value=null;this.indices&&this.indices.length>0&&(this.indices=this.vertexCount>65535?new Uint32Array(this.indices):new Uint16Array(this.indices)),this.dirty()},"convertToTypedArray")};function Wr(e,t,r){var n=e[t];e[t]=e[r],e[r]=n}s(Wr,"swap");function Wi(e,t,r,n,i){var a=r,o=e[t];Wr(e,t,n);for(var f=r;f<n;f++)i(e[f],o)<0&&(Wr(e,f,a),a++);return Wr(e,n,a),a}s(Wi,"partition");function mr(e,t,r,n){if(r<n){var i=Math.floor((r+n)/2),a=Wi(e,i,r,n,t);mr(e,t,r,a-1),mr(e,t,a+1,n)}}s(mr,"quickSort");function Xi(){this._parts=[]}s(Xi,"ProgressiveQuickSort");Xi.prototype.step=function(e,t,r){var n=e.length;if(r===0){this._parts=[],this._sorted=false;var i=Math.floor(n/2);this._parts.push({pivot:i,left:0,right:n-1}),this._currentSortPartIdx=0}if(!this._sorted){var a=this._parts;if(a.length===0)return this._sorted=true,true;if(a.length<512){for(var o=0;o<a.length;o++)a[o].pivot=Wi(e,a[o].pivot,a[o].left,a[o].right,t);for(var f=[],o=0;o<a.length;o++){var u=a[o].left,l=a[o].pivot-1;l>u&&f.push({pivot:Math.floor((l+u)/2),left:u,right:l});var u=a[o].pivot+1,l=a[o].right;l>u&&f.push({pivot:Math.floor((l+u)/2),left:u,right:l})}a=this._parts=f}else for(var o=0;o<Math.floor(a.length/10);o++){var c=a.length-1-this._currentSortPartIdx;if(mr(e,t,a[c].left,a[c].right),this._currentSortPartIdx++,this._currentSortPartIdx===a.length)return this._sorted=true,true}return false}};Xi.sort=mr;function _r(e,t,r,n,i,a,o){this._zr=e,this._x=0,this._y=0,this._rowHeight=0,this.width=n,this.height=i,this.offsetX=t,this.offsetY=r,this.dpr=o,this.gap=a}s(_r,"ZRTextureAtlasSurfaceNode");_r.prototype={constructor:_r,clear:s(function(){this._x=0,this._y=0,this._rowHeight=0},"clear"),add:s(function(e,t,r){var n=e.getBoundingRect();t==null&&(t=n.width),r==null&&(r=n.height),t*=this.dpr,r*=this.dpr,this._fitElement(e,t,r);var i=this._x,a=this._y,o=this.width*this.dpr,f=this.height*this.dpr,u=this.gap;if(i+t+u>o&&(i=this._x=0,a+=this._rowHeight+u,this._y=a,this._rowHeight=0),this._x+=t+u,this._rowHeight=Math.max(this._rowHeight,r),a+r+u>f)return null;e.x+=this.offsetX*this.dpr+i,e.y+=this.offsetY*this.dpr+a,this._zr.add(e);var l=[this.offsetX/this.width,this.offsetY/this.height],c=[[i/o+l[0],a/f+l[1]],[(i+t)/o+l[0],(a+r)/f+l[1]]];return c},"add"),_fitElement:s(function(e,t,r){var n=e.getBoundingRect(),i=t/n.width,a=r/n.height;e.x=-n.x*i,e.y=-n.y*a,e.scaleX=i,e.scaleY=a,e.update()},"_fitElement")};function an(e){e=e||{},e.width=e.width||512,e.height=e.height||512,e.devicePixelRatio=e.devicePixelRatio||1,e.gap=e.gap==null?2:e.gap;var t=document.createElement("canvas");t.width=e.width*e.devicePixelRatio,t.height=e.height*e.devicePixelRatio,this._canvas=t,this._texture=new K({image:t,flipY:false});var r=this;this._zr=ao(t),Ui(this._zr,function(){r._texture.dirty(),r.onupdate&&r.onupdate()}),this._dpr=e.devicePixelRatio,this._coords={},this.onupdate=e.onupdate,this._gap=e.gap,this._textureAtlasNodes=[new _r(this._zr,0,0,e.width,e.height,this._gap,this._dpr)],this._nodeWidth=e.width,this._nodeHeight=e.height,this._currentNodeIdx=0}s(an,"ZRTextureAtlasSurface");an.prototype={clear:s(function(){for(var e=0;e<this._textureAtlasNodes.length;e++)this._textureAtlasNodes[e].clear();this._currentNodeIdx=0,this._zr.clear(),this._coords={}},"clear"),getWidth:s(function(){return this._width},"getWidth"),getHeight:s(function(){return this._height},"getHeight"),getTexture:s(function(){return this._texture},"getTexture"),getDevicePixelRatio:s(function(){return this._dpr},"getDevicePixelRatio"),getZr:s(function(){return this._zr},"getZr"),_getCurrentNode:s(function(){return this._textureAtlasNodes[this._currentNodeIdx]},"_getCurrentNode"),_expand:s(function(){if(this._currentNodeIdx++,this._textureAtlasNodes[this._currentNodeIdx])return this._textureAtlasNodes[this._currentNodeIdx];var e=4096/this._dpr,t=this._textureAtlasNodes,r=t.length,n=r*this._nodeWidth%e,i=Math.floor(r*this._nodeWidth/e)*this._nodeHeight;if(!(i>=e)){var a=(n+this._nodeWidth)*this._dpr,o=(i+this._nodeHeight)*this._dpr;try{this._zr.resize({width:a,height:o})}catch{this._canvas.width=a,this._canvas.height=o}var f=new _r(this._zr,n,i,this._nodeWidth,this._nodeHeight,this._gap,this._dpr);return this._textureAtlasNodes.push(f),f}},"_expand"),add:s(function(e,t,r){if(this._coords[e.id])return this._coords[e.id];var n=this._getCurrentNode().add(e,t,r);if(!n){var i=this._expand();if(!i)return;n=i.add(e,t,r)}return this._coords[e.id]=n,n},"add"),getCoordsScale:s(function(){var e=this._dpr;return[this._nodeWidth/this._canvas.width*e,this._nodeHeight/this._canvas.height*e]},"getCoordsScale"),getCoords:s(function(e){return this._coords[e]},"getCoords"),dispose:s(function(){this._zr.dispose()},"dispose")};var ai=[0,1,2,0,2,3],ji=ne.extend(function(){return{attributes:{position:new ne.Attribute("position","float",3,"POSITION"),texcoord:new ne.Attribute("texcoord","float",2,"TEXCOORD_0"),offset:new ne.Attribute("offset","float",2),color:new ne.Attribute("color","float",4,"COLOR")}}},{resetOffset:s(function(){this._vertexOffset=0,this._faceOffset=0},"resetOffset"),setSpriteCount:s(function(e){this._spriteCount=e;var t=e*4,r=e*2;this.vertexCount!==t&&(this.attributes.position.init(t),this.attributes.offset.init(t),this.attributes.color.init(t)),this.triangleCount!==r&&(this.indices=t>65535?new Uint32Array(r*3):new Uint16Array(r*3))},"setSpriteCount"),setSpriteAlign:s(function(e,t,r,n,i){r==null&&(r="left"),n==null&&(n="top");var a,o,f,u;switch(i=i||0,r){case"left":a=i,f=t[0]+i;break;case"center":case"middle":a=-t[0]/2,f=t[0]/2;break;case"right":a=-t[0]-i,f=-i;break}switch(n){case"bottom":o=i,u=t[1]+i;break;case"middle":o=-t[1]/2,u=t[1]/2;break;case"top":o=-t[1]-i,u=-i;break}var l=e*4,c=this.attributes.offset;c.set(l,[a,u]),c.set(l+1,[f,u]),c.set(l+2,[f,o]),c.set(l+3,[a,o])},"setSpriteAlign"),addSprite:s(function(e,t,r,n,i,a){var o=this._vertexOffset;this.setSprite(this._vertexOffset/4,e,t,r,n,i,a);for(var f=0;f<ai.length;f++)this.indices[this._faceOffset*3+f]=ai[f]+o;return this._faceOffset+=2,this._vertexOffset+=4,o/4},"addSprite"),setSprite:s(function(e,t,r,n,i,a,o){for(var f=e*4,u=this.attributes,l=0;l<4;l++)u.position.set(f+l,t);var c=u.texcoord;c.set(f,[n[0][0],n[0][1]]),c.set(f+1,[n[1][0],n[0][1]]),c.set(f+2,[n[1][0],n[1][1]]),c.set(f+3,[n[0][0],n[1][1]]),this.setSpriteAlign(e,r,i,a,o)},"setSprite")});Kt(ji.prototype,_n);const bf=`@export ecgl.labels.vertex

attribute vec3 position: POSITION;
attribute vec2 texcoord: TEXCOORD_0;
attribute vec2 offset;
#ifdef VERTEX_COLOR
attribute vec4 a_Color : COLOR;
varying vec4 v_Color;
#endif

uniform mat4 worldViewProjection : WORLDVIEWPROJECTION;
uniform vec4 viewport : VIEWPORT;

varying vec2 v_Texcoord;

void main()
{
 vec4 proj = worldViewProjection * vec4(position, 1.0);

 vec2 screen = (proj.xy / abs(proj.w) + 1.0) * 0.5 * viewport.zw;

 screen += offset;

 proj.xy = (screen / viewport.zw - 0.5) * 2.0 * abs(proj.w);
 gl_Position = proj;
#ifdef VERTEX_COLOR
 v_Color = a_Color;
#endif
 v_Texcoord = texcoord;
}
@end


@export ecgl.labels.fragment

uniform vec3 color : [1.0, 1.0, 1.0];
uniform float alpha : 1.0;
uniform sampler2D textureAtlas;
uniform vec2 uvScale: [1.0, 1.0];

#ifdef VERTEX_COLOR
varying vec4 v_Color;
#endif
varying float v_Miter;

varying vec2 v_Texcoord;

void main()
{
 gl_FragColor = vec4(color, alpha) * texture2D(textureAtlas, v_Texcoord * uvScale);
#ifdef VERTEX_COLOR
 gl_FragColor *= v_Color;
#endif
}

@end`;P.Shader.import(bf);const qi=P.Mesh.extend(function(){var e=new ji({dynamic:true}),t=new P.Material({shader:P.createShader("ecgl.labels"),transparent:true,depthMask:false});return{geometry:e,material:t,culling:false,castShadow:false,ignorePicking:true}});var Xr=ki.vec3,oi=[[0,0],[1,1]],wr=ne.extend(function(){return{segmentScale:1,dynamic:true,useNativeLine:true,attributes:{position:new ne.Attribute("position","float",3,"POSITION"),positionPrev:new ne.Attribute("positionPrev","float",3),positionNext:new ne.Attribute("positionNext","float",3),prevPositionPrev:new ne.Attribute("prevPositionPrev","float",3),prevPosition:new ne.Attribute("prevPosition","float",3),prevPositionNext:new ne.Attribute("prevPositionNext","float",3),offset:new ne.Attribute("offset","float",1),color:new ne.Attribute("color","float",4,"COLOR")}}},{resetOffset:s(function(){this._vertexOffset=0,this._triangleOffset=0,this._itemVertexOffsets=[]},"resetOffset"),setVertexCount:s(function(e){var t=this.attributes;this.vertexCount!==e&&(t.position.init(e),t.color.init(e),this.useNativeLine||(t.positionPrev.init(e),t.positionNext.init(e),t.offset.init(e)),e>65535?this.indices instanceof Uint16Array&&(this.indices=new Uint32Array(this.indices)):this.indices instanceof Uint32Array&&(this.indices=new Uint16Array(this.indices)))},"setVertexCount"),setTriangleCount:s(function(e){this.triangleCount!==e&&(e===0?this.indices=null:this.indices=this.vertexCount>65535?new Uint32Array(e*3):new Uint16Array(e*3))},"setTriangleCount"),_getCubicCurveApproxStep:s(function(e,t,r,n){var i=Xr.dist(e,t)+Xr.dist(r,t)+Xr.dist(n,r),a=1/(i+1)*this.segmentScale;return a},"_getCubicCurveApproxStep"),getCubicCurveVertexCount:s(function(e,t,r,n){var i=this._getCubicCurveApproxStep(e,t,r,n),a=Math.ceil(1/i);return this.useNativeLine?a*2:a*2+2},"getCubicCurveVertexCount"),getCubicCurveTriangleCount:s(function(e,t,r,n){var i=this._getCubicCurveApproxStep(e,t,r,n),a=Math.ceil(1/i);return this.useNativeLine?0:a*2},"getCubicCurveTriangleCount"),getLineVertexCount:s(function(){return this.getPolylineVertexCount(oi)},"getLineVertexCount"),getLineTriangleCount:s(function(){return this.getPolylineTriangleCount(oi)},"getLineTriangleCount"),getPolylineVertexCount:s(function(e){var t;if(typeof e=="number")t=e;else{var r=typeof e[0]!="number";t=r?e.length:e.length/3}return this.useNativeLine?(t-1)*2:(t-1)*2+2},"getPolylineVertexCount"),getPolylineTriangleCount:s(function(e){var t;if(typeof e=="number")t=e;else{var r=typeof e[0]!="number";t=r?e.length:e.length/3}return this.useNativeLine?0:Math.max(t-1,0)*2},"getPolylineTriangleCount"),addCubicCurve:s(function(e,t,r,n,i,a){a==null&&(a=1);for(var o=e[0],f=e[1],u=e[2],l=t[0],c=t[1],h=t[2],v=r[0],d=r[1],p=r[2],m=n[0],_=n[1],y=n[2],E=this._getCubicCurveApproxStep(e,t,r,n),T=E*E,x=T*E,S=3*E,M=3*T,F=6*T,N=6*x,U=o-l*2+v,G=f-c*2+d,B=u-h*2+p,k=(l-v)*3-o+m,W=(c-d)*3-f+_,z=(h-p)*3-u+y,X=o,j=f,Q=u,ie=(l-o)*S+U*M+k*x,me=(c-f)*S+G*M+W*x,we=(h-u)*S+B*M+z*x,he=U*F+k*N,ye=G*F+W*N,de=B*F+z*N,Se=k*N,Oe=W*N,Re=z*N,Rt=0,ke=0,mt=Math.ceil(1/E),Dt=new Float32Array((mt+1)*3),Dt=[],br=0,ke=0;ke<mt+1;ke++)Dt[br++]=X,Dt[br++]=j,Dt[br++]=Q,X+=ie,j+=me,Q+=we,ie+=he,me+=ye,we+=de,he+=Se,ye+=Oe,de+=Re,Rt+=E,Rt>1&&(X=ie>0?Math.min(X,m):Math.max(X,m),j=me>0?Math.min(j,_):Math.max(j,_),Q=we>0?Math.min(Q,y):Math.max(Q,y));return this.addPolyline(Dt,i,a)},"addCubicCurve"),addLine:s(function(e,t,r,n){return this.addPolyline([e,t],r,n)},"addLine"),addPolyline:s(function(e,t,r,n,i){if(e.length){var a=typeof e[0]!="number";if(i==null&&(i=a?e.length:e.length/3),!(i<2)){n==null&&(n=0),r==null&&(r=1),this._itemVertexOffsets.push(this._vertexOffset);var a=typeof e[0]!="number",o=a?typeof t[0]!="number":t.length/4===i,f=this.attributes.position,u=this.attributes.positionPrev,l=this.attributes.positionNext,c=this.attributes.color,h=this.attributes.offset,v=this.indices,d=this._vertexOffset,p,m;r=Math.max(r,.01);for(var _=n;_<i;_++){if(a)p=e[_],o?m=t[_]:m=t;else{var y=_*3;if(p=p||[],p[0]=e[y],p[1]=e[y+1],p[2]=e[y+2],o){var E=_*4;m=m||[],m[0]=t[E],m[1]=t[E+1],m[2]=t[E+2],m[3]=t[E+3]}else m=t}if(this.useNativeLine?_>1&&(f.copy(d,d-1),c.copy(d,d-1),d++):(_<i-1&&(u.set(d+2,p),u.set(d+3,p)),_>0&&(l.set(d-2,p),l.set(d-1,p)),f.set(d,p),f.set(d+1,p),c.set(d,m),c.set(d+1,m),h.set(d,r/2),h.set(d+1,-r/2),d+=2),this.useNativeLine)c.set(d,m),f.set(d,p),d++;else if(_>0){var T=this._triangleOffset*3,v=this.indices;v[T]=d-4,v[T+1]=d-3,v[T+2]=d-2,v[T+3]=d-3,v[T+4]=d-1,v[T+5]=d-2,this._triangleOffset+=2}}if(!this.useNativeLine){var x=this._vertexOffset,S=this._vertexOffset+i*2;u.copy(x,x+2),u.copy(x+1,x+3),l.copy(S-1,S-3),l.copy(S-2,S-4)}return this._vertexOffset=d,this._vertexOffset}}},"addPolyline"),setItemColor:s(function(e,t){for(var r=this._itemVertexOffsets[e],n=e<this._itemVertexOffsets.length-1?this._itemVertexOffsets[e+1]:this._vertexOffset,i=r;i<n;i++)this.attributes.color.set(i,t);this.dirty("color")},"setItemColor"),currentTriangleOffset:s(function(){return this._triangleOffset},"currentTriangleOffset"),currentVertexOffset:s(function(){return this._vertexOffset},"currentVertexOffset")});Kt(wr.prototype,_n);const Cf=`@export ecgl.lines3D.vertex

uniform mat4 worldViewProjection : WORLDVIEWPROJECTION;

attribute vec3 position: POSITION;
attribute vec4 a_Color : COLOR;
varying vec4 v_Color;

void main()
{
 gl_Position = worldViewProjection * vec4(position, 1.0);
 v_Color = a_Color;
}

@end

@export ecgl.lines3D.fragment

uniform vec4 color : [1.0, 1.0, 1.0, 1.0];

varying vec4 v_Color;

@import clay.util.srgb

void main()
{
#ifdef SRGB_DECODE
 gl_FragColor = sRGBToLinear(color * v_Color);
#else
 gl_FragColor = color * v_Color;
#endif
}
@end



@export ecgl.lines3D.clipNear

vec4 clipNear(vec4 p1, vec4 p2) {
 float n = (p1.w - near) / (p1.w - p2.w);
 return vec4(mix(p1.xy, p2.xy, n), -near, near);
}

@end

@export ecgl.lines3D.expandLine
#ifdef VERTEX_ANIMATION
 vec4 prevProj = worldViewProjection * vec4(mix(prevPositionPrev, positionPrev, percent), 1.0);
 vec4 currProj = worldViewProjection * vec4(mix(prevPosition, position, percent), 1.0);
 vec4 nextProj = worldViewProjection * vec4(mix(prevPositionNext, positionNext, percent), 1.0);
#else
 vec4 prevProj = worldViewProjection * vec4(positionPrev, 1.0);
 vec4 currProj = worldViewProjection * vec4(position, 1.0);
 vec4 nextProj = worldViewProjection * vec4(positionNext, 1.0);
#endif

 if (currProj.w < 0.0) {
 if (nextProj.w > 0.0) {
 currProj = clipNear(currProj, nextProj);
 }
 else if (prevProj.w > 0.0) {
 currProj = clipNear(currProj, prevProj);
 }
 }

 vec2 prevScreen = (prevProj.xy / abs(prevProj.w) + 1.0) * 0.5 * viewport.zw;
 vec2 currScreen = (currProj.xy / abs(currProj.w) + 1.0) * 0.5 * viewport.zw;
 vec2 nextScreen = (nextProj.xy / abs(nextProj.w) + 1.0) * 0.5 * viewport.zw;

 vec2 dir;
 float len = offset;
 if (position == positionPrev) {
 dir = normalize(nextScreen - currScreen);
 }
 else if (position == positionNext) {
 dir = normalize(currScreen - prevScreen);
 }
 else {
 vec2 dirA = normalize(currScreen - prevScreen);
 vec2 dirB = normalize(nextScreen - currScreen);

 vec2 tanget = normalize(dirA + dirB);

 float miter = 1.0 / max(dot(tanget, dirA), 0.5);
 len *= miter;
 dir = tanget;
 }

 dir = vec2(-dir.y, dir.x) * len;
 currScreen += dir;

 currProj.xy = (currScreen / viewport.zw - 0.5) * 2.0 * abs(currProj.w);
@end


@export ecgl.meshLines3D.vertex

attribute vec3 position: POSITION;
attribute vec3 positionPrev;
attribute vec3 positionNext;
attribute float offset;
attribute vec4 a_Color : COLOR;

#ifdef VERTEX_ANIMATION
attribute vec3 prevPosition;
attribute vec3 prevPositionPrev;
attribute vec3 prevPositionNext;
uniform float percent : 1.0;
#endif

uniform mat4 worldViewProjection : WORLDVIEWPROJECTION;
uniform vec4 viewport : VIEWPORT;
uniform float near : NEAR;

varying vec4 v_Color;

@import ecgl.common.wireframe.vertexHeader

@import ecgl.lines3D.clipNear

void main()
{
 @import ecgl.lines3D.expandLine

 gl_Position = currProj;

 v_Color = a_Color;

 @import ecgl.common.wireframe.vertexMain
}
@end


@export ecgl.meshLines3D.fragment

uniform vec4 color : [1.0, 1.0, 1.0, 1.0];

varying vec4 v_Color;

@import ecgl.common.wireframe.fragmentHeader

@import clay.util.srgb

void main()
{
#ifdef SRGB_DECODE
 gl_FragColor = sRGBToLinear(color * v_Color);
#else
 gl_FragColor = color * v_Color;
#endif

 @import ecgl.common.wireframe.fragmentMain
}

@end`,Mf={defaultOption:{viewControl:{projection:"perspective",autoRotate:false,autoRotateDirection:"cw",autoRotateSpeed:10,autoRotateAfterStill:3,damping:.8,rotateSensitivity:1,zoomSensitivity:1,panSensitivity:1,panMouseButton:"middle",rotateMouseButton:"left",distance:150,minDistance:40,maxDistance:400,orthographicSize:150,maxOrthographicSize:400,minOrthographicSize:20,center:[0,0,0],alpha:0,beta:0,minAlpha:-90,maxAlpha:90}},setView:s(function(e){e=e||{},this.option.viewControl=this.option.viewControl||{},e.alpha!=null&&(this.option.viewControl.alpha=e.alpha),e.beta!=null&&(this.option.viewControl.beta=e.beta),e.distance!=null&&(this.option.viewControl.distance=e.distance),e.center!=null&&(this.option.viewControl.center=e.center)},"setView")},Lf={defaultOption:{postEffect:{enable:false,bloom:{enable:true,intensity:.1},depthOfField:{enable:false,focalRange:20,focalDistance:50,blurRadius:10,fstop:2.8,quality:"medium"},screenSpaceAmbientOcclusion:{enable:false,radius:2,quality:"medium",intensity:1},screenSpaceReflection:{enable:false,quality:"medium",maxRoughness:.8},colorCorrection:{enable:true,exposure:0,brightness:0,contrast:1,saturation:1,lookupTexture:""},edge:{enable:false},FXAA:{enable:false}},temporalSuperSampling:{enable:"auto"}}},Pf={defaultOption:{light:{main:{shadow:false,shadowQuality:"high",color:"#fff",intensity:1,alpha:0,beta:0},ambient:{color:"#fff",intensity:.2},ambientCubemap:{texture:null,exposure:1,diffuseIntensity:.5,specularIntensity:.5}}}};var gr=s(function(){this._pool={},this._allocatedTextures=[]},"TexturePool");gr.prototype={constructor:gr,get:s(function(e){var t=si(e);this._pool.hasOwnProperty(t)||(this._pool[t]=[]);var r=this._pool[t];if(!r.length){var n=new K(e);return this._allocatedTextures.push(n),n}return r.pop()},"get"),put:s(function(e){var t=si(e);this._pool.hasOwnProperty(t)||(this._pool[t]=[]);var r=this._pool[t];r.push(e)},"put"),clear:s(function(e){for(var t=0;t<this._allocatedTextures.length;t++)this._allocatedTextures[t].dispose(e);this._pool={},this._allocatedTextures=[]},"clear")};var Yi={width:512,height:512,type:A.UNSIGNED_BYTE,format:A.RGBA,wrapS:A.CLAMP_TO_EDGE,wrapT:A.CLAMP_TO_EDGE,minFilter:A.LINEAR_MIPMAP_LINEAR,magFilter:A.LINEAR,useMipmap:true,anisotropic:1,flipY:true,unpackAlignment:4,premultiplyAlpha:false},jr=Object.keys(Yi);function si(e){ce.defaultsWithPropList(e,Yi,jr),Nf(e);for(var t="",r=0;r<jr.length;r++){var n=jr[r],i=e[n].toString();t+=i}return t}s(si,"generateKey");function Nf(e){var t=Rf(e.width,e.height);e.format===A.DEPTH_COMPONENT&&(e.useMipmap=false),(!t||!e.useMipmap)&&(e.minFilter==A.NEAREST_MIPMAP_NEAREST||e.minFilter==A.NEAREST_MIPMAP_LINEAR?e.minFilter=A.NEAREST:(e.minFilter==A.LINEAR_MIPMAP_LINEAR||e.minFilter==A.LINEAR_MIPMAP_NEAREST)&&(e.minFilter=A.LINEAR)),t||(e.wrapS=A.CLAMP_TO_EDGE,e.wrapT=A.CLAMP_TO_EDGE)}s(Nf,"fallBack");function Rf(e,t){return(e&e-1)===0&&(t&t-1)===0}s(Rf,"isPowerOfTwo");const Df=`@export clay.sm.depth.vertex
uniform mat4 worldViewProjection : WORLDVIEWPROJECTION;
attribute vec3 position : POSITION;
attribute vec2 texcoord : TEXCOORD_0;
uniform vec2 uvRepeat = vec2(1.0, 1.0);
uniform vec2 uvOffset = vec2(0.0, 0.0);
@import clay.chunk.skinning_header
@import clay.chunk.instancing_header
varying vec4 v_ViewPosition;
varying vec2 v_Texcoord;
void main(){
 vec4 P = vec4(position, 1.0);
#ifdef SKINNING
 @import clay.chunk.skin_matrix
 P = skinMatrixWS * P;
#endif
#ifdef INSTANCING
 @import clay.chunk.instancing_matrix
 P = instanceMat * P;
#endif
 v_ViewPosition = worldViewProjection * P;
 gl_Position = v_ViewPosition;
 v_Texcoord = texcoord * uvRepeat + uvOffset;
}
@end
@export clay.sm.depth.fragment
varying vec4 v_ViewPosition;
varying vec2 v_Texcoord;
uniform float bias : 0.001;
uniform float slopeScale : 1.0;
uniform sampler2D alphaMap;
uniform float alphaCutoff: 0.0;
@import clay.util.encode_float
void main(){
 float depth = v_ViewPosition.z / v_ViewPosition.w;
 if (alphaCutoff > 0.0) {
 if (texture2D(alphaMap, v_Texcoord).a <= alphaCutoff) {
 discard;
 }
 }
#ifdef USE_VSM
 depth = depth * 0.5 + 0.5;
 float moment1 = depth;
 float moment2 = depth * depth;
 #ifdef SUPPORT_STANDARD_DERIVATIVES
 float dx = dFdx(depth);
 float dy = dFdy(depth);
 moment2 += 0.25*(dx*dx+dy*dy);
 #endif
 gl_FragColor = vec4(moment1, moment2, 0.0, 1.0);
#else
 #ifdef SUPPORT_STANDARD_DERIVATIVES
 float dx = dFdx(depth);
 float dy = dFdy(depth);
 depth += sqrt(dx*dx + dy*dy) * slopeScale + bias;
 #else
 depth += bias;
 #endif
 gl_FragColor = encodeFloat(depth * 0.5 + 0.5);
#endif
}
@end
@export clay.sm.debug_depth
uniform sampler2D depthMap;
varying vec2 v_Texcoord;
@import clay.util.decode_float
void main() {
 vec4 tex = texture2D(depthMap, v_Texcoord);
#ifdef USE_VSM
 gl_FragColor = vec4(tex.rgb, 1.0);
#else
 float depth = decodeFloat(tex);
 gl_FragColor = vec4(depth, depth, depth, 1.0);
#endif
}
@end
@export clay.sm.distance.vertex
uniform mat4 worldViewProjection : WORLDVIEWPROJECTION;
uniform mat4 world : WORLD;
attribute vec3 position : POSITION;
@import clay.chunk.skinning_header
varying vec3 v_WorldPosition;
void main (){
 vec4 P = vec4(position, 1.0);
#ifdef SKINNING
 @import clay.chunk.skin_matrix
 P = skinMatrixWS * P;
#endif
#ifdef INSTANCING
 @import clay.chunk.instancing_matrix
 P = instanceMat * P;
#endif
 gl_Position = worldViewProjection * P;
 v_WorldPosition = (world * P).xyz;
}
@end
@export clay.sm.distance.fragment
uniform vec3 lightPosition;
uniform float range : 100;
varying vec3 v_WorldPosition;
@import clay.util.encode_float
void main(){
 float dist = distance(lightPosition, v_WorldPosition);
#ifdef USE_VSM
 gl_FragColor = vec4(dist, dist * dist, 0.0, 0.0);
#else
 dist = dist / range;
 gl_FragColor = encodeFloat(dist);
#endif
}
@end
@export clay.plugin.shadow_map_common
@import clay.util.decode_float
float tapShadowMap(sampler2D map, vec2 uv, float z){
 vec4 tex = texture2D(map, uv);
 return step(z, decodeFloat(tex) * 2.0 - 1.0);
}
float pcf(sampler2D map, vec2 uv, float z, float textureSize, vec2 scale) {
 float shadowContrib = tapShadowMap(map, uv, z);
 vec2 offset = vec2(1.0 / textureSize) * scale;
#ifdef PCF_KERNEL_SIZE
 for (int _idx_ = 0; _idx_ < PCF_KERNEL_SIZE; _idx_++) {{
 shadowContrib += tapShadowMap(map, uv + offset * pcfKernel[_idx_], z);
 }}
 return shadowContrib / float(PCF_KERNEL_SIZE + 1);
#else
 shadowContrib += tapShadowMap(map, uv+vec2(offset.x, 0.0), z);
 shadowContrib += tapShadowMap(map, uv+vec2(offset.x, offset.y), z);
 shadowContrib += tapShadowMap(map, uv+vec2(-offset.x, offset.y), z);
 shadowContrib += tapShadowMap(map, uv+vec2(0.0, offset.y), z);
 shadowContrib += tapShadowMap(map, uv+vec2(-offset.x, 0.0), z);
 shadowContrib += tapShadowMap(map, uv+vec2(-offset.x, -offset.y), z);
 shadowContrib += tapShadowMap(map, uv+vec2(offset.x, -offset.y), z);
 shadowContrib += tapShadowMap(map, uv+vec2(0.0, -offset.y), z);
 return shadowContrib / 9.0;
#endif
}
float pcf(sampler2D map, vec2 uv, float z, float textureSize) {
 return pcf(map, uv, z, textureSize, vec2(1.0));
}
float chebyshevUpperBound(vec2 moments, float z){
 float p = 0.0;
 z = z * 0.5 + 0.5;
 if (z <= moments.x) {
 p = 1.0;
 }
 float variance = moments.y - moments.x * moments.x;
 variance = max(variance, 0.0000001);
 float mD = moments.x - z;
 float pMax = variance / (variance + mD * mD);
 pMax = clamp((pMax-0.4)/(1.0-0.4), 0.0, 1.0);
 return max(p, pMax);
}
float computeShadowContrib(
 sampler2D map, mat4 lightVPM, vec3 position, float textureSize, vec2 scale, vec2 offset
) {
 vec4 posInLightSpace = lightVPM * vec4(position, 1.0);
 posInLightSpace.xyz /= posInLightSpace.w;
 float z = posInLightSpace.z;
 if(all(greaterThan(posInLightSpace.xyz, vec3(-0.99, -0.99, -1.0))) &&
 all(lessThan(posInLightSpace.xyz, vec3(0.99, 0.99, 1.0)))){
 vec2 uv = (posInLightSpace.xy+1.0) / 2.0;
 #ifdef USE_VSM
 vec2 moments = texture2D(map, uv * scale + offset).xy;
 return chebyshevUpperBound(moments, z);
 #else
 return pcf(map, uv * scale + offset, z, textureSize, scale);
 #endif
 }
 return 1.0;
}
float computeShadowContrib(sampler2D map, mat4 lightVPM, vec3 position, float textureSize) {
 return computeShadowContrib(map, lightVPM, position, textureSize, vec2(1.0), vec2(0.0));
}
float computeShadowContribOmni(samplerCube map, vec3 direction, float range)
{
 float dist = length(direction);
 vec4 shadowTex = textureCube(map, direction);
#ifdef USE_VSM
 vec2 moments = shadowTex.xy;
 float variance = moments.y - moments.x * moments.x;
 float mD = moments.x - dist;
 float p = variance / (variance + mD * mD);
 if(moments.x + 0.001 < dist){
 return clamp(p, 0.0, 1.0);
 }else{
 return 1.0;
 }
#else
 return step(dist, (decodeFloat(shadowTex) + 0.0002) * range);
#endif
}
@end
@export clay.plugin.compute_shadow_map
#if defined(SPOT_LIGHT_SHADOWMAP_COUNT) || defined(DIRECTIONAL_LIGHT_SHADOWMAP_COUNT) || defined(POINT_LIGHT_SHADOWMAP_COUNT)
#ifdef SPOT_LIGHT_SHADOWMAP_COUNT
uniform sampler2D spotLightShadowMaps[SPOT_LIGHT_SHADOWMAP_COUNT]:unconfigurable;
uniform mat4 spotLightMatrices[SPOT_LIGHT_SHADOWMAP_COUNT]:unconfigurable;
uniform float spotLightShadowMapSizes[SPOT_LIGHT_SHADOWMAP_COUNT]:unconfigurable;
#endif
#ifdef DIRECTIONAL_LIGHT_SHADOWMAP_COUNT
#if defined(SHADOW_CASCADE)
uniform sampler2D directionalLightShadowMaps[1]:unconfigurable;
uniform mat4 directionalLightMatrices[SHADOW_CASCADE]:unconfigurable;
uniform float directionalLightShadowMapSizes[1]:unconfigurable;
uniform float shadowCascadeClipsNear[SHADOW_CASCADE]:unconfigurable;
uniform float shadowCascadeClipsFar[SHADOW_CASCADE]:unconfigurable;
#else
uniform sampler2D directionalLightShadowMaps[DIRECTIONAL_LIGHT_SHADOWMAP_COUNT]:unconfigurable;
uniform mat4 directionalLightMatrices[DIRECTIONAL_LIGHT_SHADOWMAP_COUNT]:unconfigurable;
uniform float directionalLightShadowMapSizes[DIRECTIONAL_LIGHT_SHADOWMAP_COUNT]:unconfigurable;
#endif
#endif
#ifdef POINT_LIGHT_SHADOWMAP_COUNT
uniform samplerCube pointLightShadowMaps[POINT_LIGHT_SHADOWMAP_COUNT]:unconfigurable;
#endif
uniform bool shadowEnabled : true;
#ifdef PCF_KERNEL_SIZE
uniform vec2 pcfKernel[PCF_KERNEL_SIZE];
#endif
@import clay.plugin.shadow_map_common
#if defined(SPOT_LIGHT_SHADOWMAP_COUNT)
void computeShadowOfSpotLights(vec3 position, inout float shadowContribs[SPOT_LIGHT_COUNT] ) {
 float shadowContrib;
 for(int _idx_ = 0; _idx_ < SPOT_LIGHT_SHADOWMAP_COUNT; _idx_++) {{
 shadowContrib = computeShadowContrib(
 spotLightShadowMaps[_idx_], spotLightMatrices[_idx_], position,
 spotLightShadowMapSizes[_idx_]
 );
 shadowContribs[_idx_] = shadowContrib;
 }}
 for(int _idx_ = SPOT_LIGHT_SHADOWMAP_COUNT; _idx_ < SPOT_LIGHT_COUNT; _idx_++){{
 shadowContribs[_idx_] = 1.0;
 }}
}
#endif
#if defined(DIRECTIONAL_LIGHT_SHADOWMAP_COUNT)
#ifdef SHADOW_CASCADE
void computeShadowOfDirectionalLights(vec3 position, inout float shadowContribs[DIRECTIONAL_LIGHT_COUNT]){
 float depth = (2.0 * gl_FragCoord.z - gl_DepthRange.near - gl_DepthRange.far)
 / (gl_DepthRange.far - gl_DepthRange.near);
 float shadowContrib;
 shadowContribs[0] = 1.0;
 for (int _idx_ = 0; _idx_ < SHADOW_CASCADE; _idx_++) {{
 if (
 depth >= shadowCascadeClipsNear[_idx_] &&
 depth <= shadowCascadeClipsFar[_idx_]
 ) {
 shadowContrib = computeShadowContrib(
 directionalLightShadowMaps[0], directionalLightMatrices[_idx_], position,
 directionalLightShadowMapSizes[0],
 vec2(1.0 / float(SHADOW_CASCADE), 1.0),
 vec2(float(_idx_) / float(SHADOW_CASCADE), 0.0)
 );
 shadowContribs[0] = shadowContrib;
 }
 }}
 for(int _idx_ = DIRECTIONAL_LIGHT_SHADOWMAP_COUNT; _idx_ < DIRECTIONAL_LIGHT_COUNT; _idx_++) {{
 shadowContribs[_idx_] = 1.0;
 }}
}
#else
void computeShadowOfDirectionalLights(vec3 position, inout float shadowContribs[DIRECTIONAL_LIGHT_COUNT]){
 float shadowContrib;
 for(int _idx_ = 0; _idx_ < DIRECTIONAL_LIGHT_SHADOWMAP_COUNT; _idx_++) {{
 shadowContrib = computeShadowContrib(
 directionalLightShadowMaps[_idx_], directionalLightMatrices[_idx_], position,
 directionalLightShadowMapSizes[_idx_]
 );
 shadowContribs[_idx_] = shadowContrib;
 }}
 for(int _idx_ = DIRECTIONAL_LIGHT_SHADOWMAP_COUNT; _idx_ < DIRECTIONAL_LIGHT_COUNT; _idx_++) {{
 shadowContribs[_idx_] = 1.0;
 }}
}
#endif
#endif
#if defined(POINT_LIGHT_SHADOWMAP_COUNT)
void computeShadowOfPointLights(vec3 position, inout float shadowContribs[POINT_LIGHT_COUNT] ){
 vec3 lightPosition;
 vec3 direction;
 for(int _idx_ = 0; _idx_ < POINT_LIGHT_SHADOWMAP_COUNT; _idx_++) {{
 lightPosition = pointLightPosition[_idx_];
 direction = position - lightPosition;
 shadowContribs[_idx_] = computeShadowContribOmni(pointLightShadowMaps[_idx_], direction, pointLightRange[_idx_]);
 }}
 for(int _idx_ = POINT_LIGHT_SHADOWMAP_COUNT; _idx_ < POINT_LIGHT_COUNT; _idx_++) {{
 shadowContribs[_idx_] = 1.0;
 }}
}
#endif
#endif
@end`;var tt=["px","nx","py","ny","pz","nz"];I.import(Df);function qr(e,t,r){if(r==="alphaMap")return e.material.get("diffuseMap");if(r==="alphaCutoff"){if(e.material.isDefined("fragment","ALPHA_TEST")&&e.material.get("diffuseMap")){var n=e.material.get("alphaCutoff");return n||0}return 0}else return r==="uvRepeat"?e.material.get("uvRepeat"):r==="uvOffset"?e.material.get("uvOffset"):t.get(r)}s(qr,"getDepthMaterialUniform");function fi(e,t){var r=e.material,n=t.material;return r.get("diffuseMap")!==n.get("diffuseMap")||(r.get("alphaCutoff")||0)!==(n.get("alphaCutoff")||0)}s(fi,"isDepthMaterialChanged");var Xe=Ae.extend(function(){return{softShadow:Xe.PCF,shadowBlur:1,lightFrustumBias:"auto",kernelPCF:new Float32Array([1,0,1,1,-1,1,0,1,-1,0,-1,-1,1,-1,0,-1]),precision:"highp",_lastRenderNotCastShadow:false,_frameBuffer:new pe,_textures:{},_shadowMapNumber:{POINT_LIGHT:0,DIRECTIONAL_LIGHT:0,SPOT_LIGHT:0},_depthMaterials:{},_distanceMaterials:{},_receivers:[],_lightsCastShadow:[],_lightCameras:{},_lightMaterials:{},_texturePool:new gr}},function(){this._gaussianPassH=new Ce({fragment:I.source("clay.compositor.gaussian_blur")}),this._gaussianPassV=new Ce({fragment:I.source("clay.compositor.gaussian_blur")}),this._gaussianPassH.setUniform("blurSize",this.shadowBlur),this._gaussianPassH.setUniform("blurDir",0),this._gaussianPassV.setUniform("blurSize",this.shadowBlur),this._gaussianPassV.setUniform("blurDir",1),this._outputDepthPass=new Ce({fragment:I.source("clay.sm.debug_depth")})},{render:s(function(e,t,r,n){r||(r=t.getMainCamera()),this.trigger("beforerender",this,e,t,r),this._renderShadowPass(e,t,r,n),this.trigger("afterrender",this,e,t,r)},"render"),renderDebug:s(function(e,t){e.saveClear();var r=e.viewport,n=0,i=0,a=t||r.width/4,o=a;this.softShadow===Xe.VSM?this._outputDepthPass.material.define("fragment","USE_VSM"):this._outputDepthPass.material.undefine("fragment","USE_VSM");for(var f in this._textures){var u=this._textures[f];e.setViewport(n,i,a*u.width/u.height,o),this._outputDepthPass.setUniform("depthMap",u),this._outputDepthPass.render(e),n+=a*u.width/u.height}e.setViewport(r),e.restoreClear()},"renderDebug"),_updateReceivers:s(function(e,t){if(t.receiveShadow?(this._receivers.push(t),t.material.set("shadowEnabled",1),t.material.set("pcfKernel",this.kernelPCF)):t.material.set("shadowEnabled",0),this.softShadow===Xe.VSM)t.material.define("fragment","USE_VSM"),t.material.undefine("fragment","PCF_KERNEL_SIZE");else{t.material.undefine("fragment","USE_VSM");var r=this.kernelPCF;r&&r.length?t.material.define("fragment","PCF_KERNEL_SIZE",r.length/2):t.material.undefine("fragment","PCF_KERNEL_SIZE")}},"_updateReceivers"),_update:s(function(e,t){var r=this;t.traverse(function(a){a.isRenderable()&&r._updateReceivers(e,a)});for(var n=0;n<t.lights.length;n++){var i=t.lights[n];i.castShadow&&!i.invisible&&this._lightsCastShadow.push(i)}},"_update"),_renderShadowPass:s(function(e,t,r,n){for(var i in this._shadowMapNumber)this._shadowMapNumber[i]=0;this._lightsCastShadow.length=0,this._receivers.length=0;var a=e.gl;if(n||t.update(),r&&r.update(),t.updateLights(),this._update(e,t),!this._lightsCastShadow.length&&this._lastRenderNotCastShadow)return;this._lastRenderNotCastShadow=this._lightsCastShadow===0,a.enable(a.DEPTH_TEST),a.depthMask(true),a.disable(a.BLEND),a.clearColor(1,1,1,1);for(var o=[],f=[],u=[],l=[],c=[],h=[],v,d=0;d<this._lightsCastShadow.length;d++){var p=this._lightsCastShadow[d];if(p.type==="DIRECTIONAL_LIGHT"){if(v){console.warn("Only one direectional light supported with shadow cascade");continue}if(p.shadowCascade>4){console.warn("Support at most 4 cascade");continue}p.shadowCascade>1&&(v=p),this.renderDirectionalLightShadow(e,t,r,p,c,l,u)}else p.type==="SPOT_LIGHT"?this.renderSpotLightShadow(e,t,p,f,o):p.type==="POINT_LIGHT"&&this.renderPointLightShadow(e,t,p,h);this._shadowMapNumber[p.type]++}for(var m in this._shadowMapNumber)for(var _=this._shadowMapNumber[m],y=m+"_SHADOWMAP_COUNT",d=0;d<this._receivers.length;d++){var E=this._receivers[d],T=E.material;T.fragmentDefines[y]!==_&&(_>0?T.define("fragment",y,_):T.isDefined("fragment",y)&&T.undefine("fragment",y))}for(var d=0;d<this._receivers.length;d++){var E=this._receivers[d],T=E.material;v?T.define("fragment","SHADOW_CASCADE",v.shadowCascade):T.undefine("fragment","SHADOW_CASCADE")}var x=t.shadowUniforms;function S(G){return G.height}if(s(S,"getSize"),u.length>0){var M=u.map(S);if(x.directionalLightShadowMaps={value:u,type:"tv"},x.directionalLightMatrices={value:l,type:"m4v"},x.directionalLightShadowMapSizes={value:M,type:"1fv"},v){var F=c.slice(),N=c.slice();F.pop(),N.shift(),F.reverse(),N.reverse(),l.reverse(),x.shadowCascadeClipsNear={value:F,type:"1fv"},x.shadowCascadeClipsFar={value:N,type:"1fv"}}}if(o.length>0){var U=o.map(S),x=t.shadowUniforms;x.spotLightShadowMaps={value:o,type:"tv"},x.spotLightMatrices={value:f,type:"m4v"},x.spotLightShadowMapSizes={value:U,type:"1fv"}}h.length>0&&(x.pointLightShadowMaps={value:h,type:"tv"})},"_renderShadowPass"),renderDirectionalLightShadow:function(){var e=new Tr,t=new O,r=new Te,n=new O,i=new O,a=new O,o=new O;return function(f,u,l,c,h,v,d){var p=this._getDepthMaterial(c),m={getMaterial:s(function(de){return de.shadowDepthMaterial||p},"getMaterial"),isMaterialChanged:fi,getUniform:qr,ifRender:s(function(de){return de.castShadow},"ifRender"),sortCompare:Ue.opaqueSortCompare};if(!u.viewBoundingBoxLastFrame.isFinite()){var _=u.getBoundingBox();u.viewBoundingBoxLastFrame.copy(_).applyTransform(l.viewMatrix)}var y=Math.min(-u.viewBoundingBoxLastFrame.min.z,l.far),E=Math.max(-u.viewBoundingBoxLastFrame.max.z,l.near),T=this._getDirectionalLightCamera(c,u,l),x=a.array;o.copy(T.projectionMatrix),C.invert(i.array,T.worldTransform.array),C.multiply(i.array,i.array,l.worldTransform.array),C.multiply(x,o.array,i.array);for(var S=[],M=l instanceof _e,F=(l.near+l.far)/(l.near-l.far),N=2*l.near*l.far/(l.near-l.far),U=0;U<=c.shadowCascade;U++){var G=E*Math.pow(y/E,U/c.shadowCascade),B=E+(y-E)*U/c.shadowCascade,k=G*c.cascadeSplitLogFactor+B*(1-c.cascadeSplitLogFactor);S.push(k),h.push(-(-k*F+N)/-k)}var W=this._getTexture(c,c.shadowCascade);d.push(W);var z=f.viewport,X=f.gl;this._frameBuffer.attach(W),this._frameBuffer.bind(f),X.clear(X.COLOR_BUFFER_BIT|X.DEPTH_BUFFER_BIT);for(var U=0;U<c.shadowCascade;U++){var j=S[U],Q=S[U+1];M?C.perspective(t.array,l.fov/180*Math.PI,l.aspect,j,Q):C.ortho(t.array,l.left,l.right,l.bottom,l.top,j,Q),e.setFromProjection(t),e.getTransformedBoundingBox(r,i),r.applyProjection(o);var ie=r.min.array,me=r.max.array;ie[0]=Math.max(ie[0],-1),ie[1]=Math.max(ie[1],-1),me[0]=Math.min(me[0],1),me[1]=Math.min(me[1],1),n.ortho(ie[0],me[0],ie[1],me[1],1,-1),T.projectionMatrix.multiplyLeft(n);var we=c.shadowResolution||512;f.setViewport((c.shadowCascade-U-1)*we,0,we,we,1);var he=u.updateRenderList(T);f.renderPass(he.opaque,T,m),this.softShadow===Xe.VSM&&this._gaussianFilter(f,W,W.width);var ye=new O;ye.copy(T.viewMatrix).multiplyLeft(T.projectionMatrix),v.push(ye.array),T.projectionMatrix.copy(o)}this._frameBuffer.unbind(f),f.setViewport(z)}}(),renderSpotLightShadow:s(function(e,t,r,n,i){var a=this._getTexture(r),o=this._getSpotLightCamera(r),f=e.gl;this._frameBuffer.attach(a),this._frameBuffer.bind(e),f.clear(f.COLOR_BUFFER_BIT|f.DEPTH_BUFFER_BIT);var u=this._getDepthMaterial(r),l={getMaterial:s(function(v){return v.shadowDepthMaterial||u},"getMaterial"),isMaterialChanged:fi,getUniform:qr,ifRender:s(function(v){return v.castShadow},"ifRender"),sortCompare:Ue.opaqueSortCompare},c=t.updateRenderList(o);e.renderPass(c.opaque,o,l),this._frameBuffer.unbind(e),this.softShadow===Xe.VSM&&this._gaussianFilter(e,a,a.width);var h=new O;h.copy(o.worldTransform).invert().multiplyLeft(o.projectionMatrix),i.push(a),n.push(h.array)},"renderSpotLightShadow"),renderPointLightShadow:s(function(e,t,r,n){var i=this._getTexture(r),a=e.gl;n.push(i);var o=this._getDepthMaterial(r),f={getMaterial:s(function(E){return E.shadowDepthMaterial||o},"getMaterial"),getUniform:qr,sortCompare:Ue.opaqueSortCompare},u={px:[],py:[],pz:[],nx:[],ny:[],nz:[]},l=new Te,c=r.getWorldPosition().array,h=new Te,v=r.range;h.min.setArray(c),h.max.setArray(c);var d=new w(v,v,v);h.max.add(d),h.min.sub(d);var p={px:false,py:false,pz:false,nx:false,ny:false,nz:false};t.traverse(function(E){if(E.isRenderable()&&E.castShadow){var T=E.geometry;if(!T.boundingBox){for(var x=0;x<tt.length;x++)u[tt[x]].push(E);return}if(l.transformFrom(T.boundingBox,E.worldTransform),!l.intersectBoundingBox(h))return;l.updateVertices();for(var x=0;x<tt.length;x++)p[tt[x]]=false;for(var x=0;x<8;x++){var S=l.vertices[x],M=S[0]-c[0],F=S[1]-c[1],N=S[2]-c[2],U=Math.abs(M),G=Math.abs(F),B=Math.abs(N);U>G?U>B?p[M>0?"px":"nx"]=true:p[N>0?"pz":"nz"]=true:G>B?p[F>0?"py":"ny"]=true:p[N>0?"pz":"nz"]=true}for(var x=0;x<tt.length;x++)p[tt[x]]&&u[tt[x]].push(E)}});for(var m=0;m<6;m++){var _=tt[m],y=this._getPointLightCamera(r,_);this._frameBuffer.attach(i,a.COLOR_ATTACHMENT0,a.TEXTURE_CUBE_MAP_POSITIVE_X+m),this._frameBuffer.bind(e),a.clear(a.COLOR_BUFFER_BIT|a.DEPTH_BUFFER_BIT),e.renderPass(u[_],y,f)}this._frameBuffer.unbind(e)},"renderPointLightShadow"),_getDepthMaterial:s(function(e){var t=this._lightMaterials[e.__uid__],r=e.type==="POINT_LIGHT";if(!t){var n=r?"clay.sm.distance.":"clay.sm.depth.";t=new Qe({precision:this.precision,shader:new I(I.source(n+"vertex"),I.source(n+"fragment"))}),this._lightMaterials[e.__uid__]=t}return e.shadowSlopeScale!=null&&t.setUniform("slopeScale",e.shadowSlopeScale),e.shadowBias!=null&&t.setUniform("bias",e.shadowBias),this.softShadow===Xe.VSM?t.define("fragment","USE_VSM"):t.undefine("fragment","USE_VSM"),r&&(t.set("lightPosition",e.getWorldPosition().array),t.set("range",e.range)),t},"_getDepthMaterial"),_gaussianFilter:s(function(e,t,r){var n={width:r,height:r,type:R.FLOAT},i=this._texturePool.get(n);this._frameBuffer.attach(i),this._frameBuffer.bind(e),this._gaussianPassH.setUniform("texture",t),this._gaussianPassH.setUniform("textureWidth",r),this._gaussianPassH.render(e),this._frameBuffer.attach(t),this._gaussianPassV.setUniform("texture",i),this._gaussianPassV.setUniform("textureHeight",r),this._gaussianPassV.render(e),this._frameBuffer.unbind(e),this._texturePool.put(i)},"_gaussianFilter"),_getTexture:s(function(e,t){var r=e.__uid__,n=this._textures[r],i=e.shadowResolution||512;return t=t||1,n||(e.type==="POINT_LIGHT"?n=new vt:n=new K,n.width=i*t,n.height=i,this.softShadow===Xe.VSM?(n.type=R.FLOAT,n.anisotropic=4):(n.minFilter=A.NEAREST,n.magFilter=A.NEAREST,n.useMipmap=false),this._textures[r]=n),n},"_getTexture"),_getPointLightCamera:s(function(e,t){this._lightCameras.point||(this._lightCameras.point={px:new _e,nx:new _e,py:new _e,ny:new _e,pz:new _e,nz:new _e});var r=this._lightCameras.point[t];switch(r.far=e.range,r.fov=90,r.position.set(0,0,0),t){case"px":r.lookAt(w.POSITIVE_X,w.NEGATIVE_Y);break;case"nx":r.lookAt(w.NEGATIVE_X,w.NEGATIVE_Y);break;case"py":r.lookAt(w.POSITIVE_Y,w.POSITIVE_Z);break;case"ny":r.lookAt(w.NEGATIVE_Y,w.NEGATIVE_Z);break;case"pz":r.lookAt(w.POSITIVE_Z,w.NEGATIVE_Y);break;case"nz":r.lookAt(w.NEGATIVE_Z,w.NEGATIVE_Y);break}return e.getWorldPosition(r.position),r.update(),r},"_getPointLightCamera"),_getDirectionalLightCamera:function(){var e=new O,t=new Te,r=new Te;return function(n,i,a){this._lightCameras.directional||(this._lightCameras.directional=new qt);var o=this._lightCameras.directional;t.copy(i.viewBoundingBoxLastFrame),t.intersection(a.frustum.boundingBox),o.position.copy(t.min).add(t.max).scale(.5).transformMat4(a.worldTransform),o.rotation.copy(n.rotation),o.scale.copy(n.scale),o.updateWorldTransform(),O.invert(e,o.worldTransform),O.multiply(e,e,a.worldTransform),r.copy(t).applyTransform(e);var f=r.min.array,u=r.max.array;return o.position.set((f[0]+u[0])/2,(f[1]+u[1])/2,u[2]).transformMat4(o.worldTransform),o.near=0,o.far=-f[2]+u[2],isNaN(this.lightFrustumBias)?o.far*=4:o.far+=this.lightFrustumBias,o.left=f[0],o.right=u[0],o.top=u[1],o.bottom=f[1],o.update(true),o}}(),_getSpotLightCamera:s(function(e){this._lightCameras.spot||(this._lightCameras.spot=new _e);var t=this._lightCameras.spot;return t.fov=e.penumbraAngle*2,t.far=e.range,t.worldTransform.copy(e.worldTransform),t.updateProjectionMatrix(),C.invert(t.viewMatrix.array,t.worldTransform.array),t},"_getSpotLightCamera"),dispose:s(function(e){var t=e.gl||e;this._frameBuffer&&this._frameBuffer.dispose(t);for(var r in this._textures)this._textures[r].dispose(t);this._texturePool.clear(e.gl),this._depthMaterials={},this._distanceMaterials={},this._textures={},this._lightCameras={},this._shadowMapNumber={POINT_LIGHT:0,DIRECTIONAL_LIGHT:0,SPOT_LIGHT:0},this._meshMaterials={};for(var n=0;n<this._receivers.length;n++){var i=this._receivers[n];if(i.material){var a=i.material;a.undefine("fragment","POINT_LIGHT_SHADOW_COUNT"),a.undefine("fragment","DIRECTIONAL_LIGHT_SHADOW_COUNT"),a.undefine("fragment","AMBIENT_LIGHT_SHADOW_COUNT"),a.set("shadowEnabled",0)}}this._receivers=[],this._lightsCastShadow=[]},"dispose")});Xe.VSM=1;Xe.PCF=2;var Yt=Ae.extend(function(){return{name:"",inputLinks:{},outputLinks:{},_prevOutputTextures:{},_outputTextures:{},_outputReferences:{},_rendering:false,_rendered:false,_compositor:null}},{updateParameter:s(function(e,t){var r=this.outputs[e],n=r.parameters,i=r._parametersCopy;if(i||(i=r._parametersCopy={}),n)for(var a in n)a!=="width"&&a!=="height"&&(i[a]=n[a]);var o,f;return n.width instanceof Function?o=n.width.call(this,t):o=n.width,n.height instanceof Function?f=n.height.call(this,t):f=n.height,(i.width!==o||i.height!==f)&&this._outputTextures[e]&&this._outputTextures[e].dispose(t.gl),i.width=o,i.height=f,i},"updateParameter"),setParameter:s(function(e,t){},"setParameter"),getParameter:s(function(e){},"getParameter"),setParameters:s(function(e){for(var t in e)this.setParameter(t,e[t])},"setParameters"),render:s(function(){},"render"),getOutput:s(function(e,t){if(t==null)return t=e,this._outputTextures[t];var r=this.outputs[t];if(r)return this._rendered?r.outputLastFrame?this._prevOutputTextures[t]:this._outputTextures[t]:this._rendering?(this._prevOutputTextures[t]||(this._prevOutputTextures[t]=this._compositor.allocateTexture(r.parameters||{})),this._prevOutputTextures[t]):(this.render(e),this._outputTextures[t])},"getOutput"),removeReference:s(function(e){if(this._outputReferences[e]--,this._outputReferences[e]===0){var t=this.outputs[e];t.keepLastFrame?(this._prevOutputTextures[e]&&this._compositor.releaseTexture(this._prevOutputTextures[e]),this._prevOutputTextures[e]=this._outputTextures[e]):this._compositor.releaseTexture(this._outputTextures[e])}},"removeReference"),link:s(function(e,t,r){this.inputLinks[e]={node:t,pin:r},t.outputLinks[r]||(t.outputLinks[r]=[]),t.outputLinks[r].push({node:this,pin:e}),this.pass.material.enableTexture(e)},"link"),clear:s(function(){this.inputLinks={},this.outputLinks={}},"clear"),updateReference:s(function(e){if(!this._rendering){this._rendering=true;for(var t in this.inputLinks){var r=this.inputLinks[t];r.node.updateReference(r.pin)}this._rendering=false}e&&this._outputReferences[e]++},"updateReference"),beforeFrame:s(function(){this._rendered=false;for(var e in this.outputLinks)this._outputReferences[e]=0},"beforeFrame"),afterFrame:s(function(){for(var e in this.outputLinks)if(this._outputReferences[e]>0){var t=this.outputs[e];t.keepLastFrame?(this._prevOutputTextures[e]&&this._compositor.releaseTexture(this._prevOutputTextures[e]),this._prevOutputTextures[e]=this._outputTextures[e]):this._compositor.releaseTexture(this._outputTextures[e])}},"afterFrame")}),ui=Ae.extend(function(){return{nodes:[]}},{dirty:s(function(){this._dirty=true},"dirty"),addNode:s(function(e){this.nodes.indexOf(e)>=0||(this.nodes.push(e),this._dirty=true)},"addNode"),removeNode:s(function(e){typeof e=="string"&&(e=this.getNodeByName(e));var t=this.nodes.indexOf(e);t>=0&&(this.nodes.splice(t,1),this._dirty=true)},"removeNode"),getNodeByName:s(function(e){for(var t=0;t<this.nodes.length;t++)if(this.nodes[t].name===e)return this.nodes[t]},"getNodeByName"),update:s(function(){for(var e=0;e<this.nodes.length;e++)this.nodes[e].clear();for(var e=0;e<this.nodes.length;e++){var t=this.nodes[e];if(t.inputs){for(var r in t.inputs)if(t.inputs[r]){if(t.pass&&!t.pass.material.isUniformEnabled(r)){console.warn("Pin "+t.name+"."+r+" not used.");continue}var n=t.inputs[r],i=this.findPin(n);i?t.link(r,i.node,i.pin):console.warn(typeof n=="string"?"Node "+n+" not exist":"Pin of "+n.node+"."+n.pin+" not exist")}}}},"update"),findPin:s(function(e){var t;if((typeof e=="string"||e instanceof Yt)&&(e={node:e}),typeof e.node=="string")for(var r=0;r<this.nodes.length;r++){var n=this.nodes[r];n.name===e.node&&(t=n)}else t=e.node;if(t){var i=e.pin;if(i||t.outputs&&(i=Object.keys(t.outputs)[0]),t.outputs[i])return{node:t,pin:i}}},"findPin")}),Of=ui.extend(function(){return{_outputs:[],_texturePool:new gr,_frameBuffer:new pe({depthBuffer:false})}},{addNode:s(function(e){ui.prototype.addNode.call(this,e),e._compositor=this},"addNode"),render:s(function(e,t){if(this._dirty){this.update(),this._dirty=false,this._outputs.length=0;for(var r=0;r<this.nodes.length;r++)this.nodes[r].outputs||this._outputs.push(this.nodes[r])}for(var r=0;r<this.nodes.length;r++)this.nodes[r].beforeFrame();for(var r=0;r<this._outputs.length;r++)this._outputs[r].updateReference();for(var r=0;r<this._outputs.length;r++)this._outputs[r].render(e,t);for(var r=0;r<this.nodes.length;r++)this.nodes[r].afterFrame()},"render"),allocateTexture:s(function(e){return this._texturePool.get(e)},"allocateTexture"),releaseTexture:s(function(e){this._texturePool.put(e)},"releaseTexture"),getFrameBuffer:s(function(){return this._frameBuffer},"getFrameBuffer"),dispose:s(function(e){this._texturePool.clear(e)},"dispose")}),If=Yt.extend({name:"scene",scene:null,camera:null,autoUpdateScene:true,preZ:false},function(){this.frameBuffer=new pe},{render:s(function(e){this._rendering=true;var t=e.gl;this.trigger("beforerender");var r;if(!this.outputs)r=e.render(this.scene,this.camera,!this.autoUpdateScene,this.preZ);else{var n=this.frameBuffer;for(var i in this.outputs){var a=this.updateParameter(i,e),o=this.outputs[i],f=this._compositor.allocateTexture(a);this._outputTextures[i]=f;var u=o.attachment||t.COLOR_ATTACHMENT0;typeof u=="string"&&(u=t[u]),n.attach(f,u)}n.bind(e);var l=e.getGLExtension("EXT_draw_buffers");if(l){var c=[];for(var u in this.outputs)u=parseInt(u),u>=t.COLOR_ATTACHMENT0&&u<=t.COLOR_ATTACHMENT0+8&&c.push(u);l.drawBuffersEXT(c)}e.saveClear(),e.clearBit=A.DEPTH_BUFFER_BIT|A.COLOR_BUFFER_BIT,r=e.render(this.scene,this.camera,!this.autoUpdateScene,this.preZ),e.restoreClear(),n.unbind(e)}this.trigger("afterrender",r),this._rendering=false,this._rendered=true},"render")}),Bf=Yt.extend(function(){return{texture:null,outputs:{color:{}}}},function(){},{getOutput:s(function(e,t){return this.texture},"getOutput"),beforeFrame:s(function(){},"beforeFrame"),afterFrame:s(function(){},"afterFrame")}),Ff=Yt.extend(function(){return{name:"",inputs:{},outputs:null,shader:"",inputLinks:{},outputLinks:{},pass:null,_prevOutputTextures:{},_outputTextures:{},_outputReferences:{},_rendering:false,_rendered:false,_compositor:null}},function(){var e=new Ce({fragment:this.shader});this.pass=e},{render:s(function(e,t){this.trigger("beforerender",e),this._rendering=true;var r=e.gl;for(var n in this.inputLinks){var i=this.inputLinks[n],a=i.node.getOutput(e,i.pin);this.pass.setUniform(n,a)}if(!this.outputs)this.pass.outputs=null,this._compositor.getFrameBuffer().unbind(e),this.pass.render(e,t);else{this.pass.outputs={};var o={};for(var f in this.outputs){var u=this.updateParameter(f,e);isNaN(u.width)&&this.updateParameter(f,e);var l=this.outputs[f],c=this._compositor.allocateTexture(u);this._outputTextures[f]=c;var h=l.attachment||r.COLOR_ATTACHMENT0;typeof h=="string"&&(h=r[h]),o[h]=c}this._compositor.getFrameBuffer().bind(e);for(var h in o)this._compositor.getFrameBuffer().attach(o[h],h);this.pass.render(e),this._compositor.getFrameBuffer().updateMipmap(e)}for(var n in this.inputLinks){var i=this.inputLinks[n];i.node.removeReference(i.pin)}this._rendering=false,this._rendered=true,this.trigger("afterrender",e)},"render"),updateParameter:s(function(e,t){var r=this.outputs[e],n=r.parameters,i=r._parametersCopy;if(i||(i=r._parametersCopy={}),n)for(var a in n)a!=="width"&&a!=="height"&&(i[a]=n[a]);var o,f;return typeof n.width=="function"?o=n.width.call(this,t):o=n.width,typeof n.height=="function"?f=n.height.call(this,t):f=n.height,o=Math.ceil(o),f=Math.ceil(f),(i.width!==o||i.height!==f)&&this._outputTextures[e]&&this._outputTextures[e].dispose(t),i.width=o,i.height=f,i},"updateParameter"),setParameter:s(function(e,t){this.pass.setUniform(e,t)},"setParameter"),getParameter:s(function(e){return this.pass.getUniform(e)},"getParameter"),setParameters:s(function(e){for(var t in e)this.setParameter(t,e[t])},"setParameters"),define:s(function(e,t){this.pass.material.define("fragment",e,t)},"define"),undefine:s(function(e){this.pass.material.undefine("fragment",e)},"undefine"),removeReference:s(function(e){if(this._outputReferences[e]--,this._outputReferences[e]===0){var t=this.outputs[e];t.keepLastFrame?(this._prevOutputTextures[e]&&this._compositor.releaseTexture(this._prevOutputTextures[e]),this._prevOutputTextures[e]=this._outputTextures[e]):this._compositor.releaseTexture(this._outputTextures[e])}},"removeReference"),clear:s(function(){Yt.prototype.clear.call(this),this.pass.material.disableTexturesAll()},"clear")});const Uf=`@export clay.compositor.coloradjust
varying vec2 v_Texcoord;
uniform sampler2D texture;
uniform float brightness : 0.0;
uniform float contrast : 1.0;
uniform float exposure : 0.0;
uniform float gamma : 1.0;
uniform float saturation : 1.0;
const vec3 w = vec3(0.2125, 0.7154, 0.0721);
void main()
{
 vec4 tex = texture2D( texture, v_Texcoord);
 vec3 color = clamp(tex.rgb + vec3(brightness), 0.0, 1.0);
 color = clamp( (color-vec3(0.5))*contrast+vec3(0.5), 0.0, 1.0);
 color = clamp( color * pow(2.0, exposure), 0.0, 1.0);
 color = clamp( pow(color, vec3(gamma)), 0.0, 1.0);
 float luminance = dot( color, w );
 color = mix(vec3(luminance), color, saturation);
 gl_FragColor = vec4(color, tex.a);
}
@end
@export clay.compositor.brightness
varying vec2 v_Texcoord;
uniform sampler2D texture;
uniform float brightness : 0.0;
void main()
{
 vec4 tex = texture2D( texture, v_Texcoord);
 vec3 color = tex.rgb + vec3(brightness);
 gl_FragColor = vec4(color, tex.a);
}
@end
@export clay.compositor.contrast
varying vec2 v_Texcoord;
uniform sampler2D texture;
uniform float contrast : 1.0;
void main()
{
 vec4 tex = texture2D( texture, v_Texcoord);
 vec3 color = (tex.rgb-vec3(0.5))*contrast+vec3(0.5);
 gl_FragColor = vec4(color, tex.a);
}
@end
@export clay.compositor.exposure
varying vec2 v_Texcoord;
uniform sampler2D texture;
uniform float exposure : 0.0;
void main()
{
 vec4 tex = texture2D(texture, v_Texcoord);
 vec3 color = tex.rgb * pow(2.0, exposure);
 gl_FragColor = vec4(color, tex.a);
}
@end
@export clay.compositor.gamma
varying vec2 v_Texcoord;
uniform sampler2D texture;
uniform float gamma : 1.0;
void main()
{
 vec4 tex = texture2D(texture, v_Texcoord);
 vec3 color = pow(tex.rgb, vec3(gamma));
 gl_FragColor = vec4(color, tex.a);
}
@end
@export clay.compositor.saturation
varying vec2 v_Texcoord;
uniform sampler2D texture;
uniform float saturation : 1.0;
const vec3 w = vec3(0.2125, 0.7154, 0.0721);
void main()
{
 vec4 tex = texture2D(texture, v_Texcoord);
 vec3 color = tex.rgb;
 float luminance = dot(color, w);
 color = mix(vec3(luminance), color, saturation);
 gl_FragColor = vec4(color, tex.a);
}
@end`,Zi=`@export clay.compositor.kernel.gaussian_9
float gaussianKernel[9];
gaussianKernel[0] = 0.07;
gaussianKernel[1] = 0.09;
gaussianKernel[2] = 0.12;
gaussianKernel[3] = 0.14;
gaussianKernel[4] = 0.16;
gaussianKernel[5] = 0.14;
gaussianKernel[6] = 0.12;
gaussianKernel[7] = 0.09;
gaussianKernel[8] = 0.07;
@end
@export clay.compositor.kernel.gaussian_13
float gaussianKernel[13];
gaussianKernel[0] = 0.02;
gaussianKernel[1] = 0.03;
gaussianKernel[2] = 0.06;
gaussianKernel[3] = 0.08;
gaussianKernel[4] = 0.11;
gaussianKernel[5] = 0.13;
gaussianKernel[6] = 0.14;
gaussianKernel[7] = 0.13;
gaussianKernel[8] = 0.11;
gaussianKernel[9] = 0.08;
gaussianKernel[10] = 0.06;
gaussianKernel[11] = 0.03;
gaussianKernel[12] = 0.02;
@end
@export clay.compositor.gaussian_blur
#define SHADER_NAME gaussian_blur
uniform sampler2D texture;varying vec2 v_Texcoord;
uniform float blurSize : 2.0;
uniform vec2 textureSize : [512.0, 512.0];
uniform float blurDir : 0.0;
@import clay.util.rgbm
@import clay.util.clamp_sample
void main (void)
{
 @import clay.compositor.kernel.gaussian_9
 vec2 off = blurSize / textureSize;
 off *= vec2(1.0 - blurDir, blurDir);
 vec4 sum = vec4(0.0);
 float weightAll = 0.0;
 for (int i = 0; i < 9; i++) {
 float w = gaussianKernel[i];
 vec4 texel = decodeHDR(clampSample(texture, v_Texcoord + float(i - 4) * off));
 sum += texel * w;
 weightAll += w;
 }
 gl_FragColor = encodeHDR(sum / max(weightAll, 0.01));
}
@end
`,zf=`@export clay.compositor.hdr.log_lum
varying vec2 v_Texcoord;
uniform sampler2D texture;
const vec3 w = vec3(0.2125, 0.7154, 0.0721);
@import clay.util.rgbm
void main()
{
 vec4 tex = decodeHDR(texture2D(texture, v_Texcoord));
 float luminance = dot(tex.rgb, w);
 luminance = log(luminance + 0.001);
 gl_FragColor = encodeHDR(vec4(vec3(luminance), 1.0));
}
@end
@export clay.compositor.hdr.lum_adaption
varying vec2 v_Texcoord;
uniform sampler2D adaptedLum;
uniform sampler2D currentLum;
uniform float frameTime : 0.02;
@import clay.util.rgbm
void main()
{
 float fAdaptedLum = decodeHDR(texture2D(adaptedLum, vec2(0.5, 0.5))).r;
 float fCurrentLum = exp(encodeHDR(texture2D(currentLum, vec2(0.5, 0.5))).r);
 fAdaptedLum += (fCurrentLum - fAdaptedLum) * (1.0 - pow(0.98, 30.0 * frameTime));
 gl_FragColor = encodeHDR(vec4(vec3(fAdaptedLum), 1.0));
}
@end
@export clay.compositor.lum
varying vec2 v_Texcoord;
uniform sampler2D texture;
const vec3 w = vec3(0.2125, 0.7154, 0.0721);
void main()
{
 vec4 tex = texture2D( texture, v_Texcoord );
 float luminance = dot(tex.rgb, w);
 gl_FragColor = vec4(vec3(luminance), 1.0);
}
@end`,Ki=`
@export clay.compositor.lut
varying vec2 v_Texcoord;
uniform sampler2D texture;
uniform sampler2D lookup;
void main()
{
 vec4 tex = texture2D(texture, v_Texcoord);
 float blueColor = tex.b * 63.0;
 vec2 quad1;
 quad1.y = floor(floor(blueColor) / 8.0);
 quad1.x = floor(blueColor) - (quad1.y * 8.0);
 vec2 quad2;
 quad2.y = floor(ceil(blueColor) / 8.0);
 quad2.x = ceil(blueColor) - (quad2.y * 8.0);
 vec2 texPos1;
 texPos1.x = (quad1.x * 0.125) + 0.5/512.0 + ((0.125 - 1.0/512.0) * tex.r);
 texPos1.y = (quad1.y * 0.125) + 0.5/512.0 + ((0.125 - 1.0/512.0) * tex.g);
 vec2 texPos2;
 texPos2.x = (quad2.x * 0.125) + 0.5/512.0 + ((0.125 - 1.0/512.0) * tex.r);
 texPos2.y = (quad2.y * 0.125) + 0.5/512.0 + ((0.125 - 1.0/512.0) * tex.g);
 vec4 newColor1 = texture2D(lookup, texPos1);
 vec4 newColor2 = texture2D(lookup, texPos2);
 vec4 newColor = mix(newColor1, newColor2, fract(blueColor));
 gl_FragColor = vec4(newColor.rgb, tex.w);
}
@end`,Hf=`@export clay.compositor.vignette
#define OUTPUT_ALPHA
varying vec2 v_Texcoord;
uniform sampler2D texture;
uniform float darkness: 1;
uniform float offset: 1;
@import clay.util.rgbm
void main()
{
 vec4 texel = decodeHDR(texture2D(texture, v_Texcoord));
 gl_FragColor.rgb = texel.rgb;
 vec2 uv = (v_Texcoord - vec2(0.5)) * vec2(offset);
 gl_FragColor = encodeHDR(vec4(mix(texel.rgb, vec3(1.0 - darkness), dot(uv, uv)), texel.a));
}
@end`,Qi=`@export clay.compositor.output
#define OUTPUT_ALPHA
varying vec2 v_Texcoord;
uniform sampler2D texture;
@import clay.util.rgbm
void main()
{
 vec4 tex = decodeHDR(texture2D(texture, v_Texcoord));
 gl_FragColor.rgb = tex.rgb;
#ifdef OUTPUT_ALPHA
 gl_FragColor.a = tex.a;
#else
 gl_FragColor.a = 1.0;
#endif
 gl_FragColor = encodeHDR(gl_FragColor);
#ifdef PREMULTIPLY_ALPHA
 gl_FragColor.rgb *= gl_FragColor.a;
#endif
}
@end`,Ji=`@export clay.compositor.bright
uniform sampler2D texture;
uniform float threshold : 1;
uniform float scale : 1.0;
uniform vec2 textureSize: [512, 512];
varying vec2 v_Texcoord;
const vec3 lumWeight = vec3(0.2125, 0.7154, 0.0721);
@import clay.util.rgbm
vec4 median(vec4 a, vec4 b, vec4 c)
{
 return a + b + c - min(min(a, b), c) - max(max(a, b), c);
}
void main()
{
 vec4 texel = decodeHDR(texture2D(texture, v_Texcoord));
#ifdef ANTI_FLICKER
 vec3 d = 1.0 / textureSize.xyx * vec3(1.0, 1.0, 0.0);
 vec4 s1 = decodeHDR(texture2D(texture, v_Texcoord - d.xz));
 vec4 s2 = decodeHDR(texture2D(texture, v_Texcoord + d.xz));
 vec4 s3 = decodeHDR(texture2D(texture, v_Texcoord - d.zy));
 vec4 s4 = decodeHDR(texture2D(texture, v_Texcoord + d.zy));
 texel = median(median(texel, s1, s2), s3, s4);
#endif
 float lum = dot(texel.rgb , lumWeight);
 vec4 color;
 if (lum > threshold && texel.a > 0.0)
 {
 color = vec4(texel.rgb * scale, texel.a * scale);
 }
 else
 {
 color = vec4(0.0);
 }
 gl_FragColor = encodeHDR(color);
}
@end
`,$i=`@export clay.compositor.downsample
uniform sampler2D texture;
uniform vec2 textureSize : [512, 512];
varying vec2 v_Texcoord;
@import clay.util.rgbm
float brightness(vec3 c)
{
 return max(max(c.r, c.g), c.b);
}
@import clay.util.clamp_sample
void main()
{
 vec4 d = vec4(-1.0, -1.0, 1.0, 1.0) / textureSize.xyxy;
#ifdef ANTI_FLICKER
 vec3 s1 = decodeHDR(clampSample(texture, v_Texcoord + d.xy)).rgb;
 vec3 s2 = decodeHDR(clampSample(texture, v_Texcoord + d.zy)).rgb;
 vec3 s3 = decodeHDR(clampSample(texture, v_Texcoord + d.xw)).rgb;
 vec3 s4 = decodeHDR(clampSample(texture, v_Texcoord + d.zw)).rgb;
 float s1w = 1.0 / (brightness(s1) + 1.0);
 float s2w = 1.0 / (brightness(s2) + 1.0);
 float s3w = 1.0 / (brightness(s3) + 1.0);
 float s4w = 1.0 / (brightness(s4) + 1.0);
 float oneDivideSum = 1.0 / (s1w + s2w + s3w + s4w);
 vec4 color = vec4(
 (s1 * s1w + s2 * s2w + s3 * s3w + s4 * s4w) * oneDivideSum,
 1.0
 );
#else
 vec4 color = decodeHDR(clampSample(texture, v_Texcoord + d.xy));
 color += decodeHDR(clampSample(texture, v_Texcoord + d.zy));
 color += decodeHDR(clampSample(texture, v_Texcoord + d.xw));
 color += decodeHDR(clampSample(texture, v_Texcoord + d.zw));
 color *= 0.25;
#endif
 gl_FragColor = encodeHDR(color);
}
@end`,ea=`
@export clay.compositor.upsample
#define HIGH_QUALITY
uniform sampler2D texture;
uniform vec2 textureSize : [512, 512];
uniform float sampleScale: 0.5;
varying vec2 v_Texcoord;
@import clay.util.rgbm
@import clay.util.clamp_sample
void main()
{
#ifdef HIGH_QUALITY
 vec4 d = vec4(1.0, 1.0, -1.0, 0.0) / textureSize.xyxy * sampleScale;
 vec4 s;
 s = decodeHDR(clampSample(texture, v_Texcoord - d.xy));
 s += decodeHDR(clampSample(texture, v_Texcoord - d.wy)) * 2.0;
 s += decodeHDR(clampSample(texture, v_Texcoord - d.zy));
 s += decodeHDR(clampSample(texture, v_Texcoord + d.zw)) * 2.0;
 s += decodeHDR(clampSample(texture, v_Texcoord )) * 4.0;
 s += decodeHDR(clampSample(texture, v_Texcoord + d.xw)) * 2.0;
 s += decodeHDR(clampSample(texture, v_Texcoord + d.zy));
 s += decodeHDR(clampSample(texture, v_Texcoord + d.wy)) * 2.0;
 s += decodeHDR(clampSample(texture, v_Texcoord + d.xy));
 gl_FragColor = encodeHDR(s / 16.0);
#else
 vec4 d = vec4(-1.0, -1.0, +1.0, +1.0) / textureSize.xyxy;
 vec4 s;
 s = decodeHDR(clampSample(texture, v_Texcoord + d.xy));
 s += decodeHDR(clampSample(texture, v_Texcoord + d.zy));
 s += decodeHDR(clampSample(texture, v_Texcoord + d.xw));
 s += decodeHDR(clampSample(texture, v_Texcoord + d.zw));
 gl_FragColor = encodeHDR(s / 4.0);
#endif
}
@end`,ta=`@export clay.compositor.hdr.composite
#define TONEMAPPING
uniform sampler2D texture;
#ifdef BLOOM_ENABLED
uniform sampler2D bloom;
#endif
#ifdef LENSFLARE_ENABLED
uniform sampler2D lensflare;
uniform sampler2D lensdirt;
#endif
#ifdef LUM_ENABLED
uniform sampler2D lum;
#endif
#ifdef LUT_ENABLED
uniform sampler2D lut;
#endif
#ifdef COLOR_CORRECTION
uniform float brightness : 0.0;
uniform float contrast : 1.0;
uniform float saturation : 1.0;
#endif
#ifdef VIGNETTE
uniform float vignetteDarkness: 1.0;
uniform float vignetteOffset: 1.0;
#endif
uniform float exposure : 1.0;
uniform float bloomIntensity : 0.25;
uniform float lensflareIntensity : 1;
varying vec2 v_Texcoord;
@import clay.util.srgb
vec3 ACESToneMapping(vec3 color)
{
 const float A = 2.51;
 const float B = 0.03;
 const float C = 2.43;
 const float D = 0.59;
 const float E = 0.14;
 return (color * (A * color + B)) / (color * (C * color + D) + E);
}
float eyeAdaption(float fLum)
{
 return mix(0.2, fLum, 0.5);
}
#ifdef LUT_ENABLED
vec3 lutTransform(vec3 color) {
 float blueColor = color.b * 63.0;
 vec2 quad1;
 quad1.y = floor(floor(blueColor) / 8.0);
 quad1.x = floor(blueColor) - (quad1.y * 8.0);
 vec2 quad2;
 quad2.y = floor(ceil(blueColor) / 8.0);
 quad2.x = ceil(blueColor) - (quad2.y * 8.0);
 vec2 texPos1;
 texPos1.x = (quad1.x * 0.125) + 0.5/512.0 + ((0.125 - 1.0/512.0) * color.r);
 texPos1.y = (quad1.y * 0.125) + 0.5/512.0 + ((0.125 - 1.0/512.0) * color.g);
 vec2 texPos2;
 texPos2.x = (quad2.x * 0.125) + 0.5/512.0 + ((0.125 - 1.0/512.0) * color.r);
 texPos2.y = (quad2.y * 0.125) + 0.5/512.0 + ((0.125 - 1.0/512.0) * color.g);
 vec4 newColor1 = texture2D(lut, texPos1);
 vec4 newColor2 = texture2D(lut, texPos2);
 vec4 newColor = mix(newColor1, newColor2, fract(blueColor));
 return newColor.rgb;
}
#endif
@import clay.util.rgbm
void main()
{
 vec4 texel = vec4(0.0);
 vec4 originalTexel = vec4(0.0);
#ifdef TEXTURE_ENABLED
 texel = decodeHDR(texture2D(texture, v_Texcoord));
 originalTexel = texel;
#endif
#ifdef BLOOM_ENABLED
 vec4 bloomTexel = decodeHDR(texture2D(bloom, v_Texcoord));
 texel.rgb += bloomTexel.rgb * bloomIntensity;
 texel.a += bloomTexel.a * bloomIntensity;
#endif
#ifdef LENSFLARE_ENABLED
 texel += decodeHDR(texture2D(lensflare, v_Texcoord)) * texture2D(lensdirt, v_Texcoord) * lensflareIntensity;
#endif
 texel.a = min(texel.a, 1.0);
#ifdef LUM_ENABLED
 float fLum = texture2D(lum, vec2(0.5, 0.5)).r;
 float adaptedLumDest = 3.0 / (max(0.1, 1.0 + 10.0*eyeAdaption(fLum)));
 float exposureBias = adaptedLumDest * exposure;
#else
 float exposureBias = exposure;
#endif
#ifdef TONEMAPPING
 texel.rgb *= exposureBias;
 texel.rgb = ACESToneMapping(texel.rgb);
#endif
 texel = linearTosRGB(texel);
#ifdef LUT_ENABLED
 texel.rgb = lutTransform(clamp(texel.rgb,vec3(0.0),vec3(1.0)));
#endif
#ifdef COLOR_CORRECTION
 texel.rgb = clamp(texel.rgb + vec3(brightness), 0.0, 1.0);
 texel.rgb = clamp((texel.rgb - vec3(0.5))*contrast+vec3(0.5), 0.0, 1.0);
 float lum = dot(texel.rgb, vec3(0.2125, 0.7154, 0.0721));
 texel.rgb = mix(vec3(lum), texel.rgb, saturation);
#endif
#ifdef VIGNETTE
 vec2 uv = (v_Texcoord - vec2(0.5)) * vec2(vignetteOffset);
 texel.rgb = mix(texel.rgb, vec3(1.0 - vignetteDarkness), dot(uv, uv));
#endif
 gl_FragColor = encodeHDR(texel);
#ifdef DEBUG
 #if DEBUG == 1
 gl_FragColor = encodeHDR(decodeHDR(texture2D(texture, v_Texcoord)));
 #elif DEBUG == 2
 gl_FragColor = encodeHDR(decodeHDR(texture2D(bloom, v_Texcoord)) * bloomIntensity);
 #elif DEBUG == 3
 gl_FragColor = encodeHDR(decodeHDR(texture2D(lensflare, v_Texcoord) * lensflareIntensity));
 #endif
#endif
 if (originalTexel.a <= 0.01 && gl_FragColor.a > 1e-5) {
 gl_FragColor.a = dot(gl_FragColor.rgb, vec3(0.2125, 0.7154, 0.0721));
 }
#ifdef PREMULTIPLY_ALPHA
 gl_FragColor.rgb *= gl_FragColor.a;
#endif
}
@end`,Gf=`@export clay.compositor.lensflare
#define SAMPLE_NUMBER 8
uniform sampler2D texture;
uniform sampler2D lenscolor;
uniform vec2 textureSize : [512, 512];
uniform float dispersal : 0.3;
uniform float haloWidth : 0.4;
uniform float distortion : 1.0;
varying vec2 v_Texcoord;
@import clay.util.rgbm
vec4 textureDistorted(
 in vec2 texcoord,
 in vec2 direction,
 in vec3 distortion
) {
 return vec4(
 decodeHDR(texture2D(texture, texcoord + direction * distortion.r)).r,
 decodeHDR(texture2D(texture, texcoord + direction * distortion.g)).g,
 decodeHDR(texture2D(texture, texcoord + direction * distortion.b)).b,
 1.0
 );
}
void main()
{
 vec2 texcoord = -v_Texcoord + vec2(1.0); vec2 textureOffset = 1.0 / textureSize;
 vec2 ghostVec = (vec2(0.5) - texcoord) * dispersal;
 vec2 haloVec = normalize(ghostVec) * haloWidth;
 vec3 distortion = vec3(-textureOffset.x * distortion, 0.0, textureOffset.x * distortion);
 vec4 result = vec4(0.0);
 for (int i = 0; i < SAMPLE_NUMBER; i++)
 {
 vec2 offset = fract(texcoord + ghostVec * float(i));
 float weight = length(vec2(0.5) - offset) / length(vec2(0.5));
 weight = pow(1.0 - weight, 10.0);
 result += textureDistorted(offset, normalize(ghostVec), distortion) * weight;
 }
 result *= texture2D(lenscolor, vec2(length(vec2(0.5) - texcoord)) / length(vec2(0.5)));
 float weight = length(vec2(0.5) - fract(texcoord + haloVec)) / length(vec2(0.5));
 weight = pow(1.0 - weight, 10.0);
 vec2 offset = fract(texcoord + haloVec);
 result += textureDistorted(offset, normalize(ghostVec), distortion) * weight;
 gl_FragColor = result;
}
@end`,ra=`@export clay.compositor.blend
#define SHADER_NAME blend
#ifdef TEXTURE1_ENABLED
uniform sampler2D texture1;
uniform float weight1 : 1.0;
#endif
#ifdef TEXTURE2_ENABLED
uniform sampler2D texture2;
uniform float weight2 : 1.0;
#endif
#ifdef TEXTURE3_ENABLED
uniform sampler2D texture3;
uniform float weight3 : 1.0;
#endif
#ifdef TEXTURE4_ENABLED
uniform sampler2D texture4;
uniform float weight4 : 1.0;
#endif
#ifdef TEXTURE5_ENABLED
uniform sampler2D texture5;
uniform float weight5 : 1.0;
#endif
#ifdef TEXTURE6_ENABLED
uniform sampler2D texture6;
uniform float weight6 : 1.0;
#endif
varying vec2 v_Texcoord;
@import clay.util.rgbm
void main()
{
 vec4 tex = vec4(0.0);
#ifdef TEXTURE1_ENABLED
 tex += decodeHDR(texture2D(texture1, v_Texcoord)) * weight1;
#endif
#ifdef TEXTURE2_ENABLED
 tex += decodeHDR(texture2D(texture2, v_Texcoord)) * weight2;
#endif
#ifdef TEXTURE3_ENABLED
 tex += decodeHDR(texture2D(texture3, v_Texcoord)) * weight3;
#endif
#ifdef TEXTURE4_ENABLED
 tex += decodeHDR(texture2D(texture4, v_Texcoord)) * weight4;
#endif
#ifdef TEXTURE5_ENABLED
 tex += decodeHDR(texture2D(texture5, v_Texcoord)) * weight5;
#endif
#ifdef TEXTURE6_ENABLED
 tex += decodeHDR(texture2D(texture6, v_Texcoord)) * weight6;
#endif
 gl_FragColor = encodeHDR(tex);
}
@end`,na=`@export clay.compositor.fxaa
uniform sampler2D texture;
uniform vec4 viewport : VIEWPORT;
varying vec2 v_Texcoord;
#define FXAA_REDUCE_MIN (1.0/128.0)
#define FXAA_REDUCE_MUL (1.0/8.0)
#define FXAA_SPAN_MAX 8.0
@import clay.util.rgbm
void main()
{
 vec2 resolution = 1.0 / viewport.zw;
 vec3 rgbNW = decodeHDR( texture2D( texture, ( gl_FragCoord.xy + vec2( -1.0, -1.0 ) ) * resolution ) ).xyz;
 vec3 rgbNE = decodeHDR( texture2D( texture, ( gl_FragCoord.xy + vec2( 1.0, -1.0 ) ) * resolution ) ).xyz;
 vec3 rgbSW = decodeHDR( texture2D( texture, ( gl_FragCoord.xy + vec2( -1.0, 1.0 ) ) * resolution ) ).xyz;
 vec3 rgbSE = decodeHDR( texture2D( texture, ( gl_FragCoord.xy + vec2( 1.0, 1.0 ) ) * resolution ) ).xyz;
 vec4 rgbaM = decodeHDR( texture2D( texture, gl_FragCoord.xy * resolution ) );
 vec3 rgbM = rgbaM.xyz;
 float opacity = rgbaM.w;
 vec3 luma = vec3( 0.299, 0.587, 0.114 );
 float lumaNW = dot( rgbNW, luma );
 float lumaNE = dot( rgbNE, luma );
 float lumaSW = dot( rgbSW, luma );
 float lumaSE = dot( rgbSE, luma );
 float lumaM = dot( rgbM, luma );
 float lumaMin = min( lumaM, min( min( lumaNW, lumaNE ), min( lumaSW, lumaSE ) ) );
 float lumaMax = max( lumaM, max( max( lumaNW, lumaNE) , max( lumaSW, lumaSE ) ) );
 vec2 dir;
 dir.x = -((lumaNW + lumaNE) - (lumaSW + lumaSE));
 dir.y = ((lumaNW + lumaSW) - (lumaNE + lumaSE));
 float dirReduce = max( ( lumaNW + lumaNE + lumaSW + lumaSE ) * ( 0.25 * FXAA_REDUCE_MUL ), FXAA_REDUCE_MIN );
 float rcpDirMin = 1.0 / ( min( abs( dir.x ), abs( dir.y ) ) + dirReduce );
 dir = min( vec2( FXAA_SPAN_MAX, FXAA_SPAN_MAX),
 max( vec2(-FXAA_SPAN_MAX, -FXAA_SPAN_MAX),
 dir * rcpDirMin)) * resolution;
 vec3 rgbA = decodeHDR( texture2D( texture, gl_FragCoord.xy * resolution + dir * ( 1.0 / 3.0 - 0.5 ) ) ).xyz;
 rgbA += decodeHDR( texture2D( texture, gl_FragCoord.xy * resolution + dir * ( 2.0 / 3.0 - 0.5 ) ) ).xyz;
 rgbA *= 0.5;
 vec3 rgbB = decodeHDR( texture2D( texture, gl_FragCoord.xy * resolution + dir * -0.5 ) ).xyz;
 rgbB += decodeHDR( texture2D( texture, gl_FragCoord.xy * resolution + dir * 0.5 ) ).xyz;
 rgbB *= 0.25;
 rgbB += rgbA * 0.5;
 float lumaB = dot( rgbB, luma );
 if ( ( lumaB < lumaMin ) || ( lumaB > lumaMax ) )
 {
 gl_FragColor = vec4( rgbA, opacity );
 }
 else {
 gl_FragColor = vec4( rgbB, opacity );
 }
}
@end`;function Vf(e){e.import(Uf),e.import(Zi),e.import(zf),e.import(Ki),e.import(Hf),e.import(Qi),e.import(Ji),e.import($i),e.import(ea),e.import(ta),e.import(Gf),e.import(ra),e.import(na)}s(Vf,"register");Vf(I);var kf=/^#source\((.*?)\)/;function Wf(e,t){var r=new Of;t=t||{};var n={textures:{},parameters:{}},i=s(function(f,u){for(var l=0;l<e.nodes.length;l++){var c=e.nodes[l],h=Xf(c,n,t);h&&r.addNode(h)}},"afterLoad");for(var a in e.parameters){var o=e.parameters[a];n.parameters[a]=gn(o)}return Yf(e,n,t,function(f){n.textures=f,i()}),r}s(Wf,"createCompositor");function Xf(e,t,r){var n=e.type||"filter",i,a,o;if(n==="filter"){var f=e.shader.trim(),u=kf.exec(f);if(u?i=I.source(u[1].trim()):f.charAt(0)==="#"&&(i=t.shaders[f.substr(1)]),i||(i=f),!i)return}if(e.inputs){a={};for(var l in e.inputs)typeof e.inputs[l]=="string"?a[l]=e.inputs[l]:a[l]={node:e.inputs[l].node,pin:e.inputs[l].pin}}if(e.outputs){o={};for(var l in e.outputs){var c=e.outputs[l];o[l]={},c.attachment!=null&&(o[l].attachment=c.attachment),c.keepLastFrame!=null&&(o[l].keepLastFrame=c.keepLastFrame),c.outputLastFrame!=null&&(o[l].outputLastFrame=c.outputLastFrame),c.parameters&&(o[l].parameters=gn(c.parameters))}}var h;if(n==="scene"?h=new If({name:e.name,scene:r.scene,camera:r.camera,outputs:o}):n==="texture"?h=new Bf({name:e.name,outputs:o}):h=new Ff({name:e.name,shader:i,inputs:a,outputs:o}),h){if(e.parameters)for(var l in e.parameters){var v=e.parameters[l];typeof v=="string"?(v=v.trim(),v.charAt(0)==="#"?v=t.textures[v.substr(1)]:h.on("beforerender",Zf(l,ia(v)))):typeof v=="function"&&h.on("beforerender",v),h.setParameter(l,v)}if(e.defines&&h.pass)for(var l in e.defines){var v=e.defines[l];h.pass.material.define("fragment",l,v)}}return h}s(Xf,"createNode");function jf(e,t){return e}s(jf,"defaultWidthFunc");function qf(e,t){return t}s(qf,"defaultHeightFunc");function gn(e){var t={};if(!e)return t;["type","minFilter","magFilter","wrapS","wrapT","flipY","useMipmap"].forEach(function(n){var i=e[n];i!=null&&(typeof i=="string"&&(i=R[i]),t[n]=i)});var r=e.scale||1;return["width","height"].forEach(function(n){if(e[n]!=null){var i=e[n];typeof i=="string"?(i=i.trim(),t[n]=Kf(n,ia(i),r)):t[n]=i}}),t.width||(t.width=jf),t.height||(t.height=qf),e.useMipmap!=null&&(t.useMipmap=e.useMipmap),t}s(gn,"convertParameter");function Yf(e,t,r,n){if(!e.textures){n({});return}var i={},a=0,o=false,f=r.textureRootPath;ce.each(e.textures,function(u,l){var c,h=u.path,v=gn(u.parameters);if(Array.isArray(h)&&h.length===6)f&&(h=h.map(function(d){return ce.relative2absolute(d,f)})),c=new vt(v);else if(typeof h=="string")f&&(h=ce.relative2absolute(h,f)),c=new K(v);else return;c.load(h),a++,c.once("success",function(){i[l]=c,a--,a===0&&(n(i),o=true)})}),a===0&&!o&&n(i)}s(Yf,"loadTextures");function Zf(e,t){return function(r){var n=r.getDevicePixelRatio(),i=r.getWidth(),a=r.getHeight(),o=t(i,a,n);this.setParameter(e,o)}}s(Zf,"createSizeSetHandler");function Kf(e,t,r){return r=r||1,function(n){var i=n.getDevicePixelRatio(),a=n.getWidth()*r,o=n.getHeight()*r;return t(a,o,i)}}s(Kf,"createSizeParser");function ia(e){var t=/^expr\((.*)\)$/.exec(e);if(t)try{var r=new Function("width","height","dpr","return "+t[1]);return r(1,1),r}catch{throw new Error("Invalid expression.")}}s(ia,"tryConvertExpr");function Pt(e,t){for(var r=0,n=1/t,i=e;i>0;)r=r+n*(i%t),i=Math.floor(i/t),n=n/t;return r}s(Pt,"halton");const Qf=`@export ecgl.ssao.estimate

uniform sampler2D depthTex;

uniform sampler2D normalTex;

uniform sampler2D noiseTex;

uniform vec2 depthTexSize;

uniform vec2 noiseTexSize;

uniform mat4 projection;

uniform mat4 projectionInv;

uniform mat4 viewInverseTranspose;

uniform vec3 kernel[KERNEL_SIZE];

uniform float radius : 1;

uniform float power : 1;

uniform float bias: 1e-2;

uniform float intensity: 1.0;

varying vec2 v_Texcoord;

float ssaoEstimator(in vec3 originPos, in mat3 kernelBasis) {
 float occlusion = 0.0;

 for (int i = 0; i < KERNEL_SIZE; i++) {
 vec3 samplePos = kernel[i];
#ifdef NORMALTEX_ENABLED
 samplePos = kernelBasis * samplePos;
#endif
 samplePos = samplePos * radius + originPos;

 vec4 texCoord = projection * vec4(samplePos, 1.0);
 texCoord.xy /= texCoord.w;

 vec4 depthTexel = texture2D(depthTex, texCoord.xy * 0.5 + 0.5);

 float sampleDepth = depthTexel.r * 2.0 - 1.0;
 if (projection[3][3] == 0.0) {
 sampleDepth = projection[3][2] / (sampleDepth * projection[2][3] - projection[2][2]);
 }
 else {
 sampleDepth = (sampleDepth - projection[3][2]) / projection[2][2];
 }
 
 float rangeCheck = smoothstep(0.0, 1.0, radius / abs(originPos.z - sampleDepth));
 occlusion += rangeCheck * step(samplePos.z, sampleDepth - bias);
 }
#ifdef NORMALTEX_ENABLED
 occlusion = 1.0 - occlusion / float(KERNEL_SIZE);
#else
 occlusion = 1.0 - clamp((occlusion / float(KERNEL_SIZE) - 0.6) * 2.5, 0.0, 1.0);
#endif
 return pow(occlusion, power);
}

void main()
{

 vec4 depthTexel = texture2D(depthTex, v_Texcoord);

#ifdef NORMALTEX_ENABLED
 vec4 tex = texture2D(normalTex, v_Texcoord);
 if (dot(tex.rgb, tex.rgb) == 0.0) {
 gl_FragColor = vec4(1.0);
 return;
 }
 vec3 N = tex.rgb * 2.0 - 1.0;
 N = (viewInverseTranspose * vec4(N, 0.0)).xyz;

 vec2 noiseTexCoord = depthTexSize / vec2(noiseTexSize) * v_Texcoord;
 vec3 rvec = texture2D(noiseTex, noiseTexCoord).rgb * 2.0 - 1.0;
 vec3 T = normalize(rvec - N * dot(rvec, N));
 vec3 BT = normalize(cross(N, T));
 mat3 kernelBasis = mat3(T, BT, N);
#else
 if (depthTexel.r > 0.99999) {
 gl_FragColor = vec4(1.0);
 return;
 }
 mat3 kernelBasis;
#endif

 float z = depthTexel.r * 2.0 - 1.0;

 vec4 projectedPos = vec4(v_Texcoord * 2.0 - 1.0, z, 1.0);
 vec4 p4 = projectionInv * projectedPos;

 vec3 position = p4.xyz / p4.w;

 float ao = ssaoEstimator(position, kernelBasis);
 ao = clamp(1.0 - (1.0 - ao) * intensity, 0.0, 1.0);
 gl_FragColor = vec4(vec3(ao), 1.0);
}

@end


@export ecgl.ssao.blur
#define SHADER_NAME SSAO_BLUR

uniform sampler2D ssaoTexture;

#ifdef NORMALTEX_ENABLED
uniform sampler2D normalTex;
#endif

varying vec2 v_Texcoord;

uniform vec2 textureSize;
uniform float blurSize : 1.0;

uniform int direction: 0.0;

#ifdef DEPTHTEX_ENABLED
uniform sampler2D depthTex;
uniform mat4 projection;
uniform float depthRange : 0.5;

float getLinearDepth(vec2 coord)
{
 float depth = texture2D(depthTex, coord).r * 2.0 - 1.0;
 return projection[3][2] / (depth * projection[2][3] - projection[2][2]);
}
#endif

void main()
{
 float kernel[5];
 kernel[0] = 0.122581;
 kernel[1] = 0.233062;
 kernel[2] = 0.288713;
 kernel[3] = 0.233062;
 kernel[4] = 0.122581;

 vec2 off = vec2(0.0);
 if (direction == 0) {
 off[0] = blurSize / textureSize.x;
 }
 else {
 off[1] = blurSize / textureSize.y;
 }

 vec2 coord = v_Texcoord;

 float sum = 0.0;
 float weightAll = 0.0;

#ifdef NORMALTEX_ENABLED
 vec3 centerNormal = texture2D(normalTex, v_Texcoord).rgb * 2.0 - 1.0;
#endif
#if defined(DEPTHTEX_ENABLED)
 float centerDepth = getLinearDepth(v_Texcoord);
#endif

 for (int i = 0; i < 5; i++) {
 vec2 coord = clamp(v_Texcoord + vec2(float(i) - 2.0) * off, vec2(0.0), vec2(1.0));

 float w = kernel[i];
#ifdef NORMALTEX_ENABLED
 vec3 normal = texture2D(normalTex, coord).rgb * 2.0 - 1.0;
 w *= clamp(dot(normal, centerNormal), 0.0, 1.0);
#endif
#ifdef DEPTHTEX_ENABLED
 float d = getLinearDepth(coord);
 w *= (1.0 - smoothstep(abs(centerDepth - d) / depthRange, 0.0, 1.0));
#endif

 weightAll += w;
 sum += texture2D(ssaoTexture, coord).r * w;
 }

 gl_FragColor = vec4(vec3(sum / weightAll), 1.0);
}

@end
`;I.import(Qf);function aa(e){for(var t=new Uint8Array(e*e*4),r=0,n=new w,i=0;i<e;i++)for(var a=0;a<e;a++)n.set(Math.random()*2-1,Math.random()*2-1,0).normalize(),t[r++]=(n.x*.5+.5)*255,t[r++]=(n.y*.5+.5)*255,t[r++]=0,t[r++]=255;return t}s(aa,"generateNoiseData");function li(e){return new K({pixels:aa(e),wrapS:R.REPEAT,wrapT:R.REPEAT,width:e,height:e})}s(li,"generateNoiseTexture");function Jf(e,t,r){var n=new Float32Array(e*3);t=t||0;for(var i=0;i<e;i++){var a=Pt(i+t,2)*(r?1:2)*Math.PI,o=Pt(i+t,3)*Math.PI,f=Math.random(),u=Math.cos(a)*Math.sin(o)*f,l=Math.cos(o)*f,c=Math.sin(a)*Math.sin(o)*f;n[i*3]=u,n[i*3+1]=l,n[i*3+2]=c}return n}s(Jf,"generateKernel");function Je(e){e=e||{},this._ssaoPass=new Ce({fragment:I.source("ecgl.ssao.estimate")}),this._blurPass=new Ce({fragment:I.source("ecgl.ssao.blur")}),this._framebuffer=new pe({depthBuffer:false}),this._ssaoTexture=new K,this._blurTexture=new K,this._blurTexture2=new K,this._depthTex=e.depthTexture,this._normalTex=e.normalTexture,this.setNoiseSize(4),this.setKernelSize(e.kernelSize||12),e.radius!=null&&this.setParameter("radius",e.radius),e.power!=null&&this.setParameter("power",e.power),this._normalTex||(this._ssaoPass.material.disableTexture("normalTex"),this._blurPass.material.disableTexture("normalTex")),this._depthTex||this._blurPass.material.disableTexture("depthTex"),this._blurPass.material.setUniform("normalTex",this._normalTex),this._blurPass.material.setUniform("depthTex",this._depthTex)}s(Je,"SSAOPass");Je.prototype.setDepthTexture=function(e){this._depthTex=e};Je.prototype.setNormalTexture=function(e){this._normalTex=e,this._ssaoPass.material[e?"enableTexture":"disableTexture"]("normalTex"),this.setKernelSize(this._kernelSize)};Je.prototype.update=function(e,t,r){var n=e.getWidth(),i=e.getHeight(),a=this._ssaoPass,o=this._blurPass;a.setUniform("kernel",this._kernels[r%this._kernels.length]),a.setUniform("depthTex",this._depthTex),this._normalTex!=null&&a.setUniform("normalTex",this._normalTex),a.setUniform("depthTexSize",[this._depthTex.width,this._depthTex.height]);var f=new O;O.transpose(f,t.worldTransform),a.setUniform("projection",t.projectionMatrix.array),a.setUniform("projectionInv",t.invProjectionMatrix.array),a.setUniform("viewInverseTranspose",f.array);var u=this._ssaoTexture,l=this._blurTexture,c=this._blurTexture2;u.width=n/2,u.height=i/2,l.width=n,l.height=i,c.width=n,c.height=i,this._framebuffer.attach(u),this._framebuffer.bind(e),e.gl.clearColor(1,1,1,1),e.gl.clear(e.gl.COLOR_BUFFER_BIT),a.render(e),o.setUniform("textureSize",[n/2,i/2]),o.setUniform("projection",t.projectionMatrix.array),this._framebuffer.attach(l),o.setUniform("direction",0),o.setUniform("ssaoTexture",u),o.render(e),this._framebuffer.attach(c),o.setUniform("textureSize",[n,i]),o.setUniform("direction",1),o.setUniform("ssaoTexture",l),o.render(e),this._framebuffer.unbind(e);var h=e.clearColor;e.gl.clearColor(h[0],h[1],h[2],h[3])};Je.prototype.getTargetTexture=function(){return this._blurTexture2};Je.prototype.setParameter=function(e,t){e==="noiseTexSize"?this.setNoiseSize(t):e==="kernelSize"?this.setKernelSize(t):e==="intensity"?this._ssaoPass.material.set("intensity",t):this._ssaoPass.setUniform(e,t)};Je.prototype.setKernelSize=function(e){this._kernelSize=e,this._ssaoPass.material.define("fragment","KERNEL_SIZE",e),this._kernels=this._kernels||[];for(var t=0;t<30;t++)this._kernels[t]=Jf(e,t*e,!!this._normalTex)};Je.prototype.setNoiseSize=function(e){var t=this._ssaoPass.getUniform("noiseTex");t?(t.data=aa(e),t.width=t.height=e,t.dirty()):(t=li(e),this._ssaoPass.setUniform("noiseTex",li(e))),this._ssaoPass.setUniform("noiseTexSize",[e,e])};Je.prototype.dispose=function(e){this._blurTexture.dispose(e),this._ssaoTexture.dispose(e),this._blurTexture2.dispose(e)};const $f=`@export ecgl.ssr.main

#define SHADER_NAME SSR
#define MAX_ITERATION 20;
#define SAMPLE_PER_FRAME 5;
#define TOTAL_SAMPLES 128;

uniform sampler2D sourceTexture;
uniform sampler2D gBufferTexture1;
uniform sampler2D gBufferTexture2;
uniform sampler2D gBufferTexture3;
uniform samplerCube specularCubemap;
uniform float specularIntensity: 1;

uniform mat4 projection;
uniform mat4 projectionInv;
uniform mat4 toViewSpace;
uniform mat4 toWorldSpace;

uniform float maxRayDistance: 200;

uniform float pixelStride: 16;
uniform float pixelStrideZCutoff: 50; 
uniform float screenEdgeFadeStart: 0.9; 
uniform float eyeFadeStart : 0.2; uniform float eyeFadeEnd: 0.8; 
uniform float minGlossiness: 0.2; uniform float zThicknessThreshold: 1;

uniform float nearZ;
uniform vec2 viewportSize : VIEWPORT_SIZE;

uniform float jitterOffset: 0;

varying vec2 v_Texcoord;

#ifdef DEPTH_DECODE
@import clay.util.decode_float
#endif

#ifdef PHYSICALLY_CORRECT
uniform sampler2D normalDistribution;
uniform float sampleOffset: 0;
uniform vec2 normalDistributionSize;

vec3 transformNormal(vec3 H, vec3 N) {
 vec3 upVector = N.y > 0.999 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
 vec3 tangentX = normalize(cross(N, upVector));
 vec3 tangentZ = cross(N, tangentX);
 return normalize(tangentX * H.x + N * H.y + tangentZ * H.z);
}
vec3 importanceSampleNormalGGX(float i, float roughness, vec3 N) {
 float p = fract((i + sampleOffset) / float(TOTAL_SAMPLES));
 vec3 H = texture2D(normalDistribution,vec2(roughness, p)).rgb;
 return transformNormal(H, N);
}
float G_Smith(float g, float ndv, float ndl) {
 float roughness = 1.0 - g;
 float k = roughness * roughness / 2.0;
 float G1V = ndv / (ndv * (1.0 - k) + k);
 float G1L = ndl / (ndl * (1.0 - k) + k);
 return G1L * G1V;
}
vec3 F_Schlick(float ndv, vec3 spec) {
 return spec + (1.0 - spec) * pow(1.0 - ndv, 5.0);
}
#endif

float fetchDepth(sampler2D depthTexture, vec2 uv)
{
 vec4 depthTexel = texture2D(depthTexture, uv);
 return depthTexel.r * 2.0 - 1.0;
}

float linearDepth(float depth)
{
 if (projection[3][3] == 0.0) {
 return projection[3][2] / (depth * projection[2][3] - projection[2][2]);
 }
 else {
 return (depth - projection[3][2]) / projection[2][2];
 }
}

bool rayIntersectDepth(float rayZNear, float rayZFar, vec2 hitPixel)
{
 if (rayZFar > rayZNear)
 {
 float t = rayZFar; rayZFar = rayZNear; rayZNear = t;
 }
 float cameraZ = linearDepth(fetchDepth(gBufferTexture2, hitPixel));
 return rayZFar <= cameraZ && rayZNear >= cameraZ - zThicknessThreshold;
}


bool traceScreenSpaceRay(
 vec3 rayOrigin, vec3 rayDir, float jitter,
 out vec2 hitPixel, out vec3 hitPoint, out float iterationCount
)
{
 float rayLength = ((rayOrigin.z + rayDir.z * maxRayDistance) > -nearZ)
 ? (-nearZ - rayOrigin.z) / rayDir.z : maxRayDistance;

 vec3 rayEnd = rayOrigin + rayDir * rayLength;

 vec4 H0 = projection * vec4(rayOrigin, 1.0);
 vec4 H1 = projection * vec4(rayEnd, 1.0);

 float k0 = 1.0 / H0.w, k1 = 1.0 / H1.w;

 vec3 Q0 = rayOrigin * k0, Q1 = rayEnd * k1;

 vec2 P0 = (H0.xy * k0 * 0.5 + 0.5) * viewportSize;
 vec2 P1 = (H1.xy * k1 * 0.5 + 0.5) * viewportSize;

 P1 += dot(P1 - P0, P1 - P0) < 0.0001 ? 0.01 : 0.0;
 vec2 delta = P1 - P0;

 bool permute = false;
 if (abs(delta.x) < abs(delta.y)) {
 permute = true;
 delta = delta.yx;
 P0 = P0.yx;
 P1 = P1.yx;
 }
 float stepDir = sign(delta.x);
 float invdx = stepDir / delta.x;

 vec3 dQ = (Q1 - Q0) * invdx;
 float dk = (k1 - k0) * invdx;

 vec2 dP = vec2(stepDir, delta.y * invdx);

 float strideScaler = 1.0 - min(1.0, -rayOrigin.z / pixelStrideZCutoff);
 float pixStride = 1.0 + strideScaler * pixelStride;

 dP *= pixStride; dQ *= pixStride; dk *= pixStride;

 vec4 pqk = vec4(P0, Q0.z, k0);
 vec4 dPQK = vec4(dP, dQ.z, dk);

 pqk += dPQK * jitter;
 float rayZFar = (dPQK.z * 0.5 + pqk.z) / (dPQK.w * 0.5 + pqk.w);
 float rayZNear;

 bool intersect = false;

 vec2 texelSize = 1.0 / viewportSize;

 iterationCount = 0.0;

 for (int i = 0; i < MAX_ITERATION; i++)
 {
 pqk += dPQK;

 rayZNear = rayZFar;
 rayZFar = (dPQK.z * 0.5 + pqk.z) / (dPQK.w * 0.5 + pqk.w);

 hitPixel = permute ? pqk.yx : pqk.xy;
 hitPixel *= texelSize;

 intersect = rayIntersectDepth(rayZNear, rayZFar, hitPixel);

 iterationCount += 1.0;

 dPQK *= 1.2;

 if (intersect) {
 break;
 }
 }

 Q0.xy += dQ.xy * iterationCount;
 Q0.z = pqk.z;
 hitPoint = Q0 / pqk.w;

 return intersect;
}

float calculateAlpha(
 float iterationCount, float reflectivity,
 vec2 hitPixel, vec3 hitPoint, float dist, vec3 rayDir
)
{
 float alpha = clamp(reflectivity, 0.0, 1.0);
 alpha *= 1.0 - (iterationCount / float(MAX_ITERATION));
 vec2 hitPixelNDC = hitPixel * 2.0 - 1.0;
 float maxDimension = min(1.0, max(abs(hitPixelNDC.x), abs(hitPixelNDC.y)));
 alpha *= 1.0 - max(0.0, maxDimension - screenEdgeFadeStart) / (1.0 - screenEdgeFadeStart);

 float _eyeFadeStart = eyeFadeStart;
 float _eyeFadeEnd = eyeFadeEnd;
 if (_eyeFadeStart > _eyeFadeEnd) {
 float tmp = _eyeFadeEnd;
 _eyeFadeEnd = _eyeFadeStart;
 _eyeFadeStart = tmp;
 }

 float eyeDir = clamp(rayDir.z, _eyeFadeStart, _eyeFadeEnd);
 alpha *= 1.0 - (eyeDir - _eyeFadeStart) / (_eyeFadeEnd - _eyeFadeStart);

 alpha *= 1.0 - clamp(dist / maxRayDistance, 0.0, 1.0);

 return alpha;
}

@import clay.util.rand

@import clay.util.rgbm

void main()
{
 vec4 normalAndGloss = texture2D(gBufferTexture1, v_Texcoord);

 if (dot(normalAndGloss.rgb, vec3(1.0)) == 0.0) {
 discard;
 }

 float g = normalAndGloss.a;
#if !defined(PHYSICALLY_CORRECT)
 if (g <= minGlossiness) {
 discard;
 }
#endif

 float reflectivity = (g - minGlossiness) / (1.0 - minGlossiness);

 vec3 N = normalize(normalAndGloss.rgb * 2.0 - 1.0);
 N = normalize((toViewSpace * vec4(N, 0.0)).xyz);

 vec4 projectedPos = vec4(v_Texcoord * 2.0 - 1.0, fetchDepth(gBufferTexture2, v_Texcoord), 1.0);
 vec4 pos = projectionInv * projectedPos;
 vec3 rayOrigin = pos.xyz / pos.w;
 vec3 V = -normalize(rayOrigin);

 float ndv = clamp(dot(N, V), 0.0, 1.0);
 float iterationCount;
 float jitter = rand(fract(v_Texcoord + jitterOffset));

#ifdef PHYSICALLY_CORRECT
 vec4 color = vec4(vec3(0.0), 1.0);
 vec4 albedoMetalness = texture2D(gBufferTexture3, v_Texcoord);
 vec3 albedo = albedoMetalness.rgb;
 float m = albedoMetalness.a;
 vec3 diffuseColor = albedo * (1.0 - m);
 vec3 spec = mix(vec3(0.04), albedo, m);

 float jitter2 = rand(fract(v_Texcoord)) * float(TOTAL_SAMPLES);

 for (int i = 0; i < SAMPLE_PER_FRAME; i++) {
 vec3 H = importanceSampleNormalGGX(float(i) + jitter2, 1.0 - g, N);
 vec3 rayDir = normalize(reflect(-V, H));
#else
 vec3 rayDir = normalize(reflect(-V, N));
#endif
 vec2 hitPixel;
 vec3 hitPoint;

 bool intersect = traceScreenSpaceRay(rayOrigin, rayDir, jitter, hitPixel, hitPoint, iterationCount);

 float dist = distance(rayOrigin, hitPoint);

 vec3 hitNormal = texture2D(gBufferTexture1, hitPixel).rgb * 2.0 - 1.0;
 hitNormal = normalize((toViewSpace * vec4(hitNormal, 0.0)).xyz);
#ifdef PHYSICALLY_CORRECT
 float ndl = clamp(dot(N, rayDir), 0.0, 1.0);
 float vdh = clamp(dot(V, H), 0.0, 1.0);
 float ndh = clamp(dot(N, H), 0.0, 1.0);
 vec3 litTexel = vec3(0.0);
 if (dot(hitNormal, rayDir) < 0.0 && intersect) {
 litTexel = texture2D(sourceTexture, hitPixel).rgb;
 litTexel *= pow(clamp(1.0 - dist / 200.0, 0.0, 1.0), 3.0);

 }
 else {
 #ifdef SPECULARCUBEMAP_ENABLED
 vec3 rayDirW = normalize(toWorldSpace * vec4(rayDir, 0.0)).rgb;
 litTexel = RGBMDecode(textureCubeLodEXT(specularCubemap, rayDirW, 0.0), 8.12).rgb * specularIntensity;
#endif
 }
 color.rgb += ndl * litTexel * (
 F_Schlick(ndl, spec) * G_Smith(g, ndv, ndl) * vdh / (ndh * ndv + 0.001)
 );
 }
 color.rgb /= float(SAMPLE_PER_FRAME);
#else
 #if !defined(SPECULARCUBEMAP_ENABLED)
 if (dot(hitNormal, rayDir) >= 0.0) {
 discard;
 }
 if (!intersect) {
 discard;
 }
#endif
 float alpha = clamp(calculateAlpha(iterationCount, reflectivity, hitPixel, hitPoint, dist, rayDir), 0.0, 1.0);
 vec4 color = texture2D(sourceTexture, hitPixel);
 color.rgb *= alpha;

#ifdef SPECULARCUBEMAP_ENABLED
 vec3 rayDirW = normalize(toWorldSpace * vec4(rayDir, 0.0)).rgb;
 alpha = alpha * (intersect ? 1.0 : 0.0);
 float bias = (1.0 -g) * 5.0;
 color.rgb += (1.0 - alpha)
 * RGBMDecode(textureCubeLodEXT(specularCubemap, rayDirW, bias), 8.12).rgb
 * specularIntensity;
#endif

#endif

 gl_FragColor = encodeHDR(color);
}
@end

@export ecgl.ssr.blur

uniform sampler2D texture;
uniform sampler2D gBufferTexture1;
uniform sampler2D gBufferTexture2;
uniform mat4 projection;
uniform float depthRange : 0.05;

varying vec2 v_Texcoord;

uniform vec2 textureSize;
uniform float blurSize : 1.0;

#ifdef BLEND
 #ifdef SSAOTEX_ENABLED
uniform sampler2D ssaoTex;
 #endif
uniform sampler2D sourceTexture;
#endif

float getLinearDepth(vec2 coord)
{
 float depth = texture2D(gBufferTexture2, coord).r * 2.0 - 1.0;
 return projection[3][2] / (depth * projection[2][3] - projection[2][2]);
}

@import clay.util.rgbm


void main()
{
 @import clay.compositor.kernel.gaussian_9

 vec4 centerNTexel = texture2D(gBufferTexture1, v_Texcoord);
 float g = centerNTexel.a;
 float maxBlurSize = clamp(1.0 - g, 0.0, 1.0) * blurSize;
#ifdef VERTICAL
 vec2 off = vec2(0.0, maxBlurSize / textureSize.y);
#else
 vec2 off = vec2(maxBlurSize / textureSize.x, 0.0);
#endif

 vec2 coord = v_Texcoord;

 vec4 sum = vec4(0.0);
 float weightAll = 0.0;

 vec3 cN = centerNTexel.rgb * 2.0 - 1.0;
 float cD = getLinearDepth(v_Texcoord);
 for (int i = 0; i < 9; i++) {
 vec2 coord = clamp((float(i) - 4.0) * off + v_Texcoord, vec2(0.0), vec2(1.0));
 float w = gaussianKernel[i]
 * clamp(dot(cN, texture2D(gBufferTexture1, coord).rgb * 2.0 - 1.0), 0.0, 1.0);
 float d = getLinearDepth(coord);
 w *= (1.0 - smoothstep(abs(cD - d) / depthRange, 0.0, 1.0));

 weightAll += w;
 sum += decodeHDR(texture2D(texture, coord)) * w;
 }

#ifdef BLEND
 float aoFactor = 1.0;
 #ifdef SSAOTEX_ENABLED
 aoFactor = texture2D(ssaoTex, v_Texcoord).r;
 #endif
 gl_FragColor = encodeHDR(
 sum / weightAll * aoFactor + decodeHDR(texture2D(sourceTexture, v_Texcoord))
 );
#else
 gl_FragColor = encodeHDR(sum / weightAll);
#endif
}

@end`;I.import($f);function $e(e){e=e||{},this._ssrPass=new Ce({fragment:I.source("ecgl.ssr.main"),clearColor:[0,0,0,0]}),this._blurPass1=new Ce({fragment:I.source("ecgl.ssr.blur"),clearColor:[0,0,0,0]}),this._blurPass2=new Ce({fragment:I.source("ecgl.ssr.blur"),clearColor:[0,0,0,0]}),this._blendPass=new Ce({fragment:I.source("clay.compositor.blend")}),this._blendPass.material.disableTexturesAll(),this._blendPass.material.enableTexture(["texture1","texture2"]),this._ssrPass.setUniform("gBufferTexture1",e.normalTexture),this._ssrPass.setUniform("gBufferTexture2",e.depthTexture),this._blurPass1.setUniform("gBufferTexture1",e.normalTexture),this._blurPass1.setUniform("gBufferTexture2",e.depthTexture),this._blurPass2.setUniform("gBufferTexture1",e.normalTexture),this._blurPass2.setUniform("gBufferTexture2",e.depthTexture),this._blurPass2.material.define("fragment","VERTICAL"),this._blurPass2.material.define("fragment","BLEND"),this._ssrTexture=new K({type:R.HALF_FLOAT}),this._texture2=new K({type:R.HALF_FLOAT}),this._texture3=new K({type:R.HALF_FLOAT}),this._prevTexture=new K({type:R.HALF_FLOAT}),this._currentTexture=new K({type:R.HALF_FLOAT}),this._frameBuffer=new pe({depthBuffer:false}),this._normalDistribution=null,this._totalSamples=256,this._samplePerFrame=4,this._ssrPass.material.define("fragment","SAMPLE_PER_FRAME",this._samplePerFrame),this._ssrPass.material.define("fragment","TOTAL_SAMPLES",this._totalSamples),this._downScale=1}s($e,"SSRPass");$e.prototype.setAmbientCubemap=function(e,t){this._ssrPass.material.set("specularCubemap",e),this._ssrPass.material.set("specularIntensity",t);var r=e&&t;this._ssrPass.material[r?"enableTexture":"disableTexture"]("specularCubemap")};$e.prototype.update=function(e,t,r,n){var i=e.getWidth(),a=e.getHeight(),o=this._ssrTexture,f=this._texture2,u=this._texture3;o.width=this._prevTexture.width=this._currentTexture.width=i/this._downScale,o.height=this._prevTexture.height=this._currentTexture.height=a/this._downScale,f.width=u.width=i,f.height=u.height=a;var l=this._frameBuffer,c=this._ssrPass,h=this._blurPass1,v=this._blurPass2,d=this._blendPass,p=new O,m=new O;O.transpose(p,t.worldTransform),O.transpose(m,t.viewMatrix),c.setUniform("sourceTexture",r),c.setUniform("projection",t.projectionMatrix.array),c.setUniform("projectionInv",t.invProjectionMatrix.array),c.setUniform("toViewSpace",p.array),c.setUniform("toWorldSpace",m.array),c.setUniform("nearZ",t.near);var _=n/this._totalSamples*this._samplePerFrame;if(c.setUniform("jitterOffset",_),c.setUniform("sampleOffset",n*this._samplePerFrame),h.setUniform("textureSize",[o.width,o.height]),v.setUniform("textureSize",[i,a]),v.setUniform("sourceTexture",r),h.setUniform("projection",t.projectionMatrix.array),v.setUniform("projection",t.projectionMatrix.array),l.attach(o),l.bind(e),c.render(e),this._physicallyCorrect&&(l.attach(this._currentTexture),d.setUniform("texture1",this._prevTexture),d.setUniform("texture2",o),d.material.set({weight1:n>=1?.95:0,weight2:n>=1?.05:1}),d.render(e)),l.attach(f),h.setUniform("texture",this._physicallyCorrect?this._currentTexture:o),h.render(e),l.attach(u),v.setUniform("texture",f),v.render(e),l.unbind(e),this._physicallyCorrect){var y=this._prevTexture;this._prevTexture=this._currentTexture,this._currentTexture=y}};$e.prototype.getTargetTexture=function(){return this._texture3};$e.prototype.setParameter=function(e,t){e==="maxIteration"?this._ssrPass.material.define("fragment","MAX_ITERATION",t):this._ssrPass.setUniform(e,t)};$e.prototype.setPhysicallyCorrect=function(e){e?(this._normalDistribution||(this._normalDistribution=Ye.generateNormalDistribution(64,this._totalSamples)),this._ssrPass.material.define("fragment","PHYSICALLY_CORRECT"),this._ssrPass.material.set("normalDistribution",this._normalDistribution),this._ssrPass.material.set("normalDistributionSize",[64,this._totalSamples])):this._ssrPass.material.undefine("fragment","PHYSICALLY_CORRECT"),this._physicallyCorrect=e};$e.prototype.setSSAOTexture=function(e){var t=this._blurPass2;e?(t.material.enableTexture("ssaoTex"),t.material.set("ssaoTex",e)):t.material.disableTexture("ssaoTex")};$e.prototype.isFinished=function(e){return this._physicallyCorrect?e>this._totalSamples/this._samplePerFrame:true};$e.prototype.dispose=function(e){this._ssrTexture.dispose(e),this._texture2.dispose(e),this._texture3.dispose(e),this._prevTexture.dispose(e),this._currentTexture.dispose(e),this._frameBuffer.dispose(e)};const ci=[0,0,-.321585265978,-.154972575841,.458126042375,.188473391593,.842080129861,.527766490688,.147304551086,-.659453822776,-.331943915203,-.940619700594,.0479226680259,.54812163202,.701581552186,-.709825561388,-.295436780218,.940589268233,-.901489676764,.237713156085,.973570876096,-.109899459384,-.866792314779,-.451805525005,.330975007087,.800048655954,-.344275183665,.381779221166,-.386139432542,-.437418421534,-.576478634965,-.0148463392551,.385798197415,-.262426961053,-.666302061145,.682427250835,-.628010632582,-.732836215494,.10163141741,-.987658134403,.711995289051,-.320024291314,.0296005138058,.950296523438,.0130612307608,-.351024443122,-.879596633704,-.10478487883,.435712737232,.504254490347,.779203817497,.206477676721,.388264289969,-.896736162545,-.153106280781,-.629203242522,-.245517550697,.657969239148,.126830499058,.26862328493,-.634888119007,-.302301223431,.617074219636,.779817204925],eu=`@export ecgl.normal.vertex

@import ecgl.common.transformUniforms

@import ecgl.common.uv.header

@import ecgl.common.attributes

varying vec3 v_Normal;
varying vec3 v_WorldPosition;

@import ecgl.common.normalMap.vertexHeader

@import ecgl.common.vertexAnimation.header

void main()
{

 @import ecgl.common.vertexAnimation.main

 @import ecgl.common.uv.main

 v_Normal = normalize((worldInverseTranspose * vec4(normal, 0.0)).xyz);
 v_WorldPosition = (world * vec4(pos, 1.0)).xyz;

 @import ecgl.common.normalMap.vertexMain

 gl_Position = worldViewProjection * vec4(pos, 1.0);

}


@end


@export ecgl.normal.fragment

#define ROUGHNESS_CHANEL 0

uniform bool useBumpMap;
uniform bool useRoughnessMap;
uniform bool doubleSide;
uniform float roughness;

@import ecgl.common.uv.fragmentHeader

varying vec3 v_Normal;
varying vec3 v_WorldPosition;

uniform mat4 viewInverse : VIEWINVERSE;

@import ecgl.common.normalMap.fragmentHeader
@import ecgl.common.bumpMap.header

uniform sampler2D roughnessMap;

void main()
{
 vec3 N = v_Normal;
 
 bool flipNormal = false;
 if (doubleSide) {
 vec3 eyePos = viewInverse[3].xyz;
 vec3 V = normalize(eyePos - v_WorldPosition);

 if (dot(N, V) < 0.0) {
 flipNormal = true;
 }
 }

 @import ecgl.common.normalMap.fragmentMain

 if (useBumpMap) {
 N = bumpNormal(v_WorldPosition, v_Normal, N);
 }

 float g = 1.0 - roughness;

 if (useRoughnessMap) {
 float g2 = 1.0 - texture2D(roughnessMap, v_DetailTexcoord)[ROUGHNESS_CHANEL];
 g = clamp(g2 + (g - 0.5) * 2.0, 0.0, 1.0);
 }

 if (flipNormal) {
 N = -N;
 }

 gl_FragColor.rgb = (N.xyz + 1.0) * 0.5;
 gl_FragColor.a = g;
}
@end`;I.import(eu);function Yr(e,t,r,n,i){var a=e.gl;t.setUniform(a,"1i",r,i),a.activeTexture(a.TEXTURE0+i),n.isRenderable()?n.bind(e):n.unbind(e)}s(Yr,"attachTextureToSlot");function tu(e,t,r,n,i){var a,o,f,u,l=e.gl;return function(c,h,v){if(!(u&&u.material===c.material)){var d=c.material,p=c.__program,m=d.get("roughness");m==null&&(m=1);var _=d.get("normalMap")||t,y=d.get("roughnessMap"),E=d.get("bumpMap"),T=d.get("uvRepeat"),x=d.get("uvOffset"),S=d.get("detailUvRepeat"),M=d.get("detailUvOffset"),F=!!E&&d.isTextureEnabled("bumpMap"),N=!!y&&d.isTextureEnabled("roughnessMap"),U=d.isDefined("fragment","DOUBLE_SIDED");E=E||r,y=y||n,v!==h?(h.set("normalMap",_),h.set("bumpMap",E),h.set("roughnessMap",y),h.set("useBumpMap",F),h.set("useRoughnessMap",N),h.set("doubleSide",U),T!=null&&h.set("uvRepeat",T),x!=null&&h.set("uvOffset",x),S!=null&&h.set("detailUvRepeat",S),M!=null&&h.set("detailUvOffset",M),h.set("roughness",m)):(p.setUniform(l,"1f","roughness",m),a!==_&&Yr(e,p,"normalMap",_,0),o!==E&&E&&Yr(e,p,"bumpMap",E,1),f!==y&&y&&Yr(e,p,"roughnessMap",y,2),T!=null&&p.setUniform(l,"2f","uvRepeat",T),x!=null&&p.setUniform(l,"2f","uvOffset",x),S!=null&&p.setUniform(l,"2f","detailUvRepeat",S),M!=null&&p.setUniform(l,"2f","detailUvOffset",M),p.setUniform(l,"1i","useBumpMap",+F),p.setUniform(l,"1i","useRoughnessMap",+N),p.setUniform(l,"1i","doubleSide",+U)),a=_,o=E,f=y,u=c}}}s(tu,"getBeforeRenderHook");function Nt(e){this._depthTex=new K({format:R.DEPTH_COMPONENT,type:R.UNSIGNED_INT}),this._normalTex=new K({type:R.HALF_FLOAT}),this._framebuffer=new pe,this._framebuffer.attach(this._normalTex),this._framebuffer.attach(this._depthTex,pe.DEPTH_ATTACHMENT),this._normalMaterial=new Qe({shader:new I(I.source("ecgl.normal.vertex"),I.source("ecgl.normal.fragment"))}),this._normalMaterial.enableTexture(["normalMap","bumpMap","roughnessMap"]),this._defaultNormalMap=qe.createBlank("#000"),this._defaultBumpMap=qe.createBlank("#000"),this._defaultRoughessMap=qe.createBlank("#000"),this._debugPass=new Ce({fragment:I.source("clay.compositor.output")}),this._debugPass.setUniform("texture",this._normalTex),this._debugPass.material.undefine("fragment","OUTPUT_ALPHA")}s(Nt,"NormalPass");Nt.prototype.getDepthTexture=function(){return this._depthTex};Nt.prototype.getNormalTexture=function(){return this._normalTex};Nt.prototype.update=function(e,t,r){var n=e.getWidth(),i=e.getHeight(),a=this._depthTex,o=this._normalTex,f=this._normalMaterial;a.width=n,a.height=i,o.width=n,o.height=i;var u=t.getRenderList(r).opaque;this._framebuffer.bind(e),e.gl.clearColor(0,0,0,0),e.gl.clear(e.gl.COLOR_BUFFER_BIT|e.gl.DEPTH_BUFFER_BIT),e.gl.disable(e.gl.BLEND),e.renderPass(u,r,{getMaterial:s(function(){return f},"getMaterial"),ifRender:s(function(l){return l.renderNormal},"ifRender"),beforeRender:tu(e,this._defaultNormalMap,this._defaultBumpMap,this._defaultRoughessMap,this._normalMaterial),sort:e.opaqueSortCompare}),this._framebuffer.unbind(e)};Nt.prototype.renderDebug=function(e){this._debugPass.render(e)};Nt.prototype.dispose=function(e){this._depthTex.dispose(e),this._normalTex.dispose(e)};function $t(e){e=e||{},this._edgePass=new Ce({fragment:I.source("ecgl.edge")}),this._edgePass.setUniform("normalTexture",e.normalTexture),this._edgePass.setUniform("depthTexture",e.depthTexture),this._targetTexture=new K({type:R.HALF_FLOAT}),this._frameBuffer=new pe,this._frameBuffer.attach(this._targetTexture)}s($t,"EdgePass");$t.prototype.update=function(e,t,r,n){var i=e.getWidth(),a=e.getHeight(),o=this._targetTexture;o.width=i,o.height=a;var f=this._frameBuffer;f.bind(e),this._edgePass.setUniform("projectionInv",t.invProjectionMatrix.array),this._edgePass.setUniform("textureSize",[i,a]),this._edgePass.setUniform("texture",r),this._edgePass.render(e),f.unbind(e)};$t.prototype.getTargetTexture=function(){return this._targetTexture};$t.prototype.setParameter=function(e,t){this._edgePass.setUniform(e,t)};$t.prototype.dispose=function(e){this._targetTexture.dispose(e),this._frameBuffer.dispose(e)};const ru={nodes:[{name:"source",type:"texture",outputs:{color:{}}},{name:"source_half",shader:"#source(clay.compositor.downsample)",inputs:{texture:"source"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 2)",height:"expr(height * 1.0 / 2)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0, height * 1.0] )"}},{name:"bright",shader:"#source(clay.compositor.bright)",inputs:{texture:"source_half"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 2)",height:"expr(height * 1.0 / 2)",type:"HALF_FLOAT"}}},parameters:{threshold:2,scale:4,textureSize:"expr([width * 1.0 / 2, height / 2])"}},{name:"bright_downsample_4",shader:"#source(clay.compositor.downsample)",inputs:{texture:"bright"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 4)",height:"expr(height * 1.0 / 4)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0 / 2, height / 2] )"}},{name:"bright_downsample_8",shader:"#source(clay.compositor.downsample)",inputs:{texture:"bright_downsample_4"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 8)",height:"expr(height * 1.0 / 8)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0 / 4, height / 4] )"}},{name:"bright_downsample_16",shader:"#source(clay.compositor.downsample)",inputs:{texture:"bright_downsample_8"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 16)",height:"expr(height * 1.0 / 16)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0 / 8, height / 8] )"}},{name:"bright_downsample_32",shader:"#source(clay.compositor.downsample)",inputs:{texture:"bright_downsample_16"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 32)",height:"expr(height * 1.0 / 32)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0 / 16, height / 16] )"}},{name:"bright_upsample_16_blur_h",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_downsample_32"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 16)",height:"expr(height * 1.0 / 16)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:0,textureSize:"expr( [width * 1.0 / 32, height / 32] )"}},{name:"bright_upsample_16_blur_v",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_upsample_16_blur_h"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 16)",height:"expr(height * 1.0 / 16)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:1,textureSize:"expr( [width * 1.0 / 16, height * 1.0 / 16] )"}},{name:"bright_upsample_8_blur_h",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_downsample_16"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 8)",height:"expr(height * 1.0 / 8)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:0,textureSize:"expr( [width * 1.0 / 16, height * 1.0 / 16] )"}},{name:"bright_upsample_8_blur_v",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_upsample_8_blur_h"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 8)",height:"expr(height * 1.0 / 8)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:1,textureSize:"expr( [width * 1.0 / 8, height * 1.0 / 8] )"}},{name:"bright_upsample_8_blend",shader:"#source(clay.compositor.blend)",inputs:{texture1:"bright_upsample_8_blur_v",texture2:"bright_upsample_16_blur_v"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 8)",height:"expr(height * 1.0 / 8)",type:"HALF_FLOAT"}}},parameters:{weight1:.3,weight2:.7}},{name:"bright_upsample_4_blur_h",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_downsample_8"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 4)",height:"expr(height * 1.0 / 4)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:0,textureSize:"expr( [width * 1.0 / 8, height * 1.0 / 8] )"}},{name:"bright_upsample_4_blur_v",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_upsample_4_blur_h"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 4)",height:"expr(height * 1.0 / 4)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:1,textureSize:"expr( [width * 1.0 / 4, height * 1.0 / 4] )"}},{name:"bright_upsample_4_blend",shader:"#source(clay.compositor.blend)",inputs:{texture1:"bright_upsample_4_blur_v",texture2:"bright_upsample_8_blend"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 4)",height:"expr(height * 1.0 / 4)",type:"HALF_FLOAT"}}},parameters:{weight1:.3,weight2:.7}},{name:"bright_upsample_2_blur_h",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_downsample_4"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 2)",height:"expr(height * 1.0 / 2)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:0,textureSize:"expr( [width * 1.0 / 4, height * 1.0 / 4] )"}},{name:"bright_upsample_2_blur_v",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_upsample_2_blur_h"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 2)",height:"expr(height * 1.0 / 2)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:1,textureSize:"expr( [width * 1.0 / 2, height * 1.0 / 2] )"}},{name:"bright_upsample_2_blend",shader:"#source(clay.compositor.blend)",inputs:{texture1:"bright_upsample_2_blur_v",texture2:"bright_upsample_4_blend"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 2)",height:"expr(height * 1.0 / 2)",type:"HALF_FLOAT"}}},parameters:{weight1:.3,weight2:.7}},{name:"bright_upsample_full_blur_h",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:0,textureSize:"expr( [width * 1.0 / 2, height * 1.0 / 2] )"}},{name:"bright_upsample_full_blur_v",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_upsample_full_blur_h"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:1,textureSize:"expr( [width * 1.0, height * 1.0] )"}},{name:"bloom_composite",shader:"#source(clay.compositor.blend)",inputs:{texture1:"bright_upsample_full_blur_v",texture2:"bright_upsample_2_blend"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)",type:"HALF_FLOAT"}}},parameters:{weight1:.3,weight2:.7}},{name:"coc",shader:"#source(ecgl.dof.coc)",outputs:{color:{parameters:{minFilter:"NEAREST",magFilter:"NEAREST",width:"expr(width * 1.0)",height:"expr(height * 1.0)"}}},parameters:{focalDist:50,focalRange:30}},{name:"dof_far_blur",shader:"#source(ecgl.dof.diskBlur)",inputs:{texture:"source",coc:"coc"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0, height * 1.0] )"}},{name:"dof_near_blur",shader:"#source(ecgl.dof.diskBlur)",inputs:{texture:"source",coc:"coc"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0, height * 1.0] )"},defines:{BLUR_NEARFIELD:null}},{name:"dof_coc_blur",shader:"#source(ecgl.dof.diskBlur)",inputs:{texture:"coc"},outputs:{color:{parameters:{minFilter:"NEAREST",magFilter:"NEAREST",width:"expr(width * 1.0)",height:"expr(height * 1.0)"}}},parameters:{textureSize:"expr( [width * 1.0, height * 1.0] )"},defines:{BLUR_COC:null}},{name:"dof_composite",shader:"#source(ecgl.dof.composite)",inputs:{original:"source",blurred:"dof_far_blur",nearfield:"dof_near_blur",coc:"coc",nearcoc:"dof_coc_blur"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)",type:"HALF_FLOAT"}}}},{name:"composite",shader:"#source(clay.compositor.hdr.composite)",inputs:{texture:"source",bloom:"bloom_composite"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)"}}},defines:{}},{name:"FXAA",shader:"#source(clay.compositor.fxaa)",inputs:{texture:"composite"}}]},nu=`@export ecgl.dof.coc

uniform sampler2D depth;

uniform float zNear: 0.1;
uniform float zFar: 2000;

uniform float focalDistance: 3;
uniform float focalRange: 1;
uniform float focalLength: 30;
uniform float fstop: 2.8;

varying vec2 v_Texcoord;

@import clay.util.encode_float

void main()
{
 float z = texture2D(depth, v_Texcoord).r * 2.0 - 1.0;

 float dist = 2.0 * zNear * zFar / (zFar + zNear - z * (zFar - zNear));

 float aperture = focalLength / fstop;

 float coc;

 float uppper = focalDistance + focalRange;
 float lower = focalDistance - focalRange;
 if (dist <= uppper && dist >= lower) {
 coc = 0.5;
 }
 else {
 float focalAdjusted = dist > uppper ? uppper : lower;

 coc = abs(aperture * (focalLength * (dist - focalAdjusted)) / (dist * (focalAdjusted - focalLength)));
 coc = clamp(coc, 0.0, 2.0) / 2.00001;

 if (dist < lower) {
 coc = -coc;
 }
 coc = coc * 0.5 + 0.5;
 }

 gl_FragColor = encodeFloat(coc);
}
@end


@export ecgl.dof.composite

#define DEBUG 0

uniform sampler2D original;
uniform sampler2D blurred;
uniform sampler2D nearfield;
uniform sampler2D coc;
uniform sampler2D nearcoc;
varying vec2 v_Texcoord;

@import clay.util.rgbm
@import clay.util.float

void main()
{
 vec4 blurredColor = texture2D(blurred, v_Texcoord);
 vec4 originalColor = texture2D(original, v_Texcoord);

 float fCoc = decodeFloat(texture2D(coc, v_Texcoord));

 fCoc = abs(fCoc * 2.0 - 1.0);

 float weight = smoothstep(0.0, 1.0, fCoc);
 
#ifdef NEARFIELD_ENABLED
 vec4 nearfieldColor = texture2D(nearfield, v_Texcoord);
 float fNearCoc = decodeFloat(texture2D(nearcoc, v_Texcoord));
 fNearCoc = abs(fNearCoc * 2.0 - 1.0);

 gl_FragColor = encodeHDR(
 mix(
 nearfieldColor, mix(originalColor, blurredColor, weight),
 pow(1.0 - fNearCoc, 4.0)
 )
 );
#else
 gl_FragColor = encodeHDR(mix(originalColor, blurredColor, weight));
#endif

}

@end



@export ecgl.dof.diskBlur

#define POISSON_KERNEL_SIZE 16;

uniform sampler2D texture;
uniform sampler2D coc;
varying vec2 v_Texcoord;

uniform float blurRadius : 10.0;
uniform vec2 textureSize : [512.0, 512.0];

uniform vec2 poissonKernel[POISSON_KERNEL_SIZE];

uniform float percent;

float nrand(const in vec2 n) {
 return fract(sin(dot(n.xy ,vec2(12.9898,78.233))) * 43758.5453);
}

@import clay.util.rgbm
@import clay.util.float


void main()
{
 vec2 offset = blurRadius / textureSize;

 float rnd = 6.28318 * nrand(v_Texcoord + 0.07 * percent );
 float cosa = cos(rnd);
 float sina = sin(rnd);
 vec4 basis = vec4(cosa, -sina, sina, cosa);

#if !defined(BLUR_NEARFIELD) && !defined(BLUR_COC)
 offset *= abs(decodeFloat(texture2D(coc, v_Texcoord)) * 2.0 - 1.0);
#endif

#ifdef BLUR_COC
 float cocSum = 0.0;
#else
 vec4 color = vec4(0.0);
#endif


 float weightSum = 0.0;

 for (int i = 0; i < POISSON_KERNEL_SIZE; i++) {
 vec2 ofs = poissonKernel[i];

 ofs = vec2(dot(ofs, basis.xy), dot(ofs, basis.zw));

 vec2 uv = v_Texcoord + ofs * offset;
 vec4 texel = texture2D(texture, uv);

 float w = 1.0;
#ifdef BLUR_COC
 float fCoc = decodeFloat(texel) * 2.0 - 1.0;
 cocSum += clamp(fCoc, -1.0, 0.0) * w;
#else
 texel = texel;
 #if !defined(BLUR_NEARFIELD)
 float fCoc = decodeFloat(texture2D(coc, uv)) * 2.0 - 1.0;
 w *= abs(fCoc);
 #endif
 texel.rgb *= texel.a;
 color += texel * w;
#endif

 weightSum += w;
 }

#ifdef BLUR_COC
 gl_FragColor = encodeFloat(clamp(cocSum / weightSum, -1.0, 0.0) * 0.5 + 0.5);
#else
 color /= weightSum;
 color.rgb /= (color.a + 0.0001);
 gl_FragColor = color;
#endif
}

@end`,iu=`@export ecgl.edge

uniform sampler2D texture;

uniform sampler2D normalTexture;
uniform sampler2D depthTexture;

uniform mat4 projectionInv;

uniform vec2 textureSize;

uniform vec4 edgeColor: [0,0,0,0.8];

varying vec2 v_Texcoord;

vec3 packColor(vec2 coord) {
 float z = texture2D(depthTexture, coord).r * 2.0 - 1.0;
 vec4 p = vec4(v_Texcoord * 2.0 - 1.0, z, 1.0);
 vec4 p4 = projectionInv * p;

 return vec3(
 texture2D(normalTexture, coord).rg,
 -p4.z / p4.w / 5.0
 );
}

void main() {
 vec2 cc = v_Texcoord;
 vec3 center = packColor(cc);

 float size = clamp(1.0 - (center.z - 10.0) / 100.0, 0.0, 1.0) * 0.5;
 float dx = size / textureSize.x;
 float dy = size / textureSize.y;

 vec2 coord;
 vec3 topLeft = packColor(cc+vec2(-dx, -dy));
 vec3 top = packColor(cc+vec2(0.0, -dy));
 vec3 topRight = packColor(cc+vec2(dx, -dy));
 vec3 left = packColor(cc+vec2(-dx, 0.0));
 vec3 right = packColor(cc+vec2(dx, 0.0));
 vec3 bottomLeft = packColor(cc+vec2(-dx, dy));
 vec3 bottom = packColor(cc+vec2(0.0, dy));
 vec3 bottomRight = packColor(cc+vec2(dx, dy));

 vec3 v = -topLeft-2.0*top-topRight+bottomLeft+2.0*bottom+bottomRight;
 vec3 h = -bottomLeft-2.0*left-topLeft+bottomRight+2.0*right+topRight;

 float edge = sqrt(dot(h, h) + dot(v, v));

 edge = smoothstep(0.8, 1.0, edge);

 gl_FragColor = mix(texture2D(texture, v_Texcoord), vec4(edgeColor.rgb, 1.0), edgeColor.a * edge);
}
@end`;I.import(Zi);I.import(Ki);I.import(Qi);I.import(Ji);I.import($i);I.import(ea);I.import(ta);I.import(ra);I.import(na);I.import(nu);I.import(iu);function oa(e,t){return{color:{parameters:{width:e,height:t}}}}s(oa,"makeCommonOutputs");var yn=["composite","FXAA"];function q(){this._width,this._height,this._dpr,this._sourceTexture=new K({type:R.HALF_FLOAT}),this._depthTexture=new K({format:R.DEPTH_COMPONENT,type:R.UNSIGNED_INT}),this._framebuffer=new pe,this._framebuffer.attach(this._sourceTexture),this._framebuffer.attach(this._depthTexture,pe.DEPTH_ATTACHMENT),this._normalPass=new Nt,this._compositor=Wf(ru);var e=this._compositor.getNodeByName("source");e.texture=this._sourceTexture;var t=this._compositor.getNodeByName("coc");this._sourceNode=e,this._cocNode=t,this._compositeNode=this._compositor.getNodeByName("composite"),this._fxaaNode=this._compositor.getNodeByName("FXAA"),this._dofBlurNodes=["dof_far_blur","dof_near_blur","dof_coc_blur"].map(function(n){return this._compositor.getNodeByName(n)},this),this._dofBlurKernel=0,this._dofBlurKernelSize=new Float32Array(0),this._finalNodesChain=yn.map(function(n){return this._compositor.getNodeByName(n)},this);var r={normalTexture:this._normalPass.getNormalTexture(),depthTexture:this._normalPass.getDepthTexture()};this._ssaoPass=new Je(r),this._ssrPass=new $e(r),this._edgePass=new $t(r)}s(q,"EffectCompositor");q.prototype.resize=function(n,i,r){r=r||1;var n=n*r,i=i*r,a=this._sourceTexture,o=this._depthTexture;a.width=n,a.height=i,o.width=n,o.height=i;var f={getWidth:s(function(){return n},"getWidth"),getHeight:s(function(){return i},"getHeight"),getDevicePixelRatio:s(function(){return r},"getDevicePixelRatio")};function u(l,c){if(typeof l[c]=="function"){var h=l[c].__original||l[c];l[c]=function(v){return h.call(this,f)},l[c].__original=h}}s(u,"wrapCallback"),this._compositor.nodes.forEach(function(l){for(var c in l.outputs){var h=l.outputs[c].parameters;h&&(u(h,"width"),u(h,"height"))}for(var v in l.parameters)u(l.parameters,v)}),this._width=n,this._height=i,this._dpr=r};q.prototype.getWidth=function(){return this._width};q.prototype.getHeight=function(){return this._height};q.prototype._ifRenderNormalPass=function(){return this._enableSSAO||this._enableEdge||this._enableSSR};q.prototype._getPrevNode=function(e){for(var t=yn.indexOf(e.name)-1,r=this._finalNodesChain[t];r&&!this._compositor.getNodeByName(r.name);)t-=1,r=this._finalNodesChain[t];return r};q.prototype._getNextNode=function(e){for(var t=yn.indexOf(e.name)+1,r=this._finalNodesChain[t];r&&!this._compositor.getNodeByName(r.name);)t+=1,r=this._finalNodesChain[t];return r};q.prototype._addChainNode=function(e){var t=this._getPrevNode(e),r=this._getNextNode(e);t&&(e.inputs.texture=t.name,r?(e.outputs=oa(this.getWidth.bind(this),this.getHeight.bind(this)),r.inputs.texture=e.name):e.outputs=null,this._compositor.addNode(e))};q.prototype._removeChainNode=function(e){var t=this._getPrevNode(e),r=this._getNextNode(e);t&&(r?(t.outputs=oa(this.getWidth.bind(this),this.getHeight.bind(this)),r.inputs.texture=t.name):t.outputs=null,this._compositor.removeNode(e))};q.prototype.updateNormal=function(e,t,r,n){this._ifRenderNormalPass()&&this._normalPass.update(e,t,r)};q.prototype.updateSSAO=function(e,t,r,n){this._ssaoPass.update(e,r,n)};q.prototype.enableSSAO=function(){this._enableSSAO=true};q.prototype.disableSSAO=function(){this._enableSSAO=false};q.prototype.enableSSR=function(){this._enableSSR=true};q.prototype.disableSSR=function(){this._enableSSR=false};q.prototype.getSSAOTexture=function(){return this._ssaoPass.getTargetTexture()};q.prototype.getSourceFrameBuffer=function(){return this._framebuffer};q.prototype.getSourceTexture=function(){return this._sourceTexture};q.prototype.disableFXAA=function(){this._removeChainNode(this._fxaaNode)};q.prototype.enableFXAA=function(){this._addChainNode(this._fxaaNode)};q.prototype.enableBloom=function(){this._compositeNode.inputs.bloom="bloom_composite",this._compositor.dirty()};q.prototype.disableBloom=function(){this._compositeNode.inputs.bloom=null,this._compositor.dirty()};q.prototype.enableDOF=function(){this._compositeNode.inputs.texture="dof_composite",this._compositor.dirty()};q.prototype.disableDOF=function(){this._compositeNode.inputs.texture="source",this._compositor.dirty()};q.prototype.enableColorCorrection=function(){this._compositeNode.define("COLOR_CORRECTION"),this._enableColorCorrection=true};q.prototype.disableColorCorrection=function(){this._compositeNode.undefine("COLOR_CORRECTION"),this._enableColorCorrection=false};q.prototype.enableEdge=function(){this._enableEdge=true};q.prototype.disableEdge=function(){this._enableEdge=false};q.prototype.setBloomIntensity=function(e){this._compositeNode.setParameter("bloomIntensity",e)};q.prototype.setSSAOParameter=function(e,t){switch(e){case"quality":var r={low:6,medium:12,high:32,ultra:62}[t]||12;this._ssaoPass.setParameter("kernelSize",r);break;case"radius":this._ssaoPass.setParameter(e,t),this._ssaoPass.setParameter("bias",t/200);break;case"intensity":this._ssaoPass.setParameter(e,t);break}};q.prototype.setDOFParameter=function(e,t){switch(e){case"focalDistance":case"focalRange":case"fstop":this._cocNode.setParameter(e,t);break;case"blurRadius":for(var r=0;r<this._dofBlurNodes.length;r++)this._dofBlurNodes[r].setParameter("blurRadius",t);break;case"quality":var n={low:4,medium:8,high:16,ultra:32}[t]||8;this._dofBlurKernelSize=n;for(var r=0;r<this._dofBlurNodes.length;r++)this._dofBlurNodes[r].pass.material.define("POISSON_KERNEL_SIZE",n);this._dofBlurKernel=new Float32Array(n*2);break}};q.prototype.setSSRParameter=function(e,t){if(t!=null)switch(e){case"quality":var r={low:10,medium:15,high:30,ultra:80}[t]||20,n={low:32,medium:16,high:8,ultra:4}[t]||16;this._ssrPass.setParameter("maxIteration",r),this._ssrPass.setParameter("pixelStride",n);break;case"maxRoughness":this._ssrPass.setParameter("minGlossiness",Math.max(Math.min(1-t,1),0));break;case"physical":this.setPhysicallyCorrectSSR(t);break;default:console.warn("Unkown SSR parameter "+e)}};q.prototype.setPhysicallyCorrectSSR=function(e){this._ssrPass.setPhysicallyCorrect(e)};q.prototype.setEdgeColor=function(e){var t=P.parseColor(e);this._edgePass.setParameter("edgeColor",t)};q.prototype.setExposure=function(e){this._compositeNode.setParameter("exposure",Math.pow(2,e))};q.prototype.setColorLookupTexture=function(e,t){this._compositeNode.pass.material.setTextureImage("lut",this._enableColorCorrection?e:"none",t,{minFilter:P.Texture.NEAREST,magFilter:P.Texture.NEAREST,flipY:false})};q.prototype.setColorCorrection=function(e,t){this._compositeNode.setParameter(e,t)};q.prototype.isSSREnabled=function(){return this._enableSSR};q.prototype.composite=function(e,t,r,n,i){var a=this._sourceTexture,o=a;this._enableEdge&&(this._edgePass.update(e,r,a,i),a=o=this._edgePass.getTargetTexture()),this._enableSSR&&(this._ssrPass.update(e,r,a,i),o=this._ssrPass.getTargetTexture(),this._ssrPass.setSSAOTexture(this._enableSSAO?this._ssaoPass.getTargetTexture():null)),this._sourceNode.texture=o,this._cocNode.setParameter("depth",this._depthTexture);for(var f=this._dofBlurKernel,u=this._dofBlurKernelSize,l=Math.floor(ci.length/2/u),c=i%l,h=0;h<u*2;h++)f[h]=ci[h+c*u*2];for(var h=0;h<this._dofBlurNodes.length;h++)this._dofBlurNodes[h].setParameter("percent",i/30),this._dofBlurNodes[h].setParameter("poissonKernel",f);this._cocNode.setParameter("zNear",r.near),this._cocNode.setParameter("zFar",r.far),this._compositor.render(e,n)};q.prototype.dispose=function(e){this._sourceTexture.dispose(e),this._depthTexture.dispose(e),this._framebuffer.dispose(e),this._compositor.dispose(e),this._normalPass.dispose(e),this._ssaoPass.dispose(e)};function on(e){for(var t=[],r=0;r<30;r++)t.push([Pt(r,2),Pt(r,3)]);this._haltonSequence=t,this._frame=0,this._sourceTex=new K,this._sourceFb=new pe,this._sourceFb.attach(this._sourceTex),this._prevFrameTex=new K,this._outputTex=new K;var n=this._blendPass=new Ce({fragment:I.source("clay.compositor.blend")});n.material.disableTexturesAll(),n.material.enableTexture(["texture1","texture2"]),this._blendFb=new pe({depthBuffer:false}),this._outputPass=new Ce({fragment:I.source("clay.compositor.output"),blendWithPrevious:true}),this._outputPass.material.define("fragment","OUTPUT_ALPHA"),this._outputPass.material.blend=function(i){i.blendEquationSeparate(i.FUNC_ADD,i.FUNC_ADD),i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA)}}s(on,"TemporalSuperSampling");on.prototype={constructor:on,jitterProjection:s(function(e,t){var r=e.viewport,n=r.devicePixelRatio||e.getDevicePixelRatio(),i=r.width*n,a=r.height*n,o=this._haltonSequence[this._frame%this._haltonSequence.length],f=new O;f.array[12]=(o[0]*2-1)/i,f.array[13]=(o[1]*2-1)/a,O.mul(t.projectionMatrix,f,t.projectionMatrix),O.invert(t.invProjectionMatrix,t.projectionMatrix)},"jitterProjection"),resetFrame:s(function(){this._frame=0},"resetFrame"),getFrame:s(function(){return this._frame},"getFrame"),getSourceFrameBuffer:s(function(){return this._sourceFb},"getSourceFrameBuffer"),getOutputTexture:s(function(){return this._outputTex},"getOutputTexture"),resize:s(function(e,t){this._prevFrameTex.width=e,this._prevFrameTex.height=t,this._outputTex.width=e,this._outputTex.height=t,this._sourceTex.width=e,this._sourceTex.height=t,this._prevFrameTex.dirty(),this._outputTex.dirty(),this._sourceTex.dirty()},"resize"),isFinished:s(function(){return this._frame>=this._haltonSequence.length},"isFinished"),render:s(function(e,t,r){var n=this._blendPass;this._frame===0?(n.setUniform("weight1",0),n.setUniform("weight2",1)):(n.setUniform("weight1",.9),n.setUniform("weight2",.1)),n.setUniform("texture1",this._prevFrameTex),n.setUniform("texture2",t||this._sourceTex),this._blendFb.attach(this._outputTex),this._blendFb.bind(e),n.render(e),this._blendFb.unbind(e),r||(this._outputPass.setUniform("texture",this._outputTex),this._outputPass.render(e));var i=this._prevFrameTex;this._prevFrameTex=this._outputTex,this._outputTex=i,this._frame++},"render"),dispose:s(function(e){this._sourceFb.dispose(e),this._blendFb.dispose(e),this._prevFrameTex.dispose(e),this._outputTex.dispose(e),this._sourceTex.dispose(e),this._outputPass.dispose(e),this._blendPass.dispose(e)},"dispose")};function fe(e){e=e||"perspective",this.layer=null,this.scene=new it,this.rootNode=this.scene,this.viewport={x:0,y:0,width:0,height:0},this.setProjection(e),this._compositor=new q,this._temporalSS=new on,this._shadowMapPass=new Xe;for(var t=[],r=0,n=0;n<30;n++){for(var i=[],a=0;a<6;a++)i.push(Pt(r,2)*4-2),i.push(Pt(r,3)*4-2),r++;t.push(i)}this._pcfKernels=t,this.scene.on("beforerender",function(o,f,u){this.needsTemporalSS()&&this._temporalSS.jitterProjection(o,u)},this)}s(fe,"ViewGL");fe.prototype.setProjection=function(e){var t=this.camera;t&&t.update(),e==="perspective"?this.camera instanceof _e||(this.camera=new _e,t&&this.camera.setLocalTransform(t.localTransform)):this.camera instanceof qt||(this.camera=new qt,t&&this.camera.setLocalTransform(t.localTransform)),this.camera.near=.1,this.camera.far=2e3};fe.prototype.setViewport=function(e,t,r,n,i){this.camera instanceof _e&&(this.camera.aspect=r/n),i=i||1,this.viewport.x=e,this.viewport.y=t,this.viewport.width=r,this.viewport.height=n,this.viewport.devicePixelRatio=i,this._compositor.resize(r*i,n*i),this._temporalSS.resize(r*i,n*i)};fe.prototype.containPoint=function(e,t){var r=this.viewport,n=this.layer.renderer.getHeight();return t=n-t,e>=r.x&&t>=r.y&&e<=r.x+r.width&&t<=r.y+r.height};var hi=new V;fe.prototype.castRay=function(e,t,r){var n=this.layer.renderer,i=n.viewport;return n.viewport=this.viewport,n.screenToNDC(e,t,hi),this.camera.castRay(hi,r),n.viewport=i,r};fe.prototype.prepareRender=function(){this.scene.update(),this.camera.update(),this.scene.updateLights();var e=this.scene.updateRenderList(this.camera);this._needsSortProgressively=false;for(var t=0;t<e.transparent.length;t++){var r=e.transparent[t],n=r.geometry;n.needsSortVerticesProgressively&&n.needsSortVerticesProgressively()&&(this._needsSortProgressively=true),n.needsSortTrianglesProgressively&&n.needsSortTrianglesProgressively()&&(this._needsSortProgressively=true)}this._frame=0,this._temporalSS.resetFrame()};fe.prototype.render=function(e,t){this._doRender(e,t,this._frame),this._frame++};fe.prototype.needsAccumulate=function(){return this.needsTemporalSS()||this._needsSortProgressively};fe.prototype.needsTemporalSS=function(){var e=this._enableTemporalSS;return e==="auto"&&(e=this._enablePostEffect),e};fe.prototype.hasDOF=function(){return this._enableDOF};fe.prototype.isAccumulateFinished=function(){return this.needsTemporalSS()?this._temporalSS.isFinished():this._frame>30};fe.prototype._doRender=function(e,t,r){var n=this.scene,i=this.camera;r=r||0,this._updateTransparent(e,n,i,r),t||(this._shadowMapPass.kernelPCF=this._pcfKernels[0],this._shadowMapPass.render(e,n,i,true)),this._updateShadowPCFKernel(r);var a=e.clearColor;if(e.gl.clearColor(a[0],a[1],a[2],a[3]),this._enablePostEffect&&(this.needsTemporalSS()&&this._temporalSS.jitterProjection(e,i),this._compositor.updateNormal(e,n,i,this._temporalSS.getFrame())),this._updateSSAO(e,n,i,this._temporalSS.getFrame()),this._enablePostEffect){var o=this._compositor.getSourceFrameBuffer();o.bind(e),e.gl.clear(e.gl.DEPTH_BUFFER_BIT|e.gl.COLOR_BUFFER_BIT),e.render(n,i,true,true),o.unbind(e),this.needsTemporalSS()&&t?(this._compositor.composite(e,n,i,this._temporalSS.getSourceFrameBuffer(),this._temporalSS.getFrame()),e.setViewport(this.viewport),this._temporalSS.render(e)):(e.setViewport(this.viewport),this._compositor.composite(e,n,i,null,0))}else if(this.needsTemporalSS()&&t){var o=this._temporalSS.getSourceFrameBuffer();o.bind(e),e.saveClear(),e.clearBit=e.gl.DEPTH_BUFFER_BIT|e.gl.COLOR_BUFFER_BIT,e.render(n,i,true,true),e.restoreClear(),o.unbind(e),e.setViewport(this.viewport),this._temporalSS.render(e)}else e.setViewport(this.viewport),e.render(n,i,true,true)};fe.prototype._updateTransparent=function(e,t,r,n){for(var i=new w,a=new O,o=r.getWorldPosition(),f=t.getRenderList(r).transparent,u=0;u<f.length;u++){var l=f[u],c=l.geometry;O.invert(a,l.worldTransform),w.transformMat4(i,o,a),c.needsSortTriangles&&c.needsSortTriangles()&&c.doSortTriangles(i,n),c.needsSortVertices&&c.needsSortVertices()&&c.doSortVertices(i,n)}};fe.prototype._updateSSAO=function(e,t,r){var n=this._enableSSAO&&this._enablePostEffect;n&&this._compositor.updateSSAO(e,t,r,this._temporalSS.getFrame());for(var i=t.getRenderList(r),a=0;a<i.opaque.length;a++){var o=i.opaque[a];o.renderNormal&&o.material[n?"enableTexture":"disableTexture"]("ssaoMap"),n&&o.material.set("ssaoMap",this._compositor.getSSAOTexture())}};fe.prototype._updateShadowPCFKernel=function(e){for(var t=this._pcfKernels[e%this._pcfKernels.length],r=this.scene.getRenderList(this.camera),n=r.opaque,i=0;i<n.length;i++)n[i].receiveShadow&&(n[i].material.set("pcfKernel",t),n[i].material.define("fragment","PCF_KERNEL_SIZE",t.length/2))};fe.prototype.dispose=function(e){this._compositor.dispose(e.gl),this._temporalSS.dispose(e.gl),this._shadowMapPass.dispose(e)};fe.prototype.setPostEffect=function(e,t){var r=this._compositor;this._enablePostEffect=e.get("enable");var n=e.getModel("bloom"),i=e.getModel("edge"),a=e.getModel("DOF",e.getModel("depthOfField")),o=e.getModel("SSAO",e.getModel("screenSpaceAmbientOcclusion")),f=e.getModel("SSR",e.getModel("screenSpaceReflection")),u=e.getModel("FXAA"),l=e.getModel("colorCorrection");n.get("enable")?r.enableBloom():r.disableBloom(),a.get("enable")?r.enableDOF():r.disableDOF(),f.get("enable")?r.enableSSR():r.disableSSR(),l.get("enable")?r.enableColorCorrection():r.disableColorCorrection(),i.get("enable")?r.enableEdge():r.disableEdge(),u.get("enable")?r.enableFXAA():r.disableFXAA(),this._enableDOF=a.get("enable"),this._enableSSAO=o.get("enable"),this._enableSSAO?r.enableSSAO():r.disableSSAO(),r.setBloomIntensity(n.get("intensity")),r.setEdgeColor(i.get("color")),r.setColorLookupTexture(l.get("lookupTexture"),t),r.setExposure(l.get("exposure")),["radius","quality","intensity"].forEach(function(c){r.setSSAOParameter(c,o.get(c))}),["quality","maxRoughness","physical"].forEach(function(c){r.setSSRParameter(c,f.get(c))}),["quality","focalDistance","focalRange","blurRadius","fstop"].forEach(function(c){r.setDOFParameter(c,a.get(c))}),["brightness","contrast","saturation"].forEach(function(c){r.setColorCorrection(c,l.get(c))})};fe.prototype.setDOFFocusOnPoint=function(e){if(this._enablePostEffect)return e>this.camera.far||e<this.camera.near?void 0:(this._compositor.setDOFParameter("focalDistance",e),true)};fe.prototype.setTemporalSuperSampling=function(e){this._enableTemporalSS=e.get("enable")};fe.prototype.isLinearSpace=function(){return this._enablePostEffect};fe.prototype.setRootNode=function(e){if(this.rootNode!==e){for(var t=this.rootNode.children(),r=0;r<t.length;r++)e.add(t[r]);e!==this.scene&&this.scene.add(e),this.rootNode=e}};fe.prototype.add=function(e){this.rootNode.add(e)};fe.prototype.remove=function(e){this.rootNode.remove(e)};fe.prototype.removeAll=function(e){this.rootNode.removeAll(e)};Object.assign(fe.prototype,hn);var zt=Fe.firstNotNull,di={left:0,middle:1,right:2};function vi(e){return e instanceof Array||(e=[e,e]),e}s(vi,"convertToArray");var sa=Ae.extend(function(){return{zr:null,viewGL:null,_center:new w,minDistance:.5,maxDistance:1.5,maxOrthographicSize:300,minOrthographicSize:30,minAlpha:-90,maxAlpha:90,minBeta:-1/0,maxBeta:1/0,autoRotateAfterStill:0,autoRotateDirection:"cw",autoRotateSpeed:60,damping:.8,rotateSensitivity:1,zoomSensitivity:1,panSensitivity:1,panMouseButton:"middle",rotateMouseButton:"left",_mode:"rotate",_camera:null,_needsUpdate:false,_rotating:false,_phi:0,_theta:0,_mouseX:0,_mouseY:0,_rotateVelocity:new V,_panVelocity:new V,_distance:500,_zoomSpeed:0,_stillTimeout:0,_animators:[]}},function(){["_mouseDownHandler","_mouseWheelHandler","_mouseMoveHandler","_mouseUpHandler","_pinchHandler","_contextMenuHandler","_update"].forEach(function(e){this[e]=this[e].bind(this)},this)},{init:s(function(){var e=this.zr;e&&(e.on("mousedown",this._mouseDownHandler),e.on("globalout",this._mouseUpHandler),e.on("mousewheel",this._mouseWheelHandler),e.on("pinch",this._pinchHandler),e.animation.on("frame",this._update),e.dom.addEventListener("contextmenu",this._contextMenuHandler))},"init"),dispose:s(function(){var e=this.zr;e&&(e.off("mousedown",this._mouseDownHandler),e.off("mousemove",this._mouseMoveHandler),e.off("mouseup",this._mouseUpHandler),e.off("mousewheel",this._mouseWheelHandler),e.off("pinch",this._pinchHandler),e.off("globalout",this._mouseUpHandler),e.dom.removeEventListener("contextmenu",this._contextMenuHandler),e.animation.off("frame",this._update)),this.stopAllAnimation()},"dispose"),getDistance:s(function(){return this._distance},"getDistance"),setDistance:s(function(e){this._distance=e,this._needsUpdate=true},"setDistance"),getOrthographicSize:s(function(){return this._orthoSize},"getOrthographicSize"),setOrthographicSize:s(function(e){this._orthoSize=e,this._needsUpdate=true},"setOrthographicSize"),getAlpha:s(function(){return this._theta/Math.PI*180},"getAlpha"),getBeta:s(function(){return-this._phi/Math.PI*180},"getBeta"),getCenter:s(function(){return this._center.toArray()},"getCenter"),setAlpha:s(function(e){e=Math.max(Math.min(this.maxAlpha,e),this.minAlpha),this._theta=e/180*Math.PI,this._needsUpdate=true},"setAlpha"),setBeta:s(function(e){e=Math.max(Math.min(this.maxBeta,e),this.minBeta),this._phi=-e/180*Math.PI,this._needsUpdate=true},"setBeta"),setCenter:s(function(e){this._center.setArray(e)},"setCenter"),setViewGL:s(function(e){this.viewGL=e},"setViewGL"),getCamera:s(function(){return this.viewGL.camera},"getCamera"),setFromViewControlModel:s(function(e,t){t=t||{};var r=t.baseDistance||0,n=t.baseOrthoSize||1,i=e.get("projection");i!=="perspective"&&i!=="orthographic"&&i!=="isometric"&&(i="perspective"),this._projection=i,this.viewGL.setProjection(i);var a=e.get("distance")+r,o=e.get("orthographicSize")+n;[["damping",.8],["autoRotate",false],["autoRotateAfterStill",3],["autoRotateDirection","cw"],["autoRotateSpeed",10],["minDistance",30],["maxDistance",400],["minOrthographicSize",30],["maxOrthographicSize",300],["minAlpha",-90],["maxAlpha",90],["minBeta",-1/0],["maxBeta",1/0],["rotateSensitivity",1],["zoomSensitivity",1],["panSensitivity",1],["panMouseButton","left"],["rotateMouseButton","middle"]].forEach(function(v){this[v[0]]=zt(e.get(v[0]),v[1])},this),this.minDistance+=r,this.maxDistance+=r,this.minOrthographicSize+=n,this.maxOrthographicSize+=n;var f=e.ecModel,u={};["animation","animationDurationUpdate","animationEasingUpdate"].forEach(function(v){u[v]=zt(e.get(v),f&&f.get(v))});var l=zt(t.alpha,e.get("alpha"))||0,c=zt(t.beta,e.get("beta"))||0,h=zt(t.center,e.get("center"))||[0,0,0];u.animation&&u.animationDurationUpdate>0&&this._notFirst?this.animateTo({alpha:l,beta:c,center:h,distance:a,orthographicSize:o,easing:u.animationEasingUpdate,duration:u.animationDurationUpdate}):(this.setDistance(a),this.setAlpha(l),this.setBeta(c),this.setCenter(h),this.setOrthographicSize(o)),this._notFirst=true,this._validateProperties()},"setFromViewControlModel"),_validateProperties:s(function(){},"_validateProperties"),animateTo:s(function(e){var t=this.zr,r=this,n={},i={};return e.distance!=null&&(n.distance=this.getDistance(),i.distance=e.distance),e.orthographicSize!=null&&(n.orthographicSize=this.getOrthographicSize(),i.orthographicSize=e.orthographicSize),e.alpha!=null&&(n.alpha=this.getAlpha(),i.alpha=e.alpha),e.beta!=null&&(n.beta=this.getBeta(),i.beta=e.beta),e.center!=null&&(n.center=this.getCenter(),i.center=e.center),this._addAnimator(t.animation.animate(n).when(e.duration||1e3,i).during(function(){n.alpha!=null&&r.setAlpha(n.alpha),n.beta!=null&&r.setBeta(n.beta),n.distance!=null&&r.setDistance(n.distance),n.center!=null&&r.setCenter(n.center),n.orthographicSize!=null&&r.setOrthographicSize(n.orthographicSize),r._needsUpdate=true})).start(e.easing||"linear")},"animateTo"),stopAllAnimation:s(function(){for(var e=0;e<this._animators.length;e++)this._animators[e].stop();this._animators.length=0},"stopAllAnimation"),update:s(function(){this._needsUpdate=true,this._update(20)},"update"),_isAnimating:s(function(){return this._animators.length>0},"_isAnimating"),_update:s(function(e){if(this._rotating){var t=(this.autoRotateDirection==="cw"?1:-1)*this.autoRotateSpeed/180*Math.PI;this._phi-=t*e/1e3,this._needsUpdate=true}else this._rotateVelocity.len()>0&&(this._needsUpdate=true);(Math.abs(this._zoomSpeed)>.1||this._panVelocity.len()>0)&&(this._needsUpdate=true),this._needsUpdate&&(e=Math.min(e,50),this._updateDistanceOrSize(e),this._updatePan(e),this._updateRotate(e),this._updateTransform(),this.getCamera().update(),this.zr&&this.zr.refresh(),this.trigger("update"),this._needsUpdate=false)},"_update"),_updateRotate:s(function(e){var t=this._rotateVelocity;this._phi=t.y*e/20+this._phi,this._theta=t.x*e/20+this._theta,this.setAlpha(this.getAlpha()),this.setBeta(this.getBeta()),this._vectorDamping(t,Math.pow(this.damping,e/16))},"_updateRotate"),_updateDistanceOrSize:s(function(e){this._projection==="perspective"?this._setDistance(this._distance+this._zoomSpeed*e/20):this._setOrthoSize(this._orthoSize+this._zoomSpeed*e/20),this._zoomSpeed*=Math.pow(this.damping,e/16)},"_updateDistanceOrSize"),_setDistance:s(function(e){this._distance=Math.max(Math.min(e,this.maxDistance),this.minDistance)},"_setDistance"),_setOrthoSize:s(function(e){this._orthoSize=Math.max(Math.min(e,this.maxOrthographicSize),this.minOrthographicSize);var t=this.getCamera(),r=this._orthoSize,n=r/this.viewGL.viewport.height*this.viewGL.viewport.width;t.left=-n/2,t.right=n/2,t.top=r/2,t.bottom=-r/2},"_setOrthoSize"),_updatePan:s(function(e){var t=this._panVelocity,r=this._distance,n=this.getCamera(),i=n.worldTransform.y,a=n.worldTransform.x;this._center.scaleAndAdd(a,-t.x*r/200).scaleAndAdd(i,-t.y*r/200),this._vectorDamping(t,0)},"_updatePan"),_updateTransform:s(function(){var e=this.getCamera(),t=new w,r=this._theta+Math.PI/2,n=this._phi+Math.PI/2,i=Math.sin(r);t.x=i*Math.cos(n),t.y=-Math.cos(r),t.z=i*Math.sin(n),e.position.copy(this._center).scaleAndAdd(t,this._distance),e.rotation.identity().rotateY(-this._phi).rotateX(-this._theta)},"_updateTransform"),_startCountingStill:s(function(){clearTimeout(this._stillTimeout);var e=this.autoRotateAfterStill,t=this;!isNaN(e)&&e>0&&(this._stillTimeout=setTimeout(function(){t._rotating=true},e*1e3))},"_startCountingStill"),_vectorDamping:s(function(e,t){var r=e.len();r=r*t,r<1e-4&&(r=0),e.normalize().scale(r)},"_vectorDamping"),_decomposeTransform:s(function(){if(this.getCamera()){this.getCamera().updateWorldTransform();var e=this.getCamera().worldTransform.z,t=Math.asin(e.y),r=Math.atan2(e.x,e.z);this._theta=t,this._phi=-r,this.setBeta(this.getBeta()),this.setAlpha(this.getAlpha()),this.getCamera().aspect?this._setDistance(this.getCamera().position.dist(this._center)):this._setOrthoSize(this.getCamera().top-this.getCamera().bottom)}},"_decomposeTransform"),_mouseDownHandler:s(function(e){if(!e.target&&!this._isAnimating()){var t=e.offsetX,r=e.offsetY;this.viewGL&&!this.viewGL.containPoint(t,r)||(this.zr.on("mousemove",this._mouseMoveHandler),this.zr.on("mouseup",this._mouseUpHandler),e.event.targetTouches?e.event.targetTouches.length===1&&(this._mode="rotate"):e.event.button===di[this.rotateMouseButton]?this._mode="rotate":e.event.button===di[this.panMouseButton]?this._mode="pan":this._mode="",this._rotateVelocity.set(0,0),this._rotating=false,this.autoRotate&&this._startCountingStill(),this._mouseX=e.offsetX,this._mouseY=e.offsetY)}},"_mouseDownHandler"),_mouseMoveHandler:s(function(e){if(!(e.target&&e.target.__isGLToZRProxy)&&!this._isAnimating()){var t=vi(this.panSensitivity),r=vi(this.rotateSensitivity);this._mode==="rotate"?(this._rotateVelocity.y=(e.offsetX-this._mouseX)/this.zr.getHeight()*2*r[0],this._rotateVelocity.x=(e.offsetY-this._mouseY)/this.zr.getWidth()*2*r[1]):this._mode==="pan"&&(this._panVelocity.x=(e.offsetX-this._mouseX)/this.zr.getWidth()*t[0]*400,this._panVelocity.y=(-e.offsetY+this._mouseY)/this.zr.getHeight()*t[1]*400),this._mouseX=e.offsetX,this._mouseY=e.offsetY,e.event.preventDefault()}},"_mouseMoveHandler"),_mouseWheelHandler:s(function(e){if(!this._isAnimating()){var t=e.event.wheelDelta||-e.event.detail;this._zoomHandler(e,t)}},"_mouseWheelHandler"),_pinchHandler:s(function(e){this._isAnimating()||(this._zoomHandler(e,e.pinchScale>1?1:-1),this._mode="")},"_pinchHandler"),_zoomHandler:s(function(e,t){if(t!==0){var r=e.offsetX,n=e.offsetY;if(!(this.viewGL&&!this.viewGL.containPoint(r,n))){var i;this._projection==="perspective"?i=Math.max(Math.max(Math.min(this._distance-this.minDistance,this.maxDistance-this._distance))/20,.5):i=Math.max(Math.max(Math.min(this._orthoSize-this.minOrthographicSize,this.maxOrthographicSize-this._orthoSize))/20,.5),this._zoomSpeed=(t>0?-1:1)*i*this.zoomSensitivity,this._rotating=false,this.autoRotate&&this._mode==="rotate"&&this._startCountingStill(),e.event.preventDefault()}}},"_zoomHandler"),_mouseUpHandler:s(function(){this.zr.off("mousemove",this._mouseMoveHandler),this.zr.off("mouseup",this._mouseUpHandler)},"_mouseUpHandler"),_isRightMouseButtonUsed:s(function(){return this.rotateMouseButton==="right"||this.panMouseButton==="right"},"_isRightMouseButtonUsed"),_contextMenuHandler:s(function(e){this._isRightMouseButtonUsed()&&e.preventDefault()},"_contextMenuHandler"),_addAnimator:s(function(e){var t=this._animators;return t.push(e),e.done(function(){var r=t.indexOf(e);r>=0&&t.splice(r,1)}),e},"_addAnimator")});Object.defineProperty(sa.prototype,"autoRotate",{get:s(function(e){return this._autoRotate},"get"),set:s(function(e){this._autoRotate=e,this._rotating=e},"set")});function sn(){}s(sn,"SceneHelper");sn.prototype={constructor:sn,setScene:s(function(e){this._scene=e,this._skybox&&this._skybox.attachScene(this._scene)},"setScene"),initLight:s(function(e){this._lightRoot=e,this.mainLight=new P.DirectionalLight({shadowBias:.005}),this.ambientLight=new P.AmbientLight,e.add(this.mainLight),e.add(this.ambientLight)},"initLight"),dispose:s(function(){this._lightRoot&&(this._lightRoot.remove(this.mainLight),this._lightRoot.remove(this.ambientLight))},"dispose"),updateLight:s(function(e){var t=this.mainLight,r=this.ambientLight,n=e.getModel("light"),i=n.getModel("main"),a=n.getModel("ambient");t.intensity=i.get("intensity"),r.intensity=a.get("intensity"),t.color=P.parseColor(i.get("color")).slice(0,3),r.color=P.parseColor(a.get("color")).slice(0,3);var o=i.get("alpha")||0,f=i.get("beta")||0;t.position.setArray(P.directionFromAlphaBeta(o,f)),t.lookAt(P.Vector3.ZERO),t.castShadow=i.get("shadow"),t.shadowResolution=P.getShadowResolution(i.get("shadowQuality"))},"updateLight"),updateAmbientCubemap:s(function(e,t,r){var n=t.getModel("light.ambientCubemap"),i=n.get("texture");if(i){this._cubemapLightsCache=this._cubemapLightsCache||{};var a=this._cubemapLightsCache[i];if(!a){var o=this;a=this._cubemapLightsCache[i]=P.createAmbientCubemap(n.option,e,r,function(){o._isSkyboxFromAmbientCubemap&&o._skybox.setEnvironmentMap(a.specular.cubemap),r.getZr().refresh()})}this._lightRoot.add(a.diffuse),this._lightRoot.add(a.specular),this._currentCubemapLights=a}else this._currentCubemapLights&&(this._lightRoot.remove(this._currentCubemapLights.diffuse),this._lightRoot.remove(this._currentCubemapLights.specular),this._currentCubemapLights=null)},"updateAmbientCubemap"),updateSkybox:s(function(e,t,r){var n=t.get("environment"),i=this;function a(){return i._skybox=i._skybox||new jt,i._skybox}s(a,"getSkybox");var o=a();if(n&&n!=="none")if(n==="auto")if(this._isSkyboxFromAmbientCubemap=true,this._currentCubemapLights){var f=this._currentCubemapLights.specular.cubemap;o.setEnvironmentMap(f),this._scene&&o.attachScene(this._scene),o.material.set("lod",3)}else this._skybox&&this._skybox.detachScene();else if(typeof n=="object"&&n.colorStops||typeof n=="string"&&Ti(n)){this._isSkyboxFromAmbientCubemap=false;var u=new P.Texture2D({anisotropic:8,flipY:false});o.setEnvironmentMap(u);var l=u.image=document.createElement("canvas");l.width=l.height=16;var c=l.getContext("2d"),h=new Ei({shape:{x:0,y:0,width:16,height:16},style:{fill:n}});xi(c,h),o.attachScene(this._scene)}else{this._isSkyboxFromAmbientCubemap=false;var u=P.loadTexture(n,r,{anisotropic:8,flipY:false});o.setEnvironmentMap(u),o.attachScene(this._scene)}else this._skybox&&this._skybox.detachScene(this._scene),this._skybox=null;var v=t.coordinateSystem;if(this._skybox)if(v&&v.viewGL&&n!=="auto"&&!(n.match&&n.match(/.hdr$/))){var d=v.viewGL.isLinearSpace()?"define":"undefine";this._skybox.material[d]("fragment","SRGB_DECODE")}else this._skybox.material.undefine("fragment","SRGB_DECODE")},"updateSkybox")};var Ar=xr.extend({type:"grid3D",dependencies:["xAxis3D","yAxis3D","zAxis3D"],defaultOption:{show:true,zlevel:-10,left:0,top:0,width:"100%",height:"100%",environment:"auto",boxWidth:100,boxHeight:100,boxDepth:100,axisPointer:{show:true,lineStyle:{color:"rgba(0, 0, 0, 0.8)",width:1},label:{show:true,formatter:null,margin:8,textStyle:{fontSize:14,color:"#fff",backgroundColor:"rgba(0,0,0,0.5)",padding:3,borderRadius:3}}},axisLine:{show:true,lineStyle:{color:"#333",width:2,type:"solid"}},axisTick:{show:true,inside:false,length:3,lineStyle:{width:1}},axisLabel:{show:true,inside:false,rotate:0,margin:8,textStyle:{fontSize:12}},splitLine:{show:true,lineStyle:{color:["#ccc"],width:1,type:"solid"}},splitArea:{show:false,areaStyle:{color:["rgba(250,250,250,0.3)","rgba(200,200,200,0.3)"]}},light:{main:{alpha:30,beta:40},ambient:{intensity:.4}},viewControl:{alpha:20,beta:40,autoRotate:false,distance:200,minDistance:40,maxDistance:400}}});nt(Ar.prototype,Mf);nt(Ar.prototype,Lf);nt(Ar.prototype,Pf);var st=ki.vec3,fa=ne.extend(function(){return{segmentScale:1,useNativeLine:true,attributes:{position:new ne.Attribute("position","float",3,"POSITION"),normal:new ne.Attribute("normal","float",3,"NORMAL"),color:new ne.Attribute("color","float",4,"COLOR")}}},{resetOffset:s(function(){this._vertexOffset=0,this._faceOffset=0},"resetOffset"),setQuadCount:s(function(e){var t=this.attributes,r=this.getQuadVertexCount()*e,n=this.getQuadTriangleCount()*e;this.vertexCount!==r&&(t.position.init(r),t.normal.init(r),t.color.init(r)),this.triangleCount!==n&&(this.indices=r>65535?new Uint32Array(n*3):new Uint16Array(n*3))},"setQuadCount"),getQuadVertexCount:s(function(){return 4},"getQuadVertexCount"),getQuadTriangleCount:s(function(){return 2},"getQuadTriangleCount"),addQuad:function(){var e=st.create(),t=st.create(),r=st.create(),n=[0,3,1,3,2,1];return function(i,a){var o=this.attributes.position,f=this.attributes.normal,u=this.attributes.color;st.sub(e,i[1],i[0]),st.sub(t,i[2],i[1]),st.cross(r,e,t),st.normalize(r,r);for(var l=0;l<4;l++)o.set(this._vertexOffset+l,i[l]),u.set(this._vertexOffset+l,a),f.set(this._vertexOffset+l,r);for(var c=this._faceOffset*3,l=0;l<6;l++)this.indices[c+l]=n[l]+this._vertexOffset;this._vertexOffset+=4,this._faceOffset+=2}}()});Kt(fa.prototype,_n);var fn=Fe.firstNotNull,au={x:0,y:2,z:1};function ou(e,t,r,n){var i=[0,0,0],a=n<0?r.getExtentMin():r.getExtentMax();i[au[r.dim]]=a,e.position.setArray(i),e.rotation.identity(),t.distance=-Math.abs(a),t.normal.set(0,0,0),r.dim==="x"?(e.rotation.rotateY(n*Math.PI/2),t.normal.x=-n):r.dim==="z"?(e.rotation.rotateX(-n*Math.PI/2),t.normal.y=-n):(n>0&&e.rotation.rotateY(Math.PI),t.normal.z=-n)}s(ou,"updateFacePlane");function Sr(e,t,r){this.rootNode=new P.Node;var n=new P.Mesh({geometry:new wr({useNativeLine:false}),material:t,castShadow:false,ignorePicking:true,$ignorePicking:true,renderOrder:1}),i=new P.Mesh({geometry:new fa,material:r,castShadow:false,culling:false,ignorePicking:true,$ignorePicking:true,renderOrder:0});this.rootNode.add(i),this.rootNode.add(n),this.faceInfo=e,this.plane=new P.Plane,this.linesMesh=n,this.quadsMesh=i}s(Sr,"Grid3DFace");Sr.prototype.update=function(e,t,r){var n=e.coordinateSystem,i=[n.getAxis(this.faceInfo[0]),n.getAxis(this.faceInfo[1])],a=this.linesMesh.geometry,o=this.quadsMesh.geometry;a.convertToDynamicArray(true),o.convertToDynamicArray(true),this._updateSplitLines(a,i,e,r),this._udpateSplitAreas(o,i,e,r),a.convertToTypedArray(),o.convertToTypedArray();var f=n.getAxis(this.faceInfo[2]);ou(this.rootNode,this.plane,f,this.faceInfo[3])};Sr.prototype._updateSplitLines=function(e,t,r,n){var i=n.getDevicePixelRatio();t.forEach(function(a,o){var f=a.model,u=t[1-o].getExtent();if(!a.scale.isBlank()){var l=f.getModel("splitLine",r.getModel("splitLine"));if(l.get("show")){var c=l.getModel("lineStyle"),h=c.get("color"),v=fn(c.get("opacity"),1),d=fn(c.get("width"),1);h=kt(h)?h:[h];for(var p=a.getTicksCoords({tickModel:l}),m=0,_=0;_<p.length;_++){var y=p[_].coord,E=P.parseColor(h[m%h.length]);E[3]*=v;var T=[0,0,0],x=[0,0,0];T[o]=x[o]=y,T[1-o]=u[0],x[1-o]=u[1],e.addLine(T,x,E,d*i),m++}}}})};Sr.prototype._udpateSplitAreas=function(e,t,r,n){t.forEach(function(i,a){var o=i.model,f=t[1-a].getExtent();if(!i.scale.isBlank()){var u=o.getModel("splitArea",r.getModel("splitArea"));if(u.get("show")){var l=u.getModel("areaStyle"),c=l.get("color"),h=fn(l.get("opacity"),1);c=kt(c)?c:[c];for(var v=i.getTicksCoords({tickModel:u,clamp:true}),d=0,p=[0,0,0],m=[0,0,0],_=0;_<v.length;_++){var y=v[_].coord,E=[0,0,0],T=[0,0,0];if(E[a]=T[a]=y,E[1-a]=f[0],T[1-a]=f[1],_===0){p=E,m=T;continue}var x=P.parseColor(c[d%c.length]);x[3]*=h,e.addQuad([p,E,T,m],x),p=E,m=T,d++}}}})};var ft=Fe.firstNotNull,ut={x:0,y:2,z:1};function xn(e,t){var r=new P.Mesh({geometry:new wr({useNativeLine:false}),material:t,castShadow:false,ignorePicking:true,renderOrder:2}),n=new qi;n.material.depthMask=false;var i=new P.Node;i.add(r),i.add(n),this.rootNode=i,this.dim=e,this.linesMesh=r,this.labelsMesh=n,this.axisLineCoords=null,this.labelElements=[]}s(xn,"Grid3DAxis");var Zr={x:"y",y:"x",z:"y"};xn.prototype.update=function(e,t,r){var n=e.coordinateSystem,i=n.getAxis(this.dim),a=this.linesMesh.geometry,o=this.labelsMesh.geometry;a.convertToDynamicArray(true),o.convertToDynamicArray(true);var f=i.model,u=i.getExtent(),B=r.getDevicePixelRatio(),l=f.getModel("axisLine",e.getModel("axisLine")),c=f.getModel("axisTick",e.getModel("axisTick")),h=f.getModel("axisLabel",e.getModel("axisLabel")),v=l.get("lineStyle.color");if(l.get("show")){var d=l.getModel("lineStyle"),p=[0,0,0],m=[0,0,0],_=ut[i.dim];p[_]=u[0],m[_]=u[1],this.axisLineCoords=[p,m];var y=P.parseColor(v),E=ft(d.get("width"),1),T=ft(d.get("opacity"),1);y[3]*=T,a.addLine(p,m,y,E*B)}if(c.get("show")){var x=c.getModel("lineStyle"),S=P.parseColor(ft(x.get("color"),v)),E=ft(x.get("width"),1);S[3]*=ft(x.get("opacity"),1);for(var M=i.getTicksCoords(),F=c.get("length"),N=0;N<M.length;N++){var U=M[N].coord,p=[0,0,0],m=[0,0,0],_=ut[i.dim],G=ut[Zr[i.dim]];p[_]=m[_]=U,m[G]=F,a.addLine(p,m,S,E*B)}}this.labelElements=[];var B=r.getDevicePixelRatio();if(h.get("show"))for(var M=i.getTicksCoords(),k=f.get("data"),W=h.get("margin"),z=i.getViewLabels(),N=0;N<z.length;N++){var X=wi(z[N].tick)?z[N].tick.value:z[N].tickValue,j=z[N].formattedLabel,Q=z[N].rawLabel,U=i.dataToCoord(X),ie=[0,0,0],_=ut[i.dim],G=ut[Zr[i.dim]];ie[_]=ie[_]=U,ie[G]=W;var me=h;k&&k[X]&&k[X].textStyle&&(me=new gi(k[X].textStyle,h,f.ecModel));var we=ft(me.get("color"),v),he=new Kr({style:Qr(me,{text:j,fill:typeof we=="function"?we(i.type==="category"?Q:i.type==="value"?X+"":X,N):we,verticalAlign:"top",align:"left"})}),ye=t.add(he),de=he.getBoundingRect();o.addSprite(ie,[de.width*B,de.height*B],ye),this.labelElements.push(he)}if(f.get("name")){var Se=f.getModel("nameTextStyle"),ie=[0,0,0],_=ut[i.dim],G=ut[Zr[i.dim]],Oe=ft(Se.get("color"),v),Re=Se.get("borderColor"),E=Se.get("borderWidth");ie[_]=ie[_]=(u[0]+u[1])/2,ie[G]=f.get("nameGap");var he=new Kr({style:Qr(Se,{text:f.get("name"),fill:Oe,stroke:Re,lineWidth:E})}),ye=t.add(he),de=he.getBoundingRect();o.addSprite(ie,[de.width*B,de.height*B],ye),he.__idx=this.labelElements.length,this.nameLabelElement=he}this.labelsMesh.material.set("textureAtlas",t.getTexture()),this.labelsMesh.material.set("uvScale",t.getCoordsScale()),a.convertToTypedArray(),o.convertToTypedArray()};xn.prototype.setSpriteAlign=function(e,t,r){for(var n=r.getDevicePixelRatio(),i=this.labelsMesh.geometry,a=0;a<this.labelElements.length;a++){var o=this.labelElements[a],f=o.getBoundingRect();i.setSpriteAlign(a,[f.width*n,f.height*n],e,t)}var u=this.nameLabelElement;if(u){var f=u.getBoundingRect();i.setSpriteAlign(u.__idx,[f.width*n,f.height*n],e,t),i.dirty()}this.textAlign=e,this.textVerticalAlign=t};var pi=Fe.firstNotNull;P.Shader.import(Cf);var lt={x:0,y:2,z:1};const su=un.extend({type:"grid3D",__ecgl__:true,init:s(function(e,t){var r=[["y","z","x",-1,"left"],["y","z","x",1,"right"],["x","y","z",-1,"bottom"],["x","y","z",1,"top"],["x","z","y",-1,"far"],["x","z","y",1,"near"]],n=["x","y","z"],i=new P.Material({shader:P.createShader("ecgl.color"),depthMask:false,transparent:true}),a=new P.Material({shader:P.createShader("ecgl.meshLines3D"),depthMask:false,transparent:true});i.define("fragment","DOUBLE_SIDED"),i.define("both","VERTEX_COLOR"),this.groupGL=new P.Node,this._control=new sa({zr:t.getZr()}),this._control.init(),this._faces=r.map(function(f){var u=new Sr(f,a,i);return this.groupGL.add(u.rootNode),u},this),this._axes=n.map(function(f){var u=new xn(f,a);return this.groupGL.add(u.rootNode),u},this);var o=t.getDevicePixelRatio();this._axisLabelSurface=new an({width:256,height:256,devicePixelRatio:o}),this._axisLabelSurface.onupdate=function(){t.getZr().refresh()},this._axisPointerLineMesh=new P.Mesh({geometry:new wr({useNativeLine:false}),material:a,castShadow:false,ignorePicking:true,renderOrder:3}),this.groupGL.add(this._axisPointerLineMesh),this._axisPointerLabelsSurface=new an({width:128,height:128,devicePixelRatio:o}),this._axisPointerLabelsMesh=new qi({ignorePicking:true,renderOrder:4,castShadow:false}),this._axisPointerLabelsMesh.material.set("textureAtlas",this._axisPointerLabelsSurface.getTexture()),this.groupGL.add(this._axisPointerLabelsMesh),this._lightRoot=new P.Node,this._sceneHelper=new sn,this._sceneHelper.initLight(this._lightRoot)},"init"),render:s(function(e,t,r){this._model=e,this._api=r;var n=e.coordinateSystem;n.viewGL.add(this._lightRoot),e.get("show")?n.viewGL.add(this.groupGL):n.viewGL.remove(this.groupGL);var i=this._control;i.setViewGL(n.viewGL);var a=e.getModel("viewControl");i.setFromViewControlModel(a,0),this._axisLabelSurface.clear(),i.off("update"),e.get("show")&&(this._faces.forEach(function(o){o.update(e,t,r)},this),this._axes.forEach(function(o){o.update(e,this._axisLabelSurface,r)},this)),i.on("update",this._onCameraChange.bind(this,e,r),this),this._sceneHelper.setScene(n.viewGL.scene),this._sceneHelper.updateLight(e),n.viewGL.setPostEffect(e.getModel("postEffect"),r),n.viewGL.setTemporalSuperSampling(e.getModel("temporalSuperSampling")),this._initMouseHandler(e)},"render"),afterRender:s(function(e,t,r,n){var i=n.renderer;this._sceneHelper.updateAmbientCubemap(i,e,r),this._sceneHelper.updateSkybox(i,e,r)},"afterRender"),showAxisPointer:s(function(e,t,r,n){this._doShowAxisPointer(),this._updateAxisPointer(n.value)},"showAxisPointer"),hideAxisPointer:s(function(e,t,r,n){this._doHideAxisPointer()},"hideAxisPointer"),_initMouseHandler:s(function(e){var t=e.coordinateSystem,r=t.viewGL;e.get("show")&&e.get("axisPointer.show")?r.on("mousemove",this._updateAxisPointerOnMousePosition,this):r.off("mousemove",this._updateAxisPointerOnMousePosition)},"_initMouseHandler"),_updateAxisPointerOnMousePosition:s(function(e){if(!e.target){for(var t=this._model,r=t.coordinateSystem,n=r.viewGL,i=n.castRay(e.offsetX,e.offsetY,new P.Ray),a,o=0;o<this._faces.length;o++){var f=this._faces[o];if(!f.rootNode.invisible){f.plane.normal.dot(n.camera.worldTransform.z)<0&&f.plane.normal.negate();var u=i.intersectPlane(f.plane);if(u){var l=r.getAxis(f.faceInfo[0]),c=r.getAxis(f.faceInfo[1]),h=lt[f.faceInfo[0]],v=lt[f.faceInfo[1]];l.contain(u.array[h])&&c.contain(u.array[v])&&(a=u)}}}if(a){var d=r.pointToData(a.array,[],true);this._updateAxisPointer(d),this._doShowAxisPointer()}else this._doHideAxisPointer()}},"_updateAxisPointerOnMousePosition"),_onCameraChange:s(function(e,t){e.get("show")&&(this._updateFaceVisibility(),this._updateAxisLinePosition());var r=this._control;t.dispatchAction({type:"grid3DChangeCamera",alpha:r.getAlpha(),beta:r.getBeta(),distance:r.getDistance(),center:r.getCenter(),from:this.uid,grid3DId:e.id})},"_onCameraChange"),_updateFaceVisibility:s(function(){var e=this._control.getCamera(),t=new P.Vector3;e.update();for(var r=0;r<this._faces.length/2;r++){for(var n=[],i=0;i<2;i++){var a=this._faces[r*2+i];a.rootNode.getWorldPosition(t),t.transformMat4(e.viewMatrix),n[i]=t.z}var o=n[0]>n[1]?0:1,f=this._faces[r*2+o],u=this._faces[r*2+1-o];f.rootNode.invisible=true,u.rootNode.invisible=false}},"_updateFaceVisibility"),_updateAxisLinePosition:s(function(){var e=this._model.coordinateSystem,t=e.getAxis("x"),r=e.getAxis("y"),n=e.getAxis("z"),i=n.getExtentMax(),a=n.getExtentMin(),o=t.getExtentMin(),f=t.getExtentMax(),u=r.getExtentMax(),l=r.getExtentMin(),c=this._axes[0].rootNode,h=this._axes[1].rootNode,v=this._axes[2].rootNode,d=this._faces,p=d[4].rootNode.invisible?l:u,m=d[2].rootNode.invisible?i:a,_=d[0].rootNode.invisible?o:f,y=d[2].rootNode.invisible?i:a,E=d[0].rootNode.invisible?f:o,T=d[4].rootNode.invisible?l:u;c.rotation.identity(),h.rotation.identity(),v.rotation.identity(),d[4].rootNode.invisible&&(this._axes[0].flipped=true,c.rotation.rotateX(Math.PI)),d[0].rootNode.invisible&&(this._axes[1].flipped=true,h.rotation.rotateZ(Math.PI)),d[4].rootNode.invisible&&(this._axes[2].flipped=true,v.rotation.rotateY(Math.PI)),c.position.set(0,m,p),h.position.set(_,y,0),v.position.set(E,0,T),c.update(),h.update(),v.update(),this._updateAxisLabelAlign()},"_updateAxisLinePosition"),_updateAxisLabelAlign:s(function(){var e=this._control.getCamera(),t=[new P.Vector4,new P.Vector4],r=new P.Vector4;this.groupGL.getWorldPosition(r),r.w=1,r.transformMat4(e.viewMatrix).transformMat4(e.projectionMatrix),r.x/=r.w,r.y/=r.w,this._axes.forEach(function(n){var i=n.axisLineCoords;n.labelsMesh.geometry;for(var a=0;a<t.length;a++)t[a].setArray(i[a]),t[a].w=1,t[a].transformMat4(n.rootNode.worldTransform).transformMat4(e.viewMatrix).transformMat4(e.projectionMatrix),t[a].x/=t[a].w,t[a].y/=t[a].w;var o=t[1].x-t[0].x,f=t[1].y-t[0].y,u=(t[1].x+t[0].x)/2,l=(t[1].y+t[0].y)/2,c,h;Math.abs(f/o)<.5?(c="center",h=l>r.y?"bottom":"top"):(h="middle",c=u>r.x?"left":"right"),n.setSpriteAlign(c,h,this._api)},this)},"_updateAxisLabelAlign"),_doShowAxisPointer:s(function(){this._axisPointerLineMesh.invisible&&(this._axisPointerLineMesh.invisible=false,this._axisPointerLabelsMesh.invisible=false,this._api.getZr().refresh())},"_doShowAxisPointer"),_doHideAxisPointer:s(function(){this._axisPointerLineMesh.invisible||(this._axisPointerLineMesh.invisible=true,this._axisPointerLabelsMesh.invisible=true,this._api.getZr().refresh())},"_doHideAxisPointer"),_updateAxisPointer:s(function(e){var t=this._model.coordinateSystem,r=t.dataToPoint(e),n=this._axisPointerLineMesh,i=n.geometry,a=this._model.getModel("axisPointer"),o=this._api.getDevicePixelRatio();i.convertToDynamicArray(true);function f(N){return Fe.firstNotNull(N.model.get("axisPointer.show"),a.get("show"))}s(f,"ifShowAxisPointer");function u(N){var U=N.model.getModel("axisPointer",a),G=U.getModel("lineStyle"),B=P.parseColor(G.get("color")),k=pi(G.get("width"),1),W=pi(G.get("opacity"),1);return B[3]*=W,{color:B,lineWidth:k}}s(u,"getAxisColorAndLineWidth");for(var l=0;l<this._faces.length;l++){var c=this._faces[l];if(!c.rootNode.invisible){for(var h=c.faceInfo,v=h[3]<0?t.getAxis(h[2]).getExtentMin():t.getAxis(h[2]).getExtentMax(),d=lt[h[2]],p=0;p<2;p++){var m=h[p],_=h[1-p],y=t.getAxis(m),E=t.getAxis(_);if(f(y)){var T=[0,0,0],x=[0,0,0],S=lt[m],M=lt[_];T[S]=x[S]=r[S],T[d]=x[d]=v,T[M]=E.getExtentMin(),x[M]=E.getExtentMax();var F=u(y);i.addLine(T,x,F.color,F.lineWidth*o)}}if(f(t.getAxis(h[2]))){var T=r.slice(),x=r.slice();x[d]=v;var F=u(t.getAxis(h[2]));i.addLine(T,x,F.color,F.lineWidth*o)}}}i.convertToTypedArray(),this._updateAxisPointerLabelsMesh(e),this._api.getZr().refresh()},"_updateAxisPointer"),_updateAxisPointerLabelsMesh:s(function(e){var t=this._model,r=this._axisPointerLabelsMesh,n=this._axisPointerLabelsSurface,i=t.coordinateSystem,a=t.getModel("axisPointer");r.geometry.convertToDynamicArray(true),n.clear();var o={x:"y",y:"x",z:"y"};this._axes.forEach(function(f,u){var l=i.getAxis(f.dim),c=l.model,h=c.getModel("axisPointer",a),v=h.getModel("label"),d=h.get("lineStyle.color");if(!(!v.get("show")||!h.get("show"))){var p=e[u],m=v.get("formatter"),_=l.scale.getLabel({value:p});if(m!=null)_=m(_,e);else if(l.scale.type==="interval"||l.scale.type==="log"){var y=oo(l.scale.getTicks()[0]);_=p.toFixed(y+2)}var E=v.get("color"),T=new Kr({style:Qr(v,{text:_,fill:E||d,align:"left",verticalAlign:"top"})}),x=n.add(T),S=T.getBoundingRect(),M=this._api.getDevicePixelRatio(),F=f.rootNode.position.toArray(),N=lt[o[f.dim]];F[N]+=(f.flipped?-1:1)*v.get("margin"),F[lt[f.dim]]=l.dataToCoord(e[u]),r.geometry.addSprite(F,[S.width*M,S.height*M],x,f.textAlign,f.textVerticalAlign)}},this),n.getZr().refreshImmediately(),r.material.set("uvScale",n.getCoordsScale()),r.geometry.convertToTypedArray()},"_updateAxisPointerLabelsMesh"),dispose:s(function(){this.groupGL.removeAll(),this._control.dispose(),this._axisLabelSurface.dispose(),this._axisPointerLabelsSurface.dispose()},"dispose")});function Zt(e){bi.call(this,e),this.type="cartesian3D",this.dimensions=["x","y","z"],this.size=[0,0,0]}s(Zt,"Cartesian3D");Zt.prototype={constructor:Zt,model:null,containPoint:s(function(e){return this.getAxis("x").contain(e[0])&&this.getAxis("y").contain(e[2])&&this.getAxis("z").contain(e[1])},"containPoint"),containData:s(function(e){return this.getAxis("x").containData(e[0])&&this.getAxis("y").containData(e[1])&&this.getAxis("z").containData(e[2])},"containData"),dataToPoint:s(function(e,t,r){return t=t||[],t[0]=this.getAxis("x").dataToCoord(e[0],r),t[2]=this.getAxis("y").dataToCoord(e[1],r),t[1]=this.getAxis("z").dataToCoord(e[2],r),t},"dataToPoint"),pointToData:s(function(e,t,r){return t=t||[],t[0]=this.getAxis("x").coordToData(e[0],r),t[1]=this.getAxis("y").coordToData(e[2],r),t[2]=this.getAxis("z").coordToData(e[1],r),t},"pointToData")};Ai(Zt,bi);function yr(e,t,r){cn.call(this,e,t,r)}s(yr,"Axis3D");yr.prototype={constructor:yr,getExtentMin:s(function(){var e=this._extent;return Math.min(e[0],e[1])},"getExtentMin"),getExtentMax:s(function(){var e=this._extent;return Math.max(e[0],e[1])},"getExtentMax"),calculateCategoryInterval:s(function(){return Math.floor(this.scale.count()/8)},"calculateCategoryInterval")};Ai(yr,cn);function fu(e,t){var r=e.getBoxLayoutParams(),n=so(r,{width:t.getWidth(),height:t.getHeight()});n.y=t.getHeight()-n.y-n.height,this.viewGL.setViewport(n.x,n.y,n.width,n.height,t.getDevicePixelRatio());var i=e.get("boxWidth"),a=e.get("boxHeight"),o=e.get("boxDepth");this.getAxis("x").setExtent(-i/2,i/2),this.getAxis("y").setExtent(o/2,-o/2),this.getAxis("z").setExtent(-a/2,a/2),this.size=[i,a,o]}s(fu,"resizeCartesian3D");function uu(e,t){var r={};function n(i,a){r[i]=r[i]||[1/0,-1/0],r[i][0]=Math.min(a[0],r[i][0]),r[i][1]=Math.max(a[1],r[i][1])}s(n,"unionDataExtents"),e.eachSeries(function(i){if(i.coordinateSystem===this){var a=i.getData();["x","y","z"].forEach(function(o){a.mapDimensionsAll(o,true).forEach(function(f){n(o,a.getDataExtent(f,true))})})}},this),["xAxis3D","yAxis3D","zAxis3D"].forEach(function(i){e.eachComponent(i,function(a){var o=i.charAt(0),f=a.getReferringComponents("grid3D").models[0],u=f.coordinateSystem;if(u===this){var l=u.getAxis(o);if(!l){var c=So(r[o]||[1/0,-1/0],a);l=new yr(o,c),l.type=a.get("type");var h=l.type==="category";l.onBand=h&&a.get("boundaryGap"),l.inverse=a.get("inverse"),a.axis=l,l.model=a,l.getLabelModel=function(){return a.getModel("axisLabel",f.getModel("axisLabel"))},l.getTickModel=function(){return a.getModel("axisTick",f.getModel("axisTick"))},u.addAxis(l)}}},this)},this),this.resize(this.model,t)}s(uu,"updateCartesian3D");var lu={dimensions:Zt.prototype.dimensions,create:s(function(e,t){var r=[];e.eachComponent("grid3D",function(a){a.__viewGL=a.__viewGL||new fe;var o=new Zt;o.model=a,o.viewGL=a.__viewGL,a.coordinateSystem=o,r.push(o),o.resize=fu,o.update=uu});var n=["xAxis3D","yAxis3D","zAxis3D"];function i(a,o){return n.map(function(f){var u=a.getReferringComponents(f).models[0];return u==null&&(u=o.getComponent(f)),u})}return s(i,"findAxesModels"),e.eachSeries(function(a){if(a.get("coordinateSystem")==="cartesian3D"){var o=a.getReferringComponents("grid3D").models[0];if(o==null){var f=i(a,e),o=f[0].getCoordSysModel();f.forEach(function(c){c.getCoordSysModel()})}var u=o.coordinateSystem;a.coordinateSystem=u}}),r},"create")},ua=xr.extend({type:"cartesian3DAxis",axis:null,getCoordSysModel:s(function(){return this.ecModel.queryComponents({mainType:"grid3D",index:this.option.gridIndex,id:this.option.gridId})[0]},"getCoordSysModel")});bo(ua);var la={show:true,grid3DIndex:0,inverse:false,name:"",nameLocation:"middle",nameTextStyle:{fontSize:16},nameGap:20,axisPointer:{},axisLine:{},axisTick:{},axisLabel:{},splitArea:{}},cu=nt({boundaryGap:true,axisTick:{alignWithLabel:false,interval:"auto"},axisLabel:{interval:"auto"},axisPointer:{label:{show:false}}},la),Tn=nt({boundaryGap:[0,0],splitNumber:5,axisPointer:{label:{}}},la),hu=Kt({scale:true,min:"dataMin",max:"dataMax"},Tn),ca=Kt({logBase:10},Tn);ca.scale=true;const du={categoryAxis3D:cu,valueAxis3D:Tn,timeAxis3D:hu,logAxis3D:ca};var vu=["value","category","time","log"];function pu(e,t,r,n,i){vu.forEach(function(a){var o=r.extend({type:t+"Axis3D."+a,__ordinalMeta:null,mergeDefaultAndTheme:s(function(f,u){var l=u.getTheme();nt(f,l.get(a+"Axis3D")),nt(f,this.getDefaultOption()),f.type=n(t,f)},"mergeDefaultAndTheme"),optionUpdated:s(function(){var f=this.option;f.type==="category"&&(this.__ordinalMeta=Co.createByAxisModel(this))},"optionUpdated"),getCategories:s(function(){if(this.option.type==="category")return this.__ordinalMeta.categories},"getCategories"),getOrdinalMeta:s(function(){return this.__ordinalMeta},"getOrdinalMeta"),defaultOption:nt(fo(du[a+"Axis3D"]),i||{},true)});e.registerComponentModel(o)}),e.registerSubTypeDefaulter(t+"Axis3D",uo(n,t))}s(pu,"createAxis3DModel");function mu(e,t){return t.type||(t.data?"category":"value")}s(mu,"getAxisType");function Mu(e){e.registerComponentModel(Ar),e.registerComponentView(su),e.registerCoordinateSystem("grid3D",lu),["x","y","z"].forEach(function(t){pu(e,t,ua,mu,{name:t.toUpperCase()});const r=e.ComponentView.extend({type:t+"Axis3D"});e.registerComponentView(r)}),e.registerAction({type:"grid3DChangeCamera",event:"grid3dcamerachanged",update:"series:updateCamera"},function(t,r){r.eachComponent({mainType:"grid3D",query:t},function(n){n.setView(t)})}),e.registerAction({type:"grid3DShowAxisPointer",event:"grid3dshowaxispointer",update:"grid3D:showAxisPointer"},function(t,r){}),e.registerAction({type:"grid3DHideAxisPointer",event:"grid3dhideaxispointer",update:"grid3D:hideAxisPointer"},function(t,r){})}s(Mu,"install");export{ne as G,qi as L,O as M,Xi as P,w as V,an as Z,Af as a,Su as b,Cu as c,_n as d,P as e,bu as f,ki as g,wu as h,Mu as i,Au as j,Fe as r};
//# sourceMappingURL=echarts-install-DkEJODJp.js.map
