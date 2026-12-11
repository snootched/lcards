import{_ as pi,gi as ca,gj as Tn,gk as ha,cx as yr,cB as fn,bz as un,fl as da,fd as mi,by as va,aT as _i,f1 as pa,bv as ma,f2 as _a,f3 as ga,f4 as ya,f5 as xa,f6 as Ta,f7 as Ea,f8 as wa,eg as Aa,f9 as gi,fa as Sa,fb as ba,fc as Ca,cM as yi,fe as Ma,ba as La,ff as Pa,fg as Na,fh as Ra,fi as Da,fj as Oa,fk as Ia,fm as Ba,fn as Fa,fo as Ua,fp as za,fq as Ha,fr as Ga,fs as Va,ft as ka,fu as Wa,fv as Xa,fw as ja,fx as qa,fy as Ya,fz as Za,g as Vt,m as En,gl as Ka,gm as Qa,T as xi,a3 as Ti,ay as Ja,eZ as $a,I as kt,ak as eo,dM as $t,cQ as wn,u as Ei,eH as to,eG as ro,gn as no,d as Zt,a$ as rt,ad as Zr,ae as Kr,bx as io,eK as wi,ci as ao,K as oo,a1 as so}from"./extension.66ST5KiX.js";import{S as Ai,c as fo}from"./createDimensions.ByK0usyb.js";import{i as uo,j as lo,e as co,a as ho,b as vo,c as po,f as mo,g as _o,h as go,n as yo,p as An,t as xo,u as To,d as Eo,C as Si,k as wo,m as Ao}from"./installCanvasRenderer.vJqSRGni.js";import{b as ln}from"./Axis.CeQPsuKF.js";import{O as So}from"./scaleRawExtentInfo.DTKpoIM2.js";var bo=function(e){pi(t,e);function t(){var r=e!==null&&e.apply(this,arguments)||this;return r.type="dataset",r}return t.prototype.init=function(r,n,i){e.prototype.init.call(this,r,n,i),this._sourceManager=new ca(this),Tn(this)},t.prototype.mergeOption=function(r,n){e.prototype.mergeOption.call(this,r,n),Tn(this)},t.prototype.optionUpdated=function(){this._sourceManager.dirty()},t.prototype.getSourceManager=function(){return this._sourceManager},t.type="dataset",t.defaultOption={seriesLayoutBy:ha},t}(yr),Co=function(e){pi(t,e);function t(){var r=e!==null&&e.apply(this,arguments)||this;return r.type="dataset",r}return t.type="dataset",t}(fn);function Mo(e){e.registerComponentModel(bo),e.registerComponentView(Co)}un([uo,Mo]);const Lo={init:function(){return mi.apply(null,arguments)}};un(lo);const Po=Object.freeze(Object.defineProperty({__proto__:null,Axis:ln,ChartView:va,ComponentModel:yr,ComponentView:fn,List:Ai,Model:_i,PRIORITY:pa,SeriesModel:ma,color:_a,connect:ga,dataTool:ya,default:Lo,dependencies:xa,disConnect:Ta,disconnect:Ea,dispose:wa,env:Aa,extendChartView:co,extendComponentModel:ho,extendComponentView:vo,extendSeriesModel:po,format:mo,getCoordinateSystemDimensions:gi,getInstanceByDom:Sa,getInstanceById:ba,getMap:Ca,graphic:_o,helper:go,init:mi,innerDrawElementOnCanvas:yi,matrix:Ma,number:yo,parseGeoJSON:An,parseGeoJson:An,registerAction:La,registerCoordinateSystem:Pa,registerCustomSeries:Na,registerLayout:Ra,registerLoading:Da,registerLocale:Oa,registerMap:Ia,registerPostInit:da,registerPostUpdate:Ba,registerPreprocessor:Fa,registerProcessor:Ua,registerTheme:za,registerTransform:Ha,registerUpdateLifecycle:Ga,registerVisual:Va,setCanvasCreator:ka,setPlatformAPI:Wa,throttle:Xa,time:xo,use:un,util:To,vector:ja,version:qa,zrUtil:Ya,zrender:Za},Symbol.toStringTag,{value:"Module"}));function Sn(e,t,r){typeof t=="object"&&(r=t,t=null);var n=this,i;if(!(e instanceof Function)){i=[];for(var a in e)e.hasOwnProperty(a)&&i.push(a)}var o=function(f){if(n.apply(this,arguments),e instanceof Function?bn(this,e.call(this,f)):No(this,e,i),this.constructor===o)for(var u=o.__initializers__,l=0;l<u.length;l++)u[l].apply(this,arguments)};o.__super__=n,n.__initializers__?o.__initializers__=n.__initializers__.slice():o.__initializers__=[],t&&o.__initializers__.push(t);var s=function(){};return s.prototype=n.prototype,o.prototype=new s,o.prototype.constructor=o,bn(o.prototype,r),o.extend=n.extend,o.derive=n.extend,o}function bn(e,t){if(t)for(var r in t)t.hasOwnProperty(r)&&(e[r]=t[r])}function No(e,t,r){for(var n=0;n<r.length;n++){var i=r[n];e[i]=t[i]}}const Ro={extend:Sn,derive:Sn};function Do(e,t){this.action=e,this.context=t}var cn={trigger:function(e){if(this.hasOwnProperty("__handlers__")&&this.__handlers__.hasOwnProperty(e)){var t=this.__handlers__[e],r=t.length,n=-1,i=arguments;switch(i.length){case 1:for(;++n<r;)t[n].action.call(t[n].context);return;case 2:for(;++n<r;)t[n].action.call(t[n].context,i[1]);return;case 3:for(;++n<r;)t[n].action.call(t[n].context,i[1],i[2]);return;case 4:for(;++n<r;)t[n].action.call(t[n].context,i[1],i[2],i[3]);return;case 5:for(;++n<r;)t[n].action.call(t[n].context,i[1],i[2],i[3],i[4]);return;default:for(;++n<r;)t[n].action.apply(t[n].context,Array.prototype.slice.call(i,1));return}}},on:function(e,t,r){if(!(!e||!t)){var n=this.__handlers__||(this.__handlers__={});if(!n[e])n[e]=[];else if(this.has(e,t))return;var i=new Do(t,r||this);return n[e].push(i),this}},once:function(e,t,r){if(!e||!t)return;var n=this;function i(){n.off(e,i),t.apply(this,arguments)}return this.on(e,i,r)},before:function(e,t,r){if(!(!e||!t))return e="before"+e,this.on(e,t,r)},after:function(e,t,r){if(!(!e||!t))return e="after"+e,this.on(e,t,r)},success:function(e,t){return this.once("success",e,t)},error:function(e,t){return this.once("error",e,t)},off:function(e,t){var r=this.__handlers__||(this.__handlers__={});if(!t){r[e]=[];return}if(r[e]){for(var n=r[e],i=[],a=0;a<n.length;a++)t&&n[a].action!==t&&i.push(n[a]);r[e]=i}return this},has:function(e,t){var r=this.__handlers__;if(!r||!r[e])return!1;for(var n=r[e],i=0;i<n.length;i++)if(n[i].action===t)return!0}},Oo=0,Io=Array.prototype,Bo=Io.forEach,le={genGUID:function(){return++Oo},relative2absolute:function(e,t){if(!t||e.match(/^\//))return e;for(var r=e.split("/"),n=t.split("/"),i=r[0];i==="."||i==="..";)i===".."&&n.pop(),r.shift(),i=r[0];return n.join("/")+"/"+r.join("/")},extend:function(e,t){if(t)for(var r in t)t.hasOwnProperty(r)&&(e[r]=t[r]);return e},defaults:function(e,t){if(t)for(var r in t)e[r]===void 0&&(e[r]=t[r]);return e},extendWithPropList:function(e,t,r){if(t)for(var n=0;n<r.length;n++){var i=r[n];e[i]=t[i]}return e},defaultsWithPropList:function(e,t,r){if(t)for(var n=0;n<r.length;n++){var i=r[n];e[i]==null&&(e[i]=t[i])}return e},each:function(e,t,r){if(e&&t)if(e.forEach&&e.forEach===Bo)e.forEach(t,r);else if(e.length===+e.length)for(var n=0,i=e.length;n<i;n++)t.call(r,e[n],n,e);else for(var a in e)e.hasOwnProperty(a)&&t.call(r,e[a],a,e)},isObject:function(e){return e===Object(e)},isArray:function(e){return Array.isArray(e)},isArrayLike:function(e){return e?e.length===+e.length:!1},clone:function(e){if(le.isObject(e)){if(le.isArray(e))return e.slice();if(le.isArrayLike(e)){for(var t=new e.constructor(e.length),r=0;r<e.length;r++)t[r]=e[r];return t}else return le.extend({},e)}else return e}},we=function(){this.__uid__=le.genGUID()};we.__initializers__=[function(e){le.extend(this,e)}];le.extend(we,Ro);le.extend(we.prototype,cn);var cr=1e-6,Te=Array,At=Math.random,_={};_.create=function(){var e=new Te(3);return e[0]=0,e[1]=0,e[2]=0,e};_.clone=function(e){var t=new Te(3);return t[0]=e[0],t[1]=e[1],t[2]=e[2],t};_.fromValues=function(e,t,r){var n=new Te(3);return n[0]=e,n[1]=t,n[2]=r,n};_.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e};_.set=function(e,t,r,n){return e[0]=t,e[1]=r,e[2]=n,e};_.add=function(e,t,r){return e[0]=t[0]+r[0],e[1]=t[1]+r[1],e[2]=t[2]+r[2],e};_.subtract=function(e,t,r){return e[0]=t[0]-r[0],e[1]=t[1]-r[1],e[2]=t[2]-r[2],e};_.sub=_.subtract;_.multiply=function(e,t,r){return e[0]=t[0]*r[0],e[1]=t[1]*r[1],e[2]=t[2]*r[2],e};_.mul=_.multiply;_.divide=function(e,t,r){return e[0]=t[0]/r[0],e[1]=t[1]/r[1],e[2]=t[2]/r[2],e};_.div=_.divide;_.min=function(e,t,r){return e[0]=Math.min(t[0],r[0]),e[1]=Math.min(t[1],r[1]),e[2]=Math.min(t[2],r[2]),e};_.max=function(e,t,r){return e[0]=Math.max(t[0],r[0]),e[1]=Math.max(t[1],r[1]),e[2]=Math.max(t[2],r[2]),e};_.scale=function(e,t,r){return e[0]=t[0]*r,e[1]=t[1]*r,e[2]=t[2]*r,e};_.scaleAndAdd=function(e,t,r,n){return e[0]=t[0]+r[0]*n,e[1]=t[1]+r[1]*n,e[2]=t[2]+r[2]*n,e};_.distance=function(e,t){var r=t[0]-e[0],n=t[1]-e[1],i=t[2]-e[2];return Math.sqrt(r*r+n*n+i*i)};_.dist=_.distance;_.squaredDistance=function(e,t){var r=t[0]-e[0],n=t[1]-e[1],i=t[2]-e[2];return r*r+n*n+i*i};_.sqrDist=_.squaredDistance;_.length=function(e){var t=e[0],r=e[1],n=e[2];return Math.sqrt(t*t+r*r+n*n)};_.len=_.length;_.squaredLength=function(e){var t=e[0],r=e[1],n=e[2];return t*t+r*r+n*n};_.sqrLen=_.squaredLength;_.negate=function(e,t){return e[0]=-t[0],e[1]=-t[1],e[2]=-t[2],e};_.inverse=function(e,t){return e[0]=1/t[0],e[1]=1/t[1],e[2]=1/t[2],e};_.normalize=function(e,t){var r=t[0],n=t[1],i=t[2],a=r*r+n*n+i*i;return a>0&&(a=1/Math.sqrt(a),e[0]=t[0]*a,e[1]=t[1]*a,e[2]=t[2]*a),e};_.dot=function(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]};_.cross=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=r[0],s=r[1],f=r[2];return e[0]=i*f-a*s,e[1]=a*o-n*f,e[2]=n*s-i*o,e};_.lerp=function(e,t,r,n){var i=t[0],a=t[1],o=t[2];return e[0]=i+n*(r[0]-i),e[1]=a+n*(r[1]-a),e[2]=o+n*(r[2]-o),e};_.random=function(e,t){t=t||1;var r=At()*2*Math.PI,n=At()*2-1,i=Math.sqrt(1-n*n)*t;return e[0]=Math.cos(r)*i,e[1]=Math.sin(r)*i,e[2]=n*t,e};_.transformMat4=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=r[3]*n+r[7]*i+r[11]*a+r[15];return o=o||1,e[0]=(r[0]*n+r[4]*i+r[8]*a+r[12])/o,e[1]=(r[1]*n+r[5]*i+r[9]*a+r[13])/o,e[2]=(r[2]*n+r[6]*i+r[10]*a+r[14])/o,e};_.transformMat3=function(e,t,r){var n=t[0],i=t[1],a=t[2];return e[0]=n*r[0]+i*r[3]+a*r[6],e[1]=n*r[1]+i*r[4]+a*r[7],e[2]=n*r[2]+i*r[5]+a*r[8],e};_.transformQuat=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=r[0],s=r[1],f=r[2],u=r[3],l=u*n+s*a-f*i,c=u*i+f*n-o*a,d=u*a+o*i-s*n,h=-o*n-s*i-f*a;return e[0]=l*u+h*-o+c*-f-d*-s,e[1]=c*u+h*-s+d*-o-l*-f,e[2]=d*u+h*-f+l*-s-c*-o,e};_.rotateX=function(e,t,r,n){var i=[],a=[];return i[0]=t[0]-r[0],i[1]=t[1]-r[1],i[2]=t[2]-r[2],a[0]=i[0],a[1]=i[1]*Math.cos(n)-i[2]*Math.sin(n),a[2]=i[1]*Math.sin(n)+i[2]*Math.cos(n),e[0]=a[0]+r[0],e[1]=a[1]+r[1],e[2]=a[2]+r[2],e};_.rotateY=function(e,t,r,n){var i=[],a=[];return i[0]=t[0]-r[0],i[1]=t[1]-r[1],i[2]=t[2]-r[2],a[0]=i[2]*Math.sin(n)+i[0]*Math.cos(n),a[1]=i[1],a[2]=i[2]*Math.cos(n)-i[0]*Math.sin(n),e[0]=a[0]+r[0],e[1]=a[1]+r[1],e[2]=a[2]+r[2],e};_.rotateZ=function(e,t,r,n){var i=[],a=[];return i[0]=t[0]-r[0],i[1]=t[1]-r[1],i[2]=t[2]-r[2],a[0]=i[0]*Math.cos(n)-i[1]*Math.sin(n),a[1]=i[0]*Math.sin(n)+i[1]*Math.cos(n),a[2]=i[2],e[0]=a[0]+r[0],e[1]=a[1]+r[1],e[2]=a[2]+r[2],e};_.forEach=function(){var e=_.create();return function(t,r,n,i,a,o){var s,f;for(r||(r=3),n||(n=0),i?f=Math.min(i*r+n,t.length):f=t.length,s=n;s<f;s+=r)e[0]=t[s],e[1]=t[s+1],e[2]=t[s+2],a(e,e,o),t[s]=e[0],t[s+1]=e[1],t[s+2]=e[2];return t}}();_.angle=function(e,t){var r=_.fromValues(e[0],e[1],e[2]),n=_.fromValues(t[0],t[1],t[2]);_.normalize(r,r),_.normalize(n,n);var i=_.dot(r,n);return i>1?0:Math.acos(i)};var E=function(e,t,r){e=e||0,t=t||0,r=r||0,this.array=_.fromValues(e,t,r),this._dirty=!0};E.prototype={constructor:E,add:function(e){return _.add(this.array,this.array,e.array),this._dirty=!0,this},set:function(e,t,r){return this.array[0]=e,this.array[1]=t,this.array[2]=r,this._dirty=!0,this},setArray:function(e){return this.array[0]=e[0],this.array[1]=e[1],this.array[2]=e[2],this._dirty=!0,this},clone:function(){return new E(this.x,this.y,this.z)},copy:function(e){return _.copy(this.array,e.array),this._dirty=!0,this},cross:function(e,t){return _.cross(this.array,e.array,t.array),this._dirty=!0,this},dist:function(e){return _.dist(this.array,e.array)},distance:function(e){return _.distance(this.array,e.array)},div:function(e){return _.div(this.array,this.array,e.array),this._dirty=!0,this},divide:function(e){return _.divide(this.array,this.array,e.array),this._dirty=!0,this},dot:function(e){return _.dot(this.array,e.array)},len:function(){return _.len(this.array)},length:function(){return _.length(this.array)},lerp:function(e,t,r){return _.lerp(this.array,e.array,t.array,r),this._dirty=!0,this},min:function(e){return _.min(this.array,this.array,e.array),this._dirty=!0,this},max:function(e){return _.max(this.array,this.array,e.array),this._dirty=!0,this},mul:function(e){return _.mul(this.array,this.array,e.array),this._dirty=!0,this},multiply:function(e){return _.multiply(this.array,this.array,e.array),this._dirty=!0,this},negate:function(){return _.negate(this.array,this.array),this._dirty=!0,this},normalize:function(){return _.normalize(this.array,this.array),this._dirty=!0,this},random:function(e){return _.random(this.array,e),this._dirty=!0,this},scale:function(e){return _.scale(this.array,this.array,e),this._dirty=!0,this},scaleAndAdd:function(e,t){return _.scaleAndAdd(this.array,this.array,e.array,t),this._dirty=!0,this},sqrDist:function(e){return _.sqrDist(this.array,e.array)},squaredDistance:function(e){return _.squaredDistance(this.array,e.array)},sqrLen:function(){return _.sqrLen(this.array)},squaredLength:function(){return _.squaredLength(this.array)},sub:function(e){return _.sub(this.array,this.array,e.array),this._dirty=!0,this},subtract:function(e){return _.subtract(this.array,this.array,e.array),this._dirty=!0,this},transformMat3:function(e){return _.transformMat3(this.array,this.array,e.array),this._dirty=!0,this},transformMat4:function(e){return _.transformMat4(this.array,this.array,e.array),this._dirty=!0,this},transformQuat:function(e){return _.transformQuat(this.array,this.array,e.array),this._dirty=!0,this},applyProjection:function(e){var t=this.array;if(e=e.array,e[15]===0){var r=-1/t[2];t[0]=e[0]*t[0]*r,t[1]=e[5]*t[1]*r,t[2]=(e[10]*t[2]+e[14])*r}else t[0]=e[0]*t[0]+e[12],t[1]=e[5]*t[1]+e[13],t[2]=e[10]*t[2]+e[14];return this._dirty=!0,this},eulerFromQuat:function(e,t){E.eulerFromQuat(this,e,t)},eulerFromMat3:function(e,t){E.eulerFromMat3(this,e,t)},toString:function(){return"["+Array.prototype.join.call(this.array,",")+"]"},toArray:function(){return Array.prototype.slice.call(this.array)}};var er=Object.defineProperty;if(er){var br=E.prototype;er(br,"x",{get:function(){return this.array[0]},set:function(e){this.array[0]=e,this._dirty=!0}}),er(br,"y",{get:function(){return this.array[1]},set:function(e){this.array[1]=e,this._dirty=!0}}),er(br,"z",{get:function(){return this.array[2]},set:function(e){this.array[2]=e,this._dirty=!0}})}E.add=function(e,t,r){return _.add(e.array,t.array,r.array),e._dirty=!0,e};E.set=function(e,t,r,n){_.set(e.array,t,r,n),e._dirty=!0};E.copy=function(e,t){return _.copy(e.array,t.array),e._dirty=!0,e};E.cross=function(e,t,r){return _.cross(e.array,t.array,r.array),e._dirty=!0,e};E.dist=function(e,t){return _.distance(e.array,t.array)};E.distance=E.dist;E.div=function(e,t,r){return _.divide(e.array,t.array,r.array),e._dirty=!0,e};E.divide=E.div;E.dot=function(e,t){return _.dot(e.array,t.array)};E.len=function(e){return _.length(e.array)};E.lerp=function(e,t,r,n){return _.lerp(e.array,t.array,r.array,n),e._dirty=!0,e};E.min=function(e,t,r){return _.min(e.array,t.array,r.array),e._dirty=!0,e};E.max=function(e,t,r){return _.max(e.array,t.array,r.array),e._dirty=!0,e};E.mul=function(e,t,r){return _.multiply(e.array,t.array,r.array),e._dirty=!0,e};E.multiply=E.mul;E.negate=function(e,t){return _.negate(e.array,t.array),e._dirty=!0,e};E.normalize=function(e,t){return _.normalize(e.array,t.array),e._dirty=!0,e};E.random=function(e,t){return _.random(e.array,t),e._dirty=!0,e};E.scale=function(e,t,r){return _.scale(e.array,t.array,r),e._dirty=!0,e};E.scaleAndAdd=function(e,t,r,n){return _.scaleAndAdd(e.array,t.array,r.array,n),e._dirty=!0,e};E.sqrDist=function(e,t){return _.sqrDist(e.array,t.array)};E.squaredDistance=E.sqrDist;E.sqrLen=function(e){return _.sqrLen(e.array)};E.squaredLength=E.sqrLen;E.sub=function(e,t,r){return _.subtract(e.array,t.array,r.array),e._dirty=!0,e};E.subtract=E.sub;E.transformMat3=function(e,t,r){return _.transformMat3(e.array,t.array,r.array),e._dirty=!0,e};E.transformMat4=function(e,t,r){return _.transformMat4(e.array,t.array,r.array),e._dirty=!0,e};E.transformQuat=function(e,t,r){return _.transformQuat(e.array,t.array,r.array),e._dirty=!0,e};function Oe(e,t,r){return e<t?t:e>r?r:e}var ee=Math.atan2,Ie=Math.asin,mt=Math.abs;E.eulerFromQuat=function(e,t,d){e._dirty=!0,t=t.array;var n=e.array,i=t[0],a=t[1],o=t[2],s=t[3],f=i*i,u=a*a,l=o*o,c=s*s,d=(d||"XYZ").toUpperCase();switch(d){case"XYZ":n[0]=ee(2*(i*s-a*o),c-f-u+l),n[1]=Ie(Oe(2*(i*o+a*s),-1,1)),n[2]=ee(2*(o*s-i*a),c+f-u-l);break;case"YXZ":n[0]=Ie(Oe(2*(i*s-a*o),-1,1)),n[1]=ee(2*(i*o+a*s),c-f-u+l),n[2]=ee(2*(i*a+o*s),c-f+u-l);break;case"ZXY":n[0]=Ie(Oe(2*(i*s+a*o),-1,1)),n[1]=ee(2*(a*s-o*i),c-f-u+l),n[2]=ee(2*(o*s-i*a),c-f+u-l);break;case"ZYX":n[0]=ee(2*(i*s+o*a),c-f-u+l),n[1]=Ie(Oe(2*(a*s-i*o),-1,1)),n[2]=ee(2*(i*a+o*s),c+f-u-l);break;case"YZX":n[0]=ee(2*(i*s-o*a),c-f+u-l),n[1]=ee(2*(a*s-i*o),c+f-u-l),n[2]=Ie(Oe(2*(i*a+o*s),-1,1));break;case"XZY":n[0]=ee(2*(i*s+a*o),c-f+u-l),n[1]=ee(2*(i*o+a*s),c+f-u-l),n[2]=Ie(Oe(2*(o*s-i*a),-1,1));break;default:console.warn("Unkown order: "+d)}return e};E.eulerFromMat3=function(e,t,v){var n=t.array,i=n[0],a=n[3],o=n[6],s=n[1],f=n[4],u=n[7],l=n[2],c=n[5],d=n[8],h=e.array,v=(v||"XYZ").toUpperCase();switch(v){case"XYZ":h[1]=Ie(Oe(o,-1,1)),mt(o)<.99999?(h[0]=ee(-u,d),h[2]=ee(-a,i)):(h[0]=ee(c,f),h[2]=0);break;case"YXZ":h[0]=Ie(-Oe(u,-1,1)),mt(u)<.99999?(h[1]=ee(o,d),h[2]=ee(s,f)):(h[1]=ee(-l,i),h[2]=0);break;case"ZXY":h[0]=Ie(Oe(c,-1,1)),mt(c)<.99999?(h[1]=ee(-l,d),h[2]=ee(-a,f)):(h[1]=0,h[2]=ee(s,i));break;case"ZYX":h[1]=Ie(-Oe(l,-1,1)),mt(l)<.99999?(h[0]=ee(c,d),h[2]=ee(s,i)):(h[0]=0,h[2]=ee(-a,f));break;case"YZX":h[2]=Ie(Oe(s,-1,1)),mt(s)<.99999?(h[0]=ee(-u,f),h[1]=ee(-l,i)):(h[0]=0,h[1]=ee(o,d));break;case"XZY":h[2]=Ie(-Oe(a,-1,1)),mt(a)<.99999?(h[0]=ee(c,f),h[1]=ee(o,i)):(h[0]=ee(-u,d),h[1]=0);break;default:console.warn("Unkown order: "+v)}return e._dirty=!0,e};Object.defineProperties(E,{POSITIVE_X:{get:function(){return new E(1,0,0)}},NEGATIVE_X:{get:function(){return new E(-1,0,0)}},POSITIVE_Y:{get:function(){return new E(0,1,0)}},NEGATIVE_Y:{get:function(){return new E(0,-1,0)}},POSITIVE_Z:{get:function(){return new E(0,0,1)}},NEGATIVE_Z:{get:function(){return new E(0,0,-1)}},UP:{get:function(){return new E(0,1,0)}},ZERO:{get:function(){return new E}}});var S={};S.create=function(){var e=new Te(4);return e[0]=0,e[1]=0,e[2]=0,e[3]=0,e};S.clone=function(e){var t=new Te(4);return t[0]=e[0],t[1]=e[1],t[2]=e[2],t[3]=e[3],t};S.fromValues=function(e,t,r,n){var i=new Te(4);return i[0]=e,i[1]=t,i[2]=r,i[3]=n,i};S.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e};S.set=function(e,t,r,n,i){return e[0]=t,e[1]=r,e[2]=n,e[3]=i,e};S.add=function(e,t,r){return e[0]=t[0]+r[0],e[1]=t[1]+r[1],e[2]=t[2]+r[2],e[3]=t[3]+r[3],e};S.subtract=function(e,t,r){return e[0]=t[0]-r[0],e[1]=t[1]-r[1],e[2]=t[2]-r[2],e[3]=t[3]-r[3],e};S.sub=S.subtract;S.multiply=function(e,t,r){return e[0]=t[0]*r[0],e[1]=t[1]*r[1],e[2]=t[2]*r[2],e[3]=t[3]*r[3],e};S.mul=S.multiply;S.divide=function(e,t,r){return e[0]=t[0]/r[0],e[1]=t[1]/r[1],e[2]=t[2]/r[2],e[3]=t[3]/r[3],e};S.div=S.divide;S.min=function(e,t,r){return e[0]=Math.min(t[0],r[0]),e[1]=Math.min(t[1],r[1]),e[2]=Math.min(t[2],r[2]),e[3]=Math.min(t[3],r[3]),e};S.max=function(e,t,r){return e[0]=Math.max(t[0],r[0]),e[1]=Math.max(t[1],r[1]),e[2]=Math.max(t[2],r[2]),e[3]=Math.max(t[3],r[3]),e};S.scale=function(e,t,r){return e[0]=t[0]*r,e[1]=t[1]*r,e[2]=t[2]*r,e[3]=t[3]*r,e};S.scaleAndAdd=function(e,t,r,n){return e[0]=t[0]+r[0]*n,e[1]=t[1]+r[1]*n,e[2]=t[2]+r[2]*n,e[3]=t[3]+r[3]*n,e};S.distance=function(e,t){var r=t[0]-e[0],n=t[1]-e[1],i=t[2]-e[2],a=t[3]-e[3];return Math.sqrt(r*r+n*n+i*i+a*a)};S.dist=S.distance;S.squaredDistance=function(e,t){var r=t[0]-e[0],n=t[1]-e[1],i=t[2]-e[2],a=t[3]-e[3];return r*r+n*n+i*i+a*a};S.sqrDist=S.squaredDistance;S.length=function(e){var t=e[0],r=e[1],n=e[2],i=e[3];return Math.sqrt(t*t+r*r+n*n+i*i)};S.len=S.length;S.squaredLength=function(e){var t=e[0],r=e[1],n=e[2],i=e[3];return t*t+r*r+n*n+i*i};S.sqrLen=S.squaredLength;S.negate=function(e,t){return e[0]=-t[0],e[1]=-t[1],e[2]=-t[2],e[3]=-t[3],e};S.inverse=function(e,t){return e[0]=1/t[0],e[1]=1/t[1],e[2]=1/t[2],e[3]=1/t[3],e};S.normalize=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=r*r+n*n+i*i+a*a;return o>0&&(o=1/Math.sqrt(o),e[0]=t[0]*o,e[1]=t[1]*o,e[2]=t[2]*o,e[3]=t[3]*o),e};S.dot=function(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]+e[3]*t[3]};S.lerp=function(e,t,r,n){var i=t[0],a=t[1],o=t[2],s=t[3];return e[0]=i+n*(r[0]-i),e[1]=a+n*(r[1]-a),e[2]=o+n*(r[2]-o),e[3]=s+n*(r[3]-s),e};S.random=function(e,t){return t=t||1,e[0]=At(),e[1]=At(),e[2]=At(),e[3]=At(),S.normalize(e,e),S.scale(e,e,t),e};S.transformMat4=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3];return e[0]=r[0]*n+r[4]*i+r[8]*a+r[12]*o,e[1]=r[1]*n+r[5]*i+r[9]*a+r[13]*o,e[2]=r[2]*n+r[6]*i+r[10]*a+r[14]*o,e[3]=r[3]*n+r[7]*i+r[11]*a+r[15]*o,e};S.transformQuat=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=r[0],s=r[1],f=r[2],u=r[3],l=u*n+s*a-f*i,c=u*i+f*n-o*a,d=u*a+o*i-s*n,h=-o*n-s*i-f*a;return e[0]=l*u+h*-o+c*-f-d*-s,e[1]=c*u+h*-s+d*-o-l*-f,e[2]=d*u+h*-f+l*-s-c*-o,e};S.forEach=function(){var e=S.create();return function(t,r,n,i,a,o){var s,f;for(r||(r=4),n||(n=0),i?f=Math.min(i*r+n,t.length):f=t.length,s=n;s<f;s+=r)e[0]=t[s],e[1]=t[s+1],e[2]=t[s+2],e[3]=t[s+3],a(e,e,o),t[s]=e[0],t[s+1]=e[1],t[s+2]=e[2],t[s+3]=e[3];return t}}();var z={};z.create=function(){var e=new Te(9);return e[0]=1,e[1]=0,e[2]=0,e[3]=0,e[4]=1,e[5]=0,e[6]=0,e[7]=0,e[8]=1,e};z.fromMat4=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[4],e[4]=t[5],e[5]=t[6],e[6]=t[8],e[7]=t[9],e[8]=t[10],e};z.clone=function(e){var t=new Te(9);return t[0]=e[0],t[1]=e[1],t[2]=e[2],t[3]=e[3],t[4]=e[4],t[5]=e[5],t[6]=e[6],t[7]=e[7],t[8]=e[8],t};z.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e[4]=t[4],e[5]=t[5],e[6]=t[6],e[7]=t[7],e[8]=t[8],e};z.identity=function(e){return e[0]=1,e[1]=0,e[2]=0,e[3]=0,e[4]=1,e[5]=0,e[6]=0,e[7]=0,e[8]=1,e};z.transpose=function(e,t){if(e===t){var r=t[1],n=t[2],i=t[5];e[1]=t[3],e[2]=t[6],e[3]=r,e[5]=t[7],e[6]=n,e[7]=i}else e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8];return e};z.invert=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=t[4],s=t[5],f=t[6],u=t[7],l=t[8],c=l*o-s*u,d=-l*a+s*f,h=u*a-o*f,v=r*c+n*d+i*h;return v?(v=1/v,e[0]=c*v,e[1]=(-l*n+i*u)*v,e[2]=(s*n-i*o)*v,e[3]=d*v,e[4]=(l*r-i*f)*v,e[5]=(-s*r+i*a)*v,e[6]=h*v,e[7]=(-u*r+n*f)*v,e[8]=(o*r-n*a)*v,e):null};z.adjoint=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=t[4],s=t[5],f=t[6],u=t[7],l=t[8];return e[0]=o*l-s*u,e[1]=i*u-n*l,e[2]=n*s-i*o,e[3]=s*f-a*l,e[4]=r*l-i*f,e[5]=i*a-r*s,e[6]=a*u-o*f,e[7]=n*f-r*u,e[8]=r*o-n*a,e};z.determinant=function(e){var t=e[0],r=e[1],n=e[2],i=e[3],a=e[4],o=e[5],s=e[6],f=e[7],u=e[8];return t*(u*a-o*f)+r*(-u*i+o*s)+n*(f*i-a*s)};z.multiply=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=t[4],f=t[5],u=t[6],l=t[7],c=t[8],d=r[0],h=r[1],v=r[2],p=r[3],m=r[4],g=r[5],T=r[6],x=r[7],y=r[8];return e[0]=d*n+h*o+v*u,e[1]=d*i+h*s+v*l,e[2]=d*a+h*f+v*c,e[3]=p*n+m*o+g*u,e[4]=p*i+m*s+g*l,e[5]=p*a+m*f+g*c,e[6]=T*n+x*o+y*u,e[7]=T*i+x*s+y*l,e[8]=T*a+x*f+y*c,e};z.mul=z.multiply;z.translate=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=t[4],f=t[5],u=t[6],l=t[7],c=t[8],d=r[0],h=r[1];return e[0]=n,e[1]=i,e[2]=a,e[3]=o,e[4]=s,e[5]=f,e[6]=d*n+h*o+u,e[7]=d*i+h*s+l,e[8]=d*a+h*f+c,e};z.rotate=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=t[4],f=t[5],u=t[6],l=t[7],c=t[8],d=Math.sin(r),h=Math.cos(r);return e[0]=h*n+d*o,e[1]=h*i+d*s,e[2]=h*a+d*f,e[3]=h*o-d*n,e[4]=h*s-d*i,e[5]=h*f-d*a,e[6]=u,e[7]=l,e[8]=c,e};z.scale=function(e,t,r){var n=r[0],i=r[1];return e[0]=n*t[0],e[1]=n*t[1],e[2]=n*t[2],e[3]=i*t[3],e[4]=i*t[4],e[5]=i*t[5],e[6]=t[6],e[7]=t[7],e[8]=t[8],e};z.fromMat2d=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=0,e[3]=t[2],e[4]=t[3],e[5]=0,e[6]=t[4],e[7]=t[5],e[8]=1,e};z.fromQuat=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=r+r,s=n+n,f=i+i,u=r*o,l=n*o,c=n*s,d=i*o,h=i*s,v=i*f,p=a*o,m=a*s,g=a*f;return e[0]=1-c-v,e[3]=l-g,e[6]=d+m,e[1]=l+g,e[4]=1-u-v,e[7]=h-p,e[2]=d-m,e[5]=h+p,e[8]=1-u-c,e};z.normalFromMat4=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=t[4],s=t[5],f=t[6],u=t[7],l=t[8],c=t[9],d=t[10],h=t[11],v=t[12],p=t[13],m=t[14],g=t[15],T=r*s-n*o,x=r*f-i*o,y=r*u-a*o,A=n*f-i*s,C=n*u-a*s,B=i*u-a*f,P=l*p-c*v,F=l*m-d*v,H=l*g-h*v,I=c*m-d*p,V=c*g-h*p,k=d*g-h*m,U=T*k-x*V+y*I+A*H-C*F+B*P;return U?(U=1/U,e[0]=(s*k-f*V+u*I)*U,e[1]=(f*H-o*k-u*F)*U,e[2]=(o*V-s*H+u*P)*U,e[3]=(i*V-n*k-a*I)*U,e[4]=(r*k-i*H+a*F)*U,e[5]=(n*H-r*V-a*P)*U,e[6]=(p*B-m*C+g*A)*U,e[7]=(m*y-v*B-g*x)*U,e[8]=(v*C-p*y+g*T)*U,e):null};z.frob=function(e){return Math.sqrt(Math.pow(e[0],2)+Math.pow(e[1],2)+Math.pow(e[2],2)+Math.pow(e[3],2)+Math.pow(e[4],2)+Math.pow(e[5],2)+Math.pow(e[6],2)+Math.pow(e[7],2)+Math.pow(e[8],2))};var R={};R.create=function(){var e=new Te(4);return e[0]=0,e[1]=0,e[2]=0,e[3]=1,e};R.rotationTo=function(){var e=_.create(),t=_.fromValues(1,0,0),r=_.fromValues(0,1,0);return function(n,i,a){var o=_.dot(i,a);return o<-.999999?(_.cross(e,t,i),_.length(e)<1e-6&&_.cross(e,r,i),_.normalize(e,e),R.setAxisAngle(n,e,Math.PI),n):o>.999999?(n[0]=0,n[1]=0,n[2]=0,n[3]=1,n):(_.cross(e,i,a),n[0]=e[0],n[1]=e[1],n[2]=e[2],n[3]=1+o,R.normalize(n,n))}}();R.setAxes=function(){var e=z.create();return function(t,r,n,i){return e[0]=n[0],e[3]=n[1],e[6]=n[2],e[1]=i[0],e[4]=i[1],e[7]=i[2],e[2]=-r[0],e[5]=-r[1],e[8]=-r[2],R.normalize(t,R.fromMat3(t,e))}}();R.clone=S.clone;R.fromValues=S.fromValues;R.copy=S.copy;R.set=S.set;R.identity=function(e){return e[0]=0,e[1]=0,e[2]=0,e[3]=1,e};R.setAxisAngle=function(e,t,r){r=r*.5;var n=Math.sin(r);return e[0]=n*t[0],e[1]=n*t[1],e[2]=n*t[2],e[3]=Math.cos(r),e};R.add=S.add;R.multiply=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=r[0],f=r[1],u=r[2],l=r[3];return e[0]=n*l+o*s+i*u-a*f,e[1]=i*l+o*f+a*s-n*u,e[2]=a*l+o*u+n*f-i*s,e[3]=o*l-n*s-i*f-a*u,e};R.mul=R.multiply;R.scale=S.scale;R.rotateX=function(e,t,r){r*=.5;var n=t[0],i=t[1],a=t[2],o=t[3],s=Math.sin(r),f=Math.cos(r);return e[0]=n*f+o*s,e[1]=i*f+a*s,e[2]=a*f-i*s,e[3]=o*f-n*s,e};R.rotateY=function(e,t,r){r*=.5;var n=t[0],i=t[1],a=t[2],o=t[3],s=Math.sin(r),f=Math.cos(r);return e[0]=n*f-a*s,e[1]=i*f+o*s,e[2]=a*f+n*s,e[3]=o*f-i*s,e};R.rotateZ=function(e,t,r){r*=.5;var n=t[0],i=t[1],a=t[2],o=t[3],s=Math.sin(r),f=Math.cos(r);return e[0]=n*f+i*s,e[1]=i*f-n*s,e[2]=a*f+o*s,e[3]=o*f-a*s,e};R.calculateW=function(e,t){var r=t[0],n=t[1],i=t[2];return e[0]=r,e[1]=n,e[2]=i,e[3]=Math.sqrt(Math.abs(1-r*r-n*n-i*i)),e};R.dot=S.dot;R.lerp=S.lerp;R.slerp=function(e,t,r,n){var i=t[0],a=t[1],o=t[2],s=t[3],f=r[0],u=r[1],l=r[2],c=r[3],d,h,v,p,m;return h=i*f+a*u+o*l+s*c,h<0&&(h=-h,f=-f,u=-u,l=-l,c=-c),1-h>1e-6?(d=Math.acos(h),v=Math.sin(d),p=Math.sin((1-n)*d)/v,m=Math.sin(n*d)/v):(p=1-n,m=n),e[0]=p*i+m*f,e[1]=p*a+m*u,e[2]=p*o+m*l,e[3]=p*s+m*c,e};R.invert=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=r*r+n*n+i*i+a*a,s=o?1/o:0;return e[0]=-r*s,e[1]=-n*s,e[2]=-i*s,e[3]=a*s,e};R.conjugate=function(e,t){return e[0]=-t[0],e[1]=-t[1],e[2]=-t[2],e[3]=t[3],e};R.length=S.length;R.len=R.length;R.squaredLength=S.squaredLength;R.sqrLen=R.squaredLength;R.normalize=S.normalize;R.fromMat3=function(e,t){var r=t[0]+t[4]+t[8],n;if(r>0)n=Math.sqrt(r+1),e[3]=.5*n,n=.5/n,e[0]=(t[5]-t[7])*n,e[1]=(t[6]-t[2])*n,e[2]=(t[1]-t[3])*n;else{var i=0;t[4]>t[0]&&(i=1),t[8]>t[i*3+i]&&(i=2);var a=(i+1)%3,o=(i+2)%3;n=Math.sqrt(t[i*3+i]-t[a*3+a]-t[o*3+o]+1),e[i]=.5*n,n=.5/n,e[3]=(t[a*3+o]-t[o*3+a])*n,e[a]=(t[a*3+i]+t[i*3+a])*n,e[o]=(t[o*3+i]+t[i*3+o])*n}return e};var $=function(e,t,r,n){e=e||0,t=t||0,r=r||0,n=n===void 0?1:n,this.array=R.fromValues(e,t,r,n),this._dirty=!0};$.prototype={constructor:$,add:function(e){return R.add(this.array,this.array,e.array),this._dirty=!0,this},calculateW:function(){return R.calculateW(this.array,this.array),this._dirty=!0,this},set:function(e,t,r,n){return this.array[0]=e,this.array[1]=t,this.array[2]=r,this.array[3]=n,this._dirty=!0,this},setArray:function(e){return this.array[0]=e[0],this.array[1]=e[1],this.array[2]=e[2],this.array[3]=e[3],this._dirty=!0,this},clone:function(){return new $(this.x,this.y,this.z,this.w)},conjugate:function(){return R.conjugate(this.array,this.array),this._dirty=!0,this},copy:function(e){return R.copy(this.array,e.array),this._dirty=!0,this},dot:function(e){return R.dot(this.array,e.array)},fromMat3:function(e){return R.fromMat3(this.array,e.array),this._dirty=!0,this},fromMat4:function(){var e=z.create();return function(t){return z.fromMat4(e,t.array),z.transpose(e,e),R.fromMat3(this.array,e),this._dirty=!0,this}}(),identity:function(){return R.identity(this.array),this._dirty=!0,this},invert:function(){return R.invert(this.array,this.array),this._dirty=!0,this},len:function(){return R.len(this.array)},length:function(){return R.length(this.array)},lerp:function(e,t,r){return R.lerp(this.array,e.array,t.array,r),this._dirty=!0,this},mul:function(e){return R.mul(this.array,this.array,e.array),this._dirty=!0,this},mulLeft:function(e){return R.multiply(this.array,e.array,this.array),this._dirty=!0,this},multiply:function(e){return R.multiply(this.array,this.array,e.array),this._dirty=!0,this},multiplyLeft:function(e){return R.multiply(this.array,e.array,this.array),this._dirty=!0,this},normalize:function(){return R.normalize(this.array,this.array),this._dirty=!0,this},rotateX:function(e){return R.rotateX(this.array,this.array,e),this._dirty=!0,this},rotateY:function(e){return R.rotateY(this.array,this.array,e),this._dirty=!0,this},rotateZ:function(e){return R.rotateZ(this.array,this.array,e),this._dirty=!0,this},rotationTo:function(e,t){return R.rotationTo(this.array,e.array,t.array),this._dirty=!0,this},setAxes:function(e,t,r){return R.setAxes(this.array,e.array,t.array,r.array),this._dirty=!0,this},setAxisAngle:function(e,t){return R.setAxisAngle(this.array,e.array,t),this._dirty=!0,this},slerp:function(e,t,r){return R.slerp(this.array,e.array,t.array,r),this._dirty=!0,this},sqrLen:function(){return R.sqrLen(this.array)},squaredLength:function(){return R.squaredLength(this.array)},fromEuler:function(e,t){return $.fromEuler(this,e,t)},toString:function(){return"["+Array.prototype.join.call(this.array,",")+"]"},toArray:function(){return Array.prototype.slice.call(this.array)}};var Dt=Object.defineProperty;if(Dt){var tr=$.prototype;Dt(tr,"x",{get:function(){return this.array[0]},set:function(e){this.array[0]=e,this._dirty=!0}}),Dt(tr,"y",{get:function(){return this.array[1]},set:function(e){this.array[1]=e,this._dirty=!0}}),Dt(tr,"z",{get:function(){return this.array[2]},set:function(e){this.array[2]=e,this._dirty=!0}}),Dt(tr,"w",{get:function(){return this.array[3]},set:function(e){this.array[3]=e,this._dirty=!0}})}$.add=function(e,t,r){return R.add(e.array,t.array,r.array),e._dirty=!0,e};$.set=function(e,t,r,n,i){R.set(e.array,t,r,n,i),e._dirty=!0};$.copy=function(e,t){return R.copy(e.array,t.array),e._dirty=!0,e};$.calculateW=function(e,t){return R.calculateW(e.array,t.array),e._dirty=!0,e};$.conjugate=function(e,t){return R.conjugate(e.array,t.array),e._dirty=!0,e};$.identity=function(e){return R.identity(e.array),e._dirty=!0,e};$.invert=function(e,t){return R.invert(e.array,t.array),e._dirty=!0,e};$.dot=function(e,t){return R.dot(e.array,t.array)};$.len=function(e){return R.length(e.array)};$.lerp=function(e,t,r,n){return R.lerp(e.array,t.array,r.array,n),e._dirty=!0,e};$.slerp=function(e,t,r,n){return R.slerp(e.array,t.array,r.array,n),e._dirty=!0,e};$.mul=function(e,t,r){return R.multiply(e.array,t.array,r.array),e._dirty=!0,e};$.multiply=$.mul;$.rotateX=function(e,t,r){return R.rotateX(e.array,t.array,r),e._dirty=!0,e};$.rotateY=function(e,t,r){return R.rotateY(e.array,t.array,r),e._dirty=!0,e};$.rotateZ=function(e,t,r){return R.rotateZ(e.array,t.array,r),e._dirty=!0,e};$.setAxisAngle=function(e,t,r){return R.setAxisAngle(e.array,t.array,r),e._dirty=!0,e};$.normalize=function(e,t){return R.normalize(e.array,t.array),e._dirty=!0,e};$.sqrLen=function(e){return R.sqrLen(e.array)};$.squaredLength=$.sqrLen;$.fromMat3=function(e,t){return R.fromMat3(e.array,t.array),e._dirty=!0,e};$.setAxes=function(e,t,r,n){return R.setAxes(e.array,t.array,r.array,n.array),e._dirty=!0,e};$.rotationTo=function(e,t,r){return R.rotationTo(e.array,t.array,r.array),e._dirty=!0,e};$.fromEuler=function(e,t,l){e._dirty=!0,t=t.array;var n=e.array,i=Math.cos(t[0]/2),a=Math.cos(t[1]/2),o=Math.cos(t[2]/2),s=Math.sin(t[0]/2),f=Math.sin(t[1]/2),u=Math.sin(t[2]/2),l=(l||"XYZ").toUpperCase();switch(l){case"XYZ":n[0]=s*a*o+i*f*u,n[1]=i*f*o-s*a*u,n[2]=i*a*u+s*f*o,n[3]=i*a*o-s*f*u;break;case"YXZ":n[0]=s*a*o+i*f*u,n[1]=i*f*o-s*a*u,n[2]=i*a*u-s*f*o,n[3]=i*a*o+s*f*u;break;case"ZXY":n[0]=s*a*o-i*f*u,n[1]=i*f*o+s*a*u,n[2]=i*a*u+s*f*o,n[3]=i*a*o-s*f*u;break;case"ZYX":n[0]=s*a*o-i*f*u,n[1]=i*f*o+s*a*u,n[2]=i*a*u-s*f*o,n[3]=i*a*o+s*f*u;break;case"YZX":n[0]=s*a*o+i*f*u,n[1]=i*f*o+s*a*u,n[2]=i*a*u-s*f*o,n[3]=i*a*o-s*f*u;break;case"XZY":n[0]=s*a*o-i*f*u,n[1]=i*f*o-s*a*u,n[2]=i*a*u+s*f*o,n[3]=i*a*o+s*f*u;break}};var b={};b.create=function(){var e=new Te(16);return e[0]=1,e[1]=0,e[2]=0,e[3]=0,e[4]=0,e[5]=1,e[6]=0,e[7]=0,e[8]=0,e[9]=0,e[10]=1,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,e};b.clone=function(e){var t=new Te(16);return t[0]=e[0],t[1]=e[1],t[2]=e[2],t[3]=e[3],t[4]=e[4],t[5]=e[5],t[6]=e[6],t[7]=e[7],t[8]=e[8],t[9]=e[9],t[10]=e[10],t[11]=e[11],t[12]=e[12],t[13]=e[13],t[14]=e[14],t[15]=e[15],t};b.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e[4]=t[4],e[5]=t[5],e[6]=t[6],e[7]=t[7],e[8]=t[8],e[9]=t[9],e[10]=t[10],e[11]=t[11],e[12]=t[12],e[13]=t[13],e[14]=t[14],e[15]=t[15],e};b.identity=function(e){return e[0]=1,e[1]=0,e[2]=0,e[3]=0,e[4]=0,e[5]=1,e[6]=0,e[7]=0,e[8]=0,e[9]=0,e[10]=1,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,e};b.transpose=function(e,t){if(e===t){var r=t[1],n=t[2],i=t[3],a=t[6],o=t[7],s=t[11];e[1]=t[4],e[2]=t[8],e[3]=t[12],e[4]=r,e[6]=t[9],e[7]=t[13],e[8]=n,e[9]=a,e[11]=t[14],e[12]=i,e[13]=o,e[14]=s}else e[0]=t[0],e[1]=t[4],e[2]=t[8],e[3]=t[12],e[4]=t[1],e[5]=t[5],e[6]=t[9],e[7]=t[13],e[8]=t[2],e[9]=t[6],e[10]=t[10],e[11]=t[14],e[12]=t[3],e[13]=t[7],e[14]=t[11],e[15]=t[15];return e};b.invert=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=t[4],s=t[5],f=t[6],u=t[7],l=t[8],c=t[9],d=t[10],h=t[11],v=t[12],p=t[13],m=t[14],g=t[15],T=r*s-n*o,x=r*f-i*o,y=r*u-a*o,A=n*f-i*s,C=n*u-a*s,B=i*u-a*f,P=l*p-c*v,F=l*m-d*v,H=l*g-h*v,I=c*m-d*p,V=c*g-h*p,k=d*g-h*m,U=T*k-x*V+y*I+A*H-C*F+B*P;return U?(U=1/U,e[0]=(s*k-f*V+u*I)*U,e[1]=(i*V-n*k-a*I)*U,e[2]=(p*B-m*C+g*A)*U,e[3]=(d*C-c*B-h*A)*U,e[4]=(f*H-o*k-u*F)*U,e[5]=(r*k-i*H+a*F)*U,e[6]=(m*y-v*B-g*x)*U,e[7]=(l*B-d*y+h*x)*U,e[8]=(o*V-s*H+u*P)*U,e[9]=(n*H-r*V-a*P)*U,e[10]=(v*C-p*y+g*T)*U,e[11]=(c*y-l*C-h*T)*U,e[12]=(s*F-o*I-f*P)*U,e[13]=(r*I-n*F+i*P)*U,e[14]=(p*x-v*A-m*T)*U,e[15]=(l*A-c*x+d*T)*U,e):null};b.adjoint=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=t[4],s=t[5],f=t[6],u=t[7],l=t[8],c=t[9],d=t[10],h=t[11],v=t[12],p=t[13],m=t[14],g=t[15];return e[0]=s*(d*g-h*m)-c*(f*g-u*m)+p*(f*h-u*d),e[1]=-(n*(d*g-h*m)-c*(i*g-a*m)+p*(i*h-a*d)),e[2]=n*(f*g-u*m)-s*(i*g-a*m)+p*(i*u-a*f),e[3]=-(n*(f*h-u*d)-s*(i*h-a*d)+c*(i*u-a*f)),e[4]=-(o*(d*g-h*m)-l*(f*g-u*m)+v*(f*h-u*d)),e[5]=r*(d*g-h*m)-l*(i*g-a*m)+v*(i*h-a*d),e[6]=-(r*(f*g-u*m)-o*(i*g-a*m)+v*(i*u-a*f)),e[7]=r*(f*h-u*d)-o*(i*h-a*d)+l*(i*u-a*f),e[8]=o*(c*g-h*p)-l*(s*g-u*p)+v*(s*h-u*c),e[9]=-(r*(c*g-h*p)-l*(n*g-a*p)+v*(n*h-a*c)),e[10]=r*(s*g-u*p)-o*(n*g-a*p)+v*(n*u-a*s),e[11]=-(r*(s*h-u*c)-o*(n*h-a*c)+l*(n*u-a*s)),e[12]=-(o*(c*m-d*p)-l*(s*m-f*p)+v*(s*d-f*c)),e[13]=r*(c*m-d*p)-l*(n*m-i*p)+v*(n*d-i*c),e[14]=-(r*(s*m-f*p)-o*(n*m-i*p)+v*(n*f-i*s)),e[15]=r*(s*d-f*c)-o*(n*d-i*c)+l*(n*f-i*s),e};b.determinant=function(e){var t=e[0],r=e[1],n=e[2],i=e[3],a=e[4],o=e[5],s=e[6],f=e[7],u=e[8],l=e[9],c=e[10],d=e[11],h=e[12],v=e[13],p=e[14],m=e[15],g=t*o-r*a,T=t*s-n*a,x=t*f-i*a,y=r*s-n*o,A=r*f-i*o,C=n*f-i*s,B=u*v-l*h,P=u*p-c*h,F=u*m-d*h,H=l*p-c*v,I=l*m-d*v,V=c*m-d*p;return g*V-T*I+x*H+y*F-A*P+C*B};b.multiply=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=t[4],f=t[5],u=t[6],l=t[7],c=t[8],d=t[9],h=t[10],v=t[11],p=t[12],m=t[13],g=t[14],T=t[15],x=r[0],y=r[1],A=r[2],C=r[3];return e[0]=x*n+y*s+A*c+C*p,e[1]=x*i+y*f+A*d+C*m,e[2]=x*a+y*u+A*h+C*g,e[3]=x*o+y*l+A*v+C*T,x=r[4],y=r[5],A=r[6],C=r[7],e[4]=x*n+y*s+A*c+C*p,e[5]=x*i+y*f+A*d+C*m,e[6]=x*a+y*u+A*h+C*g,e[7]=x*o+y*l+A*v+C*T,x=r[8],y=r[9],A=r[10],C=r[11],e[8]=x*n+y*s+A*c+C*p,e[9]=x*i+y*f+A*d+C*m,e[10]=x*a+y*u+A*h+C*g,e[11]=x*o+y*l+A*v+C*T,x=r[12],y=r[13],A=r[14],C=r[15],e[12]=x*n+y*s+A*c+C*p,e[13]=x*i+y*f+A*d+C*m,e[14]=x*a+y*u+A*h+C*g,e[15]=x*o+y*l+A*v+C*T,e};b.multiplyAffine=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[4],s=t[5],f=t[6],u=t[8],l=t[9],c=t[10],d=t[12],h=t[13],v=t[14],p=r[0],m=r[1],g=r[2];return e[0]=p*n+m*o+g*u,e[1]=p*i+m*s+g*l,e[2]=p*a+m*f+g*c,p=r[4],m=r[5],g=r[6],e[4]=p*n+m*o+g*u,e[5]=p*i+m*s+g*l,e[6]=p*a+m*f+g*c,p=r[8],m=r[9],g=r[10],e[8]=p*n+m*o+g*u,e[9]=p*i+m*s+g*l,e[10]=p*a+m*f+g*c,p=r[12],m=r[13],g=r[14],e[12]=p*n+m*o+g*u+d,e[13]=p*i+m*s+g*l+h,e[14]=p*a+m*f+g*c+v,e};b.mul=b.multiply;b.mulAffine=b.multiplyAffine;b.translate=function(e,t,r){var n=r[0],i=r[1],a=r[2],o,s,f,u,l,c,d,h,v,p,m,g;return t===e?(e[12]=t[0]*n+t[4]*i+t[8]*a+t[12],e[13]=t[1]*n+t[5]*i+t[9]*a+t[13],e[14]=t[2]*n+t[6]*i+t[10]*a+t[14],e[15]=t[3]*n+t[7]*i+t[11]*a+t[15]):(o=t[0],s=t[1],f=t[2],u=t[3],l=t[4],c=t[5],d=t[6],h=t[7],v=t[8],p=t[9],m=t[10],g=t[11],e[0]=o,e[1]=s,e[2]=f,e[3]=u,e[4]=l,e[5]=c,e[6]=d,e[7]=h,e[8]=v,e[9]=p,e[10]=m,e[11]=g,e[12]=o*n+l*i+v*a+t[12],e[13]=s*n+c*i+p*a+t[13],e[14]=f*n+d*i+m*a+t[14],e[15]=u*n+h*i+g*a+t[15]),e};b.scale=function(e,t,r){var n=r[0],i=r[1],a=r[2];return e[0]=t[0]*n,e[1]=t[1]*n,e[2]=t[2]*n,e[3]=t[3]*n,e[4]=t[4]*i,e[5]=t[5]*i,e[6]=t[6]*i,e[7]=t[7]*i,e[8]=t[8]*a,e[9]=t[9]*a,e[10]=t[10]*a,e[11]=t[11]*a,e[12]=t[12],e[13]=t[13],e[14]=t[14],e[15]=t[15],e};b.rotate=function(e,t,r,n){var i=n[0],a=n[1],o=n[2],s=Math.sqrt(i*i+a*a+o*o),f,u,l,c,d,h,v,p,m,g,T,x,y,A,C,B,P,F,H,I,V,k,U,W;return Math.abs(s)<cr?null:(s=1/s,i*=s,a*=s,o*=s,f=Math.sin(r),u=Math.cos(r),l=1-u,c=t[0],d=t[1],h=t[2],v=t[3],p=t[4],m=t[5],g=t[6],T=t[7],x=t[8],y=t[9],A=t[10],C=t[11],B=i*i*l+u,P=a*i*l+o*f,F=o*i*l-a*f,H=i*a*l-o*f,I=a*a*l+u,V=o*a*l+i*f,k=i*o*l+a*f,U=a*o*l-i*f,W=o*o*l+u,e[0]=c*B+p*P+x*F,e[1]=d*B+m*P+y*F,e[2]=h*B+g*P+A*F,e[3]=v*B+T*P+C*F,e[4]=c*H+p*I+x*V,e[5]=d*H+m*I+y*V,e[6]=h*H+g*I+A*V,e[7]=v*H+T*I+C*V,e[8]=c*k+p*U+x*W,e[9]=d*k+m*U+y*W,e[10]=h*k+g*U+A*W,e[11]=v*k+T*U+C*W,t!==e&&(e[12]=t[12],e[13]=t[13],e[14]=t[14],e[15]=t[15]),e)};b.rotateX=function(e,t,r){var n=Math.sin(r),i=Math.cos(r),a=t[4],o=t[5],s=t[6],f=t[7],u=t[8],l=t[9],c=t[10],d=t[11];return t!==e&&(e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e[12]=t[12],e[13]=t[13],e[14]=t[14],e[15]=t[15]),e[4]=a*i+u*n,e[5]=o*i+l*n,e[6]=s*i+c*n,e[7]=f*i+d*n,e[8]=u*i-a*n,e[9]=l*i-o*n,e[10]=c*i-s*n,e[11]=d*i-f*n,e};b.rotateY=function(e,t,r){var n=Math.sin(r),i=Math.cos(r),a=t[0],o=t[1],s=t[2],f=t[3],u=t[8],l=t[9],c=t[10],d=t[11];return t!==e&&(e[4]=t[4],e[5]=t[5],e[6]=t[6],e[7]=t[7],e[12]=t[12],e[13]=t[13],e[14]=t[14],e[15]=t[15]),e[0]=a*i-u*n,e[1]=o*i-l*n,e[2]=s*i-c*n,e[3]=f*i-d*n,e[8]=a*n+u*i,e[9]=o*n+l*i,e[10]=s*n+c*i,e[11]=f*n+d*i,e};b.rotateZ=function(e,t,r){var n=Math.sin(r),i=Math.cos(r),a=t[0],o=t[1],s=t[2],f=t[3],u=t[4],l=t[5],c=t[6],d=t[7];return t!==e&&(e[8]=t[8],e[9]=t[9],e[10]=t[10],e[11]=t[11],e[12]=t[12],e[13]=t[13],e[14]=t[14],e[15]=t[15]),e[0]=a*i+u*n,e[1]=o*i+l*n,e[2]=s*i+c*n,e[3]=f*i+d*n,e[4]=u*i-a*n,e[5]=l*i-o*n,e[6]=c*i-s*n,e[7]=d*i-f*n,e};b.fromRotationTranslation=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=n+n,f=i+i,u=a+a,l=n*s,c=n*f,d=n*u,h=i*f,v=i*u,p=a*u,m=o*s,g=o*f,T=o*u;return e[0]=1-(h+p),e[1]=c+T,e[2]=d-g,e[3]=0,e[4]=c-T,e[5]=1-(l+p),e[6]=v+m,e[7]=0,e[8]=d+g,e[9]=v-m,e[10]=1-(l+h),e[11]=0,e[12]=r[0],e[13]=r[1],e[14]=r[2],e[15]=1,e};b.fromQuat=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=r+r,s=n+n,f=i+i,u=r*o,l=n*o,c=n*s,d=i*o,h=i*s,v=i*f,p=a*o,m=a*s,g=a*f;return e[0]=1-c-v,e[1]=l+g,e[2]=d-m,e[3]=0,e[4]=l-g,e[5]=1-u-v,e[6]=h+p,e[7]=0,e[8]=d+m,e[9]=h-p,e[10]=1-u-c,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,e};b.frustum=function(e,t,r,n,i,a,o){var s=1/(r-t),f=1/(i-n),u=1/(a-o);return e[0]=a*2*s,e[1]=0,e[2]=0,e[3]=0,e[4]=0,e[5]=a*2*f,e[6]=0,e[7]=0,e[8]=(r+t)*s,e[9]=(i+n)*f,e[10]=(o+a)*u,e[11]=-1,e[12]=0,e[13]=0,e[14]=o*a*2*u,e[15]=0,e};b.perspective=function(e,t,r,n,i){var a=1/Math.tan(t/2),o=1/(n-i);return e[0]=a/r,e[1]=0,e[2]=0,e[3]=0,e[4]=0,e[5]=a,e[6]=0,e[7]=0,e[8]=0,e[9]=0,e[10]=(i+n)*o,e[11]=-1,e[12]=0,e[13]=0,e[14]=2*i*n*o,e[15]=0,e};b.ortho=function(e,t,r,n,i,a,o){var s=1/(t-r),f=1/(n-i),u=1/(a-o);return e[0]=-2*s,e[1]=0,e[2]=0,e[3]=0,e[4]=0,e[5]=-2*f,e[6]=0,e[7]=0,e[8]=0,e[9]=0,e[10]=2*u,e[11]=0,e[12]=(t+r)*s,e[13]=(i+n)*f,e[14]=(o+a)*u,e[15]=1,e};b.lookAt=function(e,t,r,n){var i,a,o,s,f,u,l,c,d,h,v=t[0],p=t[1],m=t[2],g=n[0],T=n[1],x=n[2],y=r[0],A=r[1],C=r[2];return Math.abs(v-y)<cr&&Math.abs(p-A)<cr&&Math.abs(m-C)<cr?b.identity(e):(l=v-y,c=p-A,d=m-C,h=1/Math.sqrt(l*l+c*c+d*d),l*=h,c*=h,d*=h,i=T*d-x*c,a=x*l-g*d,o=g*c-T*l,h=Math.sqrt(i*i+a*a+o*o),h?(h=1/h,i*=h,a*=h,o*=h):(i=0,a=0,o=0),s=c*o-d*a,f=d*i-l*o,u=l*a-c*i,h=Math.sqrt(s*s+f*f+u*u),h?(h=1/h,s*=h,f*=h,u*=h):(s=0,f=0,u=0),e[0]=i,e[1]=s,e[2]=l,e[3]=0,e[4]=a,e[5]=f,e[6]=c,e[7]=0,e[8]=o,e[9]=u,e[10]=d,e[11]=0,e[12]=-(i*v+a*p+o*m),e[13]=-(s*v+f*p+u*m),e[14]=-(l*v+c*p+d*m),e[15]=1,e)};b.frob=function(e){return Math.sqrt(Math.pow(e[0],2)+Math.pow(e[1],2)+Math.pow(e[2],2)+Math.pow(e[3],2)+Math.pow(e[4],2)+Math.pow(e[5],2)+Math.pow(e[6],2)+Math.pow(e[7],2)+Math.pow(e[8],2)+Math.pow(e[9],2)+Math.pow(e[10],2)+Math.pow(e[11],2)+Math.pow(e[12],2)+Math.pow(e[13],2)+Math.pow(e[14],2)+Math.pow(e[15],2))};var D=function(){this._axisX=new E,this._axisY=new E,this._axisZ=new E,this.array=b.create(),this._dirty=!0};D.prototype={constructor:D,setArray:function(e){for(var t=0;t<this.array.length;t++)this.array[t]=e[t];return this._dirty=!0,this},adjoint:function(){return b.adjoint(this.array,this.array),this._dirty=!0,this},clone:function(){return new D().copy(this)},copy:function(e){return b.copy(this.array,e.array),this._dirty=!0,this},determinant:function(){return b.determinant(this.array)},fromQuat:function(e){return b.fromQuat(this.array,e.array),this._dirty=!0,this},fromRotationTranslation:function(e,t){return b.fromRotationTranslation(this.array,e.array,t.array),this._dirty=!0,this},fromMat2d:function(e){return D.fromMat2d(this,e),this},frustum:function(e,t,r,n,i,a){return b.frustum(this.array,e,t,r,n,i,a),this._dirty=!0,this},identity:function(){return b.identity(this.array),this._dirty=!0,this},invert:function(){return b.invert(this.array,this.array),this._dirty=!0,this},lookAt:function(e,t,r){return b.lookAt(this.array,e.array,t.array,r.array),this._dirty=!0,this},mul:function(e){return b.mul(this.array,this.array,e.array),this._dirty=!0,this},mulLeft:function(e){return b.mul(this.array,e.array,this.array),this._dirty=!0,this},multiply:function(e){return b.multiply(this.array,this.array,e.array),this._dirty=!0,this},multiplyLeft:function(e){return b.multiply(this.array,e.array,this.array),this._dirty=!0,this},ortho:function(e,t,r,n,i,a){return b.ortho(this.array,e,t,r,n,i,a),this._dirty=!0,this},perspective:function(e,t,r,n){return b.perspective(this.array,e,t,r,n),this._dirty=!0,this},rotate:function(e,t){return b.rotate(this.array,this.array,e,t.array),this._dirty=!0,this},rotateX:function(e){return b.rotateX(this.array,this.array,e),this._dirty=!0,this},rotateY:function(e){return b.rotateY(this.array,this.array,e),this._dirty=!0,this},rotateZ:function(e){return b.rotateZ(this.array,this.array,e),this._dirty=!0,this},scale:function(e){return b.scale(this.array,this.array,e.array),this._dirty=!0,this},translate:function(e){return b.translate(this.array,this.array,e.array),this._dirty=!0,this},transpose:function(){return b.transpose(this.array,this.array),this._dirty=!0,this},decomposeMatrix:function(){var e=_.create(),t=_.create(),r=_.create(),n=z.create();return function(i,a,o){var s=this.array;_.set(e,s[0],s[1],s[2]),_.set(t,s[4],s[5],s[6]),_.set(r,s[8],s[9],s[10]);var f=_.length(e),u=_.length(t),l=_.length(r),c=this.determinant();c<0&&(f=-f),i&&i.set(f,u,l),o.set(s[12],s[13],s[14]),z.fromMat4(n,s),n[0]/=f,n[1]/=f,n[2]/=f,n[3]/=u,n[4]/=u,n[5]/=u,n[6]/=l,n[7]/=l,n[8]/=l,R.fromMat3(a.array,n),R.normalize(a.array,a.array),a._dirty=!0,o._dirty=!0}}(),toString:function(){return"["+Array.prototype.join.call(this.array,",")+"]"},toArray:function(){return Array.prototype.slice.call(this.array)}};var rr=Object.defineProperty;if(rr){var Cr=D.prototype;rr(Cr,"z",{get:function(){var e=this.array;return this._axisZ.set(e[8],e[9],e[10]),this._axisZ},set:function(e){var t=this.array;e=e.array,t[8]=e[0],t[9]=e[1],t[10]=e[2],this._dirty=!0}}),rr(Cr,"y",{get:function(){var e=this.array;return this._axisY.set(e[4],e[5],e[6]),this._axisY},set:function(e){var t=this.array;e=e.array,t[4]=e[0],t[5]=e[1],t[6]=e[2],this._dirty=!0}}),rr(Cr,"x",{get:function(){var e=this.array;return this._axisX.set(e[0],e[1],e[2]),this._axisX},set:function(e){var t=this.array;e=e.array,t[0]=e[0],t[1]=e[1],t[2]=e[2],this._dirty=!0}})}D.adjoint=function(e,t){return b.adjoint(e.array,t.array),e._dirty=!0,e};D.copy=function(e,t){return b.copy(e.array,t.array),e._dirty=!0,e};D.determinant=function(e){return b.determinant(e.array)};D.identity=function(e){return b.identity(e.array),e._dirty=!0,e};D.ortho=function(e,t,r,n,i,a,o){return b.ortho(e.array,t,r,n,i,a,o),e._dirty=!0,e};D.perspective=function(e,t,r,n,i){return b.perspective(e.array,t,r,n,i),e._dirty=!0,e};D.lookAt=function(e,t,r,n){return b.lookAt(e.array,t.array,r.array,n.array),e._dirty=!0,e};D.invert=function(e,t){return b.invert(e.array,t.array),e._dirty=!0,e};D.mul=function(e,t,r){return b.mul(e.array,t.array,r.array),e._dirty=!0,e};D.multiply=D.mul;D.fromQuat=function(e,t){return b.fromQuat(e.array,t.array),e._dirty=!0,e};D.fromRotationTranslation=function(e,t,r){return b.fromRotationTranslation(e.array,t.array,r.array),e._dirty=!0,e};D.fromMat2d=function(n,r){n._dirty=!0;var r=r.array,n=n.array;return n[0]=r[0],n[4]=r[2],n[12]=r[4],n[1]=r[1],n[5]=r[3],n[13]=r[5],n};D.rotate=function(e,t,r,n){return b.rotate(e.array,t.array,r,n.array),e._dirty=!0,e};D.rotateX=function(e,t,r){return b.rotateX(e.array,t.array,r),e._dirty=!0,e};D.rotateY=function(e,t,r){return b.rotateY(e.array,t.array,r),e._dirty=!0,e};D.rotateZ=function(e,t,r){return b.rotateZ(e.array,t.array,r),e._dirty=!0,e};D.scale=function(e,t,r){return b.scale(e.array,t.array,r.array),e._dirty=!0,e};D.transpose=function(e,t){return b.transpose(e.array,t.array),e._dirty=!0,e};D.translate=function(e,t,r){return b.translate(e.array,t.array,r.array),e._dirty=!0,e};var $e=_.set,nr=_.copy,xe=function(e,t){this.min=e||new E(1/0,1/0,1/0),this.max=t||new E(-1/0,-1/0,-1/0),this.vertices=null};xe.prototype={constructor:xe,updateFromVertices:function(e){if(e.length>0){var t=this.min,r=this.max,n=t.array,i=r.array;nr(n,e[0]),nr(i,e[0]);for(var a=1;a<e.length;a++){var o=e[a];o[0]<n[0]&&(n[0]=o[0]),o[1]<n[1]&&(n[1]=o[1]),o[2]<n[2]&&(n[2]=o[2]),o[0]>i[0]&&(i[0]=o[0]),o[1]>i[1]&&(i[1]=o[1]),o[2]>i[2]&&(i[2]=o[2])}t._dirty=!0,r._dirty=!0}},union:function(e){var t=this.min,r=this.max;return _.min(t.array,t.array,e.min.array),_.max(r.array,r.array,e.max.array),t._dirty=!0,r._dirty=!0,this},intersection:function(e){var t=this.min,r=this.max;return _.max(t.array,t.array,e.min.array),_.min(r.array,r.array,e.max.array),t._dirty=!0,r._dirty=!0,this},intersectBoundingBox:function(e){var t=this.min.array,r=this.max.array,n=e.min.array,i=e.max.array;return!(t[0]>i[0]||t[1]>i[1]||t[2]>i[2]||r[0]<n[0]||r[1]<n[1]||r[2]<n[2])},containBoundingBox:function(e){var t=this.min.array,r=this.max.array,n=e.min.array,i=e.max.array;return t[0]<=n[0]&&t[1]<=n[1]&&t[2]<=n[2]&&r[0]>=i[0]&&r[1]>=i[1]&&r[2]>=i[2]},containPoint:function(e){var t=this.min.array,r=this.max.array,n=e.array;return t[0]<=n[0]&&t[1]<=n[1]&&t[2]<=n[2]&&r[0]>=n[0]&&r[1]>=n[1]&&r[2]>=n[2]},isFinite:function(){var e=this.min.array,t=this.max.array;return isFinite(e[0])&&isFinite(e[1])&&isFinite(e[2])&&isFinite(t[0])&&isFinite(t[1])&&isFinite(t[2])},applyTransform:function(e){this.transformFrom(this,e)},transformFrom:function(){var e=_.create(),t=_.create(),r=_.create(),n=_.create(),i=_.create(),a=_.create();return function(o,s){var f=o.min.array,u=o.max.array,l=s.array;return e[0]=l[0]*f[0],e[1]=l[1]*f[0],e[2]=l[2]*f[0],t[0]=l[0]*u[0],t[1]=l[1]*u[0],t[2]=l[2]*u[0],r[0]=l[4]*f[1],r[1]=l[5]*f[1],r[2]=l[6]*f[1],n[0]=l[4]*u[1],n[1]=l[5]*u[1],n[2]=l[6]*u[1],i[0]=l[8]*f[2],i[1]=l[9]*f[2],i[2]=l[10]*f[2],a[0]=l[8]*u[2],a[1]=l[9]*u[2],a[2]=l[10]*u[2],f=this.min.array,u=this.max.array,f[0]=Math.min(e[0],t[0])+Math.min(r[0],n[0])+Math.min(i[0],a[0])+l[12],f[1]=Math.min(e[1],t[1])+Math.min(r[1],n[1])+Math.min(i[1],a[1])+l[13],f[2]=Math.min(e[2],t[2])+Math.min(r[2],n[2])+Math.min(i[2],a[2])+l[14],u[0]=Math.max(e[0],t[0])+Math.max(r[0],n[0])+Math.max(i[0],a[0])+l[12],u[1]=Math.max(e[1],t[1])+Math.max(r[1],n[1])+Math.max(i[1],a[1])+l[13],u[2]=Math.max(e[2],t[2])+Math.max(r[2],n[2])+Math.max(i[2],a[2])+l[14],this.min._dirty=!0,this.max._dirty=!0,this}}(),applyProjection:function(e){var t=this.min.array,r=this.max.array,n=e.array,i=t[0],a=t[1],o=t[2],s=r[0],f=r[1],u=t[2],l=r[0],c=r[1],d=r[2];if(n[15]===1)t[0]=n[0]*i+n[12],t[1]=n[5]*a+n[13],r[2]=n[10]*o+n[14],r[0]=n[0]*l+n[12],r[1]=n[5]*c+n[13],t[2]=n[10]*d+n[14];else{var h=-1/o;t[0]=n[0]*i*h,t[1]=n[5]*a*h,r[2]=(n[10]*o+n[14])*h,h=-1/u,r[0]=n[0]*s*h,r[1]=n[5]*f*h,h=-1/d,t[2]=(n[10]*d+n[14])*h}return this.min._dirty=!0,this.max._dirty=!0,this},updateVertices:function(){var e=this.vertices;if(!e){e=[];for(var t=0;t<8;t++)e[t]=_.fromValues(0,0,0);this.vertices=e}var r=this.min.array,n=this.max.array;return $e(e[0],r[0],r[1],r[2]),$e(e[1],r[0],n[1],r[2]),$e(e[2],n[0],r[1],r[2]),$e(e[3],n[0],n[1],r[2]),$e(e[4],r[0],r[1],n[2]),$e(e[5],r[0],n[1],n[2]),$e(e[6],n[0],r[1],n[2]),$e(e[7],n[0],n[1],n[2]),this},copy:function(e){var t=this.min,r=this.max;return nr(t.array,e.min.array),nr(r.array,e.max.array),t._dirty=!0,r._dirty=!0,this},clone:function(){var e=new xe;return e.copy(this),e}};var Fo=0,Xe=we.extend({name:"",position:null,rotation:null,scale:null,worldTransform:null,localTransform:null,autoUpdateLocalTransform:!0,_parent:null,_scene:null,_needsUpdateWorldTransform:!0,_inIterating:!1,__depth:0},function(){this.name||(this.name=(this.type||"NODE")+"_"+Fo++),this.position||(this.position=new E),this.rotation||(this.rotation=new $),this.scale||(this.scale=new E(1,1,1)),this.worldTransform=new D,this.localTransform=new D,this._children=[]},{target:null,invisible:!1,isSkinnedMesh:function(){return!1},isRenderable:function(){return!1},setName:function(e){var t=this._scene;if(t){var r=t._nodeRepository;delete r[this.name],r[e]=this}this.name=e},add:function(e){var t=e._parent;if(t!==this){t&&t.remove(e),e._parent=this,this._children.push(e);var r=this._scene;r&&r!==e.scene&&e.traverse(this._addSelfToScene,this),e._needsUpdateWorldTransform=!0}},remove:function(e){var t=this._children,r=t.indexOf(e);r<0||(t.splice(r,1),e._parent=null,this._scene&&e.traverse(this._removeSelfFromScene,this))},removeAll:function(){for(var e=this._children,t=0;t<e.length;t++)e[t]._parent=null,this._scene&&e[t].traverse(this._removeSelfFromScene,this);this._children=[]},getScene:function(){return this._scene},getParent:function(){return this._parent},_removeSelfFromScene:function(e){e._scene.removeFromScene(e),e._scene=null},_addSelfToScene:function(e){this._scene.addToScene(e),e._scene=this._scene},isAncestor:function(e){for(var t=e._parent;t;){if(t===this)return!0;t=t._parent}return!1},children:function(){return this._children.slice()},childAt:function(e){return this._children[e]},getChildByName:function(e){for(var t=this._children,r=0;r<t.length;r++)if(t[r].name===e)return t[r]},getDescendantByName:function(e){for(var t=this._children,r=0;r<t.length;r++){var n=t[r];if(n.name===e)return n;var i=n.getDescendantByName(e);if(i)return i}},queryNode:function(e){if(e){for(var t=e.split("/"),r=this,n=0;n<t.length;n++){var i=t[n];if(i){for(var a=!1,o=r._children,s=0;s<o.length;s++){var f=o[s];if(f.name===i){r=f,a=!0;break}}if(!a)return}}return r}},getPath:function(e){if(!this._parent)return"/";for(var t=this._parent,r=this.name;t._parent&&(r=t.name+"/"+r,t._parent!=e);)t=t._parent;return!t._parent&&e?null:r},traverse:function(e,t){e.call(t,this);for(var r=this._children,n=0,i=r.length;n<i;n++)r[n].traverse(e,t)},eachChild:function(e,t){for(var r=this._children,n=0,i=r.length;n<i;n++){var a=r[n];e.call(t,a,n)}},setLocalTransform:function(e){b.copy(this.localTransform.array,e.array),this.decomposeLocalTransform()},decomposeLocalTransform:function(e){var t=e?null:this.scale;this.localTransform.decomposeMatrix(t,this.rotation,this.position)},setWorldTransform:function(e){b.copy(this.worldTransform.array,e.array),this.decomposeWorldTransform()},decomposeWorldTransform:function(){var e=b.create();return function(t){var r=this.localTransform,n=this.worldTransform;this._parent?(b.invert(e,this._parent.worldTransform.array),b.multiply(r.array,e,n.array)):b.copy(r.array,n.array);var i=t?null:this.scale;r.decomposeMatrix(i,this.rotation,this.position)}}(),transformNeedsUpdate:function(){return this.position._dirty||this.rotation._dirty||this.scale._dirty},updateLocalTransform:function(){var e=this.position,t=this.rotation,r=this.scale;if(this.transformNeedsUpdate()){var n=this.localTransform.array;b.fromRotationTranslation(n,t.array,e.array),b.scale(n,n,r.array),t._dirty=!1,r._dirty=!1,e._dirty=!1,this._needsUpdateWorldTransform=!0}},_updateWorldTransformTopDown:function(){var e=this.localTransform.array,t=this.worldTransform.array;this._parent?b.multiplyAffine(t,this._parent.worldTransform.array,e):b.copy(t,e)},updateWorldTransform:function(){for(var e=this;e&&e.getParent()&&e.getParent().transformNeedsUpdate();)e=e.getParent();e.update()},update:function(e){this.autoUpdateLocalTransform?this.updateLocalTransform():e=!0,(e||this._needsUpdateWorldTransform)&&(this._updateWorldTransformTopDown(),e=!0,this._needsUpdateWorldTransform=!1);for(var t=this._children,r=0,n=t.length;r<n;r++)t[r].update(e)},getBoundingBox:function(){function e(i){return!i.invisible&&i.geometry}var t=new xe,r=new D,n=new D;return function(i,a){return a=a||new xe,this._parent?D.invert(n,this._parent.worldTransform):D.identity(n),this.traverse(function(o){o.geometry&&o.geometry.boundingBox&&(t.copy(o.geometry.boundingBox),D.multiply(r,n,o.worldTransform),t.applyTransform(r),a.union(t))},this,e),a}}(),getWorldPosition:function(e){this.transformNeedsUpdate()&&this.updateWorldTransform();var t=this.worldTransform.array;if(e){var r=e.array;return r[0]=t[12],r[1]=t[13],r[2]=t[14],e}else return new E(t[12],t[13],t[14])},clone:function(){var e=new this.constructor,t=this._children;e.setName(this.name),e.position.copy(this.position),e.rotation.copy(this.rotation),e.scale.copy(this.scale);for(var r=0;r<t.length;r++)e.add(t[r].clone());return e},rotateAround:function(){var e=new E,t=new D;return function(r,n,i){e.copy(this.position).subtract(r);var a=this.localTransform;a.identity(),a.translate(r),a.rotate(i,n),t.fromRotationTranslation(this.rotation,e),a.multiply(t),a.scale(this.scale),this.decomposeLocalTransform(),this._needsUpdateWorldTransform=!0}}(),lookAt:function(){var e=new D;return function(t,r){e.lookAt(this.position,t,r||this.localTransform.y).invert(),this.setLocalTransform(e),this.target=t}}()});const w={DEPTH_BUFFER_BIT:256,STENCIL_BUFFER_BIT:1024,COLOR_BUFFER_BIT:16384,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,STREAM_DRAW:35040,STATIC_DRAW:35044,DYNAMIC_DRAW:35048,FRONT:1028,BACK:1029,FRONT_AND_BACK:1032,CW:2304,CCW:2305,BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,INT:5124,UNSIGNED_INT:5125,FLOAT:5126,DEPTH_COMPONENT:6402,ALPHA:6406,RGB:6407,RGBA:6408,LUMINANCE:6409,LUMINANCE_ALPHA:6410,NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987,TEXTURE_2D:3553,TEXTURE_CUBE_MAP:34067,REPEAT:10497,CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,FRAMEBUFFER:36160,RENDERBUFFER:36161,DEPTH_STENCIL:34041,COLOR_ATTACHMENT0:36064,DEPTH_ATTACHMENT:36096,STENCIL_ATTACHMENT:36128,DEPTH_STENCIL_ATTACHMENT:33306};var Me=Xe.extend({material:null,geometry:null,mode:w.TRIANGLES,_renderInfo:null},{__program:null,lightGroup:0,renderOrder:0,culling:!0,cullFace:w.BACK,frontFace:w.CCW,frustumCulling:!0,receiveShadow:!0,castShadow:!0,ignorePicking:!1,ignorePreZ:!1,ignoreGBuffer:!1,isRenderable:function(){return this.geometry&&this.material&&this.material.shader&&!this.invisible&&this.geometry.vertexCount>0},beforeRender:function(e){},afterRender:function(e,t){},getBoundingBox:function(e,t){return t=Xe.prototype.getBoundingBox.call(this,e,t),this.geometry&&this.geometry.boundingBox&&t.union(this.geometry.boundingBox),t},clone:function(){var e=["castShadow","receiveShadow","mode","culling","cullFace","frontFace","frustumCulling","renderOrder","lineWidth","ignorePicking","ignorePreZ","ignoreGBuffer"];return function(){var t=Xe.prototype.clone.call(this);t.geometry=this.geometry,t.material=this.material;for(var r=0;r<e.length;r++){var n=e[r];t[n]!==this[n]&&(t[n]=this[n])}return t}}()});Me.POINTS=w.POINTS;Me.LINES=w.LINES;Me.LINE_LOOP=w.LINE_LOOP;Me.LINE_STRIP=w.LINE_STRIP;Me.TRIANGLES=w.TRIANGLES;Me.TRIANGLE_STRIP=w.TRIANGLE_STRIP;Me.TRIANGLE_FAN=w.TRIANGLE_FAN;Me.BACK=w.BACK;Me.FRONT=w.FRONT;Me.FRONT_AND_BACK=w.FRONT_AND_BACK;Me.CW=w.CW;Me.CCW=w.CCW;var Pe=Me.extend({skeleton:null,joints:null},function(){this.joints||(this.joints=[])},{offsetMatrix:null,isInstancedMesh:function(){return!1},isSkinnedMesh:function(){return!!(this.skeleton&&this.joints&&this.joints.length>0)},clone:function(){var e=Me.prototype.clone.call(this);return e.skeleton=this.skeleton,this.joints&&(e.joints=this.joints.slice()),e}});Pe.POINTS=w.POINTS;Pe.LINES=w.LINES;Pe.LINE_LOOP=w.LINE_LOOP;Pe.LINE_STRIP=w.LINE_STRIP;Pe.TRIANGLES=w.TRIANGLES;Pe.TRIANGLE_STRIP=w.TRIANGLE_STRIP;Pe.TRIANGLE_FAN=w.TRIANGLE_FAN;Pe.BACK=w.BACK;Pe.FRONT=w.FRONT;Pe.FRONT_AND_BACK=w.FRONT_AND_BACK;Pe.CW=w.CW;Pe.CCW=w.CCW;var Cn=["OES_texture_float","OES_texture_half_float","OES_texture_float_linear","OES_texture_half_float_linear","OES_standard_derivatives","OES_vertex_array_object","OES_element_index_uint","WEBGL_compressed_texture_s3tc","WEBGL_depth_texture","EXT_texture_filter_anisotropic","EXT_shader_texture_lod","WEBGL_draw_buffers","EXT_frag_depth","EXT_sRGB","ANGLE_instanced_arrays"],Mn=["MAX_TEXTURE_SIZE","MAX_CUBE_MAP_TEXTURE_SIZE"];function Uo(e){for(var t={},r={},n=0;n<Cn.length;n++){var i=Cn[n];o(i)}for(var n=0;n<Mn.length;n++){var a=Mn[n];r[a]=e.getParameter(e[a])}this.getExtension=function(s){return s in t||o(s),t[s]},this.getParameter=function(s){return r[s]};function o(s){if(e.getExtension){var f=e.getExtension(s);f||(f=e.getExtension("MOZ_"+s)),f||(f=e.getExtension("WEBKIT_"+s)),t[s]=f}}}function zo(e){var t=new XMLHttpRequest;t.open("get",e.url),t.responseType=e.responseType||"text",e.onprogress&&(t.onprogress=function(r){if(r.lengthComputable){var n=r.loaded/r.total;e.onprogress(n,r.loaded,r.total)}else e.onprogress(null)}),t.onload=function(r){t.status>=400?e.onerror&&e.onerror():e.onload&&e.onload(t.response)},e.onerror&&(t.onerror=e.onerror),t.send(null)}const Ho={get:zo};var Mr,Q={};Q.supportWebGL=function(){if(Mr==null)try{var e=document.createElement("canvas"),t=e.getContext("webgl")||e.getContext("experimental-webgl");if(!t)throw new Error}catch{Mr=!1}return Mr};Q.Int8Array=typeof Int8Array>"u"?Array:Int8Array;Q.Uint8Array=typeof Uint8Array>"u"?Array:Uint8Array;Q.Uint16Array=typeof Uint16Array>"u"?Array:Uint16Array;Q.Uint32Array=typeof Uint32Array>"u"?Array:Uint32Array;Q.Int16Array=typeof Int16Array>"u"?Array:Int16Array;Q.Float32Array=typeof Float32Array>"u"?Array:Float32Array;Q.Float64Array=typeof Float64Array>"u"?Array:Float64Array;var lt={};typeof window<"u"?lt=window:typeof global<"u"&&(lt=global);Q.requestAnimationFrame=lt.requestAnimationFrame||lt.msRequestAnimationFrame||lt.mozRequestAnimationFrame||lt.webkitRequestAnimationFrame||function(e){setTimeout(e,16)};Q.createCanvas=function(){return document.createElement("canvas")};Q.createImage=function(){return new lt.Image};Q.request={get:Ho.get};Q.addEventListener=function(e,t,r,n){e.addEventListener(t,r,n)};Q.removeEventListener=function(e,t,r){e.removeEventListener(t,r)};var _e=function(){this.head=null,this.tail=null,this._length=0};_e.prototype.insert=function(e){var t=new _e.Entry(e);return this.insertEntry(t),t};_e.prototype.insertAt=function(e,t){if(!(e<0)){for(var r=this.head,n=0;r&&n!=e;)r=r.next,n++;if(r){var i=new _e.Entry(t),a=r.prev;a?(a.next=i,i.prev=a):this.head=i,i.next=r,r.prev=i}else this.insert(t)}};_e.prototype.insertBeforeEntry=function(e,t){var r=new _e.Entry(e),n=t.prev;n?(n.next=r,r.prev=n):this.head=r,r.next=t,t.prev=r,this._length++};_e.prototype.insertEntry=function(e){this.head?(this.tail.next=e,e.prev=this.tail,this.tail=e):this.head=this.tail=e,this._length++};_e.prototype.remove=function(e){var t=e.prev,r=e.next;t?t.next=r:this.head=r,r?r.prev=t:this.tail=t,e.next=e.prev=null,this._length--};_e.prototype.removeAt=function(e){if(!(e<0)){for(var t=this.head,r=0;t&&r!=e;)t=t.next,r++;if(t)return this.remove(t),t.value}};_e.prototype.getHead=function(){if(this.head)return this.head.value};_e.prototype.getTail=function(){if(this.tail)return this.tail.value};_e.prototype.getAt=function(e){if(!(e<0)){for(var t=this.head,r=0;t&&r!=e;)t=t.next,r++;return t.value}};_e.prototype.indexOf=function(e){for(var t=this.head,r=0;t;){if(t.value===e)return r;t=t.next,r++}};_e.prototype.length=function(){return this._length};_e.prototype.isEmpty=function(){return this._length===0};_e.prototype.forEach=function(e,t){for(var r=this.head,n=0,i=typeof t<"u";r;)i?e.call(t,r.value,n):e(r.value,n),r=r.next,n++};_e.prototype.clear=function(){this.tail=this.head=null,this._length=0};_e.Entry=function(e){this.value=e,this.next=null,this.prev=null};var vt=function(e){this._list=new _e,this._map={},this._maxSize=e||10};vt.prototype.setMaxSize=function(e){this._maxSize=e};vt.prototype.put=function(e,t){if(!this._map.hasOwnProperty(e)){var r=this._list.length();if(r>=this._maxSize&&r>0){var n=this._list.head;this._list.remove(n),delete this._map[n.key]}var i=this._list.insert(t);i.key=e,this._map[e]=i}};vt.prototype.get=function(e){var t=this._map[e];if(this._map.hasOwnProperty(e))return t!==this._list.tail&&(this._list.remove(t),this._list.insertEntry(t)),t.value};vt.prototype.remove=function(e){var t=this._map[e];typeof t<"u"&&(delete this._map[e],this._list.remove(t))};vt.prototype.clear=function(){this._list.clear(),this._map={}};var oe={},Ln={transparent:[0,0,0,0],aliceblue:[240,248,255,1],antiquewhite:[250,235,215,1],aqua:[0,255,255,1],aquamarine:[127,255,212,1],azure:[240,255,255,1],beige:[245,245,220,1],bisque:[255,228,196,1],black:[0,0,0,1],blanchedalmond:[255,235,205,1],blue:[0,0,255,1],blueviolet:[138,43,226,1],brown:[165,42,42,1],burlywood:[222,184,135,1],cadetblue:[95,158,160,1],chartreuse:[127,255,0,1],chocolate:[210,105,30,1],coral:[255,127,80,1],cornflowerblue:[100,149,237,1],cornsilk:[255,248,220,1],crimson:[220,20,60,1],cyan:[0,255,255,1],darkblue:[0,0,139,1],darkcyan:[0,139,139,1],darkgoldenrod:[184,134,11,1],darkgray:[169,169,169,1],darkgreen:[0,100,0,1],darkgrey:[169,169,169,1],darkkhaki:[189,183,107,1],darkmagenta:[139,0,139,1],darkolivegreen:[85,107,47,1],darkorange:[255,140,0,1],darkorchid:[153,50,204,1],darkred:[139,0,0,1],darksalmon:[233,150,122,1],darkseagreen:[143,188,143,1],darkslateblue:[72,61,139,1],darkslategray:[47,79,79,1],darkslategrey:[47,79,79,1],darkturquoise:[0,206,209,1],darkviolet:[148,0,211,1],deeppink:[255,20,147,1],deepskyblue:[0,191,255,1],dimgray:[105,105,105,1],dimgrey:[105,105,105,1],dodgerblue:[30,144,255,1],firebrick:[178,34,34,1],floralwhite:[255,250,240,1],forestgreen:[34,139,34,1],fuchsia:[255,0,255,1],gainsboro:[220,220,220,1],ghostwhite:[248,248,255,1],gold:[255,215,0,1],goldenrod:[218,165,32,1],gray:[128,128,128,1],green:[0,128,0,1],greenyellow:[173,255,47,1],grey:[128,128,128,1],honeydew:[240,255,240,1],hotpink:[255,105,180,1],indianred:[205,92,92,1],indigo:[75,0,130,1],ivory:[255,255,240,1],khaki:[240,230,140,1],lavender:[230,230,250,1],lavenderblush:[255,240,245,1],lawngreen:[124,252,0,1],lemonchiffon:[255,250,205,1],lightblue:[173,216,230,1],lightcoral:[240,128,128,1],lightcyan:[224,255,255,1],lightgoldenrodyellow:[250,250,210,1],lightgray:[211,211,211,1],lightgreen:[144,238,144,1],lightgrey:[211,211,211,1],lightpink:[255,182,193,1],lightsalmon:[255,160,122,1],lightseagreen:[32,178,170,1],lightskyblue:[135,206,250,1],lightslategray:[119,136,153,1],lightslategrey:[119,136,153,1],lightsteelblue:[176,196,222,1],lightyellow:[255,255,224,1],lime:[0,255,0,1],limegreen:[50,205,50,1],linen:[250,240,230,1],magenta:[255,0,255,1],maroon:[128,0,0,1],mediumaquamarine:[102,205,170,1],mediumblue:[0,0,205,1],mediumorchid:[186,85,211,1],mediumpurple:[147,112,219,1],mediumseagreen:[60,179,113,1],mediumslateblue:[123,104,238,1],mediumspringgreen:[0,250,154,1],mediumturquoise:[72,209,204,1],mediumvioletred:[199,21,133,1],midnightblue:[25,25,112,1],mintcream:[245,255,250,1],mistyrose:[255,228,225,1],moccasin:[255,228,181,1],navajowhite:[255,222,173,1],navy:[0,0,128,1],oldlace:[253,245,230,1],olive:[128,128,0,1],olivedrab:[107,142,35,1],orange:[255,165,0,1],orangered:[255,69,0,1],orchid:[218,112,214,1],palegoldenrod:[238,232,170,1],palegreen:[152,251,152,1],paleturquoise:[175,238,238,1],palevioletred:[219,112,147,1],papayawhip:[255,239,213,1],peachpuff:[255,218,185,1],peru:[205,133,63,1],pink:[255,192,203,1],plum:[221,160,221,1],powderblue:[176,224,230,1],purple:[128,0,128,1],red:[255,0,0,1],rosybrown:[188,143,143,1],royalblue:[65,105,225,1],saddlebrown:[139,69,19,1],salmon:[250,128,114,1],sandybrown:[244,164,96,1],seagreen:[46,139,87,1],seashell:[255,245,238,1],sienna:[160,82,45,1],silver:[192,192,192,1],skyblue:[135,206,235,1],slateblue:[106,90,205,1],slategray:[112,128,144,1],slategrey:[112,128,144,1],snow:[255,250,250,1],springgreen:[0,255,127,1],steelblue:[70,130,180,1],tan:[210,180,140,1],teal:[0,128,128,1],thistle:[216,191,216,1],tomato:[255,99,71,1],turquoise:[64,224,208,1],violet:[238,130,238,1],wheat:[245,222,179,1],white:[255,255,255,1],whitesmoke:[245,245,245,1],yellow:[255,255,0,1],yellowgreen:[154,205,50,1]};function He(e){return e=Math.round(e),e<0?0:e>255?255:e}function Go(e){return e=Math.round(e),e<0?0:e>360?360:e}function Wt(e){return e<0?0:e>1?1:e}function Lr(e){return e.length&&e.charAt(e.length-1)==="%"?He(parseFloat(e)/100*255):He(parseInt(e,10))}function St(e){return e.length&&e.charAt(e.length-1)==="%"?Wt(parseFloat(e)/100):Wt(parseFloat(e))}function Pr(e,t,r){return r<0?r+=1:r>1&&(r-=1),r*6<1?e+(t-e)*r*6:r*2<1?t:r*3<2?e+(t-e)*(2/3-r)*6:e}function tt(e,t,r){return e+(t-e)*r}function ze(e,t,r,n,i){return e[0]=t,e[1]=r,e[2]=n,e[3]=i,e}function Qr(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e}var bi=new vt(20),ir=null;function _t(e,t){ir&&Qr(ir,t),ir=bi.put(e,ir||t.slice())}oe.parse=function(e,t){if(e){t=t||[];var r=bi.get(e);if(r)return Qr(t,r);e=e+"";var n=e.replace(/ /g,"").toLowerCase();if(n in Ln)return Qr(t,Ln[n]),_t(e,t),t;if(n.charAt(0)==="#"){if(n.length===4){var i=parseInt(n.substr(1),16);if(!(i>=0&&i<=4095)){ze(t,0,0,0,1);return}return ze(t,(i&3840)>>4|(i&3840)>>8,i&240|(i&240)>>4,i&15|(i&15)<<4,1),_t(e,t),t}else if(n.length===7){var i=parseInt(n.substr(1),16);if(!(i>=0&&i<=16777215)){ze(t,0,0,0,1);return}return ze(t,(i&16711680)>>16,(i&65280)>>8,i&255,1),_t(e,t),t}return}var a=n.indexOf("("),o=n.indexOf(")");if(a!==-1&&o+1===n.length){var s=n.substr(0,a),f=n.substr(a+1,o-(a+1)).split(","),u=1;switch(s){case"rgba":if(f.length!==4){ze(t,0,0,0,1);return}u=St(f.pop());case"rgb":if(f.length!==3){ze(t,0,0,0,1);return}return ze(t,Lr(f[0]),Lr(f[1]),Lr(f[2]),u),_t(e,t),t;case"hsla":if(f.length!==4){ze(t,0,0,0,1);return}return f[3]=St(f[3]),Jr(f,t),_t(e,t),t;case"hsl":if(f.length!==3){ze(t,0,0,0,1);return}return Jr(f,t),_t(e,t),t;default:return}}ze(t,0,0,0,1)}};oe.parseToFloat=function(e,t){if(t=oe.parse(e,t),!!t)return t[0]/=255,t[1]/=255,t[2]/=255,t};function Jr(e,t){var r=(parseFloat(e[0])%360+360)%360/360,n=St(e[1]),i=St(e[2]),a=i<=.5?i*(n+1):i+n-i*n,o=i*2-a;return t=t||[],ze(t,He(Pr(o,a,r+1/3)*255),He(Pr(o,a,r)*255),He(Pr(o,a,r-1/3)*255),1),e.length===4&&(t[3]=e[3]),t}function Vo(e){if(e){var t=e[0]/255,r=e[1]/255,n=e[2]/255,i=Math.min(t,r,n),a=Math.max(t,r,n),o=a-i,s=(a+i)/2,f,u;if(o===0)f=0,u=0;else{s<.5?u=o/(a+i):u=o/(2-a-i);var l=((a-t)/6+o/2)/o,c=((a-r)/6+o/2)/o,d=((a-n)/6+o/2)/o;t===a?f=d-c:r===a?f=1/3+l-d:n===a&&(f=2/3+c-l),f<0&&(f+=1),f>1&&(f-=1)}var h=[f*360,u,s];return e[3]!=null&&h.push(e[3]),h}}oe.lift=function(e,t){var r=oe.parse(e);if(r){for(var n=0;n<3;n++)t<0?r[n]=r[n]*(1-t)|0:r[n]=(255-r[n])*t+r[n]|0;return oe.stringify(r,r.length===4?"rgba":"rgb")}};oe.toHex=function(e){var t=oe.parse(e);if(t)return((1<<24)+(t[0]<<16)+(t[1]<<8)+ +t[2]).toString(16).slice(1)};oe.fastLerp=function(e,t,r){if(!(!(t&&t.length)||!(e>=0&&e<=1))){r=r||[];var n=e*(t.length-1),i=Math.floor(n),a=Math.ceil(n),o=t[i],s=t[a],f=n-i;return r[0]=He(tt(o[0],s[0],f)),r[1]=He(tt(o[1],s[1],f)),r[2]=He(tt(o[2],s[2],f)),r[3]=Wt(tt(o[3],s[3],f)),r}};oe.fastMapToColor=oe.fastLerp;oe.lerp=function(e,t,r){if(!(!(t&&t.length)||!(e>=0&&e<=1))){var n=e*(t.length-1),i=Math.floor(n),a=Math.ceil(n),o=oe.parse(t[i]),s=oe.parse(t[a]),f=n-i,u=oe.stringify([He(tt(o[0],s[0],f)),He(tt(o[1],s[1],f)),He(tt(o[2],s[2],f)),Wt(tt(o[3],s[3],f))],"rgba");return r?{color:u,leftIndex:i,rightIndex:a,value:n}:u}};oe.mapToColor=oe.lerp;oe.modifyHSL=function(e,t,r,n){if(e=oe.parse(e),e)return e=Vo(e),t!=null&&(e[0]=Go(t)),r!=null&&(e[1]=St(r)),n!=null&&(e[2]=St(n)),oe.stringify(Jr(e),"rgba")};oe.modifyAlpha=function(e,t){if(e=oe.parse(e),e&&t!=null)return e[3]=Wt(t),oe.stringify(e,"rgba")};oe.stringify=function(e,t){if(!(!e||!e.length)){var r=e[0]+","+e[1]+","+e[2];return(t==="rgba"||t==="hsva"||t==="hsla")&&(r+=","+e[3]),t+"("+r+")"}};var ko=oe.parseToFloat,Nr={};function Pn(e){var t=Object.keys(e);t.sort();for(var r=[],n=0;n<t.length;n++){var i=t[n],a=e[i];a===null?r.push(i):r.push(i+" "+a.toString())}return r.join(`
`)}function Wo(e,t,r){r.sort();for(var n=[],i=0;i<r.length;i++){var a=r[i];n.push(a)}var o=Pn(e)+`
`+Pn(t)+`
`+n.join(`
`);if(Nr[o])return Nr[o];var s=le.genGUID();return Nr[o]=s,s}var Ke=we.extend(function(){return{name:"",depthTest:!0,depthMask:!0,transparent:!1,blend:null,autoUpdateTextureStatus:!0,uniforms:{},vertexDefines:{},fragmentDefines:{},_textureStatus:{},_enabledUniforms:null}},function(){this.name||(this.name="MATERIAL_"+this.__uid__),this.shader&&this.attachShader(this.shader,!0)},{precision:"highp",setUniform:function(e,t){t===void 0&&console.warn('Uniform value "'+e+'" is undefined');var r=this.uniforms[e];r&&(typeof t=="string"&&(t=ko(t)||t),r.value=t,this.autoUpdateTextureStatus&&r.type==="t"&&(t?this.enableTexture(e):this.disableTexture(e)))},setUniforms:function(e){for(var t in e){var r=e[t];this.setUniform(t,r)}},isUniformEnabled:function(e){return this._enabledUniforms.indexOf(e)>=0},getEnabledUniforms:function(){return this._enabledUniforms},getTextureUniforms:function(){return this._textureUniforms},set:function(e,t){if(typeof e=="object")for(var r in e){var n=e[r];this.setUniform(r,n)}else this.setUniform(e,t)},get:function(e){var t=this.uniforms[e];if(t)return t.value},attachShader:function(e,t){var r=this.uniforms;this.uniforms=e.createUniforms(),this.shader=e;var n=this.uniforms;this._enabledUniforms=Object.keys(n),this._enabledUniforms.sort(),this._textureUniforms=this._enabledUniforms.filter(function(u){var l=this.uniforms[u].type;return l==="t"||l==="tv"},this);var i=this.vertexDefines,a=this.fragmentDefines;if(this.vertexDefines=le.clone(e.vertexDefines),this.fragmentDefines=le.clone(e.fragmentDefines),t){for(var o in r)n[o]&&(n[o].value=r[o].value);le.defaults(this.vertexDefines,i),le.defaults(this.fragmentDefines,a)}var s={};for(var f in e.textures)s[f]={shaderType:e.textures[f].shaderType,type:e.textures[f].type,enabled:t&&this._textureStatus[f]?this._textureStatus[f].enabled:!1};this._textureStatus=s,this._programKey=""},clone:function(){var e=new this.constructor({name:this.name,shader:this.shader});for(var t in this.uniforms)e.uniforms[t].value=this.uniforms[t].value;return e.depthTest=this.depthTest,e.depthMask=this.depthMask,e.transparent=this.transparent,e.blend=this.blend,e.vertexDefines=le.clone(this.vertexDefines),e.fragmentDefines=le.clone(this.fragmentDefines),e.enableTexture(this.getEnabledTextures()),e.precision=this.precision,e},define:function(e,t,r){var n=this.vertexDefines,i=this.fragmentDefines;e!=="vertex"&&e!=="fragment"&&e!=="both"&&arguments.length<3&&(r=t,t=e,e="both"),r=r??null,(e==="vertex"||e==="both")&&n[t]!==r&&(n[t]=r,this._programKey=""),(e==="fragment"||e==="both")&&i[t]!==r&&(i[t]=r,e!=="both"&&(this._programKey=""))},undefine:function(e,t){e!=="vertex"&&e!=="fragment"&&e!=="both"&&arguments.length<2&&(t=e,e="both"),(e==="vertex"||e==="both")&&this.isDefined("vertex",t)&&(delete this.vertexDefines[t],this._programKey=""),(e==="fragment"||e==="both")&&this.isDefined("fragment",t)&&(delete this.fragmentDefines[t],e!=="both"&&(this._programKey=""))},isDefined:function(e,t){switch(e){case"vertex":return this.vertexDefines[t]!==void 0;case"fragment":return this.fragmentDefines[t]!==void 0}},getDefine:function(e,t){switch(e){case"vertex":return this.vertexDefines[t];case"fragment":return this.fragmentDefines[t]}},enableTexture:function(e){if(Array.isArray(e)){for(var t=0;t<e.length;t++)this.enableTexture(e[t]);return}var r=this._textureStatus[e];if(r){var n=r.enabled;n||(r.enabled=!0,this._programKey="")}},enableTexturesAll:function(){var e=this._textureStatus;for(var t in e)e[t].enabled=!0;this._programKey=""},disableTexture:function(e){if(Array.isArray(e)){for(var t=0;t<e.length;t++)this.disableTexture(e[t]);return}var r=this._textureStatus[e];if(r){var n=!r.enabled;n||(r.enabled=!1,this._programKey="")}},disableTexturesAll:function(){var e=this._textureStatus;for(var t in e)e[t].enabled=!1;this._programKey=""},isTextureEnabled:function(e){var t=this._textureStatus;return!!t[e]&&t[e].enabled},getEnabledTextures:function(){var e=[],t=this._textureStatus;for(var r in t)t[r].enabled&&e.push(r);return e},dirtyDefines:function(){this._programKey=""},getProgramKey:function(){return this._programKey||(this._programKey=Wo(this.vertexDefines,this.fragmentDefines,this.getEnabledTextures())),this._programKey}}),M={};M.create=function(){var e=new Te(2);return e[0]=0,e[1]=0,e};M.clone=function(e){var t=new Te(2);return t[0]=e[0],t[1]=e[1],t};M.fromValues=function(e,t){var r=new Te(2);return r[0]=e,r[1]=t,r};M.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e};M.set=function(e,t,r){return e[0]=t,e[1]=r,e};M.add=function(e,t,r){return e[0]=t[0]+r[0],e[1]=t[1]+r[1],e};M.subtract=function(e,t,r){return e[0]=t[0]-r[0],e[1]=t[1]-r[1],e};M.sub=M.subtract;M.multiply=function(e,t,r){return e[0]=t[0]*r[0],e[1]=t[1]*r[1],e};M.mul=M.multiply;M.divide=function(e,t,r){return e[0]=t[0]/r[0],e[1]=t[1]/r[1],e};M.div=M.divide;M.min=function(e,t,r){return e[0]=Math.min(t[0],r[0]),e[1]=Math.min(t[1],r[1]),e};M.max=function(e,t,r){return e[0]=Math.max(t[0],r[0]),e[1]=Math.max(t[1],r[1]),e};M.scale=function(e,t,r){return e[0]=t[0]*r,e[1]=t[1]*r,e};M.scaleAndAdd=function(e,t,r,n){return e[0]=t[0]+r[0]*n,e[1]=t[1]+r[1]*n,e};M.distance=function(e,t){var r=t[0]-e[0],n=t[1]-e[1];return Math.sqrt(r*r+n*n)};M.dist=M.distance;M.squaredDistance=function(e,t){var r=t[0]-e[0],n=t[1]-e[1];return r*r+n*n};M.sqrDist=M.squaredDistance;M.length=function(e){var t=e[0],r=e[1];return Math.sqrt(t*t+r*r)};M.len=M.length;M.squaredLength=function(e){var t=e[0],r=e[1];return t*t+r*r};M.sqrLen=M.squaredLength;M.negate=function(e,t){return e[0]=-t[0],e[1]=-t[1],e};M.inverse=function(e,t){return e[0]=1/t[0],e[1]=1/t[1],e};M.normalize=function(e,t){var r=t[0],n=t[1],i=r*r+n*n;return i>0&&(i=1/Math.sqrt(i),e[0]=t[0]*i,e[1]=t[1]*i),e};M.dot=function(e,t){return e[0]*t[0]+e[1]*t[1]};M.cross=function(e,t,r){var n=t[0]*r[1]-t[1]*r[0];return e[0]=e[1]=0,e[2]=n,e};M.lerp=function(e,t,r,n){var i=t[0],a=t[1];return e[0]=i+n*(r[0]-i),e[1]=a+n*(r[1]-a),e};M.random=function(e,t){t=t||1;var r=GLMAT_RANDOM()*2*Math.PI;return e[0]=Math.cos(r)*t,e[1]=Math.sin(r)*t,e};M.transformMat2=function(e,t,r){var n=t[0],i=t[1];return e[0]=r[0]*n+r[2]*i,e[1]=r[1]*n+r[3]*i,e};M.transformMat2d=function(e,t,r){var n=t[0],i=t[1];return e[0]=r[0]*n+r[2]*i+r[4],e[1]=r[1]*n+r[3]*i+r[5],e};M.transformMat3=function(e,t,r){var n=t[0],i=t[1];return e[0]=r[0]*n+r[3]*i+r[6],e[1]=r[1]*n+r[4]*i+r[7],e};M.transformMat4=function(e,t,r){var n=t[0],i=t[1];return e[0]=r[0]*n+r[4]*i+r[12],e[1]=r[1]*n+r[5]*i+r[13],e};M.forEach=function(){var e=M.create();return function(t,r,n,i,a,o){var s,f;for(r||(r=2),n||(n=0),i?f=Math.min(i*r+n,t.length):f=t.length,s=n;s<f;s+=r)e[0]=t[s],e[1]=t[s+1],a(e,e,o),t[s]=e[0],t[s+1]=e[1];return t}}();var G=function(e,t){e=e||0,t=t||0,this.array=M.fromValues(e,t),this._dirty=!0};G.prototype={constructor:G,add:function(e){return M.add(this.array,this.array,e.array),this._dirty=!0,this},set:function(e,t){return this.array[0]=e,this.array[1]=t,this._dirty=!0,this},setArray:function(e){return this.array[0]=e[0],this.array[1]=e[1],this._dirty=!0,this},clone:function(){return new G(this.x,this.y)},copy:function(e){return M.copy(this.array,e.array),this._dirty=!0,this},cross:function(e,t){return M.cross(e.array,this.array,t.array),e._dirty=!0,this},dist:function(e){return M.dist(this.array,e.array)},distance:function(e){return M.distance(this.array,e.array)},div:function(e){return M.div(this.array,this.array,e.array),this._dirty=!0,this},divide:function(e){return M.divide(this.array,this.array,e.array),this._dirty=!0,this},dot:function(e){return M.dot(this.array,e.array)},len:function(){return M.len(this.array)},length:function(){return M.length(this.array)},lerp:function(e,t,r){return M.lerp(this.array,e.array,t.array,r),this._dirty=!0,this},min:function(e){return M.min(this.array,this.array,e.array),this._dirty=!0,this},max:function(e){return M.max(this.array,this.array,e.array),this._dirty=!0,this},mul:function(e){return M.mul(this.array,this.array,e.array),this._dirty=!0,this},multiply:function(e){return M.multiply(this.array,this.array,e.array),this._dirty=!0,this},negate:function(){return M.negate(this.array,this.array),this._dirty=!0,this},normalize:function(){return M.normalize(this.array,this.array),this._dirty=!0,this},random:function(e){return M.random(this.array,e),this._dirty=!0,this},scale:function(e){return M.scale(this.array,this.array,e),this._dirty=!0,this},scaleAndAdd:function(e,t){return M.scaleAndAdd(this.array,this.array,e.array,t),this._dirty=!0,this},sqrDist:function(e){return M.sqrDist(this.array,e.array)},squaredDistance:function(e){return M.squaredDistance(this.array,e.array)},sqrLen:function(){return M.sqrLen(this.array)},squaredLength:function(){return M.squaredLength(this.array)},sub:function(e){return M.sub(this.array,this.array,e.array),this._dirty=!0,this},subtract:function(e){return M.subtract(this.array,this.array,e.array),this._dirty=!0,this},transformMat2:function(e){return M.transformMat2(this.array,this.array,e.array),this._dirty=!0,this},transformMat2d:function(e){return M.transformMat2d(this.array,this.array,e.array),this._dirty=!0,this},transformMat3:function(e){return M.transformMat3(this.array,this.array,e.array),this._dirty=!0,this},transformMat4:function(e){return M.transformMat4(this.array,this.array,e.array),this._dirty=!0,this},toString:function(){return"["+Array.prototype.join.call(this.array,",")+"]"},toArray:function(){return Array.prototype.slice.call(this.array)}};if(Object.defineProperty){var Nn=G.prototype;Object.defineProperty(Nn,"x",{get:function(){return this.array[0]},set:function(e){this.array[0]=e,this._dirty=!0}}),Object.defineProperty(Nn,"y",{get:function(){return this.array[1]},set:function(e){this.array[1]=e,this._dirty=!0}})}G.add=function(e,t,r){return M.add(e.array,t.array,r.array),e._dirty=!0,e};G.set=function(e,t,r){return M.set(e.array,t,r),e._dirty=!0,e};G.copy=function(e,t){return M.copy(e.array,t.array),e._dirty=!0,e};G.cross=function(e,t,r){return M.cross(e.array,t.array,r.array),e._dirty=!0,e};G.dist=function(e,t){return M.distance(e.array,t.array)};G.distance=G.dist;G.div=function(e,t,r){return M.divide(e.array,t.array,r.array),e._dirty=!0,e};G.divide=G.div;G.dot=function(e,t){return M.dot(e.array,t.array)};G.len=function(e){return M.length(e.array)};G.lerp=function(e,t,r,n){return M.lerp(e.array,t.array,r.array,n),e._dirty=!0,e};G.min=function(e,t,r){return M.min(e.array,t.array,r.array),e._dirty=!0,e};G.max=function(e,t,r){return M.max(e.array,t.array,r.array),e._dirty=!0,e};G.mul=function(e,t,r){return M.multiply(e.array,t.array,r.array),e._dirty=!0,e};G.multiply=G.mul;G.negate=function(e,t){return M.negate(e.array,t.array),e._dirty=!0,e};G.normalize=function(e,t){return M.normalize(e.array,t.array),e._dirty=!0,e};G.random=function(e,t){return M.random(e.array,t),e._dirty=!0,e};G.scale=function(e,t,r){return M.scale(e.array,t.array,r),e._dirty=!0,e};G.scaleAndAdd=function(e,t,r,n){return M.scaleAndAdd(e.array,t.array,r.array,n),e._dirty=!0,e};G.sqrDist=function(e,t){return M.sqrDist(e.array,t.array)};G.squaredDistance=G.sqrDist;G.sqrLen=function(e){return M.sqrLen(e.array)};G.squaredLength=G.sqrLen;G.sub=function(e,t,r){return M.subtract(e.array,t.array,r.array),e._dirty=!0,e};G.subtract=G.sub;G.transformMat2=function(e,t,r){return M.transformMat2(e.array,t.array,r.array),e._dirty=!0,e};G.transformMat2d=function(e,t,r){return M.transformMat2d(e.array,t.array,r.array),e._dirty=!0,e};G.transformMat3=function(e,t,r){return M.transformMat3(e.array,t.array,r.array),e._dirty=!0,e};G.transformMat4=function(e,t,r){return M.transformMat4(e.array,t.array,r.array),e._dirty=!0,e};var Rn=1,Dn=2,Rr=3,On={};function Xo(e){for(var t=e.split(`
`),r=0,n=t.length;r<n;r++)t[r]=r+1+": "+t[r];return t.join(`
`)}function In(e,t,r){if(!e.getShaderParameter(t,e.COMPILE_STATUS))return[e.getShaderInfoLog(t),Xo(r)].join(`
`)}var Bn=new Q.Float32Array(16),jo=we.extend({uniformSemantics:{},attributes:{}},function(){this._locations={},this._textureSlot=0,this._program=null},{bind:function(e){this._textureSlot=0,e.gl.useProgram(this._program)},hasUniform:function(e){var t=this._locations[e];return t!=null},useTextureSlot:function(e,t,r){t&&(e.gl.activeTexture(e.gl.TEXTURE0+r),t.isRenderable()?t.bind(e):t.unbind(e))},currentTextureSlot:function(){return this._textureSlot},resetTextureSlot:function(e){this._textureSlot=e||0},takeCurrentTextureSlot:function(e,t){var r=this._textureSlot;return this.useTextureSlot(e,t,r),this._textureSlot++,r},setUniform:function(e,t,r,n){var i=this._locations,a=i[r];if(a==null)return!1;switch(t){case"m4":if(!(n instanceof Float32Array)){for(var o=0;o<n.length;o++)Bn[o]=n[o];n=Bn}e.uniformMatrix4fv(a,!1,n);break;case"2i":e.uniform2i(a,n[0],n[1]);break;case"2f":e.uniform2f(a,n[0],n[1]);break;case"3i":e.uniform3i(a,n[0],n[1],n[2]);break;case"3f":e.uniform3f(a,n[0],n[1],n[2]);break;case"4i":e.uniform4i(a,n[0],n[1],n[2],n[3]);break;case"4f":e.uniform4f(a,n[0],n[1],n[2],n[3]);break;case"1i":e.uniform1i(a,n);break;case"1f":e.uniform1f(a,n);break;case"1fv":e.uniform1fv(a,n);break;case"1iv":e.uniform1iv(a,n);break;case"2iv":e.uniform2iv(a,n);break;case"2fv":e.uniform2fv(a,n);break;case"3iv":e.uniform3iv(a,n);break;case"3fv":e.uniform3fv(a,n);break;case"4iv":e.uniform4iv(a,n);break;case"4fv":e.uniform4fv(a,n);break;case"m2":case"m2v":e.uniformMatrix2fv(a,!1,n);break;case"m3":case"m3v":e.uniformMatrix3fv(a,!1,n);break;case"m4v":if(Array.isArray(n)&&Array.isArray(n[0])){for(var s=new Q.Float32Array(n.length*16),f=0,o=0;o<n.length;o++)for(var u=n[o],l=0;l<16;l++)s[f++]=u[l];e.uniformMatrix4fv(a,!1,s)}else e.uniformMatrix4fv(a,!1,n);break}return!0},setUniformOfSemantic:function(e,t,r){var n=this.uniformSemantics[t];return n?this.setUniform(e,n.type,n.symbol,r):!1},enableAttributes:function(e,t,r){var n=e.gl,i=this._program,a=this._locations,o;r?o=r.__enabledAttributeList:o=On[e.__uid__],o||(r?o=r.__enabledAttributeList=[]:o=On[e.__uid__]=[]);for(var s=[],f=0;f<t.length;f++){var u=t[f];if(!this.attributes[u]){s[f]=-1;continue}var l=a[u];if(l==null){if(l=n.getAttribLocation(i,u),l===-1){s[f]=-1;continue}a[u]=l}s[f]=l,o[l]?o[l]=Dn:o[l]=Rn}for(var f=0;f<o.length;f++)switch(o[f]){case Rn:n.enableVertexAttribArray(f),o[f]=Rr;break;case Dn:o[f]=Rr;break;case Rr:n.disableVertexAttribArray(f),o[f]=0;break}return s},getAttribLocation:function(e,t){var r=this._locations,n=r[t];return n==null&&(n=e.getAttribLocation(this._program,t),r[t]=n),n},buildProgram:function(e,t,r,n){var i=e.createShader(e.VERTEX_SHADER),a=e.createProgram();e.shaderSource(i,r),e.compileShader(i);var o=e.createShader(e.FRAGMENT_SHADER);e.shaderSource(o,n),e.compileShader(o);var s=In(e,i,r);if(s||(s=In(e,o,n),s))return s;if(e.attachShader(a,i),e.attachShader(a,o),t.attributeSemantics.POSITION)e.bindAttribLocation(a,0,t.attributeSemantics.POSITION.symbol);else{var f=Object.keys(this.attributes);e.bindAttribLocation(a,0,f[0])}if(e.linkProgram(a),e.deleteShader(i),e.deleteShader(o),this._program=a,this.vertexCode=r,this.fragmentCode=n,!e.getProgramParameter(a,e.LINK_STATUS))return`Could not link program
`+e.getProgramInfoLog(a);for(var u=0;u<t.uniforms.length;u++){var l=t.uniforms[u];this._locations[l]=e.getUniformLocation(a,l)}}}),qo=/for\s*?\(int\s*?_idx_\s*\=\s*([\w-]+)\;\s*_idx_\s*<\s*([\w-]+);\s*_idx_\s*\+\+\s*\)\s*\{\{([\s\S]+?)(?=\}\})\}\}/g;function Fn(e,t,r){function n(o,s,f,u){var l="";isNaN(s)&&(s in t?s=t[s]:s=i[s]),isNaN(f)&&(f in t?f=t[f]:f=i[f]);for(var c=parseInt(s);c<parseInt(f);c++)l+="{"+u.replace(/float\s*\(\s*_idx_\s*\)/g,c.toFixed(1)).replace(/_idx_/g,c)+"}";return l}var i={};for(var a in r)i[a+"_COUNT"]=r[a];return e.replace(qo,n)}function Dr(e,t,r){var n=[];if(t)for(var i in t){var a=t[i];a>0&&n.push("#define "+i.toUpperCase()+"_COUNT "+a)}if(r)for(var o=0;o<r.length;o++){var s=r[o];n.push("#define "+s.toUpperCase()+"_ENABLED")}for(var s in e){var f=e[s];f===null?n.push("#define "+s):n.push("#define "+s+" "+f.toString())}return n.join(`
`)}function Yo(e){for(var t=[],r=0;r<e.length;r++)t.push("#extension GL_"+e[r]+" : enable");return t.join(`
`)}function Zo(e){return["precision",e,"float"].join(" ")+`;
`+["precision",e,"int"].join(" ")+`;
`+["precision",e,"sampler2D"].join(" ")+`;
`}function Ci(e){this._renderer=e,this._cache={}}Ci.prototype.getProgram=function(e,t,r){var n=this._cache,i=e.isSkinnedMesh&&e.isSkinnedMesh(),a=e.isInstancedMesh&&e.isInstancedMesh(),o="s"+t.shader.shaderID+"m"+t.getProgramKey();r&&(o+="se"+r.getProgramKey(e.lightGroup)),i&&(o+=",sk"+e.joints.length),a&&(o+=",is");var y=n[o];if(y)return y;var s=r?r.getLightsNumbers(e.lightGroup):{},f=this._renderer,u=f.gl,l=t.getEnabledTextures(),c="";if(i){var d={SKINNING:null,JOINT_COUNT:e.joints.length};e.joints.length>f.getMaxJointNumber()&&(d.USE_SKIN_MATRICES_TEXTURE=null),c+=`
`+Dr(d)+`
`}a&&(c+=`
#define INSTANCING
`);var h=c+Dr(t.vertexDefines,s,l),v=c+Dr(t.fragmentDefines,s,l),p=h+`
`+t.shader.vertex,m=["OES_standard_derivatives","EXT_shader_texture_lod"].filter(function(C){return f.getGLExtension(C)!=null});m.indexOf("EXT_shader_texture_lod")>=0&&(v+=`
#define SUPPORT_TEXTURE_LOD`),m.indexOf("OES_standard_derivatives")>=0&&(v+=`
#define SUPPORT_STANDARD_DERIVATIVES`);var g=Yo(m)+`
`+Zo(t.precision)+`
`+v+`
`+t.shader.fragment,T=Fn(p,t.vertexDefines,s),x=Fn(g,t.fragmentDefines,s),y=new jo;y.uniformSemantics=t.shader.uniformSemantics,y.attributes=t.shader.attributes;var A=y.buildProgram(u,t.shader,T,x);return y.__error=A,n[o]=y,y};var Un=/uniform\s+(bool|float|int|vec2|vec3|vec4|ivec2|ivec3|ivec4|mat2|mat3|mat4|sampler2D|samplerCube)\s+([\s\S]*?);/g,Ko=/attribute\s+(float|int|vec2|vec3|vec4)\s+([\s\S]*?);/g,zn=/#define\s+(\w+)?(\s+[\d-.]+)?\s*;?\s*\n/g,Qo={bool:"1i",int:"1i",sampler2D:"t",samplerCube:"t",float:"1f",vec2:"2f",vec3:"3f",vec4:"4f",ivec2:"2i",ivec3:"3i",ivec4:"4i",mat2:"m2",mat3:"m3",mat4:"m4"};function Ye(e){for(var t=[],r=0;r<e;r++)t[r]=0;return t}var Hn={bool:function(){return!0},int:function(){return 0},float:function(){return 0},sampler2D:function(){return null},samplerCube:function(){return null},vec2:function(){return Ye(2)},vec3:function(){return Ye(3)},vec4:function(){return Ye(4)},ivec2:function(){return Ye(2)},ivec3:function(){return Ye(3)},ivec4:function(){return Ye(4)},mat2:function(){return Ye(4)},mat3:function(){return Ye(9)},mat4:function(){return Ye(16)},array:function(){return[]}},$r=["POSITION","NORMAL","BINORMAL","TANGENT","TEXCOORD","TEXCOORD_0","TEXCOORD_1","COLOR","JOINT","WEIGHT"],Mi=["SKIN_MATRIX","VIEWPORT_SIZE","VIEWPORT","DEVICEPIXELRATIO","WINDOW_SIZE","NEAR","FAR","TIME"],Li=["WORLD","VIEW","PROJECTION","WORLDVIEW","VIEWPROJECTION","WORLDVIEWPROJECTION","WORLDINVERSE","VIEWINVERSE","PROJECTIONINVERSE","WORLDVIEWINVERSE","VIEWPROJECTIONINVERSE","WORLDVIEWPROJECTIONINVERSE","WORLDTRANSPOSE","VIEWTRANSPOSE","PROJECTIONTRANSPOSE","WORLDVIEWTRANSPOSE","VIEWPROJECTIONTRANSPOSE","WORLDVIEWPROJECTIONTRANSPOSE","WORLDINVERSETRANSPOSE","VIEWINVERSETRANSPOSE","PROJECTIONINVERSETRANSPOSE","WORLDVIEWINVERSETRANSPOSE","VIEWPROJECTIONINVERSETRANSPOSE","WORLDVIEWPROJECTIONINVERSETRANSPOSE"],Jo={vec4:4,vec3:3,vec2:2,float:1},Or={},Pi={};function $o(e,t){var r="vertex:"+e+"fragment:"+t;if(Or[r])return Or[r];var n=le.genGUID();return Or[r]=n,Pi[n]={vertex:e,fragment:t},n}function Gn(e){return e.replace(/[ \t]*\/\/.*\n/g,"").replace(/[ \t]*\/\*[\s\S]*?\*\//g,"")}function gt(){console.error("Wrong uniform/attributes syntax")}function Vn(e,t){for(var r=/[,=\(\):]/,n=t.replace(/:\s*\[\s*(.*)\s*\]/g,"="+e+"($1)").replace(/\s+/g,"").split(/(?=[,=\(\):])/g),i=[],a=0;a<n.length;a++)n[a].match(r)?i.push(n[a].charAt(0),n[a].slice(1)):i.push(n[a]);n=i;var o=0,s=1,f=2,u=3,l=4,c=5,d=o,h={},v=null,p;m(n[0]);function m(x){x||gt();var y=x.match(/\[(.*?)\]/);p=x.replace(/\[(.*?)\]/,""),h[p]={},y&&(h[p].isArray=!0,h[p].arraySize=y[1])}for(var a=1;a<n.length;a++){var g=n[a];if(g){if(g==="="){if(d!==o&&d!==u){gt();break}d=s;continue}else if(g===":"){d=l;continue}else if(g===","){if(d===f){if(!(v instanceof Array)){gt();break}v.push(+n[++a])}else d=c;continue}else if(g===")"){h[p].value=new Q.Float32Array(v),v=null,d=c;continue}else if(g==="("){if(d!==f){gt();break}if(!(v instanceof Array)){gt();break}v.push(+n[++a]);continue}else if(g.indexOf("vec")>=0){if(d!==s&&d!==l){gt();break}d=f,v=[];continue}else if(d===s){e==="bool"?h[p].value=g==="true":h[p].value=parseFloat(g),v=null;continue}else if(d===l){var T=g;$r.indexOf(T)>=0||Mi.indexOf(T)>=0||Li.indexOf(T)>=0?h[p].semantic=T:T==="ignore"||T==="unconfigurable"?h[p].ignore=!0:e==="bool"?h[p].value=T==="true":h[p].value=parseFloat(T);continue}m(g),d=o}}return h}function O(e,t){typeof e=="object"&&(t=e.fragment,e=e.vertex),e=Gn(e),t=Gn(t),this._shaderID=$o(e,t),this._vertexCode=O.parseImport(e),this._fragmentCode=O.parseImport(t),this.attributeSemantics={},this.matrixSemantics={},this.uniformSemantics={},this.matrixSemanticKeys=[],this.uniformTemplates={},this.attributes={},this.textures={},this.vertexDefines={},this.fragmentDefines={},this._parseAttributes(),this._parseUniforms(),this._parseDefines()}O.prototype={constructor:O,createUniforms:function(){var e={};for(var t in this.uniformTemplates){var r=this.uniformTemplates[t];e[t]={type:r.type,value:r.value()}}return e},_parseImport:function(){this._vertexCode=O.parseImport(this.vertex),this._fragmentCode=O.parseImport(this.fragment)},_addSemanticUniform:function(e,t,r){if($r.indexOf(r)>=0)this.attributeSemantics[r]={symbol:e,type:t};else if(Li.indexOf(r)>=0){var n=!1,i=r;r.match(/TRANSPOSE$/)&&(n=!0,i=r.slice(0,-9)),this.matrixSemantics[r]={symbol:e,type:t,isTranspose:n,semanticNoTranspose:i}}else Mi.indexOf(r)>=0&&(this.uniformSemantics[r]={symbol:e,type:t})},_addMaterialUniform:function(e,t,r,n,i,a){a[e]={type:r,value:i?Hn.array:n||Hn[t],semantic:null}},_parseUniforms:function(){var e={},t=this,r="vertex";this._uniformList=[],this._vertexCode=this._vertexCode.replace(Un,i),r="fragment",this._fragmentCode=this._fragmentCode.replace(Un,i),t.matrixSemanticKeys=Object.keys(this.matrixSemantics);function n(a){return a!=null?function(){return a}:null}function i(a,o,s){var f=Vn(o,s),u=[];for(var l in f){var c=f[l],d=c.semantic,h=l,v=Qo[o],p=n(f[l].value);f[l].isArray&&(h+="["+f[l].arraySize+"]",v+="v"),u.push(h),t._uniformList.push(l),c.ignore||((o==="sampler2D"||o==="samplerCube")&&(t.textures[l]={shaderType:r,type:o}),d?t._addSemanticUniform(l,v,d):t._addMaterialUniform(l,o,v,p,f[l].isArray,e))}return u.length>0?"uniform "+o+" "+u.join(",")+`;
`:""}this.uniformTemplates=e},_parseAttributes:function(){var e={},t=this;this._vertexCode=this._vertexCode.replace(Ko,r);function r(n,i,a){var o=Vn(i,a),s=Jo[i]||1,f=[];for(var u in o){var l=o[u].semantic;if(e[u]={type:"float",size:s,semantic:l||null},l){if($r.indexOf(l)<0)throw new Error('Unkown semantic "'+l+'"');t.attributeSemantics[l]={symbol:u,type:i}}f.push(u)}return"attribute "+i+" "+f.join(",")+`;
`}this.attributes=e},_parseDefines:function(){var e=this,t="vertex";this._vertexCode=this._vertexCode.replace(zn,r),t="fragment",this._fragmentCode=this._fragmentCode.replace(zn,r);function r(n,i,a){var o=t==="vertex"?e.vertexDefines:e.fragmentDefines;return o[i]||(a==="false"?o[i]=!1:a==="true"?o[i]=!0:o[i]=a?isNaN(parseFloat(a))?a.trim():parseFloat(a):null),""}},clone:function(){var e=Pi[this._shaderID],t=new O(e.vertex,e.fragment);return t}};Object.defineProperty&&(Object.defineProperty(O.prototype,"shaderID",{get:function(){return this._shaderID}}),Object.defineProperty(O.prototype,"vertex",{get:function(){return this._vertexCode}}),Object.defineProperty(O.prototype,"fragment",{get:function(){return this._fragmentCode}}),Object.defineProperty(O.prototype,"uniforms",{get:function(){return this._uniformList}}));var es=/(@import)\s*([0-9a-zA-Z_\-\.]*)/g;O.parseImport=function(e){return e=e.replace(es,function(i,r,n){var i=O.source(n);return i?O.parseImport(i):(console.error('Shader chunk "'+n+'" not existed in library'),"")}),e};var ts=/(@export)\s*([0-9a-zA-Z_\-\.]*)\s*\n([\s\S]*?)@end/g;O.import=function(e){e.replace(ts,function(t,r,n,a){var a=a.replace(/(^[\s\t\xa0\u3000]+)|([\u3000\xa0\s\t]+\x24)/g,"");if(a){for(var o=n.split("."),s=O.codes,f=0,u;f<o.length-1;)u=o[f++],s[u]||(s[u]={}),s=s[u];u=o[f],s[u]=a}return a})};O.codes={};O.source=function(e){for(var t=e.split("."),r=O.codes,n=0;r&&n<t.length;){var i=t[n++];r=r[i]}return typeof r!="string"?(console.error('Shader "'+e+'" not existed in library'),""):r};const Ni=`@export clay.prez.vertex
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
@end`;O.import(Ni);var ae=b.create,kn={};function Wn(e){return e.material}function rs(e,t,r){return t.uniforms[r].value}function ns(e,t,r,n){return r!==n}function is(e){return!0}function Xn(){}var jn={float:w.FLOAT,byte:w.BYTE,ubyte:w.UNSIGNED_BYTE,short:w.SHORT,ushort:w.UNSIGNED_SHORT};function as(e,t,r){this.availableAttributes=e,this.availableAttributeSymbols=t,this.indicesBuffer=r,this.vao=null}function os(e){var t,r;this.bind=function(n){t||(t=Q.createCanvas(),t.width=t.height=1,t.getContext("2d"));var i=n.gl,a=!r;a&&(r=i.createTexture()),i.bindTexture(i.TEXTURE_2D,r),a&&i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,t)},this.unbind=function(n){n.gl.bindTexture(n.gl.TEXTURE_2D,null)},this.isRenderable=function(){return!0}}var Fe=we.extend(function(){return{canvas:null,_width:100,_height:100,devicePixelRatio:typeof window<"u"&&window.devicePixelRatio||1,clearColor:[0,0,0,0],clearBit:17664,alpha:!0,depth:!0,stencil:!1,antialias:!0,premultipliedAlpha:!0,preserveDrawingBuffer:!1,throwError:!0,gl:null,viewport:{},maxJointNumber:20,__currentFrameBuffer:null,_viewportStack:[],_clearStack:[],_sceneRendering:null}},function(){this.canvas||(this.canvas=Q.createCanvas());var e=this.canvas;try{var t={alpha:this.alpha,depth:this.depth,stencil:this.stencil,antialias:this.antialias,premultipliedAlpha:this.premultipliedAlpha,preserveDrawingBuffer:this.preserveDrawingBuffer};if(this.gl=e.getContext("webgl",t)||e.getContext("experimental-webgl",t),!this.gl)throw new Error;this._glinfo=new Uo(this.gl),this.gl.targetRenderer&&console.error("Already created a renderer"),this.gl.targetRenderer=this,this.resize()}catch(r){throw"Error creating WebGL Context "+r}this._programMgr=new Ci(this),this._placeholderTexture=new os},{resize:function(e,t){var r=this.canvas,n=this.devicePixelRatio;e!=null?(r.style&&(r.style.width=e+"px",r.style.height=t+"px"),r.width=e*n,r.height=t*n,this._width=e,this._height=t):(this._width=r.width/n,this._height=r.height/n),this.setViewport(0,0,this._width,this._height)},getWidth:function(){return this._width},getHeight:function(){return this._height},getViewportAspect:function(){var e=this.viewport;return e.width/e.height},setDevicePixelRatio:function(e){this.devicePixelRatio=e,this.resize(this._width,this._height)},getDevicePixelRatio:function(){return this.devicePixelRatio},getGLExtension:function(e){return this._glinfo.getExtension(e)},getGLParameter:function(e){return this._glinfo.getParameter(e)},setViewport:function(e,t,r,n,i){if(typeof e=="object"){var a=e;e=a.x,t=a.y,r=a.width,n=a.height,i=a.devicePixelRatio}i=i||this.devicePixelRatio,this.gl.viewport(e*i,t*i,r*i,n*i),this.viewport={x:e,y:t,width:r,height:n,devicePixelRatio:i}},saveViewport:function(){this._viewportStack.push(this.viewport)},restoreViewport:function(){this._viewportStack.length>0&&this.setViewport(this._viewportStack.pop())},saveClear:function(){this._clearStack.push({clearBit:this.clearBit,clearColor:this.clearColor})},restoreClear:function(){if(this._clearStack.length>0){var e=this._clearStack.pop();this.clearColor=e.clearColor,this.clearBit=e.clearBit}},bindSceneRendering:function(e){this._sceneRendering=e},render:function(e,t,r,n){var i=this.gl,a=this.clearColor;if(this.clearBit){i.colorMask(!0,!0,!0,!0),i.depthMask(!0);var o=this.viewport,s=!1,f=o.devicePixelRatio;(o.width!==this._width||o.height!==this._height||f&&f!==this.devicePixelRatio||o.x||o.y)&&(s=!0,i.enable(i.SCISSOR_TEST),i.scissor(o.x*f,o.y*f,o.width*f,o.height*f)),i.clearColor(a[0],a[1],a[2],a[3]),i.clear(this.clearBit),s&&i.disable(i.SCISSOR_TEST)}if(r||e.update(!1),e.updateLights(),t=t||e.getMainCamera(),!t){console.error("Can't find camera in the scene.");return}t.update();var u=e.updateRenderList(t,!0);this._sceneRendering=e;var l=u.opaque,c=u.transparent,d=e.material;e.trigger("beforerender",this,e,t,u),n?(this.renderPreZ(l,e,t),i.depthFunc(i.LEQUAL)):i.depthFunc(i.LESS);for(var h=ae(),v=_.create(),p=0;p<c.length;p++){var m=c[p];b.multiplyAffine(h,t.viewMatrix.array,m.worldTransform.array),_.transformMat4(v,m.position.array,h),m.__depth=v[2]}this.renderPass(l,t,{getMaterial:function(g){return d||g.material},sortCompare:this.opaqueSortCompare}),this.renderPass(c,t,{getMaterial:function(g){return d||g.material},sortCompare:this.transparentSortCompare}),e.trigger("afterrender",this,e,t,u),this._sceneRendering=null},getProgram:function(e,t,r){return t=t||e.material,this._programMgr.getProgram(e,t,r)},validateProgram:function(e){if(e.__error){var t=e.__error;if(kn[e.__uid__])return;if(kn[e.__uid__]=!0,this.throwError)throw new Error(t);this.trigger("error",t)}},updatePrograms:function(e,t,r){var n=r&&r.getMaterial||Wn;t=t||null;for(var i=0;i<e.length;i++){var a=e[i],o=n.call(this,a);if(i>0){var s=e[i-1],f=s.joints?s.joints.length:0,u=a.joints?a.joints.length:0;if(u===f&&a.material===s.material&&a.lightGroup===s.lightGroup){a.__program=s.__program;continue}}var l=this._programMgr.getProgram(a,o,t);this.validateProgram(l),a.__program=l}},renderPass:function(e,t,r){this.trigger("beforerenderpass",this,e,t,r),r=r||{},r.getMaterial=r.getMaterial||Wn,r.getUniform=r.getUniform||rs,r.isMaterialChanged=r.isMaterialChanged||ns,r.beforeRender=r.beforeRender||Xn,r.afterRender=r.afterRender||Xn;var n=r.ifRender||is;this.updatePrograms(e,this._sceneRendering,r),r.sortCompare&&e.sort(r.sortCompare);var i=this.viewport,a=i.devicePixelRatio,o=[i.x*a,i.y*a,i.width*a,i.height*a],s=this.devicePixelRatio,f=this.__currentFrameBuffer?[this.__currentFrameBuffer.getTextureWidth(),this.__currentFrameBuffer.getTextureHeight()]:[this._width*s,this._height*s],u=[o[2],o[3]],l=Date.now();t?(b.copy(ie.VIEW,t.viewMatrix.array),b.copy(ie.PROJECTION,t.projectionMatrix.array),b.copy(ie.VIEWINVERSE,t.worldTransform.array)):(b.identity(ie.VIEW),b.identity(ie.PROJECTION),b.identity(ie.VIEWINVERSE)),b.multiply(ie.VIEWPROJECTION,ie.PROJECTION,ie.VIEW),b.invert(ie.PROJECTIONINVERSE,ie.PROJECTION),b.invert(ie.VIEWPROJECTIONINVERSE,ie.VIEWPROJECTION);for(var c=this.gl,d=this._sceneRendering,h,v,p,m,g,T,x,y,A,C,B,P,F=null,H=0;H<e.length;H++){var I=e[H],V=I.worldTransform!=null,k;if(n(I)){V&&(k=I.isSkinnedMesh&&I.isSkinnedMesh()?I.offsetMatrix?I.offsetMatrix.array:ie.IDENTITY:I.worldTransform.array);var U=I.geometry,W=r.getMaterial.call(this,I),X=I.__program,K=W.shader,ne=U.__uid__+"-"+X.__uid__,pe=ne!==C;C=ne,V&&(b.copy(ie.WORLD,k),b.multiply(ie.WORLDVIEWPROJECTION,ie.VIEWPROJECTION,k),b.multiplyAffine(ie.WORLDVIEW,ie.VIEW,k),(K.matrixSemantics.WORLDINVERSE||K.matrixSemantics.WORLDINVERSETRANSPOSE)&&b.invert(ie.WORLDINVERSE,k),(K.matrixSemantics.WORLDVIEWINVERSE||K.matrixSemantics.WORLDVIEWINVERSETRANSPOSE)&&b.invert(ie.WORLDVIEWINVERSE,ie.WORLDVIEW),(K.matrixSemantics.WORLDVIEWPROJECTIONINVERSE||K.matrixSemantics.WORLDVIEWPROJECTIONINVERSETRANSPOSE)&&b.invert(ie.WORLDVIEWPROJECTIONINVERSE,ie.WORLDVIEWPROJECTION)),I.beforeRender&&I.beforeRender(this),r.beforeRender.call(this,I,W,h);var Ee=X!==v;Ee?(X.bind(this),X.setUniformOfSemantic(c,"VIEWPORT",o),X.setUniformOfSemantic(c,"WINDOW_SIZE",f),t&&(X.setUniformOfSemantic(c,"NEAR",t.near),X.setUniformOfSemantic(c,"FAR",t.far)),X.setUniformOfSemantic(c,"DEVICEPIXELRATIO",a),X.setUniformOfSemantic(c,"TIME",l),X.setUniformOfSemantic(c,"VIEWPORT_SIZE",u),d&&d.setLightUniforms(X,I.lightGroup,this)):X=v,(Ee||r.isMaterialChanged(I,p,W,h))&&(W.depthTest!==m&&(W.depthTest?c.enable(c.DEPTH_TEST):c.disable(c.DEPTH_TEST),m=W.depthTest),W.depthMask!==g&&(c.depthMask(W.depthMask),g=W.depthMask),W.transparent!==A&&(W.transparent?c.enable(c.BLEND):c.disable(c.BLEND),A=W.transparent),W.transparent&&(W.blend?W.blend(c):(c.blendEquationSeparate(c.FUNC_ADD,c.FUNC_ADD),c.blendFuncSeparate(c.SRC_ALPHA,c.ONE_MINUS_SRC_ALPHA,c.ONE,c.ONE_MINUS_SRC_ALPHA))),P=this._bindMaterial(I,W,X,p||null,h||null,v||null,r.getUniform),h=W);var ce=K.matrixSemanticKeys;if(V)for(var ge=0;ge<ce.length;ge++){var he=ce[ge],Ae=K.matrixSemantics[he],De=ie[he];if(Ae.isTranspose){var Ne=ie[Ae.semanticNoTranspose];b.transpose(De,Ne)}X.setUniform(c,Ae.type,Ae.symbol,De)}I.cullFace!==x&&(x=I.cullFace,c.cullFace(x)),I.frontFace!==y&&(y=I.frontFace,c.frontFace(y)),I.culling!==T&&(T=I.culling,T?c.enable(c.CULL_FACE):c.disable(c.CULL_FACE)),this._updateSkeleton(I,X,P),pe&&(B=this._bindVAO(F,K,U,X)),this._renderObject(I,B,X),r.afterRender(this,I),I.afterRender&&I.afterRender(this),v=X,p=I}}this.trigger("afterrenderpass",this,e,t,r)},getMaxJointNumber:function(){return this.maxJointNumber},_updateSkeleton:function(e,t,r){var n=this.gl,i=e.skeleton;if(i)if(i.update(),e.joints.length>this.getMaxJointNumber()){var a=i.getSubSkinMatricesTexture(e.__uid__,e.joints);t.useTextureSlot(this,a,r),t.setUniform(n,"1i","skinMatricesTexture",r),t.setUniform(n,"1f","skinMatricesTextureSize",a.width)}else{var o=i.getSubSkinMatrices(e.__uid__,e.joints);t.setUniformOfSemantic(n,"SKIN_MATRIX",o)}},_renderObject:function(e,t,r){var n=this.gl,i=e.geometry,a=e.mode;a==null&&(a=4);var o=null,s=e.isInstancedMesh&&e.isInstancedMesh();if(s&&(o=this.getGLExtension("ANGLE_instanced_arrays"),!o)){console.warn("Device not support ANGLE_instanced_arrays extension");return}var f;if(s&&(f=this._bindInstancedAttributes(e,r,o)),t.indicesBuffer){var u=this.getGLExtension("OES_element_index_uint"),l=u&&i.indices instanceof Uint32Array,c=l?n.UNSIGNED_INT:n.UNSIGNED_SHORT;s?o.drawElementsInstancedANGLE(a,t.indicesBuffer.count,c,0,e.getInstanceCount()):n.drawElements(a,t.indicesBuffer.count,c,0)}else s?o.drawArraysInstancedANGLE(a,0,i.vertexCount,e.getInstanceCount()):n.drawArrays(a,0,i.vertexCount);if(s)for(var d=0;d<f.length;d++)n.disableVertexAttribArray(f[d])},_bindInstancedAttributes:function(e,t,r){for(var n=this.gl,i=e.getInstancedAttributesBuffers(this),a=[],o=0;o<i.length;o++){var s=i[o],f=t.getAttribLocation(n,s.symbol);if(!(f<0)){var u=jn[s.type]||n.FLOAT;n.enableVertexAttribArray(f),n.bindBuffer(n.ARRAY_BUFFER,s.buffer),n.vertexAttribPointer(f,s.size,u,!1,0,0),r.vertexAttribDivisorANGLE(f,s.divisor),a.push(f)}}return a},_bindMaterial:function(e,t,r,n,i,a,o){for(var s=this.gl,f=a===r,u=r.currentTextureSlot(),l=t.getEnabledUniforms(),c=t.getTextureUniforms(),d=this._placeholderTexture,h=0;h<c.length;h++){var v=c[h],p=o(e,t,v),m=t.uniforms[v].type;if(m==="t"&&p)p.__slot=-1;else if(m==="tv")for(var g=0;g<p.length;g++)p[g]&&(p[g].__slot=-1)}d.__slot=-1;for(var h=0;h<l.length;h++){var v=l[h],T=t.uniforms[v],p=o(e,t,v),m=T.type,x=m==="t";if(x&&(!p||!p.isRenderable())&&(p=d),i&&f){var y=o(n,i,v);if(x&&(!y||!y.isRenderable())&&(y=d),y===p){if(x)r.takeCurrentTextureSlot(this,null);else if(m==="tv"&&p)for(var g=0;g<p.length;g++)r.takeCurrentTextureSlot(this,null);continue}}if(p!=null)if(x)if(p.__slot<0){var A=r.currentTextureSlot(),C=r.setUniform(s,"1i",v,A);C&&(r.takeCurrentTextureSlot(this,p),p.__slot=A)}else r.setUniform(s,"1i",v,p.__slot);else if(Array.isArray(p)){if(p.length===0)continue;if(m==="tv"){if(!r.hasUniform(v))continue;for(var B=[],g=0;g<p.length;g++){var P=p[g];if(P.__slot<0){var A=r.currentTextureSlot();B.push(A),r.takeCurrentTextureSlot(this,P),P.__slot=A}else B.push(P.__slot)}r.setUniform(s,"1iv",v,B)}else r.setUniform(s,T.type,v,p)}else r.setUniform(s,T.type,v,p)}var F=r.currentTextureSlot();return r.resetTextureSlot(u),F},_bindVAO:function(e,t,r,n){var i=!r.dynamic,a=this.gl,o=this.__uid__+"-"+n.__uid__,s=r.__vaoCache[o];if(!s){var f=r.getBufferChunks(this);if(!f||!f.length)return;for(var u=f[0],l=u.attributeBuffers,y=u.indicesBuffer,x=[],c=[],d=0;d<l.length;d++){var h=l[d],v=h.name,p=h.semantic,m;if(p){var g=t.attributeSemantics[p];m=g&&g.symbol}else m=v;m&&n.attributes[m]&&(x.push(h),c.push(m))}s=new as(x,c,y),i&&(r.__vaoCache[o]=s)}var T=!0;e&&i&&(s.vao==null?s.vao=e.createVertexArrayOES():T=!1,e.bindVertexArrayOES(s.vao));var x=s.availableAttributes,y=s.indicesBuffer;if(T){for(var A=n.enableAttributes(this,s.availableAttributeSymbols,e&&i&&s),d=0;d<x.length;d++){var C=A[d];if(C!==-1){var h=x[d],B=h.buffer,P=h.size,F=jn[h.type]||a.FLOAT;a.bindBuffer(a.ARRAY_BUFFER,B),a.vertexAttribPointer(C,P,F,!1,0,0)}}r.isUseIndices()&&a.bindBuffer(a.ELEMENT_ARRAY_BUFFER,y.buffer)}return s},renderPreZ:function(e,t,r){var n=this.gl,i=this._prezMaterial||new Ke({shader:new O(O.source("clay.prez.vertex"),O.source("clay.prez.fragment"))});this._prezMaterial=i,n.colorMask(!1,!1,!1,!1),n.depthMask(!0),this.renderPass(e,r,{ifRender:function(a){return!a.ignorePreZ},isMaterialChanged:function(a,o){var s=a.material,f=o.material;return s.get("diffuseMap")!==f.get("diffuseMap")||(s.get("alphaCutoff")||0)!==(f.get("alphaCutoff")||0)},getUniform:function(a,o,s){if(s==="alphaMap")return a.material.get("diffuseMap");if(s==="alphaCutoff"){if(a.material.isDefined("fragment","ALPHA_TEST")&&a.material.get("diffuseMap")){var f=a.material.get("alphaCutoff");return f||0}return 0}else return s==="uvRepeat"?a.material.get("uvRepeat"):s==="uvOffset"?a.material.get("uvOffset"):o.get(s)},getMaterial:function(){return i},sort:this.opaqueSortCompare}),n.colorMask(!0,!0,!0,!0),n.depthMask(!0)},disposeScene:function(e){this.disposeNode(e,!0,!0),e.dispose()},disposeNode:function(e,t,r){e.getParent()&&e.getParent().remove(e);var n={};e.traverse(function(i){var a=i.material;if(i.geometry&&t&&i.geometry.dispose(this),r&&a&&!n[a.__uid__]){for(var o=a.getTextureUniforms(),s=0;s<o.length;s++){var f=o[s],u=a.uniforms[f].value,l=a.uniforms[f].type;if(u){if(l==="t")u.dispose&&u.dispose(this);else if(l==="tv")for(var c=0;c<u.length;c++)u[c]&&u[c].dispose&&u[c].dispose(this)}}n[a.__uid__]=!0}i.dispose&&i.dispose(this)},this)},disposeGeometry:function(e){e.dispose(this)},disposeTexture:function(e){e.dispose(this)},disposeFrameBuffer:function(e){e.dispose(this)},dispose:function(){},screenToNDC:function(e,t,r){r||(r=new G),t=this._height-t;var n=this.viewport,i=r.array;return i[0]=(e-n.x)/n.width,i[0]=i[0]*2-1,i[1]=(t-n.y)/n.height,i[1]=i[1]*2-1,r}});Fe.opaqueSortCompare=Fe.prototype.opaqueSortCompare=function(e,t){return e.renderOrder===t.renderOrder?e.__program===t.__program?e.material===t.material?e.geometry.__uid__-t.geometry.__uid__:e.material.__uid__-t.material.__uid__:e.__program&&t.__program?e.__program.__uid__-t.__program.__uid__:0:e.renderOrder-t.renderOrder};Fe.transparentSortCompare=Fe.prototype.transparentSortCompare=function(e,t){return e.renderOrder===t.renderOrder?e.__depth===t.__depth?e.__program===t.__program?e.material===t.material?e.geometry.__uid__-t.geometry.__uid__:e.material.__uid__-t.material.__uid__:e.__program&&t.__program?e.__program.__uid__-t.__program.__uid__:0:e.__depth-t.__depth:e.renderOrder-t.renderOrder};var ie={IDENTITY:ae(),WORLD:ae(),VIEW:ae(),PROJECTION:ae(),WORLDVIEW:ae(),VIEWPROJECTION:ae(),WORLDVIEWPROJECTION:ae(),WORLDINVERSE:ae(),VIEWINVERSE:ae(),PROJECTIONINVERSE:ae(),WORLDVIEWINVERSE:ae(),VIEWPROJECTIONINVERSE:ae(),WORLDVIEWPROJECTIONINVERSE:ae(),WORLDTRANSPOSE:ae(),VIEWTRANSPOSE:ae(),PROJECTIONTRANSPOSE:ae(),WORLDVIEWTRANSPOSE:ae(),VIEWPROJECTIONTRANSPOSE:ae(),WORLDVIEWPROJECTIONTRANSPOSE:ae(),WORLDINVERSETRANSPOSE:ae(),VIEWINVERSETRANSPOSE:ae(),PROJECTIONINVERSETRANSPOSE:ae(),WORLDVIEWINVERSETRANSPOSE:ae(),VIEWPROJECTIONINVERSETRANSPOSE:ae(),WORLDVIEWPROJECTIONINVERSETRANSPOSE:ae()};Fe.COLOR_BUFFER_BIT=w.COLOR_BUFFER_BIT;Fe.DEPTH_BUFFER_BIT=w.DEPTH_BUFFER_BIT;Fe.STENCIL_BUFFER_BIT=w.STENCIL_BUFFER_BIT;var Ot="__dt__",bt=function(){this._contextId=0,this._caches=[],this._context={}};bt.prototype={use:function(e,t){var r=this._caches;r[e]||(r[e]={},t&&(r[e]=t())),this._contextId=e,this._context=r[e]},put:function(e,t){this._context[e]=t},get:function(e){return this._context[e]},dirty:function(e){e=e||"";var t=Ot+e;this.put(t,!0)},dirtyAll:function(e){e=e||"";for(var t=Ot+e,r=this._caches,n=0;n<r.length;n++)r[n]&&(r[n][t]=!0)},fresh:function(e){e=e||"";var t=Ot+e;this.put(t,!1)},freshAll:function(e){e=e||"";for(var t=Ot+e,r=this._caches,n=0;n<r.length;n++)r[n]&&(r[n][t]=!1)},isDirty:function(e){e=e||"";var t=Ot+e,r=this._context;return!r.hasOwnProperty(t)||r[t]===!0},deleteContext:function(e){delete this._caches[e],this._context={}},delete:function(e){delete this._context[e]},clearAll:function(){this._caches={}},getContext:function(){return this._context},eachContext:function(e,t){var r=Object.keys(this._caches);r.forEach(function(n){e&&e.call(t,n)})},miss:function(e){return!this._context.hasOwnProperty(e)}};bt.prototype.constructor=bt;var N=we.extend({width:512,height:512,type:w.UNSIGNED_BYTE,format:w.RGBA,wrapS:w.REPEAT,wrapT:w.REPEAT,minFilter:w.LINEAR_MIPMAP_LINEAR,magFilter:w.LINEAR,useMipmap:!0,anisotropic:1,flipY:!0,sRGB:!0,unpackAlignment:4,premultiplyAlpha:!1,dynamic:!1,NPOT:!1,__used:0},function(){this._cache=new bt},{getWebGLTexture:function(e){var t=e.gl,r=this._cache;return r.use(e.__uid__),r.miss("webgl_texture")&&r.put("webgl_texture",t.createTexture()),this.dynamic?this.update(e):r.isDirty()&&(this.update(e),r.fresh()),r.get("webgl_texture")},bind:function(){},unbind:function(){},dirty:function(){this._cache&&this._cache.dirtyAll()},update:function(e){},updateCommon:function(e){var t=e.gl;t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,this.flipY),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,this.premultiplyAlpha),t.pixelStorei(t.UNPACK_ALIGNMENT,this.unpackAlignment),this.format===w.DEPTH_COMPONENT&&(this.useMipmap=!1);var r=e.getGLExtension("EXT_sRGB");this.format===N.SRGB&&!r&&(this.format=N.RGB),this.format===N.SRGB_ALPHA&&!r&&(this.format=N.RGBA),this.NPOT=!this.isPowerOfTwo()},getAvailableWrapS:function(){return this.NPOT?w.CLAMP_TO_EDGE:this.wrapS},getAvailableWrapT:function(){return this.NPOT?w.CLAMP_TO_EDGE:this.wrapT},getAvailableMinFilter:function(){var e=this.minFilter;return this.NPOT||!this.useMipmap?e===w.NEAREST_MIPMAP_NEAREST||e===w.NEAREST_MIPMAP_LINEAR?w.NEAREST:e===w.LINEAR_MIPMAP_LINEAR||e===w.LINEAR_MIPMAP_NEAREST?w.LINEAR:e:e},getAvailableMagFilter:function(){return this.magFilter},nextHighestPowerOfTwo:function(e){--e;for(var t=1;t<32;t<<=1)e=e|e>>t;return e+1},dispose:function(e){var t=this._cache;t.use(e.__uid__);var r=t.get("webgl_texture");r&&e.gl.deleteTexture(r),t.deleteContext(e.__uid__)},isRenderable:function(){},isPowerOfTwo:function(){}});Object.defineProperty(N.prototype,"width",{get:function(){return this._width},set:function(e){this._width=e}});Object.defineProperty(N.prototype,"height",{get:function(){return this._height},set:function(e){this._height=e}});N.BYTE=w.BYTE;N.UNSIGNED_BYTE=w.UNSIGNED_BYTE;N.SHORT=w.SHORT;N.UNSIGNED_SHORT=w.UNSIGNED_SHORT;N.INT=w.INT;N.UNSIGNED_INT=w.UNSIGNED_INT;N.FLOAT=w.FLOAT;N.HALF_FLOAT=36193;N.UNSIGNED_INT_24_8_WEBGL=34042;N.DEPTH_COMPONENT=w.DEPTH_COMPONENT;N.DEPTH_STENCIL=w.DEPTH_STENCIL;N.ALPHA=w.ALPHA;N.RGB=w.RGB;N.RGBA=w.RGBA;N.LUMINANCE=w.LUMINANCE;N.LUMINANCE_ALPHA=w.LUMINANCE_ALPHA;N.SRGB=35904;N.SRGB_ALPHA=35906;N.COMPRESSED_RGB_S3TC_DXT1_EXT=33776;N.COMPRESSED_RGBA_S3TC_DXT1_EXT=33777;N.COMPRESSED_RGBA_S3TC_DXT3_EXT=33778;N.COMPRESSED_RGBA_S3TC_DXT5_EXT=33779;N.NEAREST=w.NEAREST;N.LINEAR=w.LINEAR;N.NEAREST_MIPMAP_NEAREST=w.NEAREST_MIPMAP_NEAREST;N.LINEAR_MIPMAP_NEAREST=w.LINEAR_MIPMAP_NEAREST;N.NEAREST_MIPMAP_LINEAR=w.NEAREST_MIPMAP_LINEAR;N.LINEAR_MIPMAP_LINEAR=w.LINEAR_MIPMAP_LINEAR;N.REPEAT=w.REPEAT;N.CLAMP_TO_EDGE=w.CLAMP_TO_EDGE;N.MIRRORED_REPEAT=w.MIRRORED_REPEAT;var Kt={};Kt.isPowerOfTwo=function(e){return(e&e-1)===0};Kt.nextPowerOfTwo=function(e){return e--,e|=e>>1,e|=e>>2,e|=e>>4,e|=e>>8,e|=e>>16,e++,e};Kt.nearestPowerOfTwo=function(e){return Math.pow(2,Math.round(Math.log(e)/Math.LN2))};var qn=Kt.isPowerOfTwo;function Yn(e){return Math.pow(2,Math.round(Math.log(e)/Math.LN2))}function ss(e,t){var r=Yn(e.width),n=Yn(e.height);t=t||document.createElement("canvas"),t.width=r,t.height=n;var i=t.getContext("2d");return i.drawImage(e.image,0,0,r,n),t}var Z=N.extend(function(){return{image:null,pixels:null,mipmaps:[],convertToPOT:!1}},{textureType:"texture2D",update:function(e){var t=e.gl;t.bindTexture(t.TEXTURE_2D,this._cache.get("webgl_texture")),this.updateCommon(e);var r=this.format,n=this.type,i=!!(this.convertToPOT&&!this.mipmaps.length&&this.image&&(this.wrapS===N.REPEAT||this.wrapT===N.REPEAT)&&this.NPOT);t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,i?this.wrapS:this.getAvailableWrapS()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,i?this.wrapT:this.getAvailableWrapT()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,i?this.magFilter:this.getAvailableMagFilter()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,i?this.minFilter:this.getAvailableMinFilter());var a=e.getGLExtension("EXT_texture_filter_anisotropic");if(a&&this.anisotropic>1&&t.texParameterf(t.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,this.anisotropic),n===36193){var o=e.getGLExtension("OES_texture_half_float");o||(n=w.FLOAT)}if(this.mipmaps.length)for(var s=this.width,f=this.height,u=0;u<this.mipmaps.length;u++){var l=this.mipmaps[u];this._updateTextureData(t,l,u,s,f,r,n,!1),s/=2,f/=2}else this._updateTextureData(t,this,0,this.width,this.height,r,n,i),this.useMipmap&&(!this.NPOT||i)&&t.generateMipmap(t.TEXTURE_2D);t.bindTexture(t.TEXTURE_2D,null)},_updateTextureData:function(e,t,r,n,i,a,o,s){if(t.image){var f=t.image;s&&(this._potCanvas=ss(this,this._potCanvas),f=this._potCanvas),e.texImage2D(e.TEXTURE_2D,r,a,a,o,f)}else a<=N.COMPRESSED_RGBA_S3TC_DXT5_EXT&&a>=N.COMPRESSED_RGB_S3TC_DXT1_EXT?e.compressedTexImage2D(e.TEXTURE_2D,r,a,n,i,0,t.pixels):e.texImage2D(e.TEXTURE_2D,r,a,n,i,0,a,o,t.pixels)},generateMipmap:function(e){var t=e.gl;this.useMipmap&&!this.NPOT&&(t.bindTexture(t.TEXTURE_2D,this._cache.get("webgl_texture")),t.generateMipmap(t.TEXTURE_2D))},isPowerOfTwo:function(){return qn(this.width)&&qn(this.height)},isRenderable:function(){return this.image?this.image.width>0&&this.image.height>0:!!(this.width&&this.height)},bind:function(e){e.gl.bindTexture(e.gl.TEXTURE_2D,this.getWebGLTexture(e))},unbind:function(e){e.gl.bindTexture(e.gl.TEXTURE_2D,null)},load:function(e,t){var r=Q.createImage();t&&(r.crossOrigin=t);var n=this;return r.onload=function(){n.dirty(),n.trigger("success",n)},r.onerror=function(){n.trigger("error",n)},r.src=e,this.image=r,this}});Object.defineProperty(Z.prototype,"width",{get:function(){return this.image?this.image.width:this._width},set:function(e){this.image?console.warn("Texture from image can't set width"):(this._width!==e&&this.dirty(),this._width=e)}});Object.defineProperty(Z.prototype,"height",{get:function(){return this.image?this.image.height:this._height},set:function(e){this.image?console.warn("Texture from image can't set height"):(this._height!==e&&this.dirty(),this._height=e)}});function Ri(e){return{byte:Q.Int8Array,ubyte:Q.Uint8Array,short:Q.Int16Array,ushort:Q.Uint16Array}[e]||Q.Float32Array}function Ir(e){return"attr_"+e}function Ct(e,t,r,n){switch(this.name=e,this.type=t,this.size=r,this.semantic=n||"",this.value=null,r){case 1:this.get=function(i){return this.value[i]},this.set=function(i,a){this.value[i]=a},this.copy=function(i,a){this.value[i]=this.value[i]};break;case 2:this.get=function(i,a){var o=this.value;return a[0]=o[i*2],a[1]=o[i*2+1],a},this.set=function(i,a){var o=this.value;o[i*2]=a[0],o[i*2+1]=a[1]},this.copy=function(i,a){var o=this.value;a*=2,i*=2,o[i]=o[a],o[i+1]=o[a+1]};break;case 3:this.get=function(i,a){var o=i*3,s=this.value;return a[0]=s[o],a[1]=s[o+1],a[2]=s[o+2],a},this.set=function(i,a){var o=i*3,s=this.value;s[o]=a[0],s[o+1]=a[1],s[o+2]=a[2]},this.copy=function(i,a){var o=this.value;a*=3,i*=3,o[i]=o[a],o[i+1]=o[a+1],o[i+2]=o[a+2]};break;case 4:this.get=function(i,a){var o=this.value,s=i*4;return a[0]=o[s],a[1]=o[s+1],a[2]=o[s+2],a[3]=o[s+3],a},this.set=function(i,a){var o=this.value,s=i*4;o[s]=a[0],o[s+1]=a[1],o[s+2]=a[2],o[s+3]=a[3]},this.copy=function(i,a){var o=this.value;a*=4,i*=4,o[i]=o[a],o[i+1]=o[a+1],o[i+2]=o[a+2],o[i+3]=o[a+3]}}}Ct.prototype.init=function(e){if(!this.value||this.value.length!==e*this.size){var t=Ri(this.type);this.value=new t(e*this.size)}};Ct.prototype.fromArray=function(e){var t=Ri(this.type),r;if(e[0]&&e[0].length){var n=0,i=this.size;r=new t(e.length*i);for(var a=0;a<e.length;a++)for(var o=0;o<i;o++)r[n++]=e[a][o]}else r=new t(e);this.value=r};Ct.prototype.clone=function(e){var t=new Ct(this.name,this.type,this.size,this.semantic);return e&&console.warn("todo"),t};function Di(e,t,r,n,i){this.name=e,this.type=t,this.buffer=r,this.size=n,this.semantic=i,this.symbol="",this.needsRemove=!1}function Oi(e){this.buffer=e,this.count=0}var Le=we.extend(function(){return{attributes:{},indices:null,dynamic:!0,_enabledAttributes:null,__used:0}},function(){this._cache=new bt,this._attributeList=Object.keys(this.attributes),this.__vaoCache={}},{mainAttribute:"",pick:null,pickByRay:null,dirty:function(){for(var e=this.getEnabledAttributes(),t=0;t<e.length;t++)this.dirtyAttribute(e[t]);this.dirtyIndices(),this._enabledAttributes=null,this._cache.dirty("any")},dirtyIndices:function(){this._cache.dirtyAll("indices")},dirtyAttribute:function(e){this._cache.dirtyAll(Ir(e)),this._cache.dirtyAll("attributes")},getTriangleIndices:function(e,t){if(e<this.triangleCount&&e>=0){t||(t=[]);var r=this.indices;return t[0]=r[e*3],t[1]=r[e*3+1],t[2]=r[e*3+2],t}},setTriangleIndices:function(e,t){var r=this.indices;r[e*3]=t[0],r[e*3+1]=t[1],r[e*3+2]=t[2]},isUseIndices:function(){return!!this.indices},initIndicesFromArray:function(e){var t,r=this.vertexCount>65535?Q.Uint32Array:Q.Uint16Array;if(e[0]&&e[0].length){var n=0,i=3;t=new r(e.length*i);for(var a=0;a<e.length;a++)for(var o=0;o<i;o++)t[n++]=e[a][o]}else t=new r(e);this.indices=t},createAttribute:function(e,t,r,n){var i=new Ct(e,t,r,n);return this.attributes[e]&&this.removeAttribute(e),this.attributes[e]=i,this._attributeList.push(e),i},removeAttribute:function(e){var t=this._attributeList,r=t.indexOf(e);return r>=0?(t.splice(r,1),delete this.attributes[e],!0):!1},getAttribute:function(e){return this.attributes[e]},getEnabledAttributes:function(){var e=this._enabledAttributes,t=this._attributeList;if(e)return e;for(var r=[],n=this.vertexCount,i=0;i<t.length;i++){var a=t[i],o=this.attributes[a];o.value&&o.value.length===n*o.size&&r.push(a)}return this._enabledAttributes=r,r},getBufferChunks:function(e){var t=this._cache;t.use(e.__uid__);var r=t.isDirty("attributes"),n=t.isDirty("indices");if(r||n){this._updateBuffer(e.gl,r,n);for(var i=this.getEnabledAttributes(),a=0;a<i.length;a++)t.fresh(Ir(i[a]));t.fresh("attributes"),t.fresh("indices")}return t.fresh("any"),t.get("chunks")},_updateBuffer:function(e,t,r){var n=this._cache,i=n.get("chunks"),a=!1;i||(i=[],i[0]={attributeBuffers:[],indicesBuffer:null},n.put("chunks",i),a=!0);var o=i[0],s=o.attributeBuffers,f=o.indicesBuffer;if(t||a){var u=this.getEnabledAttributes(),l={};if(!a)for(var c=0;c<s.length;c++)l[s[c].name]=s[c];for(var d=0;d<u.length;d++){var h=u[d],v=this.attributes[h],p;a||(p=l[h]);var m;p?m=p.buffer:m=e.createBuffer(),n.isDirty(Ir(h))&&(e.bindBuffer(e.ARRAY_BUFFER,m),e.bufferData(e.ARRAY_BUFFER,v.value,this.dynamic?e.DYNAMIC_DRAW:e.STATIC_DRAW)),s[d]=new Di(h,v.type,m,v.size,v.semantic)}for(var c=d;c<s.length;c++)e.deleteBuffer(s[c].buffer);s.length=d}this.isUseIndices()&&(r||a)&&(f||(f=new Oi(e.createBuffer()),o.indicesBuffer=f),f.count=this.indices.length,e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,f.buffer),e.bufferData(e.ELEMENT_ARRAY_BUFFER,this.indices,this.dynamic?e.DYNAMIC_DRAW:e.STATIC_DRAW))},dispose:function(e){var t=this._cache;t.use(e.__uid__);var r=t.get("chunks");if(r)for(var n=0;n<r.length;n++){for(var i=r[n],a=0;a<i.attributeBuffers.length;a++){var o=i.attributeBuffers[a];e.gl.deleteBuffer(o.buffer)}i.indicesBuffer&&e.gl.deleteBuffer(i.indicesBuffer.buffer)}if(this.__vaoCache){var s=e.getGLExtension("OES_vertex_array_object");for(var f in this.__vaoCache){var u=this.__vaoCache[f].vao;u&&s.deleteVertexArrayOES(u)}}this.__vaoCache={},t.deleteContext(e.__uid__)}});Object.defineProperty&&(Object.defineProperty(Le.prototype,"vertexCount",{enumerable:!1,get:function(){var e=this.attributes[this.mainAttribute];return e||(e=this.attributes[this._attributeList[0]]),!e||!e.value?0:e.value.length/e.size}}),Object.defineProperty(Le.prototype,"triangleCount",{enumerable:!1,get:function(){var e=this.indices;return e?e.length/3:0}}));Le.STATIC_DRAW=w.STATIC_DRAW;Le.DYNAMIC_DRAW=w.DYNAMIC_DRAW;Le.STREAM_DRAW=w.STREAM_DRAW;Le.AttributeBuffer=Di;Le.IndicesBuffer=Oi;Le.Attribute=Ct;var Se=_.create,yt=_.add,it=_.set,ke=Le.Attribute,re=Le.extend(function(){return{attributes:{position:new ke("position","float",3,"POSITION"),texcoord0:new ke("texcoord0","float",2,"TEXCOORD_0"),texcoord1:new ke("texcoord1","float",2,"TEXCOORD_1"),normal:new ke("normal","float",3,"NORMAL"),tangent:new ke("tangent","float",4,"TANGENT"),color:new ke("color","float",4,"COLOR"),weight:new ke("weight","float",3,"WEIGHT"),joint:new ke("joint","float",4,"JOINT"),barycentric:new ke("barycentric","float",3,null)},boundingBox:null}},{mainAttribute:"position",updateBoundingBox:function(){var e=this.boundingBox;e||(e=this.boundingBox=new xe);var t=this.attributes.position.value;if(t&&t.length){var r=e.min,n=e.max,i=r.array,a=n.array;_.set(i,t[0],t[1],t[2]),_.set(a,t[0],t[1],t[2]);for(var o=3;o<t.length;){var s=t[o++],f=t[o++],u=t[o++];s<i[0]&&(i[0]=s),f<i[1]&&(i[1]=f),u<i[2]&&(i[2]=u),s>a[0]&&(a[0]=s),f>a[1]&&(a[1]=f),u>a[2]&&(a[2]=u)}r._dirty=!0,n._dirty=!0}},generateVertexNormals:function(){if(this.vertexCount){var e=this.indices,t=this.attributes,r=t.position.value,n=t.normal.value;if(!n||n.length!==r.length)n=t.normal.value=new Q.Float32Array(r.length);else for(var i=0;i<n.length;i++)n[i]=0;for(var a=Se(),o=Se(),s=Se(),f=Se(),u=Se(),l=Se(),c=e?e.length:this.vertexCount,d,h,v,p=0;p<c;){e?(d=e[p++],h=e[p++],v=e[p++]):(d=p++,h=p++,v=p++),it(a,r[d*3],r[d*3+1],r[d*3+2]),it(o,r[h*3],r[h*3+1],r[h*3+2]),it(s,r[v*3],r[v*3+1],r[v*3+2]),_.sub(f,a,o),_.sub(u,o,s),_.cross(l,f,u);for(var i=0;i<3;i++)n[d*3+i]=n[d*3+i]+l[i],n[h*3+i]=n[h*3+i]+l[i],n[v*3+i]=n[v*3+i]+l[i]}for(var i=0;i<n.length;)it(l,n[i],n[i+1],n[i+2]),_.normalize(l,l),n[i++]=l[0],n[i++]=l[1],n[i++]=l[2];this.dirty()}},generateFaceNormals:function(){if(this.vertexCount){this.isUniqueVertex()||this.generateUniqueVertex();var e=this.indices,t=this.attributes,r=t.position.value,n=t.normal.value,i=Se(),a=Se(),o=Se(),s=Se(),f=Se(),u=Se();n||(n=t.normal.value=new Float32Array(r.length));for(var l=e?e.length:this.vertexCount,c,d,h,v=0;v<l;){e?(c=e[v++],d=e[v++],h=e[v++]):(c=v++,d=v++,h=v++),it(i,r[c*3],r[c*3+1],r[c*3+2]),it(a,r[d*3],r[d*3+1],r[d*3+2]),it(o,r[h*3],r[h*3+1],r[h*3+2]),_.sub(s,i,a),_.sub(f,a,o),_.cross(u,s,f),_.normalize(u,u);for(var p=0;p<3;p++)n[c*3+p]=u[p],n[d*3+p]=u[p],n[h*3+p]=u[p]}this.dirty()}},generateTangents:function(){if(this.vertexCount){var e=this.vertexCount,t=this.attributes;t.tangent.value||(t.tangent.value=new Float32Array(e*4));var r=t.texcoord0.value,n=t.position.value,i=t.tangent.value,a=t.normal.value;if(!r){console.warn("Geometry without texcoords can't generate tangents.");return}for(var o=[],s=[],f=0;f<e;f++)o[f]=[0,0,0],s[f]=[0,0,0];for(var u=[0,0,0],l=[0,0,0],c=this.indices,d=c?c.length:this.vertexCount,h,v,p,f=0;f<d;){c?(h=c[f++],v=c[f++],p=c[f++]):(h=f++,v=f++,p=f++);var m=r[h*2],g=r[v*2],T=r[p*2],x=r[h*2+1],y=r[v*2+1],A=r[p*2+1],C=n[h*3],B=n[v*3],P=n[p*3],F=n[h*3+1],H=n[v*3+1],I=n[p*3+1],V=n[h*3+2],k=n[v*3+2],U=n[p*3+2],W=B-C,X=P-C,K=H-F,ne=I-F,pe=k-V,Ee=U-V,ce=g-m,ge=T-m,he=y-x,Ae=A-x,De=1/(ce*Ae-he*ge);u[0]=(Ae*W-he*X)*De,u[1]=(Ae*K-he*ne)*De,u[2]=(Ae*pe-he*Ee)*De,l[0]=(ce*X-ge*W)*De,l[1]=(ce*ne-ge*K)*De,l[2]=(ce*Ee-ge*pe)*De,yt(o[h],o[h],u),yt(o[v],o[v],u),yt(o[p],o[p],u),yt(s[h],s[h],l),yt(s[v],s[v],l),yt(s[p],s[p],l)}for(var Ne=Se(),Nt=Se(),Ve=Se(),f=0;f<e;f++){Ve[0]=a[f*3],Ve[1]=a[f*3+1],Ve[2]=a[f*3+2];var pt=o[f];_.scale(Ne,Ve,_.dot(Ve,pt)),_.sub(Ne,pt,Ne),_.normalize(Ne,Ne),_.cross(Nt,Ve,pt),i[f*4]=Ne[0],i[f*4+1]=Ne[1],i[f*4+2]=Ne[2],i[f*4+3]=_.dot(Nt,s[f])<0?-1:1}this.dirty()}},isUniqueVertex:function(){return this.isUseIndices()?this.vertexCount===this.indices.length:!0},generateUniqueVertex:function(){if(!(!this.vertexCount||!this.indices)){this.indices.length>65535&&(this.indices=new Q.Uint32Array(this.indices));for(var e=this.attributes,t=this.indices,r=this.getEnabledAttributes(),n={},i=0;i<r.length;i++){var a=r[i];n[a]=e[a].value,e[a].init(this.indices.length)}for(var o=0,s=0;s<t.length;s++){for(var f=t[s],i=0;i<r.length;i++)for(var a=r[i],u=e[a].value,l=e[a].size,c=0;c<l;c++)u[o*l+c]=n[a][f*l+c];t[s]=o,o++}this.dirty()}},generateBarycentric:function(){if(this.vertexCount){this.isUniqueVertex()||this.generateUniqueVertex();var e=this.attributes,t=e.barycentric.value,r=this.indices;if(!(t&&t.length===r.length*3)){t=e.barycentric.value=new Float32Array(r.length*3);for(var n=0;n<(r?r.length:this.vertexCount/3);)for(var i=0;i<3;i++){var a=r?r[n++]:n*3+i;t[a*3+i]=1}this.dirty()}}},applyTransform:function(e){var t=this.attributes,r=t.position.value,n=t.normal.value,i=t.tangent.value;e=e.array;var a=b.create();b.invert(a,e),b.transpose(a,a);var o=_.transformMat4,s=_.forEach;s(r,3,0,null,o,e),n&&s(n,3,0,null,o,a),i&&s(i,4,0,null,o,a),this.boundingBox&&this.updateBoundingBox()},dispose:function(e){var t=this._cache;t.use(e.__uid__);var r=t.get("chunks");if(r)for(var n=0;n<r.length;n++){for(var i=r[n],a=0;a<i.attributeBuffers.length;a++){var o=i.attributeBuffers[a];e.gl.deleteBuffer(o.buffer)}i.indicesBuffer&&e.gl.deleteBuffer(i.indicesBuffer.buffer)}if(this.__vaoCache){var s=e.getGLExtension("OES_vertex_array_object");for(var f in this.__vaoCache){var u=this.__vaoCache[f].vao;u&&s.deleteVertexArrayOES(u)}}this.__vaoCache={},t.deleteContext(e.__uid__)}});re.STATIC_DRAW=Le.STATIC_DRAW;re.DYNAMIC_DRAW=Le.DYNAMIC_DRAW;re.STREAM_DRAW=Le.STREAM_DRAW;re.AttributeBuffer=Le.AttributeBuffer;re.IndicesBuffer=Le.IndicesBuffer;re.Attribute=ke;const fs=`vec3 calcAmbientSHLight(int idx, vec3 N) {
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
}`;var Ue="uniform vec3 ",It="uniform float ",xt="@export clay.header.",Tt="@end",ye=":unconfigurable;";const us=[xt+"directional_light",Ue+"directionalLightDirection[DIRECTIONAL_LIGHT_COUNT]"+ye,Ue+"directionalLightColor[DIRECTIONAL_LIGHT_COUNT]"+ye,Tt,xt+"ambient_light",Ue+"ambientLightColor[AMBIENT_LIGHT_COUNT]"+ye,Tt,xt+"ambient_sh_light",Ue+"ambientSHLightColor[AMBIENT_SH_LIGHT_COUNT]"+ye,Ue+"ambientSHLightCoefficients[AMBIENT_SH_LIGHT_COUNT * 9]"+ye,fs,Tt,xt+"ambient_cubemap_light",Ue+"ambientCubemapLightColor[AMBIENT_CUBEMAP_LIGHT_COUNT]"+ye,"uniform samplerCube ambientCubemapLightCubemap[AMBIENT_CUBEMAP_LIGHT_COUNT]"+ye,"uniform sampler2D ambientCubemapLightBRDFLookup[AMBIENT_CUBEMAP_LIGHT_COUNT]"+ye,Tt,xt+"point_light",Ue+"pointLightPosition[POINT_LIGHT_COUNT]"+ye,It+"pointLightRange[POINT_LIGHT_COUNT]"+ye,Ue+"pointLightColor[POINT_LIGHT_COUNT]"+ye,Tt,xt+"spot_light",Ue+"spotLightPosition[SPOT_LIGHT_COUNT]"+ye,Ue+"spotLightDirection[SPOT_LIGHT_COUNT]"+ye,It+"spotLightRange[SPOT_LIGHT_COUNT]"+ye,It+"spotLightUmbraAngleCosine[SPOT_LIGHT_COUNT]"+ye,It+"spotLightPenumbraAngleCosine[SPOT_LIGHT_COUNT]"+ye,It+"spotLightFalloffFactor[SPOT_LIGHT_COUNT]"+ye,Ue+"spotLightColor[SPOT_LIGHT_COUNT]"+ye,Tt].join(`
`);O.import(us);var Ge=Xe.extend(function(){return{color:[1,1,1],intensity:1,castShadow:!0,shadowResolution:512,group:0}},{type:"",clone:function(){var e=Xe.prototype.clone.call(this);return e.color=Array.prototype.slice.call(this.color),e.intensity=this.intensity,e.castShadow=this.castShadow,e.shadowResolution=this.shadowResolution,e}}),Gt=function(e,t){this.normal=e||new E(0,1,0),this.distance=t||0};Gt.prototype={constructor:Gt,distanceToPoint:function(e){return _.dot(e.array,this.normal.array)-this.distance},projectPoint:function(e,t){t||(t=new E);var r=this.distanceToPoint(e);return _.scaleAndAdd(t.array,e.array,this.normal.array,-r),t._dirty=!0,t},normalize:function(){var e=1/_.len(this.normal.array);_.scale(this.normal.array,e),this.distance*=e},intersectFrustum:function(e){for(var t=e.vertices,r=this.normal.array,n=_.dot(t[0].array,r)>this.distance,i=1;i<8;i++)if(_.dot(t[i].array,r)>this.distance!=n)return!0},intersectLine:function(){var e=_.create();return function(t,r,n){var i=this.distanceToPoint(t),a=this.distanceToPoint(r);if(i>0&&a>0||i<0&&a<0)return null;var o=this.normal.array,s=this.distance,f=t.array;_.sub(e,r.array,t.array),_.normalize(e,e);var u=_.dot(o,e);if(u===0)return null;n||(n=new E);var l=(_.dot(o,f)-s)/u;return _.scaleAndAdd(n.array,f,e,-l),n._dirty=!0,n}}(),applyTransform:function(){var e=b.create(),t=S.create(),r=S.create();return r[3]=1,function(n){n=n.array,_.scale(r,this.normal.array,this.distance),S.transformMat4(r,r,n),this.distance=_.dot(r,this.normal.array),b.invert(e,n),b.transpose(e,e),t[3]=0,_.copy(t,this.normal.array),S.transformMat4(t,t,e),_.copy(this.normal.array,t)}}(),copy:function(e){_.copy(this.normal.array,e.normal.array),this.normal._dirty=!0,this.distance=e.distance},clone:function(){var e=new Gt;return e.copy(this),e}};var ue=_.set,Zn=_.copy,Kn=_.transformMat4,Br=Math.min,Fr=Math.max,xr=function(){this.planes=[];for(var e=0;e<6;e++)this.planes.push(new Gt);this.boundingBox=new xe,this.vertices=[];for(var e=0;e<8;e++)this.vertices[e]=_.fromValues(0,0,0)};xr.prototype={setFromProjection:function(e){var t=this.planes,r=e.array,n=r[0],i=r[1],a=r[2],o=r[3],s=r[4],f=r[5],u=r[6],l=r[7],c=r[8],d=r[9],h=r[10],v=r[11],p=r[12],m=r[13],g=r[14],T=r[15];ue(t[0].normal.array,o-n,l-s,v-c),t[0].distance=-(T-p),t[0].normalize(),ue(t[1].normal.array,o+n,l+s,v+c),t[1].distance=-(T+p),t[1].normalize(),ue(t[2].normal.array,o+i,l+f,v+d),t[2].distance=-(T+m),t[2].normalize(),ue(t[3].normal.array,o-i,l-f,v-d),t[3].distance=-(T-m),t[3].normalize(),ue(t[4].normal.array,o-a,l-u,v-h),t[4].distance=-(T-g),t[4].normalize(),ue(t[5].normal.array,o+a,l+u,v+h),t[5].distance=-(T+g),t[5].normalize();var x=this.boundingBox,y=this.vertices;if(T===0){var A=f/n,C=-g/(h-1),B=-g/(h+1),P=-B/f,F=-C/f;x.min.set(-P*A,-P,B),x.max.set(P*A,P,C),ue(y[0],-P*A,-P,B),ue(y[1],-P*A,P,B),ue(y[2],P*A,-P,B),ue(y[3],P*A,P,B),ue(y[4],-F*A,-F,C),ue(y[5],-F*A,F,C),ue(y[6],F*A,-F,C),ue(y[7],F*A,F,C)}else{var H=(-1-p)/n,I=(1-p)/n,V=(1-m)/f,k=(-1-m)/f,U=(-1-g)/h,W=(1-g)/h;x.min.set(Math.min(H,I),Math.min(k,V),Math.min(W,U)),x.max.set(Math.max(I,H),Math.max(V,k),Math.max(U,W));var X=x.min.array,K=x.max.array;ue(y[0],X[0],X[1],X[2]),ue(y[1],X[0],K[1],X[2]),ue(y[2],K[0],X[1],X[2]),ue(y[3],K[0],K[1],X[2]),ue(y[4],X[0],X[1],K[2]),ue(y[5],X[0],K[1],K[2]),ue(y[6],K[0],X[1],K[2]),ue(y[7],K[0],K[1],K[2])}},getTransformedBoundingBox:function(){var e=_.create();return function(t,r){var n=this.vertices,i=r.array,a=t.min,o=t.max,s=a.array,f=o.array,u=n[0];Kn(e,u,i),Zn(s,e),Zn(f,e);for(var l=1;l<8;l++)u=n[l],Kn(e,u,i),s[0]=Br(e[0],s[0]),s[1]=Br(e[1],s[1]),s[2]=Br(e[2],s[2]),f[0]=Fr(e[0],f[0]),f[1]=Fr(e[1],f[1]),f[2]=Fr(e[2],f[2]);return a._dirty=!0,o._dirty=!0,t}}()};var Ur=1e-5,ht=function(e,t){this.origin=e||new E,this.direction=t||new E};ht.prototype={constructor:ht,intersectPlane:function(e,t){var r=e.normal.array,n=e.distance,i=this.origin.array,a=this.direction.array,o=_.dot(r,a);if(o===0)return null;t||(t=new E);var s=(_.dot(r,i)-n)/o;return _.scaleAndAdd(t.array,i,a,-s),t._dirty=!0,t},mirrorAgainstPlane:function(e){var t=_.dot(e.normal.array,this.direction.array);_.scaleAndAdd(this.direction.array,this.direction.array,e.normal.array,-t*2),this.direction._dirty=!0},distanceToPoint:function(){var e=_.create();return function(t){_.sub(e,t,this.origin.array);var r=_.dot(e,this.direction.array);if(r<0)return _.distance(this.origin.array,t);var n=_.lenSquared(e);return Math.sqrt(n-r*r)}}(),intersectSphere:function(){var e=_.create();return function(t,r,n){var i=this.origin.array,a=this.direction.array;t=t.array,_.sub(e,t,i);var o=_.dot(e,a),s=_.squaredLength(e),f=s-o*o,u=r*r;if(!(f>u)){var l=Math.sqrt(u-f),c=o-l,d=o+l;return n||(n=new E),c<0?d<0?null:(_.scaleAndAdd(n.array,i,a,d),n):(_.scaleAndAdd(n.array,i,a,c),n)}}}(),intersectBoundingBox:function(e,t){var r=this.direction.array,n=this.origin.array,i=e.min.array,a=e.max.array,o=1/r[0],s=1/r[1],f=1/r[2],u,l,c,d,h,v;if(o>=0?(u=(i[0]-n[0])*o,l=(a[0]-n[0])*o):(l=(i[0]-n[0])*o,u=(a[0]-n[0])*o),s>=0?(c=(i[1]-n[1])*s,d=(a[1]-n[1])*s):(d=(i[1]-n[1])*s,c=(a[1]-n[1])*s),u>d||c>l||((c>u||u!==u)&&(u=c),(d<l||l!==l)&&(l=d),f>=0?(h=(i[2]-n[2])*f,v=(a[2]-n[2])*f):(v=(i[2]-n[2])*f,h=(a[2]-n[2])*f),u>v||h>l)||((h>u||u!==u)&&(u=h),(v<l||l!==l)&&(l=v),l<0))return null;var p=u>=0?u:l;return t||(t=new E),_.scaleAndAdd(t.array,n,r,p),t},intersectTriangle:function(){var e=_.create(),t=_.create(),r=_.create(),n=_.create();return function(i,a,o,s,f,u){var l=this.direction.array,c=this.origin.array;i=i.array,a=a.array,o=o.array,_.sub(e,a,i),_.sub(t,o,i),_.cross(n,t,l);var d=_.dot(e,n);if(s){if(d>-Ur)return null}else if(d>-Ur&&d<Ur)return null;_.sub(r,c,i);var h=_.dot(n,r)/d;if(h<0||h>1)return null;_.cross(n,e,r);var v=_.dot(l,n)/d;if(v<0||v>1||h+v>1)return null;_.cross(n,e,t);var p=-_.dot(r,n)/d;return p<0?null:(f||(f=new E),u&&E.set(u,1-h-v,h,v),_.scaleAndAdd(f.array,c,l,p),f)}}(),applyTransform:function(e){E.add(this.direction,this.direction,this.origin),E.transformMat4(this.origin,this.origin,e),E.transformMat4(this.direction,this.direction,e),E.sub(this.direction,this.direction,this.origin),E.normalize(this.direction,this.direction)},copy:function(e){E.copy(this.origin,e.origin),E.copy(this.direction,e.direction)},clone:function(){var e=new ht;return e.copy(this),e}};var Mt=Xe.extend(function(){return{projectionMatrix:new D,invProjectionMatrix:new D,viewMatrix:new D,frustum:new xr}},function(){this.update(!0)},{update:function(e){Xe.prototype.update.call(this,e),D.invert(this.viewMatrix,this.worldTransform),this.updateProjectionMatrix(),D.invert(this.invProjectionMatrix,this.projectionMatrix),this.frustum.setFromProjection(this.projectionMatrix)},setViewMatrix:function(e){D.copy(this.viewMatrix,e),D.invert(this.worldTransform,e),this.decomposeWorldTransform()},decomposeProjectionMatrix:function(){},setProjectionMatrix:function(e){D.copy(this.projectionMatrix,e),D.invert(this.invProjectionMatrix,e),this.decomposeProjectionMatrix()},updateProjectionMatrix:function(){},castRay:function(){var e=S.create();return function(t,r){var n=r!==void 0?r:new ht,i=t.array[0],a=t.array[1];return S.set(e,i,a,-1,1),S.transformMat4(e,e,this.invProjectionMatrix.array),S.transformMat4(e,e,this.worldTransform.array),_.scale(n.origin.array,e,1/e[3]),S.set(e,i,a,1,1),S.transformMat4(e,e,this.invProjectionMatrix.array),S.transformMat4(e,e,this.worldTransform.array),_.scale(e,e,1/e[3]),_.sub(n.direction.array,e,n.origin.array),_.normalize(n.direction.array,n.direction.array),n.direction._dirty=!0,n.origin._dirty=!0,n}}()}),ls=b.create(),Qn=b.create(),zr={};function cs(e){var t=[],r=Object.keys(e);r.sort();for(var n=0;n<r.length;n++){var i=r[n];t.push(i+" "+e[i])}var a=t.join(`
`);if(zr[a])return zr[a];var o=le.genGUID();return zr[a]=o,o}function Tr(){this.opaque=[],this.transparent=[],this._opaqueCount=0,this._transparentCount=0}Tr.prototype.startCount=function(){this._opaqueCount=0,this._transparentCount=0};Tr.prototype.add=function(e,t){t?this.transparent[this._transparentCount++]=e:this.opaque[this._opaqueCount++]=e};Tr.prototype.endCount=function(){this.transparent.length=this._transparentCount,this.opaque.length=this._opaqueCount};var nt=Xe.extend(function(){return{material:null,lights:[],viewBoundingBoxLastFrame:new xe,shadowUniforms:{},_cameraList:[],_lightUniforms:{},_previousLightNumber:{},_lightNumber:{},_lightProgramKeys:{},_nodeRepository:{},_renderLists:new vt(20)}},function(){this._scene=this},{addToScene:function(e){e instanceof Mt?(this._cameraList.length>0&&console.warn("Found multiple camera in one scene. Use the fist one."),this._cameraList.push(e)):e instanceof Ge&&this.lights.push(e),e.name&&(this._nodeRepository[e.name]=e)},removeFromScene:function(e){var t;e instanceof Mt?(t=this._cameraList.indexOf(e),t>=0&&this._cameraList.splice(t,1)):e instanceof Ge&&(t=this.lights.indexOf(e),t>=0&&this.lights.splice(t,1)),e.name&&delete this._nodeRepository[e.name]},getNode:function(e){return this._nodeRepository[e]},setMainCamera:function(e){var t=this._cameraList.indexOf(e);t>=0&&this._cameraList.splice(t,1),this._cameraList.unshift(e)},getMainCamera:function(){return this._cameraList[0]},getLights:function(){return this.lights},updateLights:function(){var e=this.lights;this._previousLightNumber=this._lightNumber;for(var t={},r=0;r<e.length;r++){var n=e[r];if(!n.invisible){var i=n.group;t[i]||(t[i]={}),t[i][n.type]=t[i][n.type]||0,t[i][n.type]++}}this._lightNumber=t;for(var a in t)this._lightProgramKeys[a]=cs(t[a]);this._updateLightUniforms()},cloneNode:function(e){var t=e.clone(),r={};function n(i,a){r[i.__uid__]=a;for(var o=0;o<i._children.length;o++){var s=i._children[o],f=a._children[o];n(s,f)}}return n(e,t),t.traverse(function(i){i.skeleton&&(i.skeleton=i.skeleton.clone(r)),i.material&&(i.material=i.material.clone())}),t},updateRenderList:function(e,t){var r=e.__uid__,n=this._renderLists.get(r);n||(n=new Tr,this._renderLists.put(r,n)),n.startCount(),t&&(this.viewBoundingBoxLastFrame.min.set(1/0,1/0,1/0),this.viewBoundingBoxLastFrame.max.set(-1/0,-1/0,-1/0));var i=this.material&&this.material.transparent||!1;return this._doUpdateRenderList(this,e,i,n,t),n.endCount(),n},getRenderList:function(e){return this._renderLists.get(e.__uid__)},_doUpdateRenderList:function(e,t,r,n,i){if(!e.invisible)for(var a=0;a<e._children.length;a++){var o=e._children[a];if(o.isRenderable()){var s=o.isSkinnedMesh()?ls:o.worldTransform.array,f=o.geometry;b.multiplyAffine(Qn,t.viewMatrix.array,s),(i&&!f.boundingBox||!this.isFrustumCulled(o,t,Qn))&&n.add(o,o.material.transparent||r)}o._children.length>0&&this._doUpdateRenderList(o,t,r,n,i)}},isFrustumCulled:function(){var e=new xe,t=new D;return function(r,n,i){var a=r.boundingBox;if(a||(r.skeleton&&r.skeleton.boundingBox?a=r.skeleton.boundingBox:a=r.geometry.boundingBox),!a)return!1;if(t.array=i,e.transformFrom(a,t),r.castShadow&&this.viewBoundingBoxLastFrame.union(e),r.frustumCulling){if(!e.intersectBoundingBox(n.frustum.boundingBox))return!0;t.array=n.projectionMatrix.array,e.max.array[2]>0&&e.min.array[2]<0&&(e.max.array[2]=-1e-20),e.applyProjection(t);var o=e.min.array,s=e.max.array;if(s[0]<-1||o[0]>1||s[1]<-1||o[1]>1||s[2]<-1||o[2]>1)return!0}return!1}}(),_updateLightUniforms:function(){var e=this.lights;e.sort(hs);var t=this._lightUniforms;for(var r in t)for(var n in t[r])t[r][n].value.length=0;for(var i=0;i<e.length;i++){var a=e[i];if(!a.invisible){var r=a.group;for(var n in a.uniformTemplates){var o=a.uniformTemplates[n],s=o.value(a);if(s!=null){t[r]||(t[r]={}),t[r][n]||(t[r][n]={type:"",value:[]});var f=t[r][n];switch(f.type=o.type+"v",o.type){case"1i":case"1f":case"t":f.value.push(s);break;case"2f":case"3f":case"4f":for(var u=0;u<s.length;u++)f.value.push(s[u]);break;default:console.error("Unkown light uniform type "+o.type)}}}}}},getLightGroups:function(){var e=[];for(var t in this._lightNumber)e.push(t);return e},getNumberChangedLightGroups:function(){var e=[];for(var t in this._lightNumber)this.isLightNumberChanged(t)&&e.push(t);return e},isLightNumberChanged:function(e){var t=this._previousLightNumber,r=this._lightNumber;for(var n in r[e])if(!t[e]||r[e][n]!==t[e][n])return!0;for(var n in t[e])if(!r[e]||r[e][n]!==t[e][n])return!0;return!1},getLightsNumbers:function(e){return this._lightNumber[e]},getProgramKey:function(e){return this._lightProgramKeys[e]},setLightUniforms:function(){function e(t,r,n){for(var i in t){var a=t[i];if(a.type==="tv"){if(!r.hasUniform(i))continue;for(var o=[],s=0;s<a.value.length;s++){var f=a.value[s],u=r.takeCurrentTextureSlot(n,f);o.push(u)}r.setUniform(n.gl,"1iv",i,o)}else r.setUniform(n.gl,a.type,i,a.value)}}return function(t,r,n){e(this._lightUniforms[r],t,n),e(this.shadowUniforms,t,n)}}(),dispose:function(){this.material=null,this._opaqueList=[],this._transparentList=[],this.lights=[],this._lightUniforms={},this._lightNumber={},this._nodeRepository={}}});function hs(e,t){if(t.castShadow&&!e.castShadow)return!0}var ar=Kt.isPowerOfTwo,ds=["px","nx","py","ny","pz","nz"],dt=N.extend(function(){return{image:{px:null,nx:null,py:null,ny:null,pz:null,nz:null},pixels:{px:null,nx:null,py:null,ny:null,pz:null,nz:null},mipmaps:[]}},{textureType:"textureCube",update:function(e){var t=e.gl;t.bindTexture(t.TEXTURE_CUBE_MAP,this._cache.get("webgl_texture")),this.updateCommon(e);var r=this.format,n=this.type;t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_S,this.getAvailableWrapS()),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_T,this.getAvailableWrapT()),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MAG_FILTER,this.getAvailableMagFilter()),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MIN_FILTER,this.getAvailableMinFilter());var i=e.getGLExtension("EXT_texture_filter_anisotropic");if(i&&this.anisotropic>1&&t.texParameterf(t.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_ANISOTROPY_EXT,this.anisotropic),n===36193){var a=e.getGLExtension("OES_texture_half_float");a||(n=w.FLOAT)}if(this.mipmaps.length)for(var o=this.width,s=this.height,f=0;f<this.mipmaps.length;f++){var u=this.mipmaps[f];this._updateTextureData(t,u,f,o,s,r,n),o/=2,s/=2}else this._updateTextureData(t,this,0,this.width,this.height,r,n),!this.NPOT&&this.useMipmap&&t.generateMipmap(t.TEXTURE_CUBE_MAP);t.bindTexture(t.TEXTURE_CUBE_MAP,null)},_updateTextureData:function(e,t,r,n,i,a,o){for(var s=0;s<6;s++){var f=ds[s],u=t.image&&t.image[f];u?e.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+s,r,a,a,o,u):e.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+s,r,a,n,i,0,a,o,t.pixels&&t.pixels[f])}},generateMipmap:function(e){var t=e.gl;this.useMipmap&&!this.NPOT&&(t.bindTexture(t.TEXTURE_CUBE_MAP,this._cache.get("webgl_texture")),t.generateMipmap(t.TEXTURE_CUBE_MAP))},bind:function(e){e.gl.bindTexture(e.gl.TEXTURE_CUBE_MAP,this.getWebGLTexture(e))},unbind:function(e){e.gl.bindTexture(e.gl.TEXTURE_CUBE_MAP,null)},isPowerOfTwo:function(){return this.image.px?ar(this.image.px.width)&&ar(this.image.px.height):ar(this.width)&&ar(this.height)},isRenderable:function(){return this.image.px?Et(this.image.px)&&Et(this.image.nx)&&Et(this.image.py)&&Et(this.image.ny)&&Et(this.image.pz)&&Et(this.image.nz):!!(this.width&&this.height)},load:function(e,t){var r=0,n=this;return le.each(e,function(i,a){var o=Q.createImage();t&&(o.crossOrigin=t),o.onload=function(){r--,r===0&&(n.dirty(),n.trigger("success",n))},o.onerror=function(){r--},r++,o.src=i,n.image[a]=o}),this}});Object.defineProperty(dt.prototype,"width",{get:function(){return this.image&&this.image.px?this.image.px.width:this._width},set:function(e){this.image&&this.image.px?console.warn("Texture from image can't set width"):(this._width!==e&&this.dirty(),this._width=e)}});Object.defineProperty(dt.prototype,"height",{get:function(){return this.image&&this.image.px?this.image.px.height:this._height},set:function(e){this.image&&this.image.px?console.warn("Texture from image can't set height"):(this._height!==e&&this.dirty(),this._height=e)}});function Et(e){return e.width>0&&e.height>0}var me=Mt.extend({fov:50,aspect:1,near:.1,far:2e3},{updateProjectionMatrix:function(){var e=this.fov/180*Math.PI;this.projectionMatrix.perspective(e,this.aspect,this.near,this.far)},decomposeProjectionMatrix:function(){var e=this.projectionMatrix.array,t=Math.atan(1/e[5])*2;this.fov=t/Math.PI*180,this.aspect=e[5]/e[0],this.near=e[14]/(e[10]-1),this.far=e[14]/(e[10]+1)},clone:function(){var e=Mt.prototype.clone.call(this);return e.fov=this.fov,e.aspect=this.aspect,e.near=this.near,e.far=this.far,e}}),or="framebuffer",Ze="renderbuffer",Jn=Ze+"_width",$n=Ze+"_height",Hr=Ze+"_attached",Gr="depthtexture_attached",at=w.FRAMEBUFFER,Bt=w.RENDERBUFFER,zt=w.DEPTH_ATTACHMENT,Ii=w.COLOR_ATTACHMENT0,ve=we.extend({depthBuffer:!0,viewport:null,_width:0,_height:0,_textures:null,_boundRenderer:null},function(){this._cache=new bt,this._textures={}},{getTextureWidth:function(){return this._width},getTextureHeight:function(){return this._height},bind:function(e){if(e.__currentFrameBuffer){if(e.__currentFrameBuffer===this)return;console.warn("Renderer already bound with another framebuffer. Unbind it first")}e.__currentFrameBuffer=this;var t=e.gl;t.bindFramebuffer(at,this._getFrameBufferGL(e)),this._boundRenderer=e;var r=this._cache;r.put("viewport",e.viewport);var n=!1,i,a;for(var o in this._textures){n=!0;var s=this._textures[o];s&&(i=s.texture.width,a=s.texture.height,this._doAttach(e,s.texture,o,s.target))}this._width=i,this._height=a,!n&&this.depthBuffer&&console.error("Must attach texture before bind, or renderbuffer may have incorrect width and height."),this.viewport?e.setViewport(this.viewport):e.setViewport(0,0,i,a,1);var f=r.get("attached_textures");if(f){for(var o in f)if(!this._textures[o]){var u=f[o];this._doDetach(t,o,u)}}if(!r.get(Gr)&&this.depthBuffer){r.miss(Ze)&&r.put(Ze,t.createRenderbuffer());var l=r.get(Ze);(i!==r.get(Jn)||a!==r.get($n))&&(t.bindRenderbuffer(Bt,l),t.renderbufferStorage(Bt,t.DEPTH_COMPONENT16,i,a),r.put(Jn,i),r.put($n,a),t.bindRenderbuffer(Bt,null)),r.get(Hr)||(t.framebufferRenderbuffer(at,zt,Bt,l),r.put(Hr,!0))}},unbind:function(e){e.__currentFrameBuffer=null;var t=e.gl;t.bindFramebuffer(at,null),this._boundRenderer=null,this._cache.use(e.__uid__);var r=this._cache.get("viewport");r&&e.setViewport(r),this.updateMipmap(e)},updateMipmap:function(e){var t=e.gl;for(var r in this._textures){var n=this._textures[r];if(n){var i=n.texture;if(!i.NPOT&&i.useMipmap&&i.minFilter===N.LINEAR_MIPMAP_LINEAR){var a=i.textureType==="textureCube"?w.TEXTURE_CUBE_MAP:w.TEXTURE_2D;t.bindTexture(a,i.getWebGLTexture(e)),t.generateMipmap(a),t.bindTexture(a,null)}}}},checkStatus:function(e){return e.checkFramebufferStatus(at)},_getFrameBufferGL:function(e){var t=this._cache;return t.use(e.__uid__),t.miss(or)&&t.put(or,e.gl.createFramebuffer()),t.get(or)},attach:function(e,t,r){if(!e.width)throw new Error("The texture attached to color buffer is not a valid.");t=t||Ii,r=r||w.TEXTURE_2D;var n=this._boundRenderer,i=n&&n.gl,a;if(i){var o=this._cache;o.use(n.__uid__),a=o.get("attached_textures")}var s=this._textures[t];if(!(s&&s.target===r&&s.texture===e&&a&&a[t]!=null)){var f=!0;n&&(f=this._doAttach(n,e,t,r),this.viewport||n.setViewport(0,0,e.width,e.height,1)),f&&(this._textures[t]=this._textures[t]||{},this._textures[t].texture=e,this._textures[t].target=r)}},_doAttach:function(e,t,r,n){var i=e.gl,a=t.getWebGLTexture(e),o=this._cache.get("attached_textures");if(o&&o[r]){var s=o[r];if(s.texture===t&&s.target===n)return}r=+r;var f=!0;if(r===zt||r===w.DEPTH_STENCIL_ATTACHMENT){var u=e.getGLExtension("WEBGL_depth_texture");if(u||(console.error("Depth texture is not supported by the browser"),f=!1),t.format!==w.DEPTH_COMPONENT&&t.format!==w.DEPTH_STENCIL&&(console.error("The texture attached to depth buffer is not a valid."),f=!1),f){var l=this._cache.get(Ze);l&&(i.framebufferRenderbuffer(at,zt,Bt,null),i.deleteRenderbuffer(l),this._cache.put(Ze,!1)),this._cache.put(Hr,!1),this._cache.put(Gr,!0)}}return i.framebufferTexture2D(at,r,n,a,0),o||(o={},this._cache.put("attached_textures",o)),o[r]=o[r]||{},o[r].texture=t,o[r].target=n,f},_doDetach:function(e,t,r){e.framebufferTexture2D(at,t,r,null,0);var n=this._cache.get("attached_textures");n&&n[t]&&(n[t]=null),(t===zt||t===w.DEPTH_STENCIL_ATTACHMENT)&&this._cache.put(Gr,!1)},detach:function(e,t){if(this._textures[e]=null,this._boundRenderer){var r=this._cache;r.use(this._boundRenderer.__uid__),this._doDetach(this._boundRenderer.gl,e,t)}},dispose:function(e){var t=e.gl,r=this._cache;r.use(e.__uid__);var n=r.get(Ze);n&&t.deleteRenderbuffer(n);var i=r.get(or);i&&t.deleteFramebuffer(i),r.deleteContext(e.__uid__),this._textures={}}});ve.DEPTH_ATTACHMENT=zt;ve.COLOR_ATTACHMENT0=Ii;ve.STENCIL_ATTACHMENT=w.STENCIL_ATTACHMENT;ve.DEPTH_STENCIL_ATTACHMENT=w.DEPTH_STENCIL_ATTACHMENT;var vs=["px","nx","py","ny","pz","nz"],hn=we.extend(function(){var e={position:new E,far:1e3,near:.1,texture:null,shadowMapPass:null},t=e._cameras={px:new me({fov:90}),nx:new me({fov:90}),py:new me({fov:90}),ny:new me({fov:90}),pz:new me({fov:90}),nz:new me({fov:90})};return t.px.lookAt(E.POSITIVE_X,E.NEGATIVE_Y),t.nx.lookAt(E.NEGATIVE_X,E.NEGATIVE_Y),t.py.lookAt(E.POSITIVE_Y,E.POSITIVE_Z),t.ny.lookAt(E.NEGATIVE_Y,E.NEGATIVE_Z),t.pz.lookAt(E.POSITIVE_Z,E.NEGATIVE_Y),t.nz.lookAt(E.NEGATIVE_Z,E.NEGATIVE_Y),e._frameBuffer=new ve,e},{getCamera:function(e){return this._cameras[e]},render:function(e,t,r){var n=e.gl;r||t.update();for(var i=this.texture.width,a=2*Math.atan(i/(i-.5))/Math.PI*180,o=0;o<6;o++){var s=vs[o],f=this._cameras[s];if(E.copy(f.position,this.position),f.far=this.far,f.near=this.near,f.fov=a,this.shadowMapPass){f.update();var u=t.getBoundingBox();u.applyTransform(f.viewMatrix),t.viewBoundingBoxLastFrame.copy(u),this.shadowMapPass.render(e,t,f,!0)}this._frameBuffer.attach(this.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+o),this._frameBuffer.bind(e),e.render(t,f,!0),this._frameBuffer.unbind(e)}},dispose:function(e){this._frameBuffer.dispose(e)}}),dn=re.extend({dynamic:!1,widthSegments:1,heightSegments:1},function(){this.build()},{build:function(){for(var e=this.heightSegments,t=this.widthSegments,r=this.attributes,n=[],i=[],a=[],o=[],s=0;s<=e;s++)for(var f=s/e,u=0;u<=t;u++){var l=u/t;if(n.push([2*l-1,2*f-1,0]),i&&i.push([l,f]),a&&a.push([0,0,1]),u<t&&s<e){var c=u+s*(t+1);o.push([c,c+1,c+t+1]),o.push([c+t+1,c+1,c+t+2])}}r.position.fromArray(n),r.texcoord0.fromArray(i),r.normal.fromArray(a),this.initIndicesFromArray(o),this.boundingBox=new xe,this.boundingBox.min.set(-1,-1,0),this.boundingBox.max.set(1,1,0)}}),fe=new D,Bi=re.extend({dynamic:!1,widthSegments:1,heightSegments:1,depthSegments:1,inside:!1},function(){this.build()},{build:function(){var e={px:wt("px",this.depthSegments,this.heightSegments),nx:wt("nx",this.depthSegments,this.heightSegments),py:wt("py",this.widthSegments,this.depthSegments),ny:wt("ny",this.widthSegments,this.depthSegments),pz:wt("pz",this.widthSegments,this.heightSegments),nz:wt("nz",this.widthSegments,this.heightSegments)},t=["position","texcoord0","normal"],r=0,n=0;for(var i in e)r+=e[i].vertexCount,n+=e[i].indices.length;for(var a=0;a<t.length;a++)this.attributes[t[a]].init(r);this.indices=new Q.Uint16Array(n);var o=0,s=0;for(var i in e){for(var f=e[i],a=0;a<t.length;a++)for(var u=t[a],l=f.attributes[u].value,c=f.attributes[u].size,d=u==="normal",h=0;h<l.length;h++){var v=l[h];this.inside&&d&&(v=-v),this.attributes[u].value[h+c*s]=v}for(var p=f.indices.length,h=0;h<f.indices.length;h++)this.indices[h+o]=s+f.indices[this.inside?p-h-1:h];o+=f.indices.length,s+=f.vertexCount}this.boundingBox=new xe,this.boundingBox.max.set(1,1,1),this.boundingBox.min.set(-1,-1,-1)}});function wt(e,t,r){fe.identity();var n=new dn({widthSegments:t,heightSegments:r});switch(e){case"px":D.translate(fe,fe,E.POSITIVE_X),D.rotateY(fe,fe,Math.PI/2);break;case"nx":D.translate(fe,fe,E.NEGATIVE_X),D.rotateY(fe,fe,-Math.PI/2);break;case"py":D.translate(fe,fe,E.POSITIVE_Y),D.rotateX(fe,fe,-Math.PI/2);break;case"ny":D.translate(fe,fe,E.NEGATIVE_Y),D.rotateX(fe,fe,Math.PI/2);break;case"pz":D.translate(fe,fe,E.POSITIVE_Z);break;case"nz":D.translate(fe,fe,E.NEGATIVE_Z),D.rotateY(fe,fe,Math.PI);break}return n.applyTransform(fe),n}const ps=`@export clay.skybox.vertex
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
@end`;O.import(ps);var Xt=Pe.extend(function(){var e=new O({vertex:O.source("clay.skybox.vertex"),fragment:O.source("clay.skybox.fragment")}),t=new Ke({shader:e,depthMask:!1});return{scene:null,geometry:new Bi,material:t,environmentMap:null,culling:!1,_dummyCamera:new me}},function(){var e=this.scene;e&&this.attachScene(e),this.environmentMap&&this.setEnvironmentMap(this.environmentMap)},{attachScene:function(e){this.scene&&this.detachScene(),e.skybox=this,this.scene=e,e.on("beforerender",this._beforeRenderScene,this)},detachScene:function(){this.scene&&(this.scene.off("beforerender",this._beforeRenderScene),this.scene.skybox=null),this.scene=null},dispose:function(e){this.detachScene(),this.geometry.dispose(e)},setEnvironmentMap:function(e){e.textureType==="texture2D"?(this.material.define("EQUIRECTANGULAR"),e.minFilter=N.LINEAR):this.material.undefine("EQUIRECTANGULAR"),this.material.set("environmentMap",e)},getEnvironmentMap:function(){return this.material.get("environmentMap")},_beforeRenderScene:function(e,t,r){this.renderSkybox(e,r)},renderSkybox:function(e,t){var r=this._dummyCamera;r.aspect=e.getViewportAspect(),r.fov=t.fov||50,r.updateProjectionMatrix(),D.invert(r.invProjectionMatrix,r.projectionMatrix),r.worldTransform.copy(t.worldTransform),r.viewMatrix.copy(t.viewMatrix),this.position.copy(t.getWorldPosition()),this.update(),e.gl.disable(e.gl.BLEND),this.material.get("lod")>0?this.material.define("fragment","LOD"):this.material.undefine("fragment","LOD"),e.renderPass([this],r)}}),ms=542327876,_s=131072,gs=512,ys=4;function vn(e){return e.charCodeAt(0)+(e.charCodeAt(1)<<8)+(e.charCodeAt(2)<<16)+(e.charCodeAt(3)<<24)}var xs=31,Ts=vn("DXT1"),Es=vn("DXT3"),ws=vn("DXT5"),As=0,Ss=1,bs=2,Cs=3,Ms=4,Ls=7,Ps=20,Ns=21,Rs=28,Ds={parse:function(e,t){var r=new Int32Array(e,0,xs);if(r[As]!==ms||!r(Ps)&ys)return null;var n=r(Ns),i=r[Ms],a=r[Cs],o=r[Rs]&gs,s=r[bs]&_s,f,u;switch(n){case Ts:f=8,u=N.COMPRESSED_RGB_S3TC_DXT1_EXT;break;case Es:f=16,u=N.COMPRESSED_RGBA_S3TC_DXT3_EXT;break;case ws:f=16,u=N.COMPRESSED_RGBA_S3TC_DXT5_EXT;break;default:return null}var l=r[Ss]+4,c=o?6:1,d=1;s&&(d=Math.max(1,r[Ls]));for(var h=[],v=0;v<c;v++){var p=i,m=a;h[v]=new Z({width:p,height:m,format:u});for(var g=[],T=0;T<d;T++){var x=Math.max(4,p)/4*Math.max(4,m)/4*f,y=new Uint8Array(e,l,x);l+=x,p*=.5,m*=.5,g[T]=y}h[v].pixels=g[0],s&&(h[v].mipmaps=g)}if(t)t.width=h[0].width,t.height=h[0].height,t.format=h[0].format,t.pixels=h[0].pixels,t.mipmaps=h[0].mipmaps;else return h[0]}},hr=String.fromCharCode,Os=8,Is=32767;function Bs(e,t,r,n){if(e[3]>0){var i=Math.pow(2,e[3]-128-8+n);t[r+0]=e[0]*i,t[r+1]=e[1]*i,t[r+2]=e[2]*i}else t[r+0]=0,t[r+1]=0,t[r+2]=0;return t[r+3]=1,t}function Fs(e,t,r){for(var n="",i=t;i<r;i++)n+=hr(e[i]);return n}function Us(e,t){t[0]=e[0],t[1]=e[1],t[2]=e[2],t[3]=e[3]}function ei(e,t,r,n){for(var i=0,a=0,o=n;o>0;)if(e[a][0]=t[r++],e[a][1]=t[r++],e[a][2]=t[r++],e[a][3]=t[r++],e[a][0]===1&&e[a][1]===1&&e[a][2]===1){for(var s=e[a][3]<<i>>>0;s>0;s--)Us(e[a-1],e[a]),a++,o--;i+=8}else a++,o--,i=0;return r}function zs(e,t,r,n){if(n<Os|n>Is)return ei(e,t,r,n);var i=t[r++];if(i!=2)return ei(e,t,r-1,n);if(e[0][1]=t[r++],e[0][2]=t[r++],i=t[r++],(e[0][2]<<8>>>0|i)>>>0!==n)return null;for(var i=0;i<4;i++)for(var a=0;a<n;){var o=t[r++];if(o>128){o=(o&127)>>>0;for(var s=t[r++];o--;)e[a++][i]=s}else for(;o--;)e[a++][i]=t[r++]}return r}var Hs={parseRGBE:function(e,t,r){r==null&&(r=0);var n=new Uint8Array(e),i=n.length;if(Fs(n,0,2)==="#?"){for(var a=2;a<i&&!(hr(n[a])===`
`&&hr(n[a+1])===`
`);a++);if(!(a>=i)){a+=2;for(var o="";a<i;a++){var s=hr(n[a]);if(s===`
`)break;o+=s}var f=o.split(" "),u=parseInt(f[1]),l=parseInt(f[3]);if(!(!l||!u)){for(var c=a+1,d=[],h=0;h<l;h++){d[h]=[];for(var v=0;v<4;v++)d[h][v]=0}for(var p=new Float32Array(l*u*4),m=0,g=0;g<u;g++){var c=zs(d,n,c,l);if(!c)return null;for(var h=0;h<l;h++)Bs(d[h],p,m,r),m+=4}return t||(t=new Z),t.width=l,t.height=u,t.pixels=p,t.type=N.FLOAT,t}}}},parseRGBEFromPNG:function(e){}},je={loadTexture:function(e,t,r,n){var i;if(typeof t=="function"?(r=t,n=r,t={}):t=t||{},typeof e=="string"){if(e.match(/.hdr$/)||t.fileType==="hdr")return i=new Z({width:0,height:0,sRGB:!1}),je._fetchTexture(e,function(a){Hs.parseRGBE(a,i,t.exposure),i.dirty(),r&&r(i)},n),i;e.match(/.dds$/)||t.fileType==="dds"?(i=new Z({width:0,height:0}),je._fetchTexture(e,function(a){Ds.parse(a,i),i.dirty(),r&&r(i)},n)):(i=new Z,i.load(e),i.success(r),i.error(n))}else typeof e=="object"&&typeof e.px<"u"&&(i=new dt,i.load(e),i.success(r),i.error(n));return i},loadPanorama:function(e,t,r,n,i,a){var o=this;typeof n=="function"?(i=n,a=i,n={}):n=n||{},je.loadTexture(t,n,function(s){s.flipY=n.flipY||!1,o.panoramaToCubeMap(e,s,r,n),s.dispose(e),i&&i(r)},a)},panoramaToCubeMap:function(e,t,r,n){var i=new hn,a=new Xt({scene:new nt});return a.setEnvironmentMap(t),n=n||{},n.encodeRGBM&&a.material.define("fragment","RGBM_ENCODE"),r.sRGB=t.sRGB,i.texture=r,i.render(e,a.scene),i.texture=null,i.dispose(e),r},heightToNormal:function(e,t){var r=document.createElement("canvas"),n=r.width=e.width,i=r.height=e.height,a=r.getContext("2d");a.drawImage(e,0,0,n,i),t=t||!1;for(var o=a.getImageData(0,0,n,i),s=a.createImageData(n,i),f=0;f<o.data.length;f+=4){if(t){var u=o.data[f],l=o.data[f+1],c=o.data[f+2],d=Math.abs(u-l)+Math.abs(l-c);if(d>20)return console.warn("Given image is not a height map"),e}var h,v,p,m;f%(n*4)===0?(h=o.data[f],p=o.data[f+4]):f%(n*4)===(n-1)*4?(h=o.data[f-4],p=o.data[f]):(h=o.data[f-4],p=o.data[f+4]),f<n*4?(v=o.data[f],m=o.data[f+n*4]):f>n*(i-1)*4?(v=o.data[f-n*4],m=o.data[f]):(v=o.data[f-n*4],m=o.data[f+n*4]),s.data[f]=h-p+127,s.data[f+1]=v-m+127,s.data[f+2]=255,s.data[f+3]=255}return a.putImageData(s,0,0),r},isHeightImage:function(e,t,r){if(!e||!e.width||!e.height)return!1;var n=document.createElement("canvas"),i=n.getContext("2d"),a=t||32;r=r||20,n.width=n.height=a,i.drawImage(e,0,0,a,a);for(var o=i.getImageData(0,0,a,a),s=0;s<o.data.length;s+=4){var f=o.data[s],u=o.data[s+1],l=o.data[s+2],c=Math.abs(f-u)+Math.abs(u-l);if(c>r)return!1}return!0},_fetchTexture:function(e,t,r){Q.request.get({url:e,responseType:"arraybuffer",onload:t,onerror:r})},createChessboard:function(e,t,r,n){e=e||512,t=t||64,r=r||"black",n=n||"white";var i=Math.ceil(e/t),a=document.createElement("canvas");a.width=e,a.height=e;var o=a.getContext("2d");o.fillStyle=n,o.fillRect(0,0,e,e),o.fillStyle=r;for(var s=0;s<i;s++)for(var f=0;f<i;f++){var u=f%2?s%2:s%2-1;u&&o.fillRect(s*t,f*t,t,t)}var l=new Z({image:a,anisotropic:8});return l},createBlank:function(e){var t=document.createElement("canvas");t.width=1,t.height=1;var r=t.getContext("2d");r.fillStyle=e,r.fillRect(0,0,1,1);var n=new Z({image:t});return n}};function Fi(e,t){if(!e.__ECGLOnRefresh){e.__ECGLOnRefresh=!0;var r=e._refresh?"_refresh":"refreshImmediately",n=e[r];e[r]=function(){n.apply(this,arguments),t()}}}var en=["mousedown","mouseup","mousemove","mouseover","mouseout","click","dblclick","contextmenu"];function tn(e){return"_on"+e}var rn=function(e){var t=this;this._texture=new Z({anisotropic:32,flipY:!1,surface:this,dispose:function(r){t.dispose(),Z.prototype.dispose.call(this,r)}}),en.forEach(function(r){this[tn(r)]=function(n){n.triangle&&this._meshes.forEach(function(i){this.dispatchEvent(r,i,n.triangle,n.point)},this)}},this),this._meshes=[],e&&this.setECharts(e),this.onupdate=null};rn.prototype={constructor:rn,getTexture:function(){return this._texture},setECharts:function(e){this._chart=e;var t=e.getDom();if(!(t instanceof HTMLCanvasElement))console.error("ECharts must init on canvas if it is used as texture."),t=document.createElement("canvas");else{var r=this;Fi(e.getZr(),function(){r._texture.dirty(),r.onupdate&&r.onupdate()})}this._texture.image=t,this._texture.dirty(),this.onupdate&&this.onupdate()},dispatchEvent:function(){var e=new E,t=new E,r=new E,n=new G,i=new G,a=new G,o=new G,s=new E;return function(f,u,l,c){var d=u.geometry,h=d.attributes.position,v=d.attributes.texcoord0,p=E.dot,m=E.cross;h.get(l[0],e.array),h.get(l[1],t.array),h.get(l[2],r.array),v.get(l[0],n.array),v.get(l[1],i.array),v.get(l[2],a.array),m(s,t,r);var g=p(e,s),T=p(c,s)/g;m(s,r,e);var x=p(c,s)/g;m(s,e,t);var y=p(c,s)/g;G.scale(o,n,T),G.scaleAndAdd(o,o,i,x),G.scaleAndAdd(o,o,a,y);var A=o.x*this._chart.getWidth(),C=o.y*this._chart.getHeight();this._chart.getZr().handler.dispatch(f,{zrX:A,zrY:C})}}(),attachToMesh:function(e){this._meshes.indexOf(e)>=0||(en.forEach(function(t){e.on(t,this[tn(t)],this)},this),this._meshes.push(e))},detachFromMesh:function(e){var t=this._meshes.indexOf(e);t>=0&&this._meshes.splice(t,1),en.forEach(function(r){e.off(r,this[tn(r)])},this)},dispose:function(){this._meshes.forEach(function(e){this.detachFromMesh(e)},this)}};var jt=Mt.extend({left:-1,right:1,near:-1,far:1,top:1,bottom:-1},{updateProjectionMatrix:function(){this.projectionMatrix.ortho(this.left,this.right,this.bottom,this.top,this.near,this.far)},decomposeProjectionMatrix:function(){var e=this.projectionMatrix.array;this.left=(-1-e[12])/e[0],this.right=(1-e[12])/e[0],this.top=(1-e[13])/e[5],this.bottom=(-1-e[13])/e[5],this.near=-(-1-e[14])/e[10],this.far=-(1-e[14])/e[10]},clone:function(){var e=Mt.prototype.clone.call(this);return e.left=this.left,e.right=this.right,e.near=this.near,e.far=this.far,e.top=this.top,e.bottom=this.bottom,e}});const Gs=`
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
@end`;O.import(Gs);var Vs=new dn,ti=new Pe({geometry:Vs,frustumCulling:!1}),ks=new jt,be=we.extend(function(){return{fragment:"",outputs:null,material:null,blendWithPrevious:!1,clearColor:!1,clearDepth:!0}},function(){var e=new O(O.source("clay.compositor.vertex"),this.fragment),t=new Ke({shader:e});t.enableTexturesAll(),this.material=t},{setUniform:function(e,t){this.material.setUniform(e,t)},getUniform:function(e){var t=this.material.uniforms[e];if(t)return t.value},attachOutput:function(e,t){this.outputs||(this.outputs={}),t=t||w.COLOR_ATTACHMENT0,this.outputs[t]=e},detachOutput:function(e){for(var t in this.outputs)this.outputs[t]===e&&(this.outputs[t]=null)},bind:function(e,t){if(this.outputs)for(var r in this.outputs){var n=this.outputs[r];n&&t.attach(n,r)}t&&t.bind(e)},unbind:function(e,t){t.unbind(e)},render:function(e,t){var r=e.gl;if(t){this.bind(e,t);var n=e.getGLExtension("EXT_draw_buffers");if(n&&this.outputs){var i=[];for(var a in this.outputs)a=+a,a>=r.COLOR_ATTACHMENT0&&a<=r.COLOR_ATTACHMENT0+8&&i.push(a);n.drawBuffersEXT(i)}}this.trigger("beforerender",this,e);var o=this.clearDepth?r.DEPTH_BUFFER_BIT:0;if(r.depthMask(!0),this.clearColor){o=o|r.COLOR_BUFFER_BIT,r.colorMask(!0,!0,!0,!0);var s=this.clearColor;Array.isArray(s)&&r.clearColor(s[0],s[1],s[2],s[3])}r.clear(o),this.blendWithPrevious?(r.enable(r.BLEND),this.material.transparent=!0):(r.disable(r.BLEND),this.material.transparent=!1),this.renderQuad(e),this.trigger("afterrender",this,e),t&&this.unbind(e,t)},renderQuad:function(e){ti.material=this.material,e.renderPass([ti],ks)},dispose:function(e){}});const Ws=`#define SAMPLE_NUMBER 1024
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
`,Xs=`#define SHADER_NAME prefilter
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
`;var qe={},Vr=["px","nx","py","ny","pz","nz"];qe.prefilterEnvironmentMap=function(e,t,r,n,i){(!i||!n)&&(n=qe.generateNormalDistribution(),i=qe.integrateBRDF(e,n)),r=r||{};var a=r.width||64,o=r.height||64,s=r.type||t.type,f=new dt({width:a,height:o,type:s,flipY:!1,mipmaps:[]});f.isPowerOfTwo()||console.warn("Width and height must be power of two to enable mipmap.");var u=Math.min(a,o),l=Math.log(u)/Math.log(2)+1,c=new Ke({shader:new O({vertex:O.source("clay.skybox.vertex"),fragment:Xs})});c.set("normalDistribution",n),r.encodeRGBM&&c.define("fragment","RGBM_ENCODE"),r.decodeRGBM&&c.define("fragment","RGBM_DECODE");var d=new nt,h;if(t.textureType==="texture2D"){var v=new dt({width:a,height:o,type:s===N.FLOAT?N.HALF_FLOAT:s});je.panoramaToCubeMap(e,t,v,{encodeRGBM:r.decodeRGBM}),t=v}h=new Xt({scene:d,material:c}),h.material.set("environmentMap",t);var p=new hn({texture:f});r.encodeRGBM&&(s=f.type=N.UNSIGNED_BYTE);for(var m=new Z({width:a,height:o,type:s}),g=new ve({depthBuffer:!1}),T=Q[s===N.UNSIGNED_BYTE?"Uint8Array":"Float32Array"],x=0;x<l;x++){f.mipmaps[x]={pixels:{}},h.material.set("roughness",x/(l-1));for(var y=m.width,A=2*Math.atan(y/(y-.5))/Math.PI*180,C=0;C<Vr.length;C++){var B=new T(m.width*m.height*4);g.attach(m),g.bind(e);var P=p.getCamera(Vr[C]);P.fov=A,e.render(d,P),e.gl.readPixels(0,0,m.width,m.height,N.RGBA,s,B),g.unbind(e),f.mipmaps[x].pixels[Vr[C]]=B}m.width/=2,m.height/=2,m.dirty()}return g.dispose(e),m.dispose(e),h.dispose(e),n.dispose(e),{environmentMap:f,brdfLookup:i,normalDistribution:n,maxMipmapLevel:l}};qe.integrateBRDF=function(e,t){t=t||qe.generateNormalDistribution();var r=new ve({depthBuffer:!1}),n=new be({fragment:Ws}),i=new Z({width:512,height:256,type:N.HALF_FLOAT,wrapS:N.CLAMP_TO_EDGE,wrapT:N.CLAMP_TO_EDGE,minFilter:N.NEAREST,magFilter:N.NEAREST,useMipmap:!1});return n.setUniform("normalDistribution",t),n.setUniform("viewportSize",[512,256]),n.attachOutput(i),n.render(e,r),r.dispose(e),i};qe.generateNormalDistribution=function(r,n){for(var r=r||256,n=n||1024,i=new Z({width:r,height:n,type:N.FLOAT,minFilter:N.NEAREST,magFilter:N.NEAREST,wrapS:N.CLAMP_TO_EDGE,wrapT:N.CLAMP_TO_EDGE,useMipmap:!1}),a=new Float32Array(n*r*4),o=[],s=0;s<r;s++){for(var f=s/r,u=f*f,l=0;l<n;l++){var c=(l<<16|l>>>16)>>>0;c=((c&1431655765)<<1|(c&2863311530)>>>1)>>>0,c=((c&858993459)<<2|(c&3435973836)>>>2)>>>0,c=((c&252645135)<<4|(c&4042322160)>>>4)>>>0,c=(((c&16711935)<<8|(c&4278255360)>>>8)>>>0)/4294967296;var d=Math.sqrt((1-c)/(1+(u*u-1)*c));o[l]=d}for(var l=0;l<n;l++){var h=(l*r+s)*4,d=o[l],v=Math.sqrt(1-d*d),p=l/n,m=2*Math.PI*p;a[h]=v*Math.cos(m),a[h+1]=d,a[h+2]=v*Math.sin(m),a[h+3]=1}}return i.pixels=a,i};var js=Ge.extend({cubemap:null,castShadow:!1,_normalDistribution:null,_brdfLookup:null},{type:"AMBIENT_CUBEMAP_LIGHT",prefilter:function(e,t){if(!e.getGLExtension("EXT_shader_texture_lod")){console.warn("Device not support textureCubeLodEXT");return}this._brdfLookup||(this._normalDistribution=qe.generateNormalDistribution(),this._brdfLookup=qe.integrateBRDF(e,this._normalDistribution));var r=this.cubemap;if(!r.__prefiltered){var n=qe.prefilterEnvironmentMap(e,r,{encodeRGBM:!0,width:t,height:t},this._normalDistribution,this._brdfLookup);this.cubemap=n.environmentMap,this.cubemap.__prefiltered=!0,r.dispose(e)}},getBRDFLookup:function(){return this._brdfLookup},uniformTemplates:{ambientCubemapLightColor:{type:"3f",value:function(e){var t=e.color,r=e.intensity;return[t[0]*r,t[1]*r,t[2]*r]}},ambientCubemapLightCubemap:{type:"t",value:function(e){return e.cubemap}},ambientCubemapLightBRDFLookup:{type:"t",value:function(e){return e._brdfLookup}}}}),qs=Ge.extend({castShadow:!1,coefficients:[]},function(){this._coefficientsTmpArr=new Q.Float32Array(9*3)},{type:"AMBIENT_SH_LIGHT",uniformTemplates:{ambientSHLightColor:{type:"3f",value:function(e){var t=e.color,r=e.intensity;return[t[0]*r,t[1]*r,t[2]*r]}},ambientSHLightCoefficients:{type:"3f",value:function(e){for(var t=e._coefficientsTmpArr,r=0;r<e.coefficients.length;r++)t[r]=e.coefficients[r];return t}}}}),Ui={},ct=["px","nx","py","ny","pz","nz"];function Ys(e,t){var r=e[0],n=e[1],i=e[2];return t===0?1:t===1?r:t===2?n:t===3?i:t===4?r*i:t===5?n*i:t===6?r*n:t===7?3*i*i-1:r*r-n*n}var Zs={px:[2,1,0,-1,-1,1],nx:[2,1,0,1,-1,-1],py:[0,2,1,1,-1,-1],ny:[0,2,1,1,1,1],pz:[0,1,2,-1,-1,-1],nz:[0,1,2,1,-1,1]};function Ks(e,t,r,n){for(var i=new Q.Float32Array(27),a=_.create(),o=_.create(),s=_.create(),f=0;f<9;f++){for(var u=_.create(),l=0;l<ct.length;l++){for(var c=t[ct[l]],d=_.create(),h=0,v=0,p=Zs[ct[l]],m=0;m<n;m++)for(var g=0;g<r;g++){a[0]=g/(r-1)*2-1,a[1]=m/(n-1)*2-1,a[2]=-1,_.normalize(a,a),s[0]=a[p[0]]*p[3],s[1]=a[p[1]]*p[4],s[2]=a[p[2]]*p[5],o[0]=c[v++]/255,o[1]=c[v++]/255,o[2]=c[v++]/255;var T=c[v++]/255*8.12;o[0]*=T,o[1]*=T,o[2]*=T,_.scaleAndAdd(d,d,o,Ys(s,f)*-a[2]),h+=-a[2]}_.scaleAndAdd(u,u,d,1/h)}i[f*3]=u[0]/6,i[f*3+1]=u[1]/6,i[f*3+2]=u[2]/6}return i}Ui.projectEnvironmentMap=function(e,t,r){r=r||{},r.lod=r.lod||0;var n,i=new nt,a=64;t.textureType==="texture2D"?n=new Xt({scene:i,environmentMap:t}):(a=t.image&&t.image.px?t.image.px.width:t.width,n=new Xt({scene:i,environmentMap:t}));var o=Math.ceil(a/Math.pow(2,r.lod)),s=Math.ceil(a/Math.pow(2,r.lod)),f=new Z({width:o,height:s}),u=new ve;n.material.define("fragment","RGBM_ENCODE"),r.decodeRGBM&&n.material.define("fragment","RGBM_DECODE"),n.material.set("lod",r.lod);for(var l=new hn({texture:f}),c={},d=0;d<ct.length;d++){c[ct[d]]=new Uint8Array(o*s*4);var h=l.getCamera(ct[d]);h.fov=90,u.attach(f),u.bind(e),e.render(i,h),e.gl.readPixels(0,0,o,s,N.RGBA,N.UNSIGNED_BYTE,c[ct[d]]),u.unbind(e)}return n.dispose(e),u.dispose(e),f.dispose(e),Ks(e,c,o,s)};var Be={firstNotNull:function(){for(var e=0,t=arguments.length;e<t;e++)if(arguments[e]!=null)return arguments[e]},queryDataIndex:function(e,t){if(t.dataIndexInside!=null)return t.dataIndexInside;if(t.dataIndex!=null)return Vt(t.dataIndex)?En(t.dataIndex,function(r){return e.indexOfRawIndex(r)}):e.indexOfRawIndex(t.dataIndex);if(t.name!=null)return Vt(t.name)?En(t.name,function(r){return e.indexOfName(r)}):e.indexOfName(t.name)}},Qs=re.extend({dynamic:!1,widthSegments:40,heightSegments:20,phiStart:0,phiLength:Math.PI*2,thetaStart:0,thetaLength:Math.PI,radius:1},function(){this.build()},{build:function(){var e=this.heightSegments,t=this.widthSegments,r=this.attributes.position,n=this.attributes.texcoord0,i=this.attributes.normal,a=(t+1)*(e+1);r.init(a),n.init(a),i.init(a);var o=a>65535?Uint32Array:Uint16Array,s=this.indices=new o(t*e*6),f,u,l,c,d,h,v,x=this.radius,p=this.phiStart,m=this.phiLength,g=this.thetaStart,T=this.thetaLength,x=this.radius,y=[],A=[],C=0,B=1/x;for(v=0;v<=e;v++)for(h=0;h<=t;h++)c=h/t,d=v/e,f=-x*Math.cos(p+c*m)*Math.sin(g+d*T),u=x*Math.cos(g+d*T),l=x*Math.sin(p+c*m)*Math.sin(g+d*T),y[0]=f,y[1]=u,y[2]=l,A[0]=c,A[1]=d,r.set(C,y),n.set(C,A),y[0]*=B,y[1]*=B,y[2]*=B,i.set(C,y),C++;var P,F,H,I,V=t+1,k=0;for(v=0;v<e;v++)for(h=0;h<t;h++)F=v*V+h,P=v*V+h+1,I=(v+1)*V+h+1,H=(v+1)*V+h,s[k++]=P,s[k++]=F,s[k++]=I,s[k++]=F,s[k++]=H,s[k++]=I;this.boundingBox=new xe,this.boundingBox.max.set(x,x,x),this.boundingBox.min.set(-x,-x,-x)}}),Js=Ge.extend({castShadow:!1},{type:"AMBIENT_LIGHT",uniformTemplates:{ambientLightColor:{type:"3f",value:function(e){var t=e.color,r=e.intensity;return[t[0]*r,t[1]*r,t[2]*r]}}}}),$s=Ge.extend({shadowBias:.001,shadowSlopeScale:2,shadowCascade:1,cascadeSplitLogFactor:.2},{type:"DIRECTIONAL_LIGHT",uniformTemplates:{directionalLightDirection:{type:"3f",value:function(e){return e.__dir=e.__dir||new E,e.__dir.copy(e.worldTransform.z).normalize().negate().array}},directionalLightColor:{type:"3f",value:function(e){var t=e.color,r=e.intensity;return[t[0]*r,t[1]*r,t[2]*r]}}},clone:function(){var e=Ge.prototype.clone.call(this);return e.shadowBias=this.shadowBias,e.shadowSlopeScale=this.shadowSlopeScale,e}}),ef=Ge.extend({range:100,castShadow:!1},{type:"POINT_LIGHT",uniformTemplates:{pointLightPosition:{type:"3f",value:function(e){return e.getWorldPosition().array}},pointLightRange:{type:"1f",value:function(e){return e.range}},pointLightColor:{type:"3f",value:function(e){var t=e.color,r=e.intensity;return[t[0]*r,t[1]*r,t[2]*r]}}},clone:function(){var e=Ge.prototype.clone.call(this);return e.range=this.range,e}}),tf=Ge.extend({range:20,umbraAngle:30,penumbraAngle:45,falloffFactor:2,shadowBias:.001,shadowSlopeScale:2},{type:"SPOT_LIGHT",uniformTemplates:{spotLightPosition:{type:"3f",value:function(e){return e.getWorldPosition().array}},spotLightRange:{type:"1f",value:function(e){return e.range}},spotLightUmbraAngleCosine:{type:"1f",value:function(e){return Math.cos(e.umbraAngle*Math.PI/180)}},spotLightPenumbraAngleCosine:{type:"1f",value:function(e){return Math.cos(e.penumbraAngle*Math.PI/180)}},spotLightFalloffFactor:{type:"1f",value:function(e){return e.falloffFactor}},spotLightDirection:{type:"3f",value:function(e){return e.__dir=e.__dir||new E,e.__dir.copy(e.worldTransform.z).negate().array}},spotLightColor:{type:"3f",value:function(e){var t=e.color,r=e.intensity;return[t[0]*r,t[1]*r,t[2]*r]}}},clone:function(){var e=Ge.prototype.clone.call(this);return e.range=this.range,e.umbraAngle=this.umbraAngle,e.penumbraAngle=this.penumbraAngle,e.falloffFactor=this.falloffFactor,e.shadowBias=this.shadowBias,e.shadowSlopeScale=this.shadowSlopeScale,e}}),q=function(e,t,r,n){e=e||0,t=t||0,r=r||0,n=n||0,this.array=S.fromValues(e,t,r,n),this._dirty=!0};q.prototype={constructor:q,add:function(e){return S.add(this.array,this.array,e.array),this._dirty=!0,this},set:function(e,t,r,n){return this.array[0]=e,this.array[1]=t,this.array[2]=r,this.array[3]=n,this._dirty=!0,this},setArray:function(e){return this.array[0]=e[0],this.array[1]=e[1],this.array[2]=e[2],this.array[3]=e[3],this._dirty=!0,this},clone:function(){return new q(this.x,this.y,this.z,this.w)},copy:function(e){return S.copy(this.array,e.array),this._dirty=!0,this},dist:function(e){return S.dist(this.array,e.array)},distance:function(e){return S.distance(this.array,e.array)},div:function(e){return S.div(this.array,this.array,e.array),this._dirty=!0,this},divide:function(e){return S.divide(this.array,this.array,e.array),this._dirty=!0,this},dot:function(e){return S.dot(this.array,e.array)},len:function(){return S.len(this.array)},length:function(){return S.length(this.array)},lerp:function(e,t,r){return S.lerp(this.array,e.array,t.array,r),this._dirty=!0,this},min:function(e){return S.min(this.array,this.array,e.array),this._dirty=!0,this},max:function(e){return S.max(this.array,this.array,e.array),this._dirty=!0,this},mul:function(e){return S.mul(this.array,this.array,e.array),this._dirty=!0,this},multiply:function(e){return S.multiply(this.array,this.array,e.array),this._dirty=!0,this},negate:function(){return S.negate(this.array,this.array),this._dirty=!0,this},normalize:function(){return S.normalize(this.array,this.array),this._dirty=!0,this},random:function(e){return S.random(this.array,e),this._dirty=!0,this},scale:function(e){return S.scale(this.array,this.array,e),this._dirty=!0,this},scaleAndAdd:function(e,t){return S.scaleAndAdd(this.array,this.array,e.array,t),this._dirty=!0,this},sqrDist:function(e){return S.sqrDist(this.array,e.array)},squaredDistance:function(e){return S.squaredDistance(this.array,e.array)},sqrLen:function(){return S.sqrLen(this.array)},squaredLength:function(){return S.squaredLength(this.array)},sub:function(e){return S.sub(this.array,this.array,e.array),this._dirty=!0,this},subtract:function(e){return S.subtract(this.array,this.array,e.array),this._dirty=!0,this},transformMat4:function(e){return S.transformMat4(this.array,this.array,e.array),this._dirty=!0,this},transformQuat:function(e){return S.transformQuat(this.array,this.array,e.array),this._dirty=!0,this},toString:function(){return"["+Array.prototype.join.call(this.array,",")+"]"},toArray:function(){return Array.prototype.slice.call(this.array)}};var Ft=Object.defineProperty;if(Ft){var sr=q.prototype;Ft(sr,"x",{get:function(){return this.array[0]},set:function(e){this.array[0]=e,this._dirty=!0}}),Ft(sr,"y",{get:function(){return this.array[1]},set:function(e){this.array[1]=e,this._dirty=!0}}),Ft(sr,"z",{get:function(){return this.array[2]},set:function(e){this.array[2]=e,this._dirty=!0}}),Ft(sr,"w",{get:function(){return this.array[3]},set:function(e){this.array[3]=e,this._dirty=!0}})}q.add=function(e,t,r){return S.add(e.array,t.array,r.array),e._dirty=!0,e};q.set=function(e,t,r,n,i){S.set(e.array,t,r,n,i),e._dirty=!0};q.copy=function(e,t){return S.copy(e.array,t.array),e._dirty=!0,e};q.dist=function(e,t){return S.distance(e.array,t.array)};q.distance=q.dist;q.div=function(e,t,r){return S.divide(e.array,t.array,r.array),e._dirty=!0,e};q.divide=q.div;q.dot=function(e,t){return S.dot(e.array,t.array)};q.len=function(e){return S.length(e.array)};q.lerp=function(e,t,r,n){return S.lerp(e.array,t.array,r.array,n),e._dirty=!0,e};q.min=function(e,t,r){return S.min(e.array,t.array,r.array),e._dirty=!0,e};q.max=function(e,t,r){return S.max(e.array,t.array,r.array),e._dirty=!0,e};q.mul=function(e,t,r){return S.multiply(e.array,t.array,r.array),e._dirty=!0,e};q.multiply=q.mul;q.negate=function(e,t){return S.negate(e.array,t.array),e._dirty=!0,e};q.normalize=function(e,t){return S.normalize(e.array,t.array),e._dirty=!0,e};q.random=function(e,t){return S.random(e.array,t),e._dirty=!0,e};q.scale=function(e,t,r){return S.scale(e.array,t.array,r),e._dirty=!0,e};q.scaleAndAdd=function(e,t,r,n){return S.scaleAndAdd(e.array,t.array,r.array,n),e._dirty=!0,e};q.sqrDist=function(e,t){return S.sqrDist(e.array,t.array)};q.squaredDistance=q.sqrDist;q.sqrLen=function(e){return S.sqrLen(e.array)};q.squaredLength=q.sqrLen;q.sub=function(e,t,r){return S.subtract(e.array,t.array,r.array),e._dirty=!0,e};q.subtract=q.sub;q.transformMat4=function(e,t,r){return S.transformMat4(e.array,t.array,r.array),e._dirty=!0,e};q.transformQuat=function(e,t,r){return S.transformQuat(e.array,t.array,r.array),e._dirty=!0,e};var Y={};Y.create=function(){var e=new Te(4);return e[0]=1,e[1]=0,e[2]=0,e[3]=1,e};Y.clone=function(e){var t=new Te(4);return t[0]=e[0],t[1]=e[1],t[2]=e[2],t[3]=e[3],t};Y.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e};Y.identity=function(e){return e[0]=1,e[1]=0,e[2]=0,e[3]=1,e};Y.transpose=function(e,t){if(e===t){var r=t[1];e[1]=t[2],e[2]=r}else e[0]=t[0],e[1]=t[2],e[2]=t[1],e[3]=t[3];return e};Y.invert=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=r*a-i*n;return o?(o=1/o,e[0]=a*o,e[1]=-n*o,e[2]=-i*o,e[3]=r*o,e):null};Y.adjoint=function(e,t){var r=t[0];return e[0]=t[3],e[1]=-t[1],e[2]=-t[2],e[3]=r,e};Y.determinant=function(e){return e[0]*e[3]-e[2]*e[1]};Y.multiply=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=r[0],f=r[1],u=r[2],l=r[3];return e[0]=n*s+a*f,e[1]=i*s+o*f,e[2]=n*u+a*l,e[3]=i*u+o*l,e};Y.mul=Y.multiply;Y.rotate=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=Math.sin(r),f=Math.cos(r);return e[0]=n*f+a*s,e[1]=i*f+o*s,e[2]=n*-s+a*f,e[3]=i*-s+o*f,e};Y.scale=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=r[0],f=r[1];return e[0]=n*s,e[1]=i*s,e[2]=a*f,e[3]=o*f,e};Y.frob=function(e){return Math.sqrt(Math.pow(e[0],2)+Math.pow(e[1],2)+Math.pow(e[2],2)+Math.pow(e[3],2))};Y.LDU=function(e,t,r,n){return e[2]=n[2]/n[0],r[0]=n[0],r[1]=n[1],r[3]=n[3]-e[2]*r[1],[e,t,r]};var Ce=function(){this.array=Y.create(),this._dirty=!0};Ce.prototype={constructor:Ce,setArray:function(e){for(var t=0;t<this.array.length;t++)this.array[t]=e[t];return this._dirty=!0,this},clone:function(){return new Ce().copy(this)},copy:function(e){return Y.copy(this.array,e.array),this._dirty=!0,this},adjoint:function(){return Y.adjoint(this.array,this.array),this._dirty=!0,this},determinant:function(){return Y.determinant(this.array)},identity:function(){return Y.identity(this.array),this._dirty=!0,this},invert:function(){return Y.invert(this.array,this.array),this._dirty=!0,this},mul:function(e){return Y.mul(this.array,this.array,e.array),this._dirty=!0,this},mulLeft:function(e){return Y.mul(this.array,e.array,this.array),this._dirty=!0,this},multiply:function(e){return Y.multiply(this.array,this.array,e.array),this._dirty=!0,this},multiplyLeft:function(e){return Y.multiply(this.array,e.array,this.array),this._dirty=!0,this},rotate:function(e){return Y.rotate(this.array,this.array,e),this._dirty=!0,this},scale:function(e){return Y.scale(this.array,this.array,e.array),this._dirty=!0,this},transpose:function(){return Y.transpose(this.array,this.array),this._dirty=!0,this},toString:function(){return"["+Array.prototype.join.call(this.array,",")+"]"},toArray:function(){return Array.prototype.slice.call(this.array)}};Ce.adjoint=function(e,t){return Y.adjoint(e.array,t.array),e._dirty=!0,e};Ce.copy=function(e,t){return Y.copy(e.array,t.array),e._dirty=!0,e};Ce.determinant=function(e){return Y.determinant(e.array)};Ce.identity=function(e){return Y.identity(e.array),e._dirty=!0,e};Ce.invert=function(e,t){return Y.invert(e.array,t.array),e._dirty=!0,e};Ce.mul=function(e,t,r){return Y.mul(e.array,t.array,r.array),e._dirty=!0,e};Ce.multiply=Ce.mul;Ce.rotate=function(e,t,r){return Y.rotate(e.array,t.array,r),e._dirty=!0,e};Ce.scale=function(e,t,r){return Y.scale(e.array,t.array,r.array),e._dirty=!0,e};Ce.transpose=function(e,t){return Y.transpose(e.array,t.array),e._dirty=!0,e};var J={};J.create=function(){var e=new Te(6);return e[0]=1,e[1]=0,e[2]=0,e[3]=1,e[4]=0,e[5]=0,e};J.clone=function(e){var t=new Te(6);return t[0]=e[0],t[1]=e[1],t[2]=e[2],t[3]=e[3],t[4]=e[4],t[5]=e[5],t};J.copy=function(e,t){return e[0]=t[0],e[1]=t[1],e[2]=t[2],e[3]=t[3],e[4]=t[4],e[5]=t[5],e};J.identity=function(e){return e[0]=1,e[1]=0,e[2]=0,e[3]=1,e[4]=0,e[5]=0,e};J.invert=function(e,t){var r=t[0],n=t[1],i=t[2],a=t[3],o=t[4],s=t[5],f=r*a-n*i;return f?(f=1/f,e[0]=a*f,e[1]=-n*f,e[2]=-i*f,e[3]=r*f,e[4]=(i*s-a*o)*f,e[5]=(n*o-r*s)*f,e):null};J.determinant=function(e){return e[0]*e[3]-e[1]*e[2]};J.multiply=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=t[4],f=t[5],u=r[0],l=r[1],c=r[2],d=r[3],h=r[4],v=r[5];return e[0]=n*u+a*l,e[1]=i*u+o*l,e[2]=n*c+a*d,e[3]=i*c+o*d,e[4]=n*h+a*v+s,e[5]=i*h+o*v+f,e};J.mul=J.multiply;J.rotate=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=t[4],f=t[5],u=Math.sin(r),l=Math.cos(r);return e[0]=n*l+a*u,e[1]=i*l+o*u,e[2]=n*-u+a*l,e[3]=i*-u+o*l,e[4]=s,e[5]=f,e};J.scale=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=t[4],f=t[5],u=r[0],l=r[1];return e[0]=n*u,e[1]=i*u,e[2]=a*l,e[3]=o*l,e[4]=s,e[5]=f,e};J.translate=function(e,t,r){var n=t[0],i=t[1],a=t[2],o=t[3],s=t[4],f=t[5],u=r[0],l=r[1];return e[0]=n,e[1]=i,e[2]=a,e[3]=o,e[4]=n*u+a*l+s,e[5]=i*u+o*l+f,e};J.frob=function(e){return Math.sqrt(Math.pow(e[0],2)+Math.pow(e[1],2)+Math.pow(e[2],2)+Math.pow(e[3],2)+Math.pow(e[4],2)+Math.pow(e[5],2)+1)};var Re=function(){this.array=J.create(),this._dirty=!0};Re.prototype={constructor:Re,setArray:function(e){for(var t=0;t<this.array.length;t++)this.array[t]=e[t];return this._dirty=!0,this},clone:function(){return new Re().copy(this)},copy:function(e){return J.copy(this.array,e.array),this._dirty=!0,this},determinant:function(){return J.determinant(this.array)},identity:function(){return J.identity(this.array),this._dirty=!0,this},invert:function(){return J.invert(this.array,this.array),this._dirty=!0,this},mul:function(e){return J.mul(this.array,this.array,e.array),this._dirty=!0,this},mulLeft:function(e){return J.mul(this.array,e.array,this.array),this._dirty=!0,this},multiply:function(e){return J.multiply(this.array,this.array,e.array),this._dirty=!0,this},multiplyLeft:function(e){return J.multiply(this.array,e.array,this.array),this._dirty=!0,this},rotate:function(e){return J.rotate(this.array,this.array,e),this._dirty=!0,this},scale:function(e){return J.scale(this.array,this.array,e.array),this._dirty=!0,this},translate:function(e){return J.translate(this.array,this.array,e.array),this._dirty=!0,this},toString:function(){return"["+Array.prototype.join.call(this.array,",")+"]"},toArray:function(){return Array.prototype.slice.call(this.array)}};Re.copy=function(e,t){return J.copy(e.array,t.array),e._dirty=!0,e};Re.determinant=function(e){return J.determinant(e.array)};Re.identity=function(e){return J.identity(e.array),e._dirty=!0,e};Re.invert=function(e,t){return J.invert(e.array,t.array),e._dirty=!0,e};Re.mul=function(e,t,r){return J.mul(e.array,t.array,r.array),e._dirty=!0,e};Re.multiply=Re.mul;Re.rotate=function(e,t,r){return J.rotate(e.array,t.array,r),e._dirty=!0,e};Re.scale=function(e,t,r){return J.scale(e.array,t.array,r.array),e._dirty=!0,e};Re.translate=function(e,t,r){return J.translate(e.array,t.array,r.array),e._dirty=!0,e};var de=function(){this.array=z.create(),this._dirty=!0};de.prototype={constructor:de,setArray:function(e){for(var t=0;t<this.array.length;t++)this.array[t]=e[t];return this._dirty=!0,this},adjoint:function(){return z.adjoint(this.array,this.array),this._dirty=!0,this},clone:function(){return new de().copy(this)},copy:function(e){return z.copy(this.array,e.array),this._dirty=!0,this},determinant:function(){return z.determinant(this.array)},fromMat2d:function(e){return z.fromMat2d(this.array,e.array),this._dirty=!0,this},fromMat4:function(e){return z.fromMat4(this.array,e.array),this._dirty=!0,this},fromQuat:function(e){return z.fromQuat(this.array,e.array),this._dirty=!0,this},identity:function(){return z.identity(this.array),this._dirty=!0,this},invert:function(){return z.invert(this.array,this.array),this._dirty=!0,this},mul:function(e){return z.mul(this.array,this.array,e.array),this._dirty=!0,this},mulLeft:function(e){return z.mul(this.array,e.array,this.array),this._dirty=!0,this},multiply:function(e){return z.multiply(this.array,this.array,e.array),this._dirty=!0,this},multiplyLeft:function(e){return z.multiply(this.array,e.array,this.array),this._dirty=!0,this},rotate:function(e){return z.rotate(this.array,this.array,e),this._dirty=!0,this},scale:function(e){return z.scale(this.array,this.array,e.array),this._dirty=!0,this},translate:function(e){return z.translate(this.array,this.array,e.array),this._dirty=!0,this},normalFromMat4:function(e){return z.normalFromMat4(this.array,e.array),this._dirty=!0,this},transpose:function(){return z.transpose(this.array,this.array),this._dirty=!0,this},toString:function(){return"["+Array.prototype.join.call(this.array,",")+"]"},toArray:function(){return Array.prototype.slice.call(this.array)}};de.adjoint=function(e,t){return z.adjoint(e.array,t.array),e._dirty=!0,e};de.copy=function(e,t){return z.copy(e.array,t.array),e._dirty=!0,e};de.determinant=function(e){return z.determinant(e.array)};de.identity=function(e){return z.identity(e.array),e._dirty=!0,e};de.invert=function(e,t){return z.invert(e.array,t.array),e};de.mul=function(e,t,r){return z.mul(e.array,t.array,r.array),e._dirty=!0,e};de.multiply=de.mul;de.fromMat2d=function(e,t){return z.fromMat2d(e.array,t.array),e._dirty=!0,e};de.fromMat4=function(e,t){return z.fromMat4(e.array,t.array),e._dirty=!0,e};de.fromQuat=function(e,t){return z.fromQuat(e.array,t.array),e._dirty=!0,e};de.normalFromMat4=function(e,t){return z.normalFromMat4(e.array,t.array),e._dirty=!0,e};de.rotate=function(e,t,r){return z.rotate(e.array,t.array,r),e._dirty=!0,e};de.scale=function(e,t,r){return z.scale(e.array,t.array,r.array),e._dirty=!0,e};de.transpose=function(e,t){return z.transpose(e.array,t.array),e._dirty=!0,e};de.translate=function(e,t,r){return z.translate(e.array,t.array,r.array),e._dirty=!0,e};var rf={_animators:null,getAnimators:function(){return this._animators=this._animators||[],this._animators},animate:function(e,t){this._animators=this._animators||[];var r=this,n;if(e){for(var i=e.split("."),a=r,o=0,s=i.length;o<s;o++)a&&(a=a[i[o]]);a&&(n=a)}else n=r;if(n==null)throw new Error("Target "+e+" not exists");var f=this._animators,u=new Ka(n,t),l=this;return u.during(function(){l.__zr&&l.__zr.refresh()}).done(function(){var c=f.indexOf(u);c>=0&&f.splice(c,1)}),f.push(u),this.__zr&&this.__zr.animation.addAnimator(u),u},stopAnimation:function(e){this._animators=this._animators||[];for(var t=this._animators,r=t.length,n=0;n<r;n++)t[n].stop(e);return t.length=0,this},addAnimatorsToZr:function(e){if(this._animators)for(var t=0;t<this._animators.length;t++)e.animation.addAnimator(this._animators[t])},removeAnimatorsFromZr:function(e){if(this._animators)for(var t=0;t<this._animators.length;t++)e.animation.removeAnimator(this._animators[t])}};const nf=`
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
@end`,af=`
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
`,of=`@export ecgl.color.vertex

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
@end`,sf=`/**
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

@end`,ff=`@export ecgl.realistic.vertex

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

@end`,uf=`@export ecgl.hatching.vertex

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
`,lf=`@export ecgl.sm.depth.vertex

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

@end`;Object.assign(Xe.prototype,rf);O.import(nf);O.import(Ni);O.import(af);O.import(of);O.import(sf);O.import(ff);O.import(uf);O.import(lf);function cf(e){return!e||e==="none"}function zi(e){return e instanceof HTMLCanvasElement||e instanceof HTMLImageElement||e instanceof Image}function hf(e){return e.getZr&&e.setOption}var df=nt.prototype.addToScene,vf=nt.prototype.removeFromScene;nt.prototype.addToScene=function(e){if(df.call(this,e),this.__zr){var t=this.__zr;e.traverse(function(r){r.__zr=t,r.addAnimatorsToZr&&r.addAnimatorsToZr(t)})}};nt.prototype.removeFromScene=function(e){vf.call(this,e),e.traverse(function(t){var r=t.__zr;t.__zr=null,r&&t.removeAnimatorsFromZr&&t.removeAnimatorsFromZr(r)})};Ke.prototype.setTextureImage=function(e,t,r,n){if(this.shader){var i=r.getZr(),a=this,o;return a.autoUpdateTextureStatus=!1,a.disableTexture(e),cf(t)||(o=L.loadTexture(t,r,n,function(s){a.enableTexture(e),i&&i.refresh()}),a.set(e,o)),o}};var L={};L.Renderer=Fe;L.Node=Xe;L.Mesh=Pe;L.Shader=O;L.Material=Ke;L.Texture=N;L.Texture2D=Z;L.Geometry=re;L.SphereGeometry=Qs;L.PlaneGeometry=dn;L.CubeGeometry=Bi;L.AmbientLight=Js;L.DirectionalLight=$s;L.PointLight=ef;L.SpotLight=tf;L.PerspectiveCamera=me;L.OrthographicCamera=jt;L.Vector2=G;L.Vector3=E;L.Vector4=q;L.Quaternion=$;L.Matrix2=Ce;L.Matrix2d=Re;L.Matrix3=de;L.Matrix4=D;L.Plane=Gt;L.Ray=ht;L.BoundingBox=xe;L.Frustum=xr;var fr=null;function pf(){return fr!==null||(fr=je.createBlank("rgba(255,255,255,0)").image),fr}function ri(e){return Math.pow(2,Math.round(Math.log(e)/Math.LN2))}function ni(e){if((e.wrapS===N.REPEAT||e.wrapT===N.REPEAT)&&e.image){var t=ri(e.width),r=ri(e.height);if(t!==e.width||r!==e.height){var n=document.createElement("canvas");n.width=t,n.height=r;var i=n.getContext("2d");i.drawImage(e.image,0,0,t,r),e.image=n}}}L.loadTexture=function(e,t,r,n){typeof r=="function"&&(n=r,r={}),r=r||{};for(var i=Object.keys(r).sort(),a="",o=0;o<i.length;o++)a+=i[o]+"_"+r[i[o]]+"_";var s=t.__textureCache=t.__textureCache||new Qa(20);if(hf(e)){var f=e.__textureid__,u=s.get(a+f);if(u)u.texture.surface.setECharts(e),n&&n(u.texture);else{var l=new rn(e);l.onupdate=function(){t.getZr().refresh()},u={texture:l.getTexture()};for(var o=0;o<i.length;o++)u.texture[i[o]]=r[i[o]];f=e.__textureid__||"__ecgl_ec__"+u.texture.__uid__,e.__textureid__=f,s.put(a+f,u),n&&n(u.texture)}return u.texture}else if(zi(e)){var f=e.__textureid__,u=s.get(a+f);if(!u){u={texture:new L.Texture2D({image:e})};for(var o=0;o<i.length;o++)u.texture[i[o]]=r[i[o]];f=e.__textureid__||"__ecgl_image__"+u.texture.__uid__,e.__textureid__=f,s.put(a+f,u),ni(u.texture),n&&n(u.texture)}return u.texture}else{var u=s.get(a+e);if(u)u.callbacks?u.callbacks.push(n):n&&n(u.texture);else if(e.match(/.hdr$|^data:application\/octet-stream/)){u={callbacks:[n]};var c=je.loadTexture(e,{exposure:r.exposure,fileType:"hdr"},function(){c.dirty(),u.callbacks.forEach(function(v){v&&v(c)}),u.callbacks=null});u.texture=c,s.put(a+e,u)}else{for(var c=new L.Texture2D({image:new Image}),o=0;o<i.length;o++)c[i[o]]=r[i[o]];u={texture:c,callbacks:[n]};var d=c.image;d.onload=function(){c.image=d,ni(c),c.dirty(),u.callbacks.forEach(function(p){p&&p(c)}),u.callbacks=null},d.crossOrigin="Anonymous",d.src=e,c.image=pf(),s.put(a+e,u)}return u.texture}};L.createAmbientCubemap=function(e,t,r,n){e=e||{};var i=e.texture,a=Be.firstNotNull(e.exposure,1),o=new js({intensity:Be.firstNotNull(e.specularIntensity,1)}),s=new qs({intensity:Be.firstNotNull(e.diffuseIntensity,1),coefficients:[.844,.712,.691,-.037,.083,.167,.343,.288,.299,-.041,-.021,-.009,-.003,-.041,-.064,-.011,-.007,-.004,-.031,.034,.081,-.06,-.049,-.06,.046,.056,.05]});return o.cubemap=L.loadTexture(i,r,{exposure:a},function(){o.cubemap.flipY=!1,o.prefilter(t,32),s.coefficients=Ui.projectEnvironmentMap(t,o.cubemap,{lod:1}),n&&n()}),{specular:o,diffuse:s}};L.createBlankTexture=je.createBlank;L.isImage=zi;L.additiveBlend=function(e){e.blendEquation(e.FUNC_ADD),e.blendFunc(e.SRC_ALPHA,e.ONE)};L.parseColor=function(e,t){return e instanceof Array?(t||(t=[]),t[0]=e[0],t[1]=e[1],t[2]=e[2],e.length>3?t[3]=e[3]:t[3]=1,t):(t=xi(e||"#000",t)||[0,0,0,0],t[0]/=255,t[1]/=255,t[2]/=255,t)};L.directionFromAlphaBeta=function(e,t){var r=e/180*Math.PI+Math.PI/2,n=-t/180*Math.PI+Math.PI/2,i=[],a=Math.sin(r);return i[0]=a*Math.cos(n),i[1]=-Math.cos(r),i[2]=a*Math.sin(n),i};L.getShadowResolution=function(e){var t=1024;switch(e){case"low":t=512;break;case"medium":break;case"high":t=2048;break;case"ultra":t=4096;break}return t};L.COMMON_SHADERS=["lambert","color","realistic","hatching","shadow"];L.createShader=function(e){e==="ecgl.shadow"&&(e="ecgl.displayShadow");var t=O.source(e+".vertex"),r=O.source(e+".fragment");t||console.error("Vertex shader of '%s' not exits",e),r||console.error("Fragment shader of '%s' not exits",e);var n=new O(t,r);return n.name=e,n};L.createMaterial=function(e,t){t instanceof Array||(t=[t]);var r=L.createShader(e),n=new Ke({shader:r});return t.forEach(function(i){typeof i=="string"&&n.define(i)}),n};L.setMaterialFromModel=function(e,t,r,n){t.autoUpdateTextureStatus=!1;var i=r.getModel(e+"Material"),a=i.get("detailTexture"),o=Be.firstNotNull(i.get("textureTiling"),1),s=Be.firstNotNull(i.get("textureOffset"),0);typeof o=="number"&&(o=[o,o]),typeof s=="number"&&(s=[s,s]);var f=o[0]>1||o[1]>1?L.Texture.REPEAT:L.Texture.CLAMP_TO_EDGE,u={anisotropic:8,wrapS:f,wrapT:f};if(e==="realistic"){var l=i.get("roughness"),c=i.get("metalness");c!=null?isNaN(c)&&(t.setTextureImage("metalnessMap",c,n,u),c=Be.firstNotNull(i.get("metalnessAdjust"),.5)):c=0,l!=null?isNaN(l)&&(t.setTextureImage("roughnessMap",l,n,u),l=Be.firstNotNull(i.get("roughnessAdjust"),.5)):l=.5;var d=i.get("normalTexture");t.setTextureImage("detailMap",a,n,u),t.setTextureImage("normalMap",d,n,u),t.set({roughness:l,metalness:c,detailUvRepeat:o,detailUvOffset:s})}else if(e==="lambert")t.setTextureImage("detailMap",a,n,u),t.set({detailUvRepeat:o,detailUvOffset:s});else if(e==="color")t.setTextureImage("detailMap",a,n,u),t.set({detailUvRepeat:o,detailUvOffset:s});else if(e==="hatching"){var h=i.get("hatchingTextures")||[];h.length<6;for(var v=0;v<6;v++)t.setTextureImage("hatch"+(v+1),h[v],n,{anisotropic:8,wrapS:L.Texture.REPEAT,wrapT:L.Texture.REPEAT});t.set({detailUvRepeat:o,detailUvOffset:s})}};L.updateVertexAnimation=function(e,t,r,n){var i=n.get("animation"),a=n.get("animationDurationUpdate"),o=n.get("animationEasingUpdate"),s=r.shadowDepthMaterial;if(i&&t&&a>0&&t.geometry.vertexCount===r.geometry.vertexCount){r.material.define("vertex","VERTEX_ANIMATION"),r.ignorePreZ=!0,s&&s.define("vertex","VERTEX_ANIMATION");for(var f=0;f<e.length;f++)r.geometry.attributes[e[f][0]].value=t.geometry.attributes[e[f][1]].value;r.geometry.dirty(),r.__percent=0,r.material.set("percent",0),r.stopAnimation(),r.animate().when(a,{__percent:1}).during(function(){r.material.set("percent",r.__percent),s&&s.set("percent",r.__percent)}).done(function(){r.ignorePreZ=!1,r.material.undefine("vertex","VERTEX_ANIMATION"),s&&s.undefine("vertex","VERTEX_ANIMATION")}).start(o)}else r.material.undefine("vertex","VERTEX_ANIMATION"),s&&s.undefine("vertex","VERTEX_ANIMATION")};var pn=we.extend({scene:null,camera:null,renderer:null},function(){this._ray=new ht,this._ndc=new G},{pick:function(e,t,r){var n=this.pickAll(e,t,[],r);return n[0]||null},pickAll:function(e,t,r,n){return this.renderer.screenToNDC(e,t,this._ndc),this.camera.castRay(this._ndc,this._ray),r=r||[],this._intersectNode(this.scene,r,n||!1),r.sort(this._intersectionCompareFunc),r},_intersectNode:function(e,t,r){e instanceof Me&&e.isRenderable()&&(!e.ignorePicking||r)&&(e.mode===w.TRIANGLES&&e.geometry.isUseIndices()||e.geometry.pickByRay||e.geometry.pick)&&this._intersectRenderable(e,t);for(var n=0;n<e._children.length;n++)this._intersectNode(e._children[n],t,r)},_intersectRenderable:function(){var e=new E,t=new E,r=new E,n=new ht,i=new D;return function(a,o){var s=a.isSkinnedMesh();n.copy(this._ray),D.invert(i,a.worldTransform),s||n.applyTransform(i);var f=a.geometry,u=s?a.skeleton.boundingBox:f.boundingBox;if(!(u&&!n.intersectBoundingBox(u))){if(f.pick){f.pick(this._ndc.x,this._ndc.y,this.renderer,this.camera,a,o);return}else if(f.pickByRay){f.pickByRay(n,a,o);return}var l=a.cullFace===w.BACK&&a.frontFace===w.CCW||a.cullFace===w.FRONT&&a.frontFace===w.CW,c,d=f.indices,h=f.attributes.position,v=f.attributes.weight,p=f.attributes.joint,m,g=[];if(!(!h||!h.value||!d)){if(s){m=a.skeleton.getSubSkinMatrices(a.__uid__,a.joints);for(var T=0;T<a.joints.length;T++){g[T]=g[T]||[];for(var x=0;x<16;x++)g[T][x]=m[T*16+x]}var y=[],A=[],C=[],B=[],P=[],F=f.attributes.skinnedPosition;(!F||!F.value)&&(f.createAttribute("skinnedPosition","f",3),F=f.attributes.skinnedPosition,F.init(f.vertexCount));for(var T=0;T<f.vertexCount;T++){h.get(T,y),v.get(T,A),p.get(T,C),A[3]=1-A[0]-A[1]-A[2],_.set(B,0,0,0);for(var x=0;x<4;x++)C[x]>=0&&A[x]>1e-4&&(_.transformMat4(P,y,g[C[x]]),_.scaleAndAdd(B,B,P,A[x]));F.set(T,B)}}for(var T=0;T<d.length;T+=3){var H=d[T],I=d[T+1],V=d[T+2],k=s?f.attributes.skinnedPosition:h;if(k.get(H,e.array),k.get(I,t.array),k.get(V,r.array),l?c=n.intersectTriangle(e,t,r,a.culling):c=n.intersectTriangle(e,r,t,a.culling),c){var U=new E;s?E.copy(U,c):E.transformMat4(U,c,a.worldTransform),o.push(new pn.Intersection(c,U,a,[H,I,V],T/3,E.dist(U,this._ray.origin)))}}}}}}(),_intersectionCompareFunc:function(e,t){return e.distance-t.distance}});pn.Intersection=function(e,t,r,n,i,a){this.point=e,this.pointWorld=t,this.target=r,this.triangle=n,this.triangleIndex=i,this.distance=a};var te=function(e,t){this.id=e,this.zr=t;try{this.renderer=new Fe({clearBit:0,devicePixelRatio:t.painter.dpr,preserveDrawingBuffer:!0,premultipliedAlpha:!0}),this.renderer.resize(t.painter.getWidth(),t.painter.getHeight())}catch(n){this.renderer=null,this.dom=document.createElement("div"),this.dom.style.cssText="position:absolute; left: 0; top: 0; right: 0; bottom: 0;",this.dom.className="ecgl-nowebgl",this.dom.innerHTML="Sorry, your browser does not support WebGL",console.error(n);return}this.onglobalout=this.onglobalout.bind(this),t.on("globalout",this.onglobalout),this.dom=this.renderer.canvas;var r=this.dom.style;r.position="absolute",r.left="0",r.top="0",this.views=[],this._picking=new pn({renderer:this.renderer}),this._viewsToDispose=[],this._accumulatingId=0,this._zrEventProxy=new Ti({shape:{x:-1,y:-1,width:2,height:2},__isGLToZRProxy:!0}),this._backgroundColor=null,this._disposed=!1};te.prototype.setUnpainted=function(){};te.prototype.addView=function(e){if(e.layer!==this){var t=this._viewsToDispose.indexOf(e);t>=0&&this._viewsToDispose.splice(t,1),this.views.push(e),e.layer=this;var r=this.zr;e.scene.traverse(function(n){n.__zr=r,n.addAnimatorsToZr&&n.addAnimatorsToZr(r)})}};function Hi(e){var t=e.__zr;e.__zr=null,t&&e.removeAnimatorsFromZr&&e.removeAnimatorsFromZr(t)}te.prototype.removeView=function(e){if(e.layer===this){var t=this.views.indexOf(e);t>=0&&(this.views.splice(t,1),e.scene.traverse(Hi,this),e.layer=null,this._viewsToDispose.push(e))}};te.prototype.removeViewsAll=function(){this.views.forEach(function(e){e.scene.traverse(Hi,this),e.layer=null,this._viewsToDispose.push(e)},this),this.views.length=0};te.prototype.resize=function(e,t){var r=this.renderer;r.resize(e,t)};te.prototype.clear=function(){var e=this.renderer.gl,t=this._backgroundColor||[0,0,0,0];e.clearColor(t[0],t[1],t[2],t[3]),e.depthMask(!0),e.colorMask(!0,!0,!0,!0),e.clear(e.DEPTH_BUFFER_BIT|e.COLOR_BUFFER_BIT)};te.prototype.clearDepth=function(){var e=this.renderer.gl;e.clear(e.DEPTH_BUFFER_BIT)};te.prototype.clearColor=function(){var e=this.renderer.gl;e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT)};te.prototype.needsRefresh=function(){this.zr.refresh()};te.prototype.refresh=function(e){this._backgroundColor=e?L.parseColor(e):[0,0,0,0],this.renderer.clearColor=this._backgroundColor;for(var t=0;t<this.views.length;t++)this.views[t].prepareRender(this.renderer);this._doRender(!1),this._trackAndClean();for(var t=0;t<this._viewsToDispose.length;t++)this._viewsToDispose[t].dispose(this.renderer);this._viewsToDispose.length=0,this._startAccumulating()};te.prototype.renderToCanvas=function(e){this._startAccumulating(!0),e.drawImage(this.dom,0,0,e.canvas.width,e.canvas.height)};te.prototype._doRender=function(e){this.clear(),this.renderer.saveViewport();for(var t=0;t<this.views.length;t++)this.views[t].render(this.renderer,e);this.renderer.restoreViewport()};te.prototype._stopAccumulating=function(){this._accumulatingId=0,clearTimeout(this._accumulatingTimeout)};var mf=1;te.prototype._startAccumulating=function(e){var t=this;this._stopAccumulating();for(var r=!1,n=0;n<this.views.length;n++)r=this.views[n].needsAccumulate()||r;if(!r)return;function i(a){if(!(!t._accumulatingId||a!==t._accumulatingId)){for(var o=!0,s=0;s<t.views.length;s++)o=t.views[s].isAccumulateFinished()&&r;o||(t._doRender(!0),e?i(a):$a(function(){i(a)}))}}this._accumulatingId=mf++,e?i(t._accumulatingId):this._accumulatingTimeout=setTimeout(function(){i(t._accumulatingId)},50)};te.prototype._trackAndClean=function(){var e=[],t=[];this._textureList&&(dr(this._textureList),dr(this._geometriesList));for(var r=0;r<this.views.length;r++)_f(this.views[r].scene,e,t);this._textureList&&(vr(this.renderer,this._textureList),vr(this.renderer,this._geometriesList)),this._textureList=e,this._geometriesList=t};function dr(e){for(var t=0;t<e.length;t++)e[t].__used__=0}function vr(e,t){for(var r=0;r<t.length;r++)t[r].__used__||t[r].dispose(e)}function ur(e,t){e.__used__=e.__used__||0,e.__used__++,e.__used__===1&&t.push(e)}function _f(e,t,r){var n,i;e.traverse(function(o){if(o.isRenderable()){var s=o.geometry,f=o.material;if(f!==n)for(var u=f.getTextureUniforms(),l=0;l<u.length;l++){var c=u[l],d=f.uniforms[c].value;if(d){if(d instanceof N)ur(d,t);else if(d instanceof Array)for(var h=0;h<d.length;h++)d[h]instanceof N&&ur(d[h],t)}}s!==i&&ur(s,r),n=f,i=s}});for(var a=0;a<e.lights.length;a++)e.lights[a].cubemap&&ur(e.lights[a].cubemap,t)}te.prototype.dispose=function(){this._disposed||(this._stopAccumulating(),this._textureList&&(dr(this._textureList),dr(this._geometriesList),vr(this.renderer,this._textureList),vr(this.renderer,this._geometriesList)),this.zr.off("globalout",this.onglobalout),this._disposed=!0)};te.prototype.onmousedown=function(e){if(!(e.target&&e.target.__isGLToZRProxy)){e=e.event;var t=this.pickObject(e.offsetX,e.offsetY);t&&(this._dispatchEvent("mousedown",e,t),this._dispatchDataEvent("mousedown",e,t)),this._downX=e.offsetX,this._downY=e.offsetY}};te.prototype.onmousemove=function(e){if(!(e.target&&e.target.__isGLToZRProxy)){e=e.event;var t=this.pickObject(e.offsetX,e.offsetY),r=t&&t.target,n=this._hovered;this._hovered=t,n&&r!==n.target&&(n.relatedTarget=r,this._dispatchEvent("mouseout",e,n),this.zr.setCursorStyle("default")),this._dispatchEvent("mousemove",e,t),t&&(this.zr.setCursorStyle("pointer"),(!n||r!==n.target)&&this._dispatchEvent("mouseover",e,t)),this._dispatchDataEvent("mousemove",e,t)}};te.prototype.onmouseup=function(e){if(!(e.target&&e.target.__isGLToZRProxy)){e=e.event;var t=this.pickObject(e.offsetX,e.offsetY);t&&(this._dispatchEvent("mouseup",e,t),this._dispatchDataEvent("mouseup",e,t)),this._upX=e.offsetX,this._upY=e.offsetY}};te.prototype.onclick=te.prototype.dblclick=function(e){if(!(e.target&&e.target.__isGLToZRProxy)){var t=this._upX-this._downX,r=this._upY-this._downY;if(!(Math.sqrt(t*t+r*r)>20)){e=e.event;var n=this.pickObject(e.offsetX,e.offsetY);n&&(this._dispatchEvent(e.type,e,n),this._dispatchDataEvent(e.type,e,n));var i=this._clickToSetFocusPoint(e);if(i){var a=i.view.setDOFFocusOnPoint(i.distance);a&&this.zr.refresh()}}}};te.prototype._clickToSetFocusPoint=function(e){for(var t=this.renderer,r=t.viewport,n=this.views.length-1;n>=0;n--){var i=this.views[n];if(i.hasDOF()&&i.containPoint(e.offsetX,e.offsetY)){this._picking.scene=i.scene,this._picking.camera=i.camera,t.viewport=i.viewport;var a=this._picking.pick(e.offsetX,e.offsetY,!0);if(a)return a.view=i,a}}t.viewport=r};te.prototype.onglobalout=function(e){var t=this._hovered;t&&this._dispatchEvent("mouseout",e,{target:t.target})};te.prototype.pickObject=function(e,t){for(var r=[],n=this.renderer,i=n.viewport,a=0;a<this.views.length;a++){var o=this.views[a];o.containPoint(e,t)&&(this._picking.scene=o.scene,this._picking.camera=o.camera,n.viewport=o.viewport,this._picking.pickAll(e,t,r))}return n.viewport=i,r.sort(function(s,f){return s.distance-f.distance}),r[0]};te.prototype._dispatchEvent=function(e,t,r){r||(r={});var n=r.target;for(r.cancelBubble=!1,r.event=t,r.type=e,r.offsetX=t.offsetX,r.offsetY=t.offsetY;n&&(n.trigger(e,r),n=n.getParent(),!r.cancelBubble););this._dispatchToView(e,r)};te.prototype._dispatchDataEvent=function(e,t,r){var n=r&&r.target,i=n&&n.dataIndex,a=n&&n.seriesIndex,o=n&&n.eventData,s=!1,f=this._zrEventProxy;f.x=t.offsetX,f.y=t.offsetY,f.update();var u={target:f};const l=Ja(f);e==="mousemove"&&(i!=null?i!==this._lastDataIndex&&(parseInt(this._lastDataIndex,10)>=0&&(l.dataIndex=this._lastDataIndex,l.seriesIndex=this._lastSeriesIndex,this.zr.handler.dispatchToElement(u,"mouseout",t)),s=!0):o!=null&&o!==this._lastEventData&&(this._lastEventData!=null&&(l.eventData=this._lastEventData,this.zr.handler.dispatchToElement(u,"mouseout",t)),s=!0),this._lastEventData=o,this._lastDataIndex=i,this._lastSeriesIndex=a),l.eventData=o,l.dataIndex=i,l.seriesIndex=a,(o!=null||parseInt(i,10)>=0&&parseInt(a,10)>=0)&&(this.zr.handler.dispatchToElement(u,e,t),s&&this.zr.handler.dispatchToElement(u,"mouseover",t))};te.prototype._dispatchToView=function(e,t){for(var r=0;r<this.views.length;r++)this.views[r].containPoint(t.offsetX,t.offsetY)&&this.views[r].trigger(e,t)};Object.assign(te.prototype,cn);var gf=["bar3D","line3D","map3D","scatter3D","surface","lines3D","scatterGL","scatter3D"];function Ht(e,t){if(e&&e[t]&&(e[t].normal||e[t].emphasis)){var r=e[t].normal,n=e[t].emphasis;r&&(e[t]=r),n&&(e.emphasis=e.emphasis||{},e.emphasis[t]=n)}}function yf(e){Ht(e,"itemStyle"),Ht(e,"lineStyle"),Ht(e,"areaStyle"),Ht(e,"label")}function lr(e){e&&(e instanceof Array||(e=[e]),kt(e,function(t){if(t.axisLabel){var r=t.axisLabel;Object.assign(r,r.textStyle),r.textStyle=null}}))}function xf(e){kt(e.series,function(t){eo(gf,t.type)>=0&&(yf(t),t.coordinateSystem==="mapbox"&&(t.coordinateSystem="mapbox3D",e.mapbox3D=e.mapbox))}),lr(e.xAxis3D),lr(e.yAxis3D),lr(e.zAxis3D),lr(e.grid3D),Ht(e.geo3D)}function Tf(e,t,r){try{return Object.defineProperty(e,t,{value:r,configurable:!0,writable:!0}),!0}catch{}try{return Reflect.set(e,t,r)}catch{}return!1}var Qt=Po;Tf(Qt,"graphicGL",L);function Gi(e){this._layers={},this._zr=e}Gi.prototype.update=function(e,t){var r=this,n=t.getZr();if(!n.getWidth()||!n.getHeight()){console.warn("Dom has no width or height");return}function i(s){n.setSleepAfterStill(0);var f;s.coordinateSystem&&s.coordinateSystem.model,f=s.get("zlevel");var u=r._layers,l=u[f];if(!l){if(l=u[f]=new te("gl-"+f,n),n.painter.isSingleCanvas()){l.virtual=!0;var c=new Qt.graphic.Image({z:1e4,style:{image:l.renderer.canvas},silent:!0});l.__hostImage=c,n.add(c)}n.painter.insertLayer(f,l)}return l.__hostImage&&l.__hostImage.setStyle({width:l.renderer.getWidth(),height:l.renderer.getHeight()}),l}function a(s,f){s&&s.traverse(function(u){u.isRenderable&&u.isRenderable()&&(u.ignorePicking=u.$ignorePicking!=null?u.$ignorePicking:f)})}for(var o in this._layers)this._layers[o].removeViewsAll();e.eachComponent(function(s,f){if(s!=="series"){var u=t.getViewOfComponentModel(f),l=f.coordinateSystem;if(u.__ecgl__){var c;if(l){if(!l.viewGL){console.error("Can't find viewGL in coordinateSystem of component "+f.id);return}c=l.viewGL}else{if(!f.viewGL){console.error("Can't find viewGL of component "+f.id);return}c=l.viewGL}var c=l.viewGL,d=i(f);d.addView(c),u.afterRender&&u.afterRender(f,e,t,d),a(u.groupGL,f.get("silent"))}}}),e.eachSeries(function(s){var f=t.getViewOfSeriesModel(s),u=s.coordinateSystem;if(f.__ecgl__){if(u&&!u.viewGL&&!f.viewGL){console.error("Can't find viewGL of series "+f.id);return}var l=u&&u.viewGL||f.viewGL,c=i(s);c.addView(l),f.afterRender&&f.afterRender(s,e,t,c),a(f.groupGL,s.get("silent"))}})};Qt.registerPostInit(function(e){var t=e.getZr(),r=t.painter.dispose;t.painter.dispose=function(){typeof this.eachOtherLayer=="function"&&this.eachOtherLayer(function(n){n instanceof te&&n.dispose()}),r.call(this)}});Qt.registerPostUpdate(function(e,t){var r=t.getZr(),n=r.__egl=r.__egl||new Gi(r);n.update(e,t)});Qt.registerPreprocessor(xf);const Vi={vec3:_,vec4:S,mat3:z};function xu(e){const t=e.getVisual("style");if(t){const r=e.getVisual("drawType");return t[r]}}function Tu(e){return e.getVisual("style").opacity}function Ef(e,t){const r=e.getItemVisual(t,"style");if(r){const n=e.getVisual("drawType");return r[n]}}function Eu(e,t){const r=e.getItemVisual(t,"style");return r&&r.opacity}function wf(e,t){var r=[];return kt(e.dimensions,function(n){var i=e.getDimensionInfo(n),a=i.otherDims,o=a[t];o!=null&&o!==!1&&(r[o]=i.name)}),r}function wu(e,t,r){function n(c){var d=[],h=wf(i,"tooltip");h.length?kt(h,function(p){v(i.get(p,t),p)}):kt(c,v);function v(p,m){var g=i.getDimensionInfo(m);if(!(!g||g.otherDims.tooltip===!1)){var T=g.type,x="- "+(g.tooltipName||g.name)+": "+(T==="ordinal"?p+"":T==="time"?ro("yyyy/MM/dd hh:mm:ss",p):wn(p));x&&d.push($t(x))}}return"<br/>"+d.join("<br/>")}var i=e.getData(),a=e.getRawValue(t),o=Vt(a)?n(a):$t(wn(a)),s=i.getName(t),f=Ef(i,t);Ei(f)&&f.colorStops&&(f=(f.colorStops[0]||{}).color),f=f||"transparent";var u=to(f),l=e.name;return l==="\0-"&&(l=""),l=l?$t(l)+"<br/>":"",l+u+(s?$t(s)+": "+o:o)}function Au(e,t,r){r=r||e.getSource();var n=t||gi(e.get("coordinateSystem"))||["x","y","z"],i=fo(r,{dimensionsDefine:r.dimensionsDefine||e.get("dimensions"),encodeDefine:r.encodeDefine||e.get("encode"),coordDimensions:n.map(function(s){var f=e.getReferringComponents(s+"Axis3D").models[0];return{type:f&&f.get("type")==="category"?"ordinal":"float",name:s}})});e.get("coordinateSystem")==="cartesian3D"&&i.forEach(function(s){if(n.indexOf(s.coordDim)>=0){var f=e.getReferringComponents(s.coordDim+"Axis3D").models[0];f&&f.get("type")==="category"&&(s.ordinalMeta=f.getOrdinalMeta())}});var a=Eo.enableDataStack(e,i,{byIndex:!0,stackedCoordDimension:"z"}),o=new Ai(i,e);return o.setCalculationInfo(a),o.initData(r),o}const mn={convertToDynamicArray:function(e){e&&this.resetOffset();var t=this.attributes;for(var r in t)e||!t[r].value?t[r].value=[]:t[r].value=Array.prototype.slice.call(t[r].value);e||!this.indices?this.indices=[]:this.indices=Array.prototype.slice.call(this.indices)},convertToTypedArray:function(){var e=this.attributes;for(var t in e)e[t].value&&e[t].value.length>0?e[t].value=new Float32Array(e[t].value):e[t].value=null;this.indices&&this.indices.length>0&&(this.indices=this.vertexCount>65535?new Uint32Array(this.indices):new Uint16Array(this.indices)),this.dirty()}};function kr(e,t,r){var n=e[t];e[t]=e[r],e[r]=n}function ki(e,t,r,n,i){var a=r,o=e[t];kr(e,t,n);for(var s=r;s<n;s++)i(e[s],o)<0&&(kr(e,s,a),a++);return kr(e,n,a),a}function pr(e,t,r,n){if(r<n){var i=Math.floor((r+n)/2),a=ki(e,i,r,n,t);pr(e,t,r,a-1),pr(e,t,a+1,n)}}function Wi(){this._parts=[]}Wi.prototype.step=function(e,t,r){var n=e.length;if(r===0){this._parts=[],this._sorted=!1;var i=Math.floor(n/2);this._parts.push({pivot:i,left:0,right:n-1}),this._currentSortPartIdx=0}if(!this._sorted){var a=this._parts;if(a.length===0)return this._sorted=!0,!0;if(a.length<512){for(var o=0;o<a.length;o++)a[o].pivot=ki(e,a[o].pivot,a[o].left,a[o].right,t);for(var s=[],o=0;o<a.length;o++){var f=a[o].left,u=a[o].pivot-1;u>f&&s.push({pivot:Math.floor((u+f)/2),left:f,right:u});var f=a[o].pivot+1,u=a[o].right;u>f&&s.push({pivot:Math.floor((u+f)/2),left:f,right:u})}a=this._parts=s}else for(var o=0;o<Math.floor(a.length/10);o++){var l=a.length-1-this._currentSortPartIdx;if(pr(e,t,a[l].left,a[l].right),this._currentSortPartIdx++,this._currentSortPartIdx===a.length)return this._sorted=!0,!0}return!1}};Wi.sort=pr;function mr(e,t,r,n,i,a,o){this._zr=e,this._x=0,this._y=0,this._rowHeight=0,this.width=n,this.height=i,this.offsetX=t,this.offsetY=r,this.dpr=o,this.gap=a}mr.prototype={constructor:mr,clear:function(){this._x=0,this._y=0,this._rowHeight=0},add:function(e,t,r){var n=e.getBoundingRect();t==null&&(t=n.width),r==null&&(r=n.height),t*=this.dpr,r*=this.dpr,this._fitElement(e,t,r);var i=this._x,a=this._y,o=this.width*this.dpr,s=this.height*this.dpr,f=this.gap;if(i+t+f>o&&(i=this._x=0,a+=this._rowHeight+f,this._y=a,this._rowHeight=0),this._x+=t+f,this._rowHeight=Math.max(this._rowHeight,r),a+r+f>s)return null;e.x+=this.offsetX*this.dpr+i,e.y+=this.offsetY*this.dpr+a,this._zr.add(e);var u=[this.offsetX/this.width,this.offsetY/this.height],l=[[i/o+u[0],a/s+u[1]],[(i+t)/o+u[0],(a+r)/s+u[1]]];return l},_fitElement:function(e,t,r){var n=e.getBoundingRect(),i=t/n.width,a=r/n.height;e.x=-n.x*i,e.y=-n.y*a,e.scaleX=i,e.scaleY=a,e.update()}};function nn(e){e=e||{},e.width=e.width||512,e.height=e.height||512,e.devicePixelRatio=e.devicePixelRatio||1,e.gap=e.gap==null?2:e.gap;var t=document.createElement("canvas");t.width=e.width*e.devicePixelRatio,t.height=e.height*e.devicePixelRatio,this._canvas=t,this._texture=new Z({image:t,flipY:!1});var r=this;this._zr=no(t),Fi(this._zr,function(){r._texture.dirty(),r.onupdate&&r.onupdate()}),this._dpr=e.devicePixelRatio,this._coords={},this.onupdate=e.onupdate,this._gap=e.gap,this._textureAtlasNodes=[new mr(this._zr,0,0,e.width,e.height,this._gap,this._dpr)],this._nodeWidth=e.width,this._nodeHeight=e.height,this._currentNodeIdx=0}nn.prototype={clear:function(){for(var e=0;e<this._textureAtlasNodes.length;e++)this._textureAtlasNodes[e].clear();this._currentNodeIdx=0,this._zr.clear(),this._coords={}},getWidth:function(){return this._width},getHeight:function(){return this._height},getTexture:function(){return this._texture},getDevicePixelRatio:function(){return this._dpr},getZr:function(){return this._zr},_getCurrentNode:function(){return this._textureAtlasNodes[this._currentNodeIdx]},_expand:function(){if(this._currentNodeIdx++,this._textureAtlasNodes[this._currentNodeIdx])return this._textureAtlasNodes[this._currentNodeIdx];var e=4096/this._dpr,t=this._textureAtlasNodes,r=t.length,n=r*this._nodeWidth%e,i=Math.floor(r*this._nodeWidth/e)*this._nodeHeight;if(!(i>=e)){var a=(n+this._nodeWidth)*this._dpr,o=(i+this._nodeHeight)*this._dpr;try{this._zr.resize({width:a,height:o})}catch{this._canvas.width=a,this._canvas.height=o}var s=new mr(this._zr,n,i,this._nodeWidth,this._nodeHeight,this._gap,this._dpr);return this._textureAtlasNodes.push(s),s}},add:function(e,t,r){if(this._coords[e.id])return this._coords[e.id];var n=this._getCurrentNode().add(e,t,r);if(!n){var i=this._expand();if(!i)return;n=i.add(e,t,r)}return this._coords[e.id]=n,n},getCoordsScale:function(){var e=this._dpr;return[this._nodeWidth/this._canvas.width*e,this._nodeHeight/this._canvas.height*e]},getCoords:function(e){return this._coords[e]},dispose:function(){this._zr.dispose()}};var ii=[0,1,2,0,2,3],Xi=re.extend(function(){return{attributes:{position:new re.Attribute("position","float",3,"POSITION"),texcoord:new re.Attribute("texcoord","float",2,"TEXCOORD_0"),offset:new re.Attribute("offset","float",2),color:new re.Attribute("color","float",4,"COLOR")}}},{resetOffset:function(){this._vertexOffset=0,this._faceOffset=0},setSpriteCount:function(e){this._spriteCount=e;var t=e*4,r=e*2;this.vertexCount!==t&&(this.attributes.position.init(t),this.attributes.offset.init(t),this.attributes.color.init(t)),this.triangleCount!==r&&(this.indices=t>65535?new Uint32Array(r*3):new Uint16Array(r*3))},setSpriteAlign:function(e,t,r,n,i){r==null&&(r="left"),n==null&&(n="top");var a,o,s,f;switch(i=i||0,r){case"left":a=i,s=t[0]+i;break;case"center":case"middle":a=-t[0]/2,s=t[0]/2;break;case"right":a=-t[0]-i,s=-i;break}switch(n){case"bottom":o=i,f=t[1]+i;break;case"middle":o=-t[1]/2,f=t[1]/2;break;case"top":o=-t[1]-i,f=-i;break}var u=e*4,l=this.attributes.offset;l.set(u,[a,f]),l.set(u+1,[s,f]),l.set(u+2,[s,o]),l.set(u+3,[a,o])},addSprite:function(e,t,r,n,i,a){var o=this._vertexOffset;this.setSprite(this._vertexOffset/4,e,t,r,n,i,a);for(var s=0;s<ii.length;s++)this.indices[this._faceOffset*3+s]=ii[s]+o;return this._faceOffset+=2,this._vertexOffset+=4,o/4},setSprite:function(e,t,r,n,i,a,o){for(var s=e*4,f=this.attributes,u=0;u<4;u++)f.position.set(s+u,t);var l=f.texcoord;l.set(s,[n[0][0],n[0][1]]),l.set(s+1,[n[1][0],n[0][1]]),l.set(s+2,[n[1][0],n[1][1]]),l.set(s+3,[n[0][0],n[1][1]]),this.setSpriteAlign(e,r,i,a,o)}});Zt(Xi.prototype,mn);const Af=`@export ecgl.labels.vertex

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

@end`;L.Shader.import(Af);const ji=L.Mesh.extend(function(){var e=new Xi({dynamic:!0}),t=new L.Material({shader:L.createShader("ecgl.labels"),transparent:!0,depthMask:!1});return{geometry:e,material:t,culling:!1,castShadow:!1,ignorePicking:!0}});var Wr=Vi.vec3,ai=[[0,0],[1,1]],Er=re.extend(function(){return{segmentScale:1,dynamic:!0,useNativeLine:!0,attributes:{position:new re.Attribute("position","float",3,"POSITION"),positionPrev:new re.Attribute("positionPrev","float",3),positionNext:new re.Attribute("positionNext","float",3),prevPositionPrev:new re.Attribute("prevPositionPrev","float",3),prevPosition:new re.Attribute("prevPosition","float",3),prevPositionNext:new re.Attribute("prevPositionNext","float",3),offset:new re.Attribute("offset","float",1),color:new re.Attribute("color","float",4,"COLOR")}}},{resetOffset:function(){this._vertexOffset=0,this._triangleOffset=0,this._itemVertexOffsets=[]},setVertexCount:function(e){var t=this.attributes;this.vertexCount!==e&&(t.position.init(e),t.color.init(e),this.useNativeLine||(t.positionPrev.init(e),t.positionNext.init(e),t.offset.init(e)),e>65535?this.indices instanceof Uint16Array&&(this.indices=new Uint32Array(this.indices)):this.indices instanceof Uint32Array&&(this.indices=new Uint16Array(this.indices)))},setTriangleCount:function(e){this.triangleCount!==e&&(e===0?this.indices=null:this.indices=this.vertexCount>65535?new Uint32Array(e*3):new Uint16Array(e*3))},_getCubicCurveApproxStep:function(e,t,r,n){var i=Wr.dist(e,t)+Wr.dist(r,t)+Wr.dist(n,r),a=1/(i+1)*this.segmentScale;return a},getCubicCurveVertexCount:function(e,t,r,n){var i=this._getCubicCurveApproxStep(e,t,r,n),a=Math.ceil(1/i);return this.useNativeLine?a*2:a*2+2},getCubicCurveTriangleCount:function(e,t,r,n){var i=this._getCubicCurveApproxStep(e,t,r,n),a=Math.ceil(1/i);return this.useNativeLine?0:a*2},getLineVertexCount:function(){return this.getPolylineVertexCount(ai)},getLineTriangleCount:function(){return this.getPolylineTriangleCount(ai)},getPolylineVertexCount:function(e){var t;if(typeof e=="number")t=e;else{var r=typeof e[0]!="number";t=r?e.length:e.length/3}return this.useNativeLine?(t-1)*2:(t-1)*2+2},getPolylineTriangleCount:function(e){var t;if(typeof e=="number")t=e;else{var r=typeof e[0]!="number";t=r?e.length:e.length/3}return this.useNativeLine?0:Math.max(t-1,0)*2},addCubicCurve:function(e,t,r,n,i,a){a==null&&(a=1);for(var o=e[0],s=e[1],f=e[2],u=t[0],l=t[1],c=t[2],d=r[0],h=r[1],v=r[2],p=n[0],m=n[1],g=n[2],T=this._getCubicCurveApproxStep(e,t,r,n),x=T*T,y=x*T,A=3*T,C=3*x,B=6*x,P=6*y,F=o-u*2+d,H=s-l*2+h,I=f-c*2+v,V=(u-d)*3-o+p,k=(l-h)*3-s+m,U=(c-v)*3-f+g,W=o,X=s,K=f,ne=(u-o)*A+F*C+V*y,pe=(l-s)*A+H*C+k*y,Ee=(c-f)*A+I*C+U*y,ce=F*B+V*P,ge=H*B+k*P,he=I*B+U*P,Ae=V*P,De=k*P,Ne=U*P,Nt=0,Ve=0,pt=Math.ceil(1/T),Rt=new Float32Array((pt+1)*3),Rt=[],Sr=0,Ve=0;Ve<pt+1;Ve++)Rt[Sr++]=W,Rt[Sr++]=X,Rt[Sr++]=K,W+=ne,X+=pe,K+=Ee,ne+=ce,pe+=ge,Ee+=he,ce+=Ae,ge+=De,he+=Ne,Nt+=T,Nt>1&&(W=ne>0?Math.min(W,p):Math.max(W,p),X=pe>0?Math.min(X,m):Math.max(X,m),K=Ee>0?Math.min(K,g):Math.max(K,g));return this.addPolyline(Rt,i,a)},addLine:function(e,t,r,n){return this.addPolyline([e,t],r,n)},addPolyline:function(e,t,r,n,i){if(e.length){var a=typeof e[0]!="number";if(i==null&&(i=a?e.length:e.length/3),!(i<2)){n==null&&(n=0),r==null&&(r=1),this._itemVertexOffsets.push(this._vertexOffset);var a=typeof e[0]!="number",o=a?typeof t[0]!="number":t.length/4===i,s=this.attributes.position,f=this.attributes.positionPrev,u=this.attributes.positionNext,l=this.attributes.color,c=this.attributes.offset,d=this.indices,h=this._vertexOffset,v,p;r=Math.max(r,.01);for(var m=n;m<i;m++){if(a)v=e[m],o?p=t[m]:p=t;else{var g=m*3;if(v=v||[],v[0]=e[g],v[1]=e[g+1],v[2]=e[g+2],o){var T=m*4;p=p||[],p[0]=t[T],p[1]=t[T+1],p[2]=t[T+2],p[3]=t[T+3]}else p=t}if(this.useNativeLine?m>1&&(s.copy(h,h-1),l.copy(h,h-1),h++):(m<i-1&&(f.set(h+2,v),f.set(h+3,v)),m>0&&(u.set(h-2,v),u.set(h-1,v)),s.set(h,v),s.set(h+1,v),l.set(h,p),l.set(h+1,p),c.set(h,r/2),c.set(h+1,-r/2),h+=2),this.useNativeLine)l.set(h,p),s.set(h,v),h++;else if(m>0){var x=this._triangleOffset*3,d=this.indices;d[x]=h-4,d[x+1]=h-3,d[x+2]=h-2,d[x+3]=h-3,d[x+4]=h-1,d[x+5]=h-2,this._triangleOffset+=2}}if(!this.useNativeLine){var y=this._vertexOffset,A=this._vertexOffset+i*2;f.copy(y,y+2),f.copy(y+1,y+3),u.copy(A-1,A-3),u.copy(A-2,A-4)}return this._vertexOffset=h,this._vertexOffset}}},setItemColor:function(e,t){for(var r=this._itemVertexOffsets[e],n=e<this._itemVertexOffsets.length-1?this._itemVertexOffsets[e+1]:this._vertexOffset,i=r;i<n;i++)this.attributes.color.set(i,t);this.dirty("color")},currentTriangleOffset:function(){return this._triangleOffset},currentVertexOffset:function(){return this._vertexOffset}});Zt(Er.prototype,mn);const Sf=`@export ecgl.lines3D.vertex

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

@end`,bf={defaultOption:{viewControl:{projection:"perspective",autoRotate:!1,autoRotateDirection:"cw",autoRotateSpeed:10,autoRotateAfterStill:3,damping:.8,rotateSensitivity:1,zoomSensitivity:1,panSensitivity:1,panMouseButton:"middle",rotateMouseButton:"left",distance:150,minDistance:40,maxDistance:400,orthographicSize:150,maxOrthographicSize:400,minOrthographicSize:20,center:[0,0,0],alpha:0,beta:0,minAlpha:-90,maxAlpha:90}},setView:function(e){e=e||{},this.option.viewControl=this.option.viewControl||{},e.alpha!=null&&(this.option.viewControl.alpha=e.alpha),e.beta!=null&&(this.option.viewControl.beta=e.beta),e.distance!=null&&(this.option.viewControl.distance=e.distance),e.center!=null&&(this.option.viewControl.center=e.center)}},Cf={defaultOption:{postEffect:{enable:!1,bloom:{enable:!0,intensity:.1},depthOfField:{enable:!1,focalRange:20,focalDistance:50,blurRadius:10,fstop:2.8,quality:"medium"},screenSpaceAmbientOcclusion:{enable:!1,radius:2,quality:"medium",intensity:1},screenSpaceReflection:{enable:!1,quality:"medium",maxRoughness:.8},colorCorrection:{enable:!0,exposure:0,brightness:0,contrast:1,saturation:1,lookupTexture:""},edge:{enable:!1},FXAA:{enable:!1}},temporalSuperSampling:{enable:"auto"}}},Mf={defaultOption:{light:{main:{shadow:!1,shadowQuality:"high",color:"#fff",intensity:1,alpha:0,beta:0},ambient:{color:"#fff",intensity:.2},ambientCubemap:{texture:null,exposure:1,diffuseIntensity:.5,specularIntensity:.5}}}};var _r=function(){this._pool={},this._allocatedTextures=[]};_r.prototype={constructor:_r,get:function(e){var t=oi(e);this._pool.hasOwnProperty(t)||(this._pool[t]=[]);var r=this._pool[t];if(!r.length){var n=new Z(e);return this._allocatedTextures.push(n),n}return r.pop()},put:function(e){var t=oi(e);this._pool.hasOwnProperty(t)||(this._pool[t]=[]);var r=this._pool[t];r.push(e)},clear:function(e){for(var t=0;t<this._allocatedTextures.length;t++)this._allocatedTextures[t].dispose(e);this._pool={},this._allocatedTextures=[]}};var qi={width:512,height:512,type:w.UNSIGNED_BYTE,format:w.RGBA,wrapS:w.CLAMP_TO_EDGE,wrapT:w.CLAMP_TO_EDGE,minFilter:w.LINEAR_MIPMAP_LINEAR,magFilter:w.LINEAR,useMipmap:!0,anisotropic:1,flipY:!0,unpackAlignment:4,premultiplyAlpha:!1},Xr=Object.keys(qi);function oi(e){le.defaultsWithPropList(e,qi,Xr),Lf(e);for(var t="",r=0;r<Xr.length;r++){var n=Xr[r],i=e[n].toString();t+=i}return t}function Lf(e){var t=Pf(e.width,e.height);e.format===w.DEPTH_COMPONENT&&(e.useMipmap=!1),(!t||!e.useMipmap)&&(e.minFilter==w.NEAREST_MIPMAP_NEAREST||e.minFilter==w.NEAREST_MIPMAP_LINEAR?e.minFilter=w.NEAREST:(e.minFilter==w.LINEAR_MIPMAP_LINEAR||e.minFilter==w.LINEAR_MIPMAP_NEAREST)&&(e.minFilter=w.LINEAR)),t||(e.wrapS=w.CLAMP_TO_EDGE,e.wrapT=w.CLAMP_TO_EDGE)}function Pf(e,t){return(e&e-1)===0&&(t&t-1)===0}const Nf=`@export clay.sm.depth.vertex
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
@end`;var et=["px","nx","py","ny","pz","nz"];O.import(Nf);function jr(e,t,r){if(r==="alphaMap")return e.material.get("diffuseMap");if(r==="alphaCutoff"){if(e.material.isDefined("fragment","ALPHA_TEST")&&e.material.get("diffuseMap")){var n=e.material.get("alphaCutoff");return n||0}return 0}else return r==="uvRepeat"?e.material.get("uvRepeat"):r==="uvOffset"?e.material.get("uvOffset"):t.get(r)}function si(e,t){var r=e.material,n=t.material;return r.get("diffuseMap")!==n.get("diffuseMap")||(r.get("alphaCutoff")||0)!==(n.get("alphaCutoff")||0)}var We=we.extend(function(){return{softShadow:We.PCF,shadowBlur:1,lightFrustumBias:"auto",kernelPCF:new Float32Array([1,0,1,1,-1,1,0,1,-1,0,-1,-1,1,-1,0,-1]),precision:"highp",_lastRenderNotCastShadow:!1,_frameBuffer:new ve,_textures:{},_shadowMapNumber:{POINT_LIGHT:0,DIRECTIONAL_LIGHT:0,SPOT_LIGHT:0},_depthMaterials:{},_distanceMaterials:{},_receivers:[],_lightsCastShadow:[],_lightCameras:{},_lightMaterials:{},_texturePool:new _r}},function(){this._gaussianPassH=new be({fragment:O.source("clay.compositor.gaussian_blur")}),this._gaussianPassV=new be({fragment:O.source("clay.compositor.gaussian_blur")}),this._gaussianPassH.setUniform("blurSize",this.shadowBlur),this._gaussianPassH.setUniform("blurDir",0),this._gaussianPassV.setUniform("blurSize",this.shadowBlur),this._gaussianPassV.setUniform("blurDir",1),this._outputDepthPass=new be({fragment:O.source("clay.sm.debug_depth")})},{render:function(e,t,r,n){r||(r=t.getMainCamera()),this.trigger("beforerender",this,e,t,r),this._renderShadowPass(e,t,r,n),this.trigger("afterrender",this,e,t,r)},renderDebug:function(e,t){e.saveClear();var r=e.viewport,n=0,i=0,a=t||r.width/4,o=a;this.softShadow===We.VSM?this._outputDepthPass.material.define("fragment","USE_VSM"):this._outputDepthPass.material.undefine("fragment","USE_VSM");for(var s in this._textures){var f=this._textures[s];e.setViewport(n,i,a*f.width/f.height,o),this._outputDepthPass.setUniform("depthMap",f),this._outputDepthPass.render(e),n+=a*f.width/f.height}e.setViewport(r),e.restoreClear()},_updateReceivers:function(e,t){if(t.receiveShadow?(this._receivers.push(t),t.material.set("shadowEnabled",1),t.material.set("pcfKernel",this.kernelPCF)):t.material.set("shadowEnabled",0),this.softShadow===We.VSM)t.material.define("fragment","USE_VSM"),t.material.undefine("fragment","PCF_KERNEL_SIZE");else{t.material.undefine("fragment","USE_VSM");var r=this.kernelPCF;r&&r.length?t.material.define("fragment","PCF_KERNEL_SIZE",r.length/2):t.material.undefine("fragment","PCF_KERNEL_SIZE")}},_update:function(e,t){var r=this;t.traverse(function(a){a.isRenderable()&&r._updateReceivers(e,a)});for(var n=0;n<t.lights.length;n++){var i=t.lights[n];i.castShadow&&!i.invisible&&this._lightsCastShadow.push(i)}},_renderShadowPass:function(e,t,r,n){for(var i in this._shadowMapNumber)this._shadowMapNumber[i]=0;this._lightsCastShadow.length=0,this._receivers.length=0;var a=e.gl;if(n||t.update(),r&&r.update(),t.updateLights(),this._update(e,t),!this._lightsCastShadow.length&&this._lastRenderNotCastShadow)return;this._lastRenderNotCastShadow=this._lightsCastShadow===0,a.enable(a.DEPTH_TEST),a.depthMask(!0),a.disable(a.BLEND),a.clearColor(1,1,1,1);for(var o=[],s=[],f=[],u=[],l=[],c=[],d,h=0;h<this._lightsCastShadow.length;h++){var v=this._lightsCastShadow[h];if(v.type==="DIRECTIONAL_LIGHT"){if(d){console.warn("Only one direectional light supported with shadow cascade");continue}if(v.shadowCascade>4){console.warn("Support at most 4 cascade");continue}v.shadowCascade>1&&(d=v),this.renderDirectionalLightShadow(e,t,r,v,l,u,f)}else v.type==="SPOT_LIGHT"?this.renderSpotLightShadow(e,t,v,s,o):v.type==="POINT_LIGHT"&&this.renderPointLightShadow(e,t,v,c);this._shadowMapNumber[v.type]++}for(var p in this._shadowMapNumber)for(var m=this._shadowMapNumber[p],g=p+"_SHADOWMAP_COUNT",h=0;h<this._receivers.length;h++){var T=this._receivers[h],x=T.material;x.fragmentDefines[g]!==m&&(m>0?x.define("fragment",g,m):x.isDefined("fragment",g)&&x.undefine("fragment",g))}for(var h=0;h<this._receivers.length;h++){var T=this._receivers[h],x=T.material;d?x.define("fragment","SHADOW_CASCADE",d.shadowCascade):x.undefine("fragment","SHADOW_CASCADE")}var y=t.shadowUniforms;function A(H){return H.height}if(f.length>0){var C=f.map(A);if(y.directionalLightShadowMaps={value:f,type:"tv"},y.directionalLightMatrices={value:u,type:"m4v"},y.directionalLightShadowMapSizes={value:C,type:"1fv"},d){var B=l.slice(),P=l.slice();B.pop(),P.shift(),B.reverse(),P.reverse(),u.reverse(),y.shadowCascadeClipsNear={value:B,type:"1fv"},y.shadowCascadeClipsFar={value:P,type:"1fv"}}}if(o.length>0){var F=o.map(A),y=t.shadowUniforms;y.spotLightShadowMaps={value:o,type:"tv"},y.spotLightMatrices={value:s,type:"m4v"},y.spotLightShadowMapSizes={value:F,type:"1fv"}}c.length>0&&(y.pointLightShadowMaps={value:c,type:"tv"})},renderDirectionalLightShadow:function(){var e=new xr,t=new D,r=new xe,n=new D,i=new D,a=new D,o=new D;return function(s,f,u,l,c,d,h){var v=this._getDepthMaterial(l),p={getMaterial:function(he){return he.shadowDepthMaterial||v},isMaterialChanged:si,getUniform:jr,ifRender:function(he){return he.castShadow},sortCompare:Fe.opaqueSortCompare};if(!f.viewBoundingBoxLastFrame.isFinite()){var m=f.getBoundingBox();f.viewBoundingBoxLastFrame.copy(m).applyTransform(u.viewMatrix)}var g=Math.min(-f.viewBoundingBoxLastFrame.min.z,u.far),T=Math.max(-f.viewBoundingBoxLastFrame.max.z,u.near),x=this._getDirectionalLightCamera(l,f,u),y=a.array;o.copy(x.projectionMatrix),b.invert(i.array,x.worldTransform.array),b.multiply(i.array,i.array,u.worldTransform.array),b.multiply(y,o.array,i.array);for(var A=[],C=u instanceof me,B=(u.near+u.far)/(u.near-u.far),P=2*u.near*u.far/(u.near-u.far),F=0;F<=l.shadowCascade;F++){var H=T*Math.pow(g/T,F/l.shadowCascade),I=T+(g-T)*F/l.shadowCascade,V=H*l.cascadeSplitLogFactor+I*(1-l.cascadeSplitLogFactor);A.push(V),c.push(-(-V*B+P)/-V)}var k=this._getTexture(l,l.shadowCascade);h.push(k);var U=s.viewport,W=s.gl;this._frameBuffer.attach(k),this._frameBuffer.bind(s),W.clear(W.COLOR_BUFFER_BIT|W.DEPTH_BUFFER_BIT);for(var F=0;F<l.shadowCascade;F++){var X=A[F],K=A[F+1];C?b.perspective(t.array,u.fov/180*Math.PI,u.aspect,X,K):b.ortho(t.array,u.left,u.right,u.bottom,u.top,X,K),e.setFromProjection(t),e.getTransformedBoundingBox(r,i),r.applyProjection(o);var ne=r.min.array,pe=r.max.array;ne[0]=Math.max(ne[0],-1),ne[1]=Math.max(ne[1],-1),pe[0]=Math.min(pe[0],1),pe[1]=Math.min(pe[1],1),n.ortho(ne[0],pe[0],ne[1],pe[1],1,-1),x.projectionMatrix.multiplyLeft(n);var Ee=l.shadowResolution||512;s.setViewport((l.shadowCascade-F-1)*Ee,0,Ee,Ee,1);var ce=f.updateRenderList(x);s.renderPass(ce.opaque,x,p),this.softShadow===We.VSM&&this._gaussianFilter(s,k,k.width);var ge=new D;ge.copy(x.viewMatrix).multiplyLeft(x.projectionMatrix),d.push(ge.array),x.projectionMatrix.copy(o)}this._frameBuffer.unbind(s),s.setViewport(U)}}(),renderSpotLightShadow:function(e,t,r,n,i){var a=this._getTexture(r),o=this._getSpotLightCamera(r),s=e.gl;this._frameBuffer.attach(a),this._frameBuffer.bind(e),s.clear(s.COLOR_BUFFER_BIT|s.DEPTH_BUFFER_BIT);var f=this._getDepthMaterial(r),u={getMaterial:function(d){return d.shadowDepthMaterial||f},isMaterialChanged:si,getUniform:jr,ifRender:function(d){return d.castShadow},sortCompare:Fe.opaqueSortCompare},l=t.updateRenderList(o);e.renderPass(l.opaque,o,u),this._frameBuffer.unbind(e),this.softShadow===We.VSM&&this._gaussianFilter(e,a,a.width);var c=new D;c.copy(o.worldTransform).invert().multiplyLeft(o.projectionMatrix),i.push(a),n.push(c.array)},renderPointLightShadow:function(e,t,r,n){var i=this._getTexture(r),a=e.gl;n.push(i);var o=this._getDepthMaterial(r),s={getMaterial:function(T){return T.shadowDepthMaterial||o},getUniform:jr,sortCompare:Fe.opaqueSortCompare},f={px:[],py:[],pz:[],nx:[],ny:[],nz:[]},u=new xe,l=r.getWorldPosition().array,c=new xe,d=r.range;c.min.setArray(l),c.max.setArray(l);var h=new E(d,d,d);c.max.add(h),c.min.sub(h);var v={px:!1,py:!1,pz:!1,nx:!1,ny:!1,nz:!1};t.traverse(function(T){if(T.isRenderable()&&T.castShadow){var x=T.geometry;if(!x.boundingBox){for(var y=0;y<et.length;y++)f[et[y]].push(T);return}if(u.transformFrom(x.boundingBox,T.worldTransform),!u.intersectBoundingBox(c))return;u.updateVertices();for(var y=0;y<et.length;y++)v[et[y]]=!1;for(var y=0;y<8;y++){var A=u.vertices[y],C=A[0]-l[0],B=A[1]-l[1],P=A[2]-l[2],F=Math.abs(C),H=Math.abs(B),I=Math.abs(P);F>H?F>I?v[C>0?"px":"nx"]=!0:v[P>0?"pz":"nz"]=!0:H>I?v[B>0?"py":"ny"]=!0:v[P>0?"pz":"nz"]=!0}for(var y=0;y<et.length;y++)v[et[y]]&&f[et[y]].push(T)}});for(var p=0;p<6;p++){var m=et[p],g=this._getPointLightCamera(r,m);this._frameBuffer.attach(i,a.COLOR_ATTACHMENT0,a.TEXTURE_CUBE_MAP_POSITIVE_X+p),this._frameBuffer.bind(e),a.clear(a.COLOR_BUFFER_BIT|a.DEPTH_BUFFER_BIT),e.renderPass(f[m],g,s)}this._frameBuffer.unbind(e)},_getDepthMaterial:function(e){var t=this._lightMaterials[e.__uid__],r=e.type==="POINT_LIGHT";if(!t){var n=r?"clay.sm.distance.":"clay.sm.depth.";t=new Ke({precision:this.precision,shader:new O(O.source(n+"vertex"),O.source(n+"fragment"))}),this._lightMaterials[e.__uid__]=t}return e.shadowSlopeScale!=null&&t.setUniform("slopeScale",e.shadowSlopeScale),e.shadowBias!=null&&t.setUniform("bias",e.shadowBias),this.softShadow===We.VSM?t.define("fragment","USE_VSM"):t.undefine("fragment","USE_VSM"),r&&(t.set("lightPosition",e.getWorldPosition().array),t.set("range",e.range)),t},_gaussianFilter:function(e,t,r){var n={width:r,height:r,type:N.FLOAT},i=this._texturePool.get(n);this._frameBuffer.attach(i),this._frameBuffer.bind(e),this._gaussianPassH.setUniform("texture",t),this._gaussianPassH.setUniform("textureWidth",r),this._gaussianPassH.render(e),this._frameBuffer.attach(t),this._gaussianPassV.setUniform("texture",i),this._gaussianPassV.setUniform("textureHeight",r),this._gaussianPassV.render(e),this._frameBuffer.unbind(e),this._texturePool.put(i)},_getTexture:function(e,t){var r=e.__uid__,n=this._textures[r],i=e.shadowResolution||512;return t=t||1,n||(e.type==="POINT_LIGHT"?n=new dt:n=new Z,n.width=i*t,n.height=i,this.softShadow===We.VSM?(n.type=N.FLOAT,n.anisotropic=4):(n.minFilter=w.NEAREST,n.magFilter=w.NEAREST,n.useMipmap=!1),this._textures[r]=n),n},_getPointLightCamera:function(e,t){this._lightCameras.point||(this._lightCameras.point={px:new me,nx:new me,py:new me,ny:new me,pz:new me,nz:new me});var r=this._lightCameras.point[t];switch(r.far=e.range,r.fov=90,r.position.set(0,0,0),t){case"px":r.lookAt(E.POSITIVE_X,E.NEGATIVE_Y);break;case"nx":r.lookAt(E.NEGATIVE_X,E.NEGATIVE_Y);break;case"py":r.lookAt(E.POSITIVE_Y,E.POSITIVE_Z);break;case"ny":r.lookAt(E.NEGATIVE_Y,E.NEGATIVE_Z);break;case"pz":r.lookAt(E.POSITIVE_Z,E.NEGATIVE_Y);break;case"nz":r.lookAt(E.NEGATIVE_Z,E.NEGATIVE_Y);break}return e.getWorldPosition(r.position),r.update(),r},_getDirectionalLightCamera:function(){var e=new D,t=new xe,r=new xe;return function(n,i,a){this._lightCameras.directional||(this._lightCameras.directional=new jt);var o=this._lightCameras.directional;t.copy(i.viewBoundingBoxLastFrame),t.intersection(a.frustum.boundingBox),o.position.copy(t.min).add(t.max).scale(.5).transformMat4(a.worldTransform),o.rotation.copy(n.rotation),o.scale.copy(n.scale),o.updateWorldTransform(),D.invert(e,o.worldTransform),D.multiply(e,e,a.worldTransform),r.copy(t).applyTransform(e);var s=r.min.array,f=r.max.array;return o.position.set((s[0]+f[0])/2,(s[1]+f[1])/2,f[2]).transformMat4(o.worldTransform),o.near=0,o.far=-s[2]+f[2],isNaN(this.lightFrustumBias)?o.far*=4:o.far+=this.lightFrustumBias,o.left=s[0],o.right=f[0],o.top=f[1],o.bottom=s[1],o.update(!0),o}}(),_getSpotLightCamera:function(e){this._lightCameras.spot||(this._lightCameras.spot=new me);var t=this._lightCameras.spot;return t.fov=e.penumbraAngle*2,t.far=e.range,t.worldTransform.copy(e.worldTransform),t.updateProjectionMatrix(),b.invert(t.viewMatrix.array,t.worldTransform.array),t},dispose:function(e){var t=e.gl||e;this._frameBuffer&&this._frameBuffer.dispose(t);for(var r in this._textures)this._textures[r].dispose(t);this._texturePool.clear(e.gl),this._depthMaterials={},this._distanceMaterials={},this._textures={},this._lightCameras={},this._shadowMapNumber={POINT_LIGHT:0,DIRECTIONAL_LIGHT:0,SPOT_LIGHT:0},this._meshMaterials={};for(var n=0;n<this._receivers.length;n++){var i=this._receivers[n];if(i.material){var a=i.material;a.undefine("fragment","POINT_LIGHT_SHADOW_COUNT"),a.undefine("fragment","DIRECTIONAL_LIGHT_SHADOW_COUNT"),a.undefine("fragment","AMBIENT_LIGHT_SHADOW_COUNT"),a.set("shadowEnabled",0)}}this._receivers=[],this._lightsCastShadow=[]}});We.VSM=1;We.PCF=2;var qt=we.extend(function(){return{name:"",inputLinks:{},outputLinks:{},_prevOutputTextures:{},_outputTextures:{},_outputReferences:{},_rendering:!1,_rendered:!1,_compositor:null}},{updateParameter:function(e,t){var r=this.outputs[e],n=r.parameters,i=r._parametersCopy;if(i||(i=r._parametersCopy={}),n)for(var a in n)a!=="width"&&a!=="height"&&(i[a]=n[a]);var o,s;return n.width instanceof Function?o=n.width.call(this,t):o=n.width,n.height instanceof Function?s=n.height.call(this,t):s=n.height,(i.width!==o||i.height!==s)&&this._outputTextures[e]&&this._outputTextures[e].dispose(t.gl),i.width=o,i.height=s,i},setParameter:function(e,t){},getParameter:function(e){},setParameters:function(e){for(var t in e)this.setParameter(t,e[t])},render:function(){},getOutput:function(e,t){if(t==null)return t=e,this._outputTextures[t];var r=this.outputs[t];if(r)return this._rendered?r.outputLastFrame?this._prevOutputTextures[t]:this._outputTextures[t]:this._rendering?(this._prevOutputTextures[t]||(this._prevOutputTextures[t]=this._compositor.allocateTexture(r.parameters||{})),this._prevOutputTextures[t]):(this.render(e),this._outputTextures[t])},removeReference:function(e){if(this._outputReferences[e]--,this._outputReferences[e]===0){var t=this.outputs[e];t.keepLastFrame?(this._prevOutputTextures[e]&&this._compositor.releaseTexture(this._prevOutputTextures[e]),this._prevOutputTextures[e]=this._outputTextures[e]):this._compositor.releaseTexture(this._outputTextures[e])}},link:function(e,t,r){this.inputLinks[e]={node:t,pin:r},t.outputLinks[r]||(t.outputLinks[r]=[]),t.outputLinks[r].push({node:this,pin:e}),this.pass.material.enableTexture(e)},clear:function(){this.inputLinks={},this.outputLinks={}},updateReference:function(e){if(!this._rendering){this._rendering=!0;for(var t in this.inputLinks){var r=this.inputLinks[t];r.node.updateReference(r.pin)}this._rendering=!1}e&&this._outputReferences[e]++},beforeFrame:function(){this._rendered=!1;for(var e in this.outputLinks)this._outputReferences[e]=0},afterFrame:function(){for(var e in this.outputLinks)if(this._outputReferences[e]>0){var t=this.outputs[e];t.keepLastFrame?(this._prevOutputTextures[e]&&this._compositor.releaseTexture(this._prevOutputTextures[e]),this._prevOutputTextures[e]=this._outputTextures[e]):this._compositor.releaseTexture(this._outputTextures[e])}}}),fi=we.extend(function(){return{nodes:[]}},{dirty:function(){this._dirty=!0},addNode:function(e){this.nodes.indexOf(e)>=0||(this.nodes.push(e),this._dirty=!0)},removeNode:function(e){typeof e=="string"&&(e=this.getNodeByName(e));var t=this.nodes.indexOf(e);t>=0&&(this.nodes.splice(t,1),this._dirty=!0)},getNodeByName:function(e){for(var t=0;t<this.nodes.length;t++)if(this.nodes[t].name===e)return this.nodes[t]},update:function(){for(var e=0;e<this.nodes.length;e++)this.nodes[e].clear();for(var e=0;e<this.nodes.length;e++){var t=this.nodes[e];if(t.inputs){for(var r in t.inputs)if(t.inputs[r]){if(t.pass&&!t.pass.material.isUniformEnabled(r)){console.warn("Pin "+t.name+"."+r+" not used.");continue}var n=t.inputs[r],i=this.findPin(n);i?t.link(r,i.node,i.pin):console.warn(typeof n=="string"?"Node "+n+" not exist":"Pin of "+n.node+"."+n.pin+" not exist")}}}},findPin:function(e){var t;if((typeof e=="string"||e instanceof qt)&&(e={node:e}),typeof e.node=="string")for(var r=0;r<this.nodes.length;r++){var n=this.nodes[r];n.name===e.node&&(t=n)}else t=e.node;if(t){var i=e.pin;if(i||t.outputs&&(i=Object.keys(t.outputs)[0]),t.outputs[i])return{node:t,pin:i}}}}),Rf=fi.extend(function(){return{_outputs:[],_texturePool:new _r,_frameBuffer:new ve({depthBuffer:!1})}},{addNode:function(e){fi.prototype.addNode.call(this,e),e._compositor=this},render:function(e,t){if(this._dirty){this.update(),this._dirty=!1,this._outputs.length=0;for(var r=0;r<this.nodes.length;r++)this.nodes[r].outputs||this._outputs.push(this.nodes[r])}for(var r=0;r<this.nodes.length;r++)this.nodes[r].beforeFrame();for(var r=0;r<this._outputs.length;r++)this._outputs[r].updateReference();for(var r=0;r<this._outputs.length;r++)this._outputs[r].render(e,t);for(var r=0;r<this.nodes.length;r++)this.nodes[r].afterFrame()},allocateTexture:function(e){return this._texturePool.get(e)},releaseTexture:function(e){this._texturePool.put(e)},getFrameBuffer:function(){return this._frameBuffer},dispose:function(e){this._texturePool.clear(e)}}),Df=qt.extend({name:"scene",scene:null,camera:null,autoUpdateScene:!0,preZ:!1},function(){this.frameBuffer=new ve},{render:function(e){this._rendering=!0;var t=e.gl;this.trigger("beforerender");var r;if(!this.outputs)r=e.render(this.scene,this.camera,!this.autoUpdateScene,this.preZ);else{var n=this.frameBuffer;for(var i in this.outputs){var a=this.updateParameter(i,e),o=this.outputs[i],s=this._compositor.allocateTexture(a);this._outputTextures[i]=s;var f=o.attachment||t.COLOR_ATTACHMENT0;typeof f=="string"&&(f=t[f]),n.attach(s,f)}n.bind(e);var u=e.getGLExtension("EXT_draw_buffers");if(u){var l=[];for(var f in this.outputs)f=parseInt(f),f>=t.COLOR_ATTACHMENT0&&f<=t.COLOR_ATTACHMENT0+8&&l.push(f);u.drawBuffersEXT(l)}e.saveClear(),e.clearBit=w.DEPTH_BUFFER_BIT|w.COLOR_BUFFER_BIT,r=e.render(this.scene,this.camera,!this.autoUpdateScene,this.preZ),e.restoreClear(),n.unbind(e)}this.trigger("afterrender",r),this._rendering=!1,this._rendered=!0}}),Of=qt.extend(function(){return{texture:null,outputs:{color:{}}}},function(){},{getOutput:function(e,t){return this.texture},beforeFrame:function(){},afterFrame:function(){}}),If=qt.extend(function(){return{name:"",inputs:{},outputs:null,shader:"",inputLinks:{},outputLinks:{},pass:null,_prevOutputTextures:{},_outputTextures:{},_outputReferences:{},_rendering:!1,_rendered:!1,_compositor:null}},function(){var e=new be({fragment:this.shader});this.pass=e},{render:function(e,t){this.trigger("beforerender",e),this._rendering=!0;var r=e.gl;for(var n in this.inputLinks){var i=this.inputLinks[n],a=i.node.getOutput(e,i.pin);this.pass.setUniform(n,a)}if(!this.outputs)this.pass.outputs=null,this._compositor.getFrameBuffer().unbind(e),this.pass.render(e,t);else{this.pass.outputs={};var o={};for(var s in this.outputs){var f=this.updateParameter(s,e);isNaN(f.width)&&this.updateParameter(s,e);var u=this.outputs[s],l=this._compositor.allocateTexture(f);this._outputTextures[s]=l;var c=u.attachment||r.COLOR_ATTACHMENT0;typeof c=="string"&&(c=r[c]),o[c]=l}this._compositor.getFrameBuffer().bind(e);for(var c in o)this._compositor.getFrameBuffer().attach(o[c],c);this.pass.render(e),this._compositor.getFrameBuffer().updateMipmap(e)}for(var n in this.inputLinks){var i=this.inputLinks[n];i.node.removeReference(i.pin)}this._rendering=!1,this._rendered=!0,this.trigger("afterrender",e)},updateParameter:function(e,t){var r=this.outputs[e],n=r.parameters,i=r._parametersCopy;if(i||(i=r._parametersCopy={}),n)for(var a in n)a!=="width"&&a!=="height"&&(i[a]=n[a]);var o,s;return typeof n.width=="function"?o=n.width.call(this,t):o=n.width,typeof n.height=="function"?s=n.height.call(this,t):s=n.height,o=Math.ceil(o),s=Math.ceil(s),(i.width!==o||i.height!==s)&&this._outputTextures[e]&&this._outputTextures[e].dispose(t),i.width=o,i.height=s,i},setParameter:function(e,t){this.pass.setUniform(e,t)},getParameter:function(e){return this.pass.getUniform(e)},setParameters:function(e){for(var t in e)this.setParameter(t,e[t])},define:function(e,t){this.pass.material.define("fragment",e,t)},undefine:function(e){this.pass.material.undefine("fragment",e)},removeReference:function(e){if(this._outputReferences[e]--,this._outputReferences[e]===0){var t=this.outputs[e];t.keepLastFrame?(this._prevOutputTextures[e]&&this._compositor.releaseTexture(this._prevOutputTextures[e]),this._prevOutputTextures[e]=this._outputTextures[e]):this._compositor.releaseTexture(this._outputTextures[e])}},clear:function(){qt.prototype.clear.call(this),this.pass.material.disableTexturesAll()}});const Bf=`@export clay.compositor.coloradjust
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
@end`,Yi=`@export clay.compositor.kernel.gaussian_9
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
`,Ff=`@export clay.compositor.hdr.log_lum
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
@end`,Zi=`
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
@end`,Uf=`@export clay.compositor.vignette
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
@end`,Ki=`@export clay.compositor.output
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
@end`,Qi=`@export clay.compositor.bright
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
`,Ji=`@export clay.compositor.downsample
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
@end`,$i=`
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
@end`,ea=`@export clay.compositor.hdr.composite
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
@end`,zf=`@export clay.compositor.lensflare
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
@end`,ta=`@export clay.compositor.blend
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
@end`,ra=`@export clay.compositor.fxaa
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
@end`;function Hf(e){e.import(Bf),e.import(Yi),e.import(Ff),e.import(Zi),e.import(Uf),e.import(Ki),e.import(Qi),e.import(Ji),e.import($i),e.import(ea),e.import(zf),e.import(ta),e.import(ra)}Hf(O);var Gf=/^#source\((.*?)\)/;function Vf(e,t){var r=new Rf;t=t||{};var n={textures:{},parameters:{}},i=function(s,f){for(var u=0;u<e.nodes.length;u++){var l=e.nodes[u],c=kf(l,n,t);c&&r.addNode(c)}};for(var a in e.parameters){var o=e.parameters[a];n.parameters[a]=_n(o)}return jf(e,n,t,function(s){n.textures=s,i()}),r}function kf(e,t,r){var n=e.type||"filter",i,a,o;if(n==="filter"){var s=e.shader.trim(),f=Gf.exec(s);if(f?i=O.source(f[1].trim()):s.charAt(0)==="#"&&(i=t.shaders[s.substr(1)]),i||(i=s),!i)return}if(e.inputs){a={};for(var u in e.inputs)typeof e.inputs[u]=="string"?a[u]=e.inputs[u]:a[u]={node:e.inputs[u].node,pin:e.inputs[u].pin}}if(e.outputs){o={};for(var u in e.outputs){var l=e.outputs[u];o[u]={},l.attachment!=null&&(o[u].attachment=l.attachment),l.keepLastFrame!=null&&(o[u].keepLastFrame=l.keepLastFrame),l.outputLastFrame!=null&&(o[u].outputLastFrame=l.outputLastFrame),l.parameters&&(o[u].parameters=_n(l.parameters))}}var c;if(n==="scene"?c=new Df({name:e.name,scene:r.scene,camera:r.camera,outputs:o}):n==="texture"?c=new Of({name:e.name,outputs:o}):c=new If({name:e.name,shader:i,inputs:a,outputs:o}),c){if(e.parameters)for(var u in e.parameters){var d=e.parameters[u];typeof d=="string"?(d=d.trim(),d.charAt(0)==="#"?d=t.textures[d.substr(1)]:c.on("beforerender",qf(u,na(d)))):typeof d=="function"&&c.on("beforerender",d),c.setParameter(u,d)}if(e.defines&&c.pass)for(var u in e.defines){var d=e.defines[u];c.pass.material.define("fragment",u,d)}}return c}function Wf(e,t){return e}function Xf(e,t){return t}function _n(e){var t={};if(!e)return t;["type","minFilter","magFilter","wrapS","wrapT","flipY","useMipmap"].forEach(function(n){var i=e[n];i!=null&&(typeof i=="string"&&(i=N[i]),t[n]=i)});var r=e.scale||1;return["width","height"].forEach(function(n){if(e[n]!=null){var i=e[n];typeof i=="string"?(i=i.trim(),t[n]=Yf(n,na(i),r)):t[n]=i}}),t.width||(t.width=Wf),t.height||(t.height=Xf),e.useMipmap!=null&&(t.useMipmap=e.useMipmap),t}function jf(e,t,r,n){if(!e.textures){n({});return}var i={},a=0,o=!1,s=r.textureRootPath;le.each(e.textures,function(f,u){var l,c=f.path,d=_n(f.parameters);if(Array.isArray(c)&&c.length===6)s&&(c=c.map(function(h){return le.relative2absolute(h,s)})),l=new dt(d);else if(typeof c=="string")s&&(c=le.relative2absolute(c,s)),l=new Z(d);else return;l.load(c),a++,l.once("success",function(){i[u]=l,a--,a===0&&(n(i),o=!0)})}),a===0&&!o&&n(i)}function qf(e,t){return function(r){var n=r.getDevicePixelRatio(),i=r.getWidth(),a=r.getHeight(),o=t(i,a,n);this.setParameter(e,o)}}function Yf(e,t,r){return r=r||1,function(n){var i=n.getDevicePixelRatio(),a=n.getWidth()*r,o=n.getHeight()*r;return t(a,o,i)}}function na(e){var t=/^expr\((.*)\)$/.exec(e);if(t)try{var r=new Function("width","height","dpr","return "+t[1]);return r(1,1),r}catch{throw new Error("Invalid expression.")}}function Lt(e,t){for(var r=0,n=1/t,i=e;i>0;)r=r+n*(i%t),i=Math.floor(i/t),n=n/t;return r}const Zf=`@export ecgl.ssao.estimate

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
`;O.import(Zf);function ia(e){for(var t=new Uint8Array(e*e*4),r=0,n=new E,i=0;i<e;i++)for(var a=0;a<e;a++)n.set(Math.random()*2-1,Math.random()*2-1,0).normalize(),t[r++]=(n.x*.5+.5)*255,t[r++]=(n.y*.5+.5)*255,t[r++]=0,t[r++]=255;return t}function ui(e){return new Z({pixels:ia(e),wrapS:N.REPEAT,wrapT:N.REPEAT,width:e,height:e})}function Kf(e,t,r){var n=new Float32Array(e*3);t=t||0;for(var i=0;i<e;i++){var a=Lt(i+t,2)*(r?1:2)*Math.PI,o=Lt(i+t,3)*Math.PI,s=Math.random(),f=Math.cos(a)*Math.sin(o)*s,u=Math.cos(o)*s,l=Math.sin(a)*Math.sin(o)*s;n[i*3]=f,n[i*3+1]=u,n[i*3+2]=l}return n}function Qe(e){e=e||{},this._ssaoPass=new be({fragment:O.source("ecgl.ssao.estimate")}),this._blurPass=new be({fragment:O.source("ecgl.ssao.blur")}),this._framebuffer=new ve({depthBuffer:!1}),this._ssaoTexture=new Z,this._blurTexture=new Z,this._blurTexture2=new Z,this._depthTex=e.depthTexture,this._normalTex=e.normalTexture,this.setNoiseSize(4),this.setKernelSize(e.kernelSize||12),e.radius!=null&&this.setParameter("radius",e.radius),e.power!=null&&this.setParameter("power",e.power),this._normalTex||(this._ssaoPass.material.disableTexture("normalTex"),this._blurPass.material.disableTexture("normalTex")),this._depthTex||this._blurPass.material.disableTexture("depthTex"),this._blurPass.material.setUniform("normalTex",this._normalTex),this._blurPass.material.setUniform("depthTex",this._depthTex)}Qe.prototype.setDepthTexture=function(e){this._depthTex=e};Qe.prototype.setNormalTexture=function(e){this._normalTex=e,this._ssaoPass.material[e?"enableTexture":"disableTexture"]("normalTex"),this.setKernelSize(this._kernelSize)};Qe.prototype.update=function(e,t,r){var n=e.getWidth(),i=e.getHeight(),a=this._ssaoPass,o=this._blurPass;a.setUniform("kernel",this._kernels[r%this._kernels.length]),a.setUniform("depthTex",this._depthTex),this._normalTex!=null&&a.setUniform("normalTex",this._normalTex),a.setUniform("depthTexSize",[this._depthTex.width,this._depthTex.height]);var s=new D;D.transpose(s,t.worldTransform),a.setUniform("projection",t.projectionMatrix.array),a.setUniform("projectionInv",t.invProjectionMatrix.array),a.setUniform("viewInverseTranspose",s.array);var f=this._ssaoTexture,u=this._blurTexture,l=this._blurTexture2;f.width=n/2,f.height=i/2,u.width=n,u.height=i,l.width=n,l.height=i,this._framebuffer.attach(f),this._framebuffer.bind(e),e.gl.clearColor(1,1,1,1),e.gl.clear(e.gl.COLOR_BUFFER_BIT),a.render(e),o.setUniform("textureSize",[n/2,i/2]),o.setUniform("projection",t.projectionMatrix.array),this._framebuffer.attach(u),o.setUniform("direction",0),o.setUniform("ssaoTexture",f),o.render(e),this._framebuffer.attach(l),o.setUniform("textureSize",[n,i]),o.setUniform("direction",1),o.setUniform("ssaoTexture",u),o.render(e),this._framebuffer.unbind(e);var c=e.clearColor;e.gl.clearColor(c[0],c[1],c[2],c[3])};Qe.prototype.getTargetTexture=function(){return this._blurTexture2};Qe.prototype.setParameter=function(e,t){e==="noiseTexSize"?this.setNoiseSize(t):e==="kernelSize"?this.setKernelSize(t):e==="intensity"?this._ssaoPass.material.set("intensity",t):this._ssaoPass.setUniform(e,t)};Qe.prototype.setKernelSize=function(e){this._kernelSize=e,this._ssaoPass.material.define("fragment","KERNEL_SIZE",e),this._kernels=this._kernels||[];for(var t=0;t<30;t++)this._kernels[t]=Kf(e,t*e,!!this._normalTex)};Qe.prototype.setNoiseSize=function(e){var t=this._ssaoPass.getUniform("noiseTex");t?(t.data=ia(e),t.width=t.height=e,t.dirty()):(t=ui(e),this._ssaoPass.setUniform("noiseTex",ui(e))),this._ssaoPass.setUniform("noiseTexSize",[e,e])};Qe.prototype.dispose=function(e){this._blurTexture.dispose(e),this._ssaoTexture.dispose(e),this._blurTexture2.dispose(e)};const Qf=`@export ecgl.ssr.main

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

@end`;O.import(Qf);function Je(e){e=e||{},this._ssrPass=new be({fragment:O.source("ecgl.ssr.main"),clearColor:[0,0,0,0]}),this._blurPass1=new be({fragment:O.source("ecgl.ssr.blur"),clearColor:[0,0,0,0]}),this._blurPass2=new be({fragment:O.source("ecgl.ssr.blur"),clearColor:[0,0,0,0]}),this._blendPass=new be({fragment:O.source("clay.compositor.blend")}),this._blendPass.material.disableTexturesAll(),this._blendPass.material.enableTexture(["texture1","texture2"]),this._ssrPass.setUniform("gBufferTexture1",e.normalTexture),this._ssrPass.setUniform("gBufferTexture2",e.depthTexture),this._blurPass1.setUniform("gBufferTexture1",e.normalTexture),this._blurPass1.setUniform("gBufferTexture2",e.depthTexture),this._blurPass2.setUniform("gBufferTexture1",e.normalTexture),this._blurPass2.setUniform("gBufferTexture2",e.depthTexture),this._blurPass2.material.define("fragment","VERTICAL"),this._blurPass2.material.define("fragment","BLEND"),this._ssrTexture=new Z({type:N.HALF_FLOAT}),this._texture2=new Z({type:N.HALF_FLOAT}),this._texture3=new Z({type:N.HALF_FLOAT}),this._prevTexture=new Z({type:N.HALF_FLOAT}),this._currentTexture=new Z({type:N.HALF_FLOAT}),this._frameBuffer=new ve({depthBuffer:!1}),this._normalDistribution=null,this._totalSamples=256,this._samplePerFrame=4,this._ssrPass.material.define("fragment","SAMPLE_PER_FRAME",this._samplePerFrame),this._ssrPass.material.define("fragment","TOTAL_SAMPLES",this._totalSamples),this._downScale=1}Je.prototype.setAmbientCubemap=function(e,t){this._ssrPass.material.set("specularCubemap",e),this._ssrPass.material.set("specularIntensity",t);var r=e&&t;this._ssrPass.material[r?"enableTexture":"disableTexture"]("specularCubemap")};Je.prototype.update=function(e,t,r,n){var i=e.getWidth(),a=e.getHeight(),o=this._ssrTexture,s=this._texture2,f=this._texture3;o.width=this._prevTexture.width=this._currentTexture.width=i/this._downScale,o.height=this._prevTexture.height=this._currentTexture.height=a/this._downScale,s.width=f.width=i,s.height=f.height=a;var u=this._frameBuffer,l=this._ssrPass,c=this._blurPass1,d=this._blurPass2,h=this._blendPass,v=new D,p=new D;D.transpose(v,t.worldTransform),D.transpose(p,t.viewMatrix),l.setUniform("sourceTexture",r),l.setUniform("projection",t.projectionMatrix.array),l.setUniform("projectionInv",t.invProjectionMatrix.array),l.setUniform("toViewSpace",v.array),l.setUniform("toWorldSpace",p.array),l.setUniform("nearZ",t.near);var m=n/this._totalSamples*this._samplePerFrame;if(l.setUniform("jitterOffset",m),l.setUniform("sampleOffset",n*this._samplePerFrame),c.setUniform("textureSize",[o.width,o.height]),d.setUniform("textureSize",[i,a]),d.setUniform("sourceTexture",r),c.setUniform("projection",t.projectionMatrix.array),d.setUniform("projection",t.projectionMatrix.array),u.attach(o),u.bind(e),l.render(e),this._physicallyCorrect&&(u.attach(this._currentTexture),h.setUniform("texture1",this._prevTexture),h.setUniform("texture2",o),h.material.set({weight1:n>=1?.95:0,weight2:n>=1?.05:1}),h.render(e)),u.attach(s),c.setUniform("texture",this._physicallyCorrect?this._currentTexture:o),c.render(e),u.attach(f),d.setUniform("texture",s),d.render(e),u.unbind(e),this._physicallyCorrect){var g=this._prevTexture;this._prevTexture=this._currentTexture,this._currentTexture=g}};Je.prototype.getTargetTexture=function(){return this._texture3};Je.prototype.setParameter=function(e,t){e==="maxIteration"?this._ssrPass.material.define("fragment","MAX_ITERATION",t):this._ssrPass.setUniform(e,t)};Je.prototype.setPhysicallyCorrect=function(e){e?(this._normalDistribution||(this._normalDistribution=qe.generateNormalDistribution(64,this._totalSamples)),this._ssrPass.material.define("fragment","PHYSICALLY_CORRECT"),this._ssrPass.material.set("normalDistribution",this._normalDistribution),this._ssrPass.material.set("normalDistributionSize",[64,this._totalSamples])):this._ssrPass.material.undefine("fragment","PHYSICALLY_CORRECT"),this._physicallyCorrect=e};Je.prototype.setSSAOTexture=function(e){var t=this._blurPass2;e?(t.material.enableTexture("ssaoTex"),t.material.set("ssaoTex",e)):t.material.disableTexture("ssaoTex")};Je.prototype.isFinished=function(e){return this._physicallyCorrect?e>this._totalSamples/this._samplePerFrame:!0};Je.prototype.dispose=function(e){this._ssrTexture.dispose(e),this._texture2.dispose(e),this._texture3.dispose(e),this._prevTexture.dispose(e),this._currentTexture.dispose(e),this._frameBuffer.dispose(e)};const li=[0,0,-.321585265978,-.154972575841,.458126042375,.188473391593,.842080129861,.527766490688,.147304551086,-.659453822776,-.331943915203,-.940619700594,.0479226680259,.54812163202,.701581552186,-.709825561388,-.295436780218,.940589268233,-.901489676764,.237713156085,.973570876096,-.109899459384,-.866792314779,-.451805525005,.330975007087,.800048655954,-.344275183665,.381779221166,-.386139432542,-.437418421534,-.576478634965,-.0148463392551,.385798197415,-.262426961053,-.666302061145,.682427250835,-.628010632582,-.732836215494,.10163141741,-.987658134403,.711995289051,-.320024291314,.0296005138058,.950296523438,.0130612307608,-.351024443122,-.879596633704,-.10478487883,.435712737232,.504254490347,.779203817497,.206477676721,.388264289969,-.896736162545,-.153106280781,-.629203242522,-.245517550697,.657969239148,.126830499058,.26862328493,-.634888119007,-.302301223431,.617074219636,.779817204925],Jf=`@export ecgl.normal.vertex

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
@end`;O.import(Jf);function qr(e,t,r,n,i){var a=e.gl;t.setUniform(a,"1i",r,i),a.activeTexture(a.TEXTURE0+i),n.isRenderable()?n.bind(e):n.unbind(e)}function $f(e,t,r,n,i){var a,o,s,f,u=e.gl;return function(l,c,d){if(!(f&&f.material===l.material)){var h=l.material,v=l.__program,p=h.get("roughness");p==null&&(p=1);var m=h.get("normalMap")||t,g=h.get("roughnessMap"),T=h.get("bumpMap"),x=h.get("uvRepeat"),y=h.get("uvOffset"),A=h.get("detailUvRepeat"),C=h.get("detailUvOffset"),B=!!T&&h.isTextureEnabled("bumpMap"),P=!!g&&h.isTextureEnabled("roughnessMap"),F=h.isDefined("fragment","DOUBLE_SIDED");T=T||r,g=g||n,d!==c?(c.set("normalMap",m),c.set("bumpMap",T),c.set("roughnessMap",g),c.set("useBumpMap",B),c.set("useRoughnessMap",P),c.set("doubleSide",F),x!=null&&c.set("uvRepeat",x),y!=null&&c.set("uvOffset",y),A!=null&&c.set("detailUvRepeat",A),C!=null&&c.set("detailUvOffset",C),c.set("roughness",p)):(v.setUniform(u,"1f","roughness",p),a!==m&&qr(e,v,"normalMap",m,0),o!==T&&T&&qr(e,v,"bumpMap",T,1),s!==g&&g&&qr(e,v,"roughnessMap",g,2),x!=null&&v.setUniform(u,"2f","uvRepeat",x),y!=null&&v.setUniform(u,"2f","uvOffset",y),A!=null&&v.setUniform(u,"2f","detailUvRepeat",A),C!=null&&v.setUniform(u,"2f","detailUvOffset",C),v.setUniform(u,"1i","useBumpMap",+B),v.setUniform(u,"1i","useRoughnessMap",+P),v.setUniform(u,"1i","doubleSide",+F)),a=m,o=T,s=g,f=l}}}function Pt(e){this._depthTex=new Z({format:N.DEPTH_COMPONENT,type:N.UNSIGNED_INT}),this._normalTex=new Z({type:N.HALF_FLOAT}),this._framebuffer=new ve,this._framebuffer.attach(this._normalTex),this._framebuffer.attach(this._depthTex,ve.DEPTH_ATTACHMENT),this._normalMaterial=new Ke({shader:new O(O.source("ecgl.normal.vertex"),O.source("ecgl.normal.fragment"))}),this._normalMaterial.enableTexture(["normalMap","bumpMap","roughnessMap"]),this._defaultNormalMap=je.createBlank("#000"),this._defaultBumpMap=je.createBlank("#000"),this._defaultRoughessMap=je.createBlank("#000"),this._debugPass=new be({fragment:O.source("clay.compositor.output")}),this._debugPass.setUniform("texture",this._normalTex),this._debugPass.material.undefine("fragment","OUTPUT_ALPHA")}Pt.prototype.getDepthTexture=function(){return this._depthTex};Pt.prototype.getNormalTexture=function(){return this._normalTex};Pt.prototype.update=function(e,t,r){var n=e.getWidth(),i=e.getHeight(),a=this._depthTex,o=this._normalTex,s=this._normalMaterial;a.width=n,a.height=i,o.width=n,o.height=i;var f=t.getRenderList(r).opaque;this._framebuffer.bind(e),e.gl.clearColor(0,0,0,0),e.gl.clear(e.gl.COLOR_BUFFER_BIT|e.gl.DEPTH_BUFFER_BIT),e.gl.disable(e.gl.BLEND),e.renderPass(f,r,{getMaterial:function(){return s},ifRender:function(u){return u.renderNormal},beforeRender:$f(e,this._defaultNormalMap,this._defaultBumpMap,this._defaultRoughessMap,this._normalMaterial),sort:e.opaqueSortCompare}),this._framebuffer.unbind(e)};Pt.prototype.renderDebug=function(e){this._debugPass.render(e)};Pt.prototype.dispose=function(e){this._depthTex.dispose(e),this._normalTex.dispose(e)};function Jt(e){e=e||{},this._edgePass=new be({fragment:O.source("ecgl.edge")}),this._edgePass.setUniform("normalTexture",e.normalTexture),this._edgePass.setUniform("depthTexture",e.depthTexture),this._targetTexture=new Z({type:N.HALF_FLOAT}),this._frameBuffer=new ve,this._frameBuffer.attach(this._targetTexture)}Jt.prototype.update=function(e,t,r,n){var i=e.getWidth(),a=e.getHeight(),o=this._targetTexture;o.width=i,o.height=a;var s=this._frameBuffer;s.bind(e),this._edgePass.setUniform("projectionInv",t.invProjectionMatrix.array),this._edgePass.setUniform("textureSize",[i,a]),this._edgePass.setUniform("texture",r),this._edgePass.render(e),s.unbind(e)};Jt.prototype.getTargetTexture=function(){return this._targetTexture};Jt.prototype.setParameter=function(e,t){this._edgePass.setUniform(e,t)};Jt.prototype.dispose=function(e){this._targetTexture.dispose(e),this._frameBuffer.dispose(e)};const eu={nodes:[{name:"source",type:"texture",outputs:{color:{}}},{name:"source_half",shader:"#source(clay.compositor.downsample)",inputs:{texture:"source"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 2)",height:"expr(height * 1.0 / 2)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0, height * 1.0] )"}},{name:"bright",shader:"#source(clay.compositor.bright)",inputs:{texture:"source_half"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 2)",height:"expr(height * 1.0 / 2)",type:"HALF_FLOAT"}}},parameters:{threshold:2,scale:4,textureSize:"expr([width * 1.0 / 2, height / 2])"}},{name:"bright_downsample_4",shader:"#source(clay.compositor.downsample)",inputs:{texture:"bright"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 4)",height:"expr(height * 1.0 / 4)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0 / 2, height / 2] )"}},{name:"bright_downsample_8",shader:"#source(clay.compositor.downsample)",inputs:{texture:"bright_downsample_4"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 8)",height:"expr(height * 1.0 / 8)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0 / 4, height / 4] )"}},{name:"bright_downsample_16",shader:"#source(clay.compositor.downsample)",inputs:{texture:"bright_downsample_8"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 16)",height:"expr(height * 1.0 / 16)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0 / 8, height / 8] )"}},{name:"bright_downsample_32",shader:"#source(clay.compositor.downsample)",inputs:{texture:"bright_downsample_16"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 32)",height:"expr(height * 1.0 / 32)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0 / 16, height / 16] )"}},{name:"bright_upsample_16_blur_h",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_downsample_32"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 16)",height:"expr(height * 1.0 / 16)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:0,textureSize:"expr( [width * 1.0 / 32, height / 32] )"}},{name:"bright_upsample_16_blur_v",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_upsample_16_blur_h"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 16)",height:"expr(height * 1.0 / 16)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:1,textureSize:"expr( [width * 1.0 / 16, height * 1.0 / 16] )"}},{name:"bright_upsample_8_blur_h",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_downsample_16"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 8)",height:"expr(height * 1.0 / 8)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:0,textureSize:"expr( [width * 1.0 / 16, height * 1.0 / 16] )"}},{name:"bright_upsample_8_blur_v",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_upsample_8_blur_h"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 8)",height:"expr(height * 1.0 / 8)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:1,textureSize:"expr( [width * 1.0 / 8, height * 1.0 / 8] )"}},{name:"bright_upsample_8_blend",shader:"#source(clay.compositor.blend)",inputs:{texture1:"bright_upsample_8_blur_v",texture2:"bright_upsample_16_blur_v"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 8)",height:"expr(height * 1.0 / 8)",type:"HALF_FLOAT"}}},parameters:{weight1:.3,weight2:.7}},{name:"bright_upsample_4_blur_h",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_downsample_8"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 4)",height:"expr(height * 1.0 / 4)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:0,textureSize:"expr( [width * 1.0 / 8, height * 1.0 / 8] )"}},{name:"bright_upsample_4_blur_v",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_upsample_4_blur_h"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 4)",height:"expr(height * 1.0 / 4)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:1,textureSize:"expr( [width * 1.0 / 4, height * 1.0 / 4] )"}},{name:"bright_upsample_4_blend",shader:"#source(clay.compositor.blend)",inputs:{texture1:"bright_upsample_4_blur_v",texture2:"bright_upsample_8_blend"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 4)",height:"expr(height * 1.0 / 4)",type:"HALF_FLOAT"}}},parameters:{weight1:.3,weight2:.7}},{name:"bright_upsample_2_blur_h",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_downsample_4"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 2)",height:"expr(height * 1.0 / 2)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:0,textureSize:"expr( [width * 1.0 / 4, height * 1.0 / 4] )"}},{name:"bright_upsample_2_blur_v",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_upsample_2_blur_h"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 2)",height:"expr(height * 1.0 / 2)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:1,textureSize:"expr( [width * 1.0 / 2, height * 1.0 / 2] )"}},{name:"bright_upsample_2_blend",shader:"#source(clay.compositor.blend)",inputs:{texture1:"bright_upsample_2_blur_v",texture2:"bright_upsample_4_blend"},outputs:{color:{parameters:{width:"expr(width * 1.0 / 2)",height:"expr(height * 1.0 / 2)",type:"HALF_FLOAT"}}},parameters:{weight1:.3,weight2:.7}},{name:"bright_upsample_full_blur_h",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:0,textureSize:"expr( [width * 1.0 / 2, height * 1.0 / 2] )"}},{name:"bright_upsample_full_blur_v",shader:"#source(clay.compositor.gaussian_blur)",inputs:{texture:"bright_upsample_full_blur_h"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)",type:"HALF_FLOAT"}}},parameters:{blurSize:1,blurDir:1,textureSize:"expr( [width * 1.0, height * 1.0] )"}},{name:"bloom_composite",shader:"#source(clay.compositor.blend)",inputs:{texture1:"bright_upsample_full_blur_v",texture2:"bright_upsample_2_blend"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)",type:"HALF_FLOAT"}}},parameters:{weight1:.3,weight2:.7}},{name:"coc",shader:"#source(ecgl.dof.coc)",outputs:{color:{parameters:{minFilter:"NEAREST",magFilter:"NEAREST",width:"expr(width * 1.0)",height:"expr(height * 1.0)"}}},parameters:{focalDist:50,focalRange:30}},{name:"dof_far_blur",shader:"#source(ecgl.dof.diskBlur)",inputs:{texture:"source",coc:"coc"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0, height * 1.0] )"}},{name:"dof_near_blur",shader:"#source(ecgl.dof.diskBlur)",inputs:{texture:"source",coc:"coc"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)",type:"HALF_FLOAT"}}},parameters:{textureSize:"expr( [width * 1.0, height * 1.0] )"},defines:{BLUR_NEARFIELD:null}},{name:"dof_coc_blur",shader:"#source(ecgl.dof.diskBlur)",inputs:{texture:"coc"},outputs:{color:{parameters:{minFilter:"NEAREST",magFilter:"NEAREST",width:"expr(width * 1.0)",height:"expr(height * 1.0)"}}},parameters:{textureSize:"expr( [width * 1.0, height * 1.0] )"},defines:{BLUR_COC:null}},{name:"dof_composite",shader:"#source(ecgl.dof.composite)",inputs:{original:"source",blurred:"dof_far_blur",nearfield:"dof_near_blur",coc:"coc",nearcoc:"dof_coc_blur"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)",type:"HALF_FLOAT"}}}},{name:"composite",shader:"#source(clay.compositor.hdr.composite)",inputs:{texture:"source",bloom:"bloom_composite"},outputs:{color:{parameters:{width:"expr(width * 1.0)",height:"expr(height * 1.0)"}}},defines:{}},{name:"FXAA",shader:"#source(clay.compositor.fxaa)",inputs:{texture:"composite"}}]},tu=`@export ecgl.dof.coc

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

@end`,ru=`@export ecgl.edge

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
@end`;O.import(Yi);O.import(Zi);O.import(Ki);O.import(Qi);O.import(Ji);O.import($i);O.import(ea);O.import(ta);O.import(ra);O.import(tu);O.import(ru);function aa(e,t){return{color:{parameters:{width:e,height:t}}}}var gn=["composite","FXAA"];function j(){this._width,this._height,this._dpr,this._sourceTexture=new Z({type:N.HALF_FLOAT}),this._depthTexture=new Z({format:N.DEPTH_COMPONENT,type:N.UNSIGNED_INT}),this._framebuffer=new ve,this._framebuffer.attach(this._sourceTexture),this._framebuffer.attach(this._depthTexture,ve.DEPTH_ATTACHMENT),this._normalPass=new Pt,this._compositor=Vf(eu);var e=this._compositor.getNodeByName("source");e.texture=this._sourceTexture;var t=this._compositor.getNodeByName("coc");this._sourceNode=e,this._cocNode=t,this._compositeNode=this._compositor.getNodeByName("composite"),this._fxaaNode=this._compositor.getNodeByName("FXAA"),this._dofBlurNodes=["dof_far_blur","dof_near_blur","dof_coc_blur"].map(function(n){return this._compositor.getNodeByName(n)},this),this._dofBlurKernel=0,this._dofBlurKernelSize=new Float32Array(0),this._finalNodesChain=gn.map(function(n){return this._compositor.getNodeByName(n)},this);var r={normalTexture:this._normalPass.getNormalTexture(),depthTexture:this._normalPass.getDepthTexture()};this._ssaoPass=new Qe(r),this._ssrPass=new Je(r),this._edgePass=new Jt(r)}j.prototype.resize=function(n,i,r){r=r||1;var n=n*r,i=i*r,a=this._sourceTexture,o=this._depthTexture;a.width=n,a.height=i,o.width=n,o.height=i;var s={getWidth:function(){return n},getHeight:function(){return i},getDevicePixelRatio:function(){return r}};function f(u,l){if(typeof u[l]=="function"){var c=u[l].__original||u[l];u[l]=function(d){return c.call(this,s)},u[l].__original=c}}this._compositor.nodes.forEach(function(u){for(var l in u.outputs){var c=u.outputs[l].parameters;c&&(f(c,"width"),f(c,"height"))}for(var d in u.parameters)f(u.parameters,d)}),this._width=n,this._height=i,this._dpr=r};j.prototype.getWidth=function(){return this._width};j.prototype.getHeight=function(){return this._height};j.prototype._ifRenderNormalPass=function(){return this._enableSSAO||this._enableEdge||this._enableSSR};j.prototype._getPrevNode=function(e){for(var t=gn.indexOf(e.name)-1,r=this._finalNodesChain[t];r&&!this._compositor.getNodeByName(r.name);)t-=1,r=this._finalNodesChain[t];return r};j.prototype._getNextNode=function(e){for(var t=gn.indexOf(e.name)+1,r=this._finalNodesChain[t];r&&!this._compositor.getNodeByName(r.name);)t+=1,r=this._finalNodesChain[t];return r};j.prototype._addChainNode=function(e){var t=this._getPrevNode(e),r=this._getNextNode(e);t&&(e.inputs.texture=t.name,r?(e.outputs=aa(this.getWidth.bind(this),this.getHeight.bind(this)),r.inputs.texture=e.name):e.outputs=null,this._compositor.addNode(e))};j.prototype._removeChainNode=function(e){var t=this._getPrevNode(e),r=this._getNextNode(e);t&&(r?(t.outputs=aa(this.getWidth.bind(this),this.getHeight.bind(this)),r.inputs.texture=t.name):t.outputs=null,this._compositor.removeNode(e))};j.prototype.updateNormal=function(e,t,r,n){this._ifRenderNormalPass()&&this._normalPass.update(e,t,r)};j.prototype.updateSSAO=function(e,t,r,n){this._ssaoPass.update(e,r,n)};j.prototype.enableSSAO=function(){this._enableSSAO=!0};j.prototype.disableSSAO=function(){this._enableSSAO=!1};j.prototype.enableSSR=function(){this._enableSSR=!0};j.prototype.disableSSR=function(){this._enableSSR=!1};j.prototype.getSSAOTexture=function(){return this._ssaoPass.getTargetTexture()};j.prototype.getSourceFrameBuffer=function(){return this._framebuffer};j.prototype.getSourceTexture=function(){return this._sourceTexture};j.prototype.disableFXAA=function(){this._removeChainNode(this._fxaaNode)};j.prototype.enableFXAA=function(){this._addChainNode(this._fxaaNode)};j.prototype.enableBloom=function(){this._compositeNode.inputs.bloom="bloom_composite",this._compositor.dirty()};j.prototype.disableBloom=function(){this._compositeNode.inputs.bloom=null,this._compositor.dirty()};j.prototype.enableDOF=function(){this._compositeNode.inputs.texture="dof_composite",this._compositor.dirty()};j.prototype.disableDOF=function(){this._compositeNode.inputs.texture="source",this._compositor.dirty()};j.prototype.enableColorCorrection=function(){this._compositeNode.define("COLOR_CORRECTION"),this._enableColorCorrection=!0};j.prototype.disableColorCorrection=function(){this._compositeNode.undefine("COLOR_CORRECTION"),this._enableColorCorrection=!1};j.prototype.enableEdge=function(){this._enableEdge=!0};j.prototype.disableEdge=function(){this._enableEdge=!1};j.prototype.setBloomIntensity=function(e){this._compositeNode.setParameter("bloomIntensity",e)};j.prototype.setSSAOParameter=function(e,t){switch(e){case"quality":var r={low:6,medium:12,high:32,ultra:62}[t]||12;this._ssaoPass.setParameter("kernelSize",r);break;case"radius":this._ssaoPass.setParameter(e,t),this._ssaoPass.setParameter("bias",t/200);break;case"intensity":this._ssaoPass.setParameter(e,t);break}};j.prototype.setDOFParameter=function(e,t){switch(e){case"focalDistance":case"focalRange":case"fstop":this._cocNode.setParameter(e,t);break;case"blurRadius":for(var r=0;r<this._dofBlurNodes.length;r++)this._dofBlurNodes[r].setParameter("blurRadius",t);break;case"quality":var n={low:4,medium:8,high:16,ultra:32}[t]||8;this._dofBlurKernelSize=n;for(var r=0;r<this._dofBlurNodes.length;r++)this._dofBlurNodes[r].pass.material.define("POISSON_KERNEL_SIZE",n);this._dofBlurKernel=new Float32Array(n*2);break}};j.prototype.setSSRParameter=function(e,t){if(t!=null)switch(e){case"quality":var r={low:10,medium:15,high:30,ultra:80}[t]||20,n={low:32,medium:16,high:8,ultra:4}[t]||16;this._ssrPass.setParameter("maxIteration",r),this._ssrPass.setParameter("pixelStride",n);break;case"maxRoughness":this._ssrPass.setParameter("minGlossiness",Math.max(Math.min(1-t,1),0));break;case"physical":this.setPhysicallyCorrectSSR(t);break;default:console.warn("Unkown SSR parameter "+e)}};j.prototype.setPhysicallyCorrectSSR=function(e){this._ssrPass.setPhysicallyCorrect(e)};j.prototype.setEdgeColor=function(e){var t=L.parseColor(e);this._edgePass.setParameter("edgeColor",t)};j.prototype.setExposure=function(e){this._compositeNode.setParameter("exposure",Math.pow(2,e))};j.prototype.setColorLookupTexture=function(e,t){this._compositeNode.pass.material.setTextureImage("lut",this._enableColorCorrection?e:"none",t,{minFilter:L.Texture.NEAREST,magFilter:L.Texture.NEAREST,flipY:!1})};j.prototype.setColorCorrection=function(e,t){this._compositeNode.setParameter(e,t)};j.prototype.isSSREnabled=function(){return this._enableSSR};j.prototype.composite=function(e,t,r,n,i){var a=this._sourceTexture,o=a;this._enableEdge&&(this._edgePass.update(e,r,a,i),a=o=this._edgePass.getTargetTexture()),this._enableSSR&&(this._ssrPass.update(e,r,a,i),o=this._ssrPass.getTargetTexture(),this._ssrPass.setSSAOTexture(this._enableSSAO?this._ssaoPass.getTargetTexture():null)),this._sourceNode.texture=o,this._cocNode.setParameter("depth",this._depthTexture);for(var s=this._dofBlurKernel,f=this._dofBlurKernelSize,u=Math.floor(li.length/2/f),l=i%u,c=0;c<f*2;c++)s[c]=li[c+l*f*2];for(var c=0;c<this._dofBlurNodes.length;c++)this._dofBlurNodes[c].setParameter("percent",i/30),this._dofBlurNodes[c].setParameter("poissonKernel",s);this._cocNode.setParameter("zNear",r.near),this._cocNode.setParameter("zFar",r.far),this._compositor.render(e,n)};j.prototype.dispose=function(e){this._sourceTexture.dispose(e),this._depthTexture.dispose(e),this._framebuffer.dispose(e),this._compositor.dispose(e),this._normalPass.dispose(e),this._ssaoPass.dispose(e)};function an(e){for(var t=[],r=0;r<30;r++)t.push([Lt(r,2),Lt(r,3)]);this._haltonSequence=t,this._frame=0,this._sourceTex=new Z,this._sourceFb=new ve,this._sourceFb.attach(this._sourceTex),this._prevFrameTex=new Z,this._outputTex=new Z;var n=this._blendPass=new be({fragment:O.source("clay.compositor.blend")});n.material.disableTexturesAll(),n.material.enableTexture(["texture1","texture2"]),this._blendFb=new ve({depthBuffer:!1}),this._outputPass=new be({fragment:O.source("clay.compositor.output"),blendWithPrevious:!0}),this._outputPass.material.define("fragment","OUTPUT_ALPHA"),this._outputPass.material.blend=function(i){i.blendEquationSeparate(i.FUNC_ADD,i.FUNC_ADD),i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA)}}an.prototype={constructor:an,jitterProjection:function(e,t){var r=e.viewport,n=r.devicePixelRatio||e.getDevicePixelRatio(),i=r.width*n,a=r.height*n,o=this._haltonSequence[this._frame%this._haltonSequence.length],s=new D;s.array[12]=(o[0]*2-1)/i,s.array[13]=(o[1]*2-1)/a,D.mul(t.projectionMatrix,s,t.projectionMatrix),D.invert(t.invProjectionMatrix,t.projectionMatrix)},resetFrame:function(){this._frame=0},getFrame:function(){return this._frame},getSourceFrameBuffer:function(){return this._sourceFb},getOutputTexture:function(){return this._outputTex},resize:function(e,t){this._prevFrameTex.width=e,this._prevFrameTex.height=t,this._outputTex.width=e,this._outputTex.height=t,this._sourceTex.width=e,this._sourceTex.height=t,this._prevFrameTex.dirty(),this._outputTex.dirty(),this._sourceTex.dirty()},isFinished:function(){return this._frame>=this._haltonSequence.length},render:function(e,t,r){var n=this._blendPass;this._frame===0?(n.setUniform("weight1",0),n.setUniform("weight2",1)):(n.setUniform("weight1",.9),n.setUniform("weight2",.1)),n.setUniform("texture1",this._prevFrameTex),n.setUniform("texture2",t||this._sourceTex),this._blendFb.attach(this._outputTex),this._blendFb.bind(e),n.render(e),this._blendFb.unbind(e),r||(this._outputPass.setUniform("texture",this._outputTex),this._outputPass.render(e));var i=this._prevFrameTex;this._prevFrameTex=this._outputTex,this._outputTex=i,this._frame++},dispose:function(e){this._sourceFb.dispose(e),this._blendFb.dispose(e),this._prevFrameTex.dispose(e),this._outputTex.dispose(e),this._sourceTex.dispose(e),this._outputPass.dispose(e),this._blendPass.dispose(e)}};function se(e){e=e||"perspective",this.layer=null,this.scene=new nt,this.rootNode=this.scene,this.viewport={x:0,y:0,width:0,height:0},this.setProjection(e),this._compositor=new j,this._temporalSS=new an,this._shadowMapPass=new We;for(var t=[],r=0,n=0;n<30;n++){for(var i=[],a=0;a<6;a++)i.push(Lt(r,2)*4-2),i.push(Lt(r,3)*4-2),r++;t.push(i)}this._pcfKernels=t,this.scene.on("beforerender",function(o,s,f){this.needsTemporalSS()&&this._temporalSS.jitterProjection(o,f)},this)}se.prototype.setProjection=function(e){var t=this.camera;t&&t.update(),e==="perspective"?this.camera instanceof me||(this.camera=new me,t&&this.camera.setLocalTransform(t.localTransform)):this.camera instanceof jt||(this.camera=new jt,t&&this.camera.setLocalTransform(t.localTransform)),this.camera.near=.1,this.camera.far=2e3};se.prototype.setViewport=function(e,t,r,n,i){this.camera instanceof me&&(this.camera.aspect=r/n),i=i||1,this.viewport.x=e,this.viewport.y=t,this.viewport.width=r,this.viewport.height=n,this.viewport.devicePixelRatio=i,this._compositor.resize(r*i,n*i),this._temporalSS.resize(r*i,n*i)};se.prototype.containPoint=function(e,t){var r=this.viewport,n=this.layer.renderer.getHeight();return t=n-t,e>=r.x&&t>=r.y&&e<=r.x+r.width&&t<=r.y+r.height};var ci=new G;se.prototype.castRay=function(e,t,r){var n=this.layer.renderer,i=n.viewport;return n.viewport=this.viewport,n.screenToNDC(e,t,ci),this.camera.castRay(ci,r),n.viewport=i,r};se.prototype.prepareRender=function(){this.scene.update(),this.camera.update(),this.scene.updateLights();var e=this.scene.updateRenderList(this.camera);this._needsSortProgressively=!1;for(var t=0;t<e.transparent.length;t++){var r=e.transparent[t],n=r.geometry;n.needsSortVerticesProgressively&&n.needsSortVerticesProgressively()&&(this._needsSortProgressively=!0),n.needsSortTrianglesProgressively&&n.needsSortTrianglesProgressively()&&(this._needsSortProgressively=!0)}this._frame=0,this._temporalSS.resetFrame()};se.prototype.render=function(e,t){this._doRender(e,t,this._frame),this._frame++};se.prototype.needsAccumulate=function(){return this.needsTemporalSS()||this._needsSortProgressively};se.prototype.needsTemporalSS=function(){var e=this._enableTemporalSS;return e==="auto"&&(e=this._enablePostEffect),e};se.prototype.hasDOF=function(){return this._enableDOF};se.prototype.isAccumulateFinished=function(){return this.needsTemporalSS()?this._temporalSS.isFinished():this._frame>30};se.prototype._doRender=function(e,t,r){var n=this.scene,i=this.camera;r=r||0,this._updateTransparent(e,n,i,r),t||(this._shadowMapPass.kernelPCF=this._pcfKernels[0],this._shadowMapPass.render(e,n,i,!0)),this._updateShadowPCFKernel(r);var a=e.clearColor;if(e.gl.clearColor(a[0],a[1],a[2],a[3]),this._enablePostEffect&&(this.needsTemporalSS()&&this._temporalSS.jitterProjection(e,i),this._compositor.updateNormal(e,n,i,this._temporalSS.getFrame())),this._updateSSAO(e,n,i,this._temporalSS.getFrame()),this._enablePostEffect){var o=this._compositor.getSourceFrameBuffer();o.bind(e),e.gl.clear(e.gl.DEPTH_BUFFER_BIT|e.gl.COLOR_BUFFER_BIT),e.render(n,i,!0,!0),o.unbind(e),this.needsTemporalSS()&&t?(this._compositor.composite(e,n,i,this._temporalSS.getSourceFrameBuffer(),this._temporalSS.getFrame()),e.setViewport(this.viewport),this._temporalSS.render(e)):(e.setViewport(this.viewport),this._compositor.composite(e,n,i,null,0))}else if(this.needsTemporalSS()&&t){var o=this._temporalSS.getSourceFrameBuffer();o.bind(e),e.saveClear(),e.clearBit=e.gl.DEPTH_BUFFER_BIT|e.gl.COLOR_BUFFER_BIT,e.render(n,i,!0,!0),e.restoreClear(),o.unbind(e),e.setViewport(this.viewport),this._temporalSS.render(e)}else e.setViewport(this.viewport),e.render(n,i,!0,!0)};se.prototype._updateTransparent=function(e,t,r,n){for(var i=new E,a=new D,o=r.getWorldPosition(),s=t.getRenderList(r).transparent,f=0;f<s.length;f++){var u=s[f],l=u.geometry;D.invert(a,u.worldTransform),E.transformMat4(i,o,a),l.needsSortTriangles&&l.needsSortTriangles()&&l.doSortTriangles(i,n),l.needsSortVertices&&l.needsSortVertices()&&l.doSortVertices(i,n)}};se.prototype._updateSSAO=function(e,t,r){var n=this._enableSSAO&&this._enablePostEffect;n&&this._compositor.updateSSAO(e,t,r,this._temporalSS.getFrame());for(var i=t.getRenderList(r),a=0;a<i.opaque.length;a++){var o=i.opaque[a];o.renderNormal&&o.material[n?"enableTexture":"disableTexture"]("ssaoMap"),n&&o.material.set("ssaoMap",this._compositor.getSSAOTexture())}};se.prototype._updateShadowPCFKernel=function(e){for(var t=this._pcfKernels[e%this._pcfKernels.length],r=this.scene.getRenderList(this.camera),n=r.opaque,i=0;i<n.length;i++)n[i].receiveShadow&&(n[i].material.set("pcfKernel",t),n[i].material.define("fragment","PCF_KERNEL_SIZE",t.length/2))};se.prototype.dispose=function(e){this._compositor.dispose(e.gl),this._temporalSS.dispose(e.gl),this._shadowMapPass.dispose(e)};se.prototype.setPostEffect=function(e,t){var r=this._compositor;this._enablePostEffect=e.get("enable");var n=e.getModel("bloom"),i=e.getModel("edge"),a=e.getModel("DOF",e.getModel("depthOfField")),o=e.getModel("SSAO",e.getModel("screenSpaceAmbientOcclusion")),s=e.getModel("SSR",e.getModel("screenSpaceReflection")),f=e.getModel("FXAA"),u=e.getModel("colorCorrection");n.get("enable")?r.enableBloom():r.disableBloom(),a.get("enable")?r.enableDOF():r.disableDOF(),s.get("enable")?r.enableSSR():r.disableSSR(),u.get("enable")?r.enableColorCorrection():r.disableColorCorrection(),i.get("enable")?r.enableEdge():r.disableEdge(),f.get("enable")?r.enableFXAA():r.disableFXAA(),this._enableDOF=a.get("enable"),this._enableSSAO=o.get("enable"),this._enableSSAO?r.enableSSAO():r.disableSSAO(),r.setBloomIntensity(n.get("intensity")),r.setEdgeColor(i.get("color")),r.setColorLookupTexture(u.get("lookupTexture"),t),r.setExposure(u.get("exposure")),["radius","quality","intensity"].forEach(function(l){r.setSSAOParameter(l,o.get(l))}),["quality","maxRoughness","physical"].forEach(function(l){r.setSSRParameter(l,s.get(l))}),["quality","focalDistance","focalRange","blurRadius","fstop"].forEach(function(l){r.setDOFParameter(l,a.get(l))}),["brightness","contrast","saturation"].forEach(function(l){r.setColorCorrection(l,u.get(l))})};se.prototype.setDOFFocusOnPoint=function(e){if(this._enablePostEffect)return e>this.camera.far||e<this.camera.near?void 0:(this._compositor.setDOFParameter("focalDistance",e),!0)};se.prototype.setTemporalSuperSampling=function(e){this._enableTemporalSS=e.get("enable")};se.prototype.isLinearSpace=function(){return this._enablePostEffect};se.prototype.setRootNode=function(e){if(this.rootNode!==e){for(var t=this.rootNode.children(),r=0;r<t.length;r++)e.add(t[r]);e!==this.scene&&this.scene.add(e),this.rootNode=e}};se.prototype.add=function(e){this.rootNode.add(e)};se.prototype.remove=function(e){this.rootNode.remove(e)};se.prototype.removeAll=function(e){this.rootNode.removeAll(e)};Object.assign(se.prototype,cn);var Ut=Be.firstNotNull,hi={left:0,middle:1,right:2};function di(e){return e instanceof Array||(e=[e,e]),e}var oa=we.extend(function(){return{zr:null,viewGL:null,_center:new E,minDistance:.5,maxDistance:1.5,maxOrthographicSize:300,minOrthographicSize:30,minAlpha:-90,maxAlpha:90,minBeta:-1/0,maxBeta:1/0,autoRotateAfterStill:0,autoRotateDirection:"cw",autoRotateSpeed:60,damping:.8,rotateSensitivity:1,zoomSensitivity:1,panSensitivity:1,panMouseButton:"middle",rotateMouseButton:"left",_mode:"rotate",_camera:null,_needsUpdate:!1,_rotating:!1,_phi:0,_theta:0,_mouseX:0,_mouseY:0,_rotateVelocity:new G,_panVelocity:new G,_distance:500,_zoomSpeed:0,_stillTimeout:0,_animators:[]}},function(){["_mouseDownHandler","_mouseWheelHandler","_mouseMoveHandler","_mouseUpHandler","_pinchHandler","_contextMenuHandler","_update"].forEach(function(e){this[e]=this[e].bind(this)},this)},{init:function(){var e=this.zr;e&&(e.on("mousedown",this._mouseDownHandler),e.on("globalout",this._mouseUpHandler),e.on("mousewheel",this._mouseWheelHandler),e.on("pinch",this._pinchHandler),e.animation.on("frame",this._update),e.dom.addEventListener("contextmenu",this._contextMenuHandler))},dispose:function(){var e=this.zr;e&&(e.off("mousedown",this._mouseDownHandler),e.off("mousemove",this._mouseMoveHandler),e.off("mouseup",this._mouseUpHandler),e.off("mousewheel",this._mouseWheelHandler),e.off("pinch",this._pinchHandler),e.off("globalout",this._mouseUpHandler),e.dom.removeEventListener("contextmenu",this._contextMenuHandler),e.animation.off("frame",this._update)),this.stopAllAnimation()},getDistance:function(){return this._distance},setDistance:function(e){this._distance=e,this._needsUpdate=!0},getOrthographicSize:function(){return this._orthoSize},setOrthographicSize:function(e){this._orthoSize=e,this._needsUpdate=!0},getAlpha:function(){return this._theta/Math.PI*180},getBeta:function(){return-this._phi/Math.PI*180},getCenter:function(){return this._center.toArray()},setAlpha:function(e){e=Math.max(Math.min(this.maxAlpha,e),this.minAlpha),this._theta=e/180*Math.PI,this._needsUpdate=!0},setBeta:function(e){e=Math.max(Math.min(this.maxBeta,e),this.minBeta),this._phi=-e/180*Math.PI,this._needsUpdate=!0},setCenter:function(e){this._center.setArray(e)},setViewGL:function(e){this.viewGL=e},getCamera:function(){return this.viewGL.camera},setFromViewControlModel:function(e,t){t=t||{};var r=t.baseDistance||0,n=t.baseOrthoSize||1,i=e.get("projection");i!=="perspective"&&i!=="orthographic"&&i!=="isometric"&&(i="perspective"),this._projection=i,this.viewGL.setProjection(i);var a=e.get("distance")+r,o=e.get("orthographicSize")+n;[["damping",.8],["autoRotate",!1],["autoRotateAfterStill",3],["autoRotateDirection","cw"],["autoRotateSpeed",10],["minDistance",30],["maxDistance",400],["minOrthographicSize",30],["maxOrthographicSize",300],["minAlpha",-90],["maxAlpha",90],["minBeta",-1/0],["maxBeta",1/0],["rotateSensitivity",1],["zoomSensitivity",1],["panSensitivity",1],["panMouseButton","left"],["rotateMouseButton","middle"]].forEach(function(d){this[d[0]]=Ut(e.get(d[0]),d[1])},this),this.minDistance+=r,this.maxDistance+=r,this.minOrthographicSize+=n,this.maxOrthographicSize+=n;var s=e.ecModel,f={};["animation","animationDurationUpdate","animationEasingUpdate"].forEach(function(d){f[d]=Ut(e.get(d),s&&s.get(d))});var u=Ut(t.alpha,e.get("alpha"))||0,l=Ut(t.beta,e.get("beta"))||0,c=Ut(t.center,e.get("center"))||[0,0,0];f.animation&&f.animationDurationUpdate>0&&this._notFirst?this.animateTo({alpha:u,beta:l,center:c,distance:a,orthographicSize:o,easing:f.animationEasingUpdate,duration:f.animationDurationUpdate}):(this.setDistance(a),this.setAlpha(u),this.setBeta(l),this.setCenter(c),this.setOrthographicSize(o)),this._notFirst=!0,this._validateProperties()},_validateProperties:function(){},animateTo:function(e){var t=this.zr,r=this,n={},i={};return e.distance!=null&&(n.distance=this.getDistance(),i.distance=e.distance),e.orthographicSize!=null&&(n.orthographicSize=this.getOrthographicSize(),i.orthographicSize=e.orthographicSize),e.alpha!=null&&(n.alpha=this.getAlpha(),i.alpha=e.alpha),e.beta!=null&&(n.beta=this.getBeta(),i.beta=e.beta),e.center!=null&&(n.center=this.getCenter(),i.center=e.center),this._addAnimator(t.animation.animate(n).when(e.duration||1e3,i).during(function(){n.alpha!=null&&r.setAlpha(n.alpha),n.beta!=null&&r.setBeta(n.beta),n.distance!=null&&r.setDistance(n.distance),n.center!=null&&r.setCenter(n.center),n.orthographicSize!=null&&r.setOrthographicSize(n.orthographicSize),r._needsUpdate=!0})).start(e.easing||"linear")},stopAllAnimation:function(){for(var e=0;e<this._animators.length;e++)this._animators[e].stop();this._animators.length=0},update:function(){this._needsUpdate=!0,this._update(20)},_isAnimating:function(){return this._animators.length>0},_update:function(e){if(this._rotating){var t=(this.autoRotateDirection==="cw"?1:-1)*this.autoRotateSpeed/180*Math.PI;this._phi-=t*e/1e3,this._needsUpdate=!0}else this._rotateVelocity.len()>0&&(this._needsUpdate=!0);(Math.abs(this._zoomSpeed)>.1||this._panVelocity.len()>0)&&(this._needsUpdate=!0),this._needsUpdate&&(e=Math.min(e,50),this._updateDistanceOrSize(e),this._updatePan(e),this._updateRotate(e),this._updateTransform(),this.getCamera().update(),this.zr&&this.zr.refresh(),this.trigger("update"),this._needsUpdate=!1)},_updateRotate:function(e){var t=this._rotateVelocity;this._phi=t.y*e/20+this._phi,this._theta=t.x*e/20+this._theta,this.setAlpha(this.getAlpha()),this.setBeta(this.getBeta()),this._vectorDamping(t,Math.pow(this.damping,e/16))},_updateDistanceOrSize:function(e){this._projection==="perspective"?this._setDistance(this._distance+this._zoomSpeed*e/20):this._setOrthoSize(this._orthoSize+this._zoomSpeed*e/20),this._zoomSpeed*=Math.pow(this.damping,e/16)},_setDistance:function(e){this._distance=Math.max(Math.min(e,this.maxDistance),this.minDistance)},_setOrthoSize:function(e){this._orthoSize=Math.max(Math.min(e,this.maxOrthographicSize),this.minOrthographicSize);var t=this.getCamera(),r=this._orthoSize,n=r/this.viewGL.viewport.height*this.viewGL.viewport.width;t.left=-n/2,t.right=n/2,t.top=r/2,t.bottom=-r/2},_updatePan:function(e){var t=this._panVelocity,r=this._distance,n=this.getCamera(),i=n.worldTransform.y,a=n.worldTransform.x;this._center.scaleAndAdd(a,-t.x*r/200).scaleAndAdd(i,-t.y*r/200),this._vectorDamping(t,0)},_updateTransform:function(){var e=this.getCamera(),t=new E,r=this._theta+Math.PI/2,n=this._phi+Math.PI/2,i=Math.sin(r);t.x=i*Math.cos(n),t.y=-Math.cos(r),t.z=i*Math.sin(n),e.position.copy(this._center).scaleAndAdd(t,this._distance),e.rotation.identity().rotateY(-this._phi).rotateX(-this._theta)},_startCountingStill:function(){clearTimeout(this._stillTimeout);var e=this.autoRotateAfterStill,t=this;!isNaN(e)&&e>0&&(this._stillTimeout=setTimeout(function(){t._rotating=!0},e*1e3))},_vectorDamping:function(e,t){var r=e.len();r=r*t,r<1e-4&&(r=0),e.normalize().scale(r)},_decomposeTransform:function(){if(this.getCamera()){this.getCamera().updateWorldTransform();var e=this.getCamera().worldTransform.z,t=Math.asin(e.y),r=Math.atan2(e.x,e.z);this._theta=t,this._phi=-r,this.setBeta(this.getBeta()),this.setAlpha(this.getAlpha()),this.getCamera().aspect?this._setDistance(this.getCamera().position.dist(this._center)):this._setOrthoSize(this.getCamera().top-this.getCamera().bottom)}},_mouseDownHandler:function(e){if(!e.target&&!this._isAnimating()){var t=e.offsetX,r=e.offsetY;this.viewGL&&!this.viewGL.containPoint(t,r)||(this.zr.on("mousemove",this._mouseMoveHandler),this.zr.on("mouseup",this._mouseUpHandler),e.event.targetTouches?e.event.targetTouches.length===1&&(this._mode="rotate"):e.event.button===hi[this.rotateMouseButton]?this._mode="rotate":e.event.button===hi[this.panMouseButton]?this._mode="pan":this._mode="",this._rotateVelocity.set(0,0),this._rotating=!1,this.autoRotate&&this._startCountingStill(),this._mouseX=e.offsetX,this._mouseY=e.offsetY)}},_mouseMoveHandler:function(e){if(!(e.target&&e.target.__isGLToZRProxy)&&!this._isAnimating()){var t=di(this.panSensitivity),r=di(this.rotateSensitivity);this._mode==="rotate"?(this._rotateVelocity.y=(e.offsetX-this._mouseX)/this.zr.getHeight()*2*r[0],this._rotateVelocity.x=(e.offsetY-this._mouseY)/this.zr.getWidth()*2*r[1]):this._mode==="pan"&&(this._panVelocity.x=(e.offsetX-this._mouseX)/this.zr.getWidth()*t[0]*400,this._panVelocity.y=(-e.offsetY+this._mouseY)/this.zr.getHeight()*t[1]*400),this._mouseX=e.offsetX,this._mouseY=e.offsetY,e.event.preventDefault()}},_mouseWheelHandler:function(e){if(!this._isAnimating()){var t=e.event.wheelDelta||-e.event.detail;this._zoomHandler(e,t)}},_pinchHandler:function(e){this._isAnimating()||(this._zoomHandler(e,e.pinchScale>1?1:-1),this._mode="")},_zoomHandler:function(e,t){if(t!==0){var r=e.offsetX,n=e.offsetY;if(!(this.viewGL&&!this.viewGL.containPoint(r,n))){var i;this._projection==="perspective"?i=Math.max(Math.max(Math.min(this._distance-this.minDistance,this.maxDistance-this._distance))/20,.5):i=Math.max(Math.max(Math.min(this._orthoSize-this.minOrthographicSize,this.maxOrthographicSize-this._orthoSize))/20,.5),this._zoomSpeed=(t>0?-1:1)*i*this.zoomSensitivity,this._rotating=!1,this.autoRotate&&this._mode==="rotate"&&this._startCountingStill(),e.event.preventDefault()}}},_mouseUpHandler:function(){this.zr.off("mousemove",this._mouseMoveHandler),this.zr.off("mouseup",this._mouseUpHandler)},_isRightMouseButtonUsed:function(){return this.rotateMouseButton==="right"||this.panMouseButton==="right"},_contextMenuHandler:function(e){this._isRightMouseButtonUsed()&&e.preventDefault()},_addAnimator:function(e){var t=this._animators;return t.push(e),e.done(function(){var r=t.indexOf(e);r>=0&&t.splice(r,1)}),e}});Object.defineProperty(oa.prototype,"autoRotate",{get:function(e){return this._autoRotate},set:function(e){this._autoRotate=e,this._rotating=e}});function on(){}on.prototype={constructor:on,setScene:function(e){this._scene=e,this._skybox&&this._skybox.attachScene(this._scene)},initLight:function(e){this._lightRoot=e,this.mainLight=new L.DirectionalLight({shadowBias:.005}),this.ambientLight=new L.AmbientLight,e.add(this.mainLight),e.add(this.ambientLight)},dispose:function(){this._lightRoot&&(this._lightRoot.remove(this.mainLight),this._lightRoot.remove(this.ambientLight))},updateLight:function(e){var t=this.mainLight,r=this.ambientLight,n=e.getModel("light"),i=n.getModel("main"),a=n.getModel("ambient");t.intensity=i.get("intensity"),r.intensity=a.get("intensity"),t.color=L.parseColor(i.get("color")).slice(0,3),r.color=L.parseColor(a.get("color")).slice(0,3);var o=i.get("alpha")||0,s=i.get("beta")||0;t.position.setArray(L.directionFromAlphaBeta(o,s)),t.lookAt(L.Vector3.ZERO),t.castShadow=i.get("shadow"),t.shadowResolution=L.getShadowResolution(i.get("shadowQuality"))},updateAmbientCubemap:function(e,t,r){var n=t.getModel("light.ambientCubemap"),i=n.get("texture");if(i){this._cubemapLightsCache=this._cubemapLightsCache||{};var a=this._cubemapLightsCache[i];if(!a){var o=this;a=this._cubemapLightsCache[i]=L.createAmbientCubemap(n.option,e,r,function(){o._isSkyboxFromAmbientCubemap&&o._skybox.setEnvironmentMap(a.specular.cubemap),r.getZr().refresh()})}this._lightRoot.add(a.diffuse),this._lightRoot.add(a.specular),this._currentCubemapLights=a}else this._currentCubemapLights&&(this._lightRoot.remove(this._currentCubemapLights.diffuse),this._lightRoot.remove(this._currentCubemapLights.specular),this._currentCubemapLights=null)},updateSkybox:function(e,t,r){var n=t.get("environment"),i=this;function a(){return i._skybox=i._skybox||new Xt,i._skybox}var o=a();if(n&&n!=="none")if(n==="auto")if(this._isSkyboxFromAmbientCubemap=!0,this._currentCubemapLights){var s=this._currentCubemapLights.specular.cubemap;o.setEnvironmentMap(s),this._scene&&o.attachScene(this._scene),o.material.set("lod",3)}else this._skybox&&this._skybox.detachScene();else if(typeof n=="object"&&n.colorStops||typeof n=="string"&&xi(n)){this._isSkyboxFromAmbientCubemap=!1;var f=new L.Texture2D({anisotropic:8,flipY:!1});o.setEnvironmentMap(f);var u=f.image=document.createElement("canvas");u.width=u.height=16;var l=u.getContext("2d"),c=new Ti({shape:{x:0,y:0,width:16,height:16},style:{fill:n}});yi(l,c),o.attachScene(this._scene)}else{this._isSkyboxFromAmbientCubemap=!1;var f=L.loadTexture(n,r,{anisotropic:8,flipY:!1});o.setEnvironmentMap(f),o.attachScene(this._scene)}else this._skybox&&this._skybox.detachScene(this._scene),this._skybox=null;var d=t.coordinateSystem;if(this._skybox)if(d&&d.viewGL&&n!=="auto"&&!(n.match&&n.match(/.hdr$/))){var h=d.viewGL.isLinearSpace()?"define":"undefine";this._skybox.material[h]("fragment","SRGB_DECODE")}else this._skybox.material.undefine("fragment","SRGB_DECODE")}};var wr=yr.extend({type:"grid3D",dependencies:["xAxis3D","yAxis3D","zAxis3D"],defaultOption:{show:!0,zlevel:-10,left:0,top:0,width:"100%",height:"100%",environment:"auto",boxWidth:100,boxHeight:100,boxDepth:100,axisPointer:{show:!0,lineStyle:{color:"rgba(0, 0, 0, 0.8)",width:1},label:{show:!0,formatter:null,margin:8,textStyle:{fontSize:14,color:"#fff",backgroundColor:"rgba(0,0,0,0.5)",padding:3,borderRadius:3}}},axisLine:{show:!0,lineStyle:{color:"#333",width:2,type:"solid"}},axisTick:{show:!0,inside:!1,length:3,lineStyle:{width:1}},axisLabel:{show:!0,inside:!1,rotate:0,margin:8,textStyle:{fontSize:12}},splitLine:{show:!0,lineStyle:{color:["#ccc"],width:1,type:"solid"}},splitArea:{show:!1,areaStyle:{color:["rgba(250,250,250,0.3)","rgba(200,200,200,0.3)"]}},light:{main:{alpha:30,beta:40},ambient:{intensity:.4}},viewControl:{alpha:20,beta:40,autoRotate:!1,distance:200,minDistance:40,maxDistance:400}}});rt(wr.prototype,bf);rt(wr.prototype,Cf);rt(wr.prototype,Mf);var ot=Vi.vec3,sa=re.extend(function(){return{segmentScale:1,useNativeLine:!0,attributes:{position:new re.Attribute("position","float",3,"POSITION"),normal:new re.Attribute("normal","float",3,"NORMAL"),color:new re.Attribute("color","float",4,"COLOR")}}},{resetOffset:function(){this._vertexOffset=0,this._faceOffset=0},setQuadCount:function(e){var t=this.attributes,r=this.getQuadVertexCount()*e,n=this.getQuadTriangleCount()*e;this.vertexCount!==r&&(t.position.init(r),t.normal.init(r),t.color.init(r)),this.triangleCount!==n&&(this.indices=r>65535?new Uint32Array(n*3):new Uint16Array(n*3))},getQuadVertexCount:function(){return 4},getQuadTriangleCount:function(){return 2},addQuad:function(){var e=ot.create(),t=ot.create(),r=ot.create(),n=[0,3,1,3,2,1];return function(i,a){var o=this.attributes.position,s=this.attributes.normal,f=this.attributes.color;ot.sub(e,i[1],i[0]),ot.sub(t,i[2],i[1]),ot.cross(r,e,t),ot.normalize(r,r);for(var u=0;u<4;u++)o.set(this._vertexOffset+u,i[u]),f.set(this._vertexOffset+u,a),s.set(this._vertexOffset+u,r);for(var l=this._faceOffset*3,u=0;u<6;u++)this.indices[l+u]=n[u]+this._vertexOffset;this._vertexOffset+=4,this._faceOffset+=2}}()});Zt(sa.prototype,mn);var sn=Be.firstNotNull,nu={x:0,y:2,z:1};function iu(e,t,r,n){var i=[0,0,0],a=n<0?r.getExtentMin():r.getExtentMax();i[nu[r.dim]]=a,e.position.setArray(i),e.rotation.identity(),t.distance=-Math.abs(a),t.normal.set(0,0,0),r.dim==="x"?(e.rotation.rotateY(n*Math.PI/2),t.normal.x=-n):r.dim==="z"?(e.rotation.rotateX(-n*Math.PI/2),t.normal.y=-n):(n>0&&e.rotation.rotateY(Math.PI),t.normal.z=-n)}function Ar(e,t,r){this.rootNode=new L.Node;var n=new L.Mesh({geometry:new Er({useNativeLine:!1}),material:t,castShadow:!1,ignorePicking:!0,$ignorePicking:!0,renderOrder:1}),i=new L.Mesh({geometry:new sa,material:r,castShadow:!1,culling:!1,ignorePicking:!0,$ignorePicking:!0,renderOrder:0});this.rootNode.add(i),this.rootNode.add(n),this.faceInfo=e,this.plane=new L.Plane,this.linesMesh=n,this.quadsMesh=i}Ar.prototype.update=function(e,t,r){var n=e.coordinateSystem,i=[n.getAxis(this.faceInfo[0]),n.getAxis(this.faceInfo[1])],a=this.linesMesh.geometry,o=this.quadsMesh.geometry;a.convertToDynamicArray(!0),o.convertToDynamicArray(!0),this._updateSplitLines(a,i,e,r),this._udpateSplitAreas(o,i,e,r),a.convertToTypedArray(),o.convertToTypedArray();var s=n.getAxis(this.faceInfo[2]);iu(this.rootNode,this.plane,s,this.faceInfo[3])};Ar.prototype._updateSplitLines=function(e,t,r,n){var i=n.getDevicePixelRatio();t.forEach(function(a,o){var s=a.model,f=t[1-o].getExtent();if(!a.scale.isBlank()){var u=s.getModel("splitLine",r.getModel("splitLine"));if(u.get("show")){var l=u.getModel("lineStyle"),c=l.get("color"),d=sn(l.get("opacity"),1),h=sn(l.get("width"),1);c=Vt(c)?c:[c];for(var v=a.getTicksCoords({tickModel:u}),p=0,m=0;m<v.length;m++){var g=v[m].coord,T=L.parseColor(c[p%c.length]);T[3]*=d;var x=[0,0,0],y=[0,0,0];x[o]=y[o]=g,x[1-o]=f[0],y[1-o]=f[1],e.addLine(x,y,T,h*i),p++}}}})};Ar.prototype._udpateSplitAreas=function(e,t,r,n){t.forEach(function(i,a){var o=i.model,s=t[1-a].getExtent();if(!i.scale.isBlank()){var f=o.getModel("splitArea",r.getModel("splitArea"));if(f.get("show")){var u=f.getModel("areaStyle"),l=u.get("color"),c=sn(u.get("opacity"),1);l=Vt(l)?l:[l];for(var d=i.getTicksCoords({tickModel:f,clamp:!0}),h=0,v=[0,0,0],p=[0,0,0],m=0;m<d.length;m++){var g=d[m].coord,T=[0,0,0],x=[0,0,0];if(T[a]=x[a]=g,T[1-a]=s[0],x[1-a]=s[1],m===0){v=T,p=x;continue}var y=L.parseColor(l[h%l.length]);y[3]*=c,e.addQuad([v,T,x,p],y),v=T,p=x,h++}}}})};var st=Be.firstNotNull,ft={x:0,y:2,z:1};function yn(e,t){var r=new L.Mesh({geometry:new Er({useNativeLine:!1}),material:t,castShadow:!1,ignorePicking:!0,renderOrder:2}),n=new ji;n.material.depthMask=!1;var i=new L.Node;i.add(r),i.add(n),this.rootNode=i,this.dim=e,this.linesMesh=r,this.labelsMesh=n,this.axisLineCoords=null,this.labelElements=[]}var Yr={x:"y",y:"x",z:"y"};yn.prototype.update=function(e,t,r){var n=e.coordinateSystem,i=n.getAxis(this.dim),a=this.linesMesh.geometry,o=this.labelsMesh.geometry;a.convertToDynamicArray(!0),o.convertToDynamicArray(!0);var s=i.model,f=i.getExtent(),I=r.getDevicePixelRatio(),u=s.getModel("axisLine",e.getModel("axisLine")),l=s.getModel("axisTick",e.getModel("axisTick")),c=s.getModel("axisLabel",e.getModel("axisLabel")),d=u.get("lineStyle.color");if(u.get("show")){var h=u.getModel("lineStyle"),v=[0,0,0],p=[0,0,0],m=ft[i.dim];v[m]=f[0],p[m]=f[1],this.axisLineCoords=[v,p];var g=L.parseColor(d),T=st(h.get("width"),1),x=st(h.get("opacity"),1);g[3]*=x,a.addLine(v,p,g,T*I)}if(l.get("show")){var y=l.getModel("lineStyle"),A=L.parseColor(st(y.get("color"),d)),T=st(y.get("width"),1);A[3]*=st(y.get("opacity"),1);for(var C=i.getTicksCoords(),B=l.get("length"),P=0;P<C.length;P++){var F=C[P].coord,v=[0,0,0],p=[0,0,0],m=ft[i.dim],H=ft[Yr[i.dim]];v[m]=p[m]=F,p[H]=B,a.addLine(v,p,A,T*I)}}this.labelElements=[];var I=r.getDevicePixelRatio();if(c.get("show"))for(var C=i.getTicksCoords(),V=s.get("data"),k=c.get("margin"),U=i.getViewLabels(),P=0;P<U.length;P++){var W=Ei(U[P].tick)?U[P].tick.value:U[P].tickValue,X=U[P].formattedLabel,K=U[P].rawLabel,F=i.dataToCoord(W),ne=[0,0,0],m=ft[i.dim],H=ft[Yr[i.dim]];ne[m]=ne[m]=F,ne[H]=k;var pe=c;V&&V[W]&&V[W].textStyle&&(pe=new _i(V[W].textStyle,c,s.ecModel));var Ee=st(pe.get("color"),d),ce=new Zr({style:Kr(pe,{text:X,fill:typeof Ee=="function"?Ee(i.type==="category"?K:i.type==="value"?W+"":W,P):Ee,verticalAlign:"top",align:"left"})}),ge=t.add(ce),he=ce.getBoundingRect();o.addSprite(ne,[he.width*I,he.height*I],ge),this.labelElements.push(ce)}if(s.get("name")){var Ae=s.getModel("nameTextStyle"),ne=[0,0,0],m=ft[i.dim],H=ft[Yr[i.dim]],De=st(Ae.get("color"),d),Ne=Ae.get("borderColor"),T=Ae.get("borderWidth");ne[m]=ne[m]=(f[0]+f[1])/2,ne[H]=s.get("nameGap");var ce=new Zr({style:Kr(Ae,{text:s.get("name"),fill:De,stroke:Ne,lineWidth:T})}),ge=t.add(ce),he=ce.getBoundingRect();o.addSprite(ne,[he.width*I,he.height*I],ge),ce.__idx=this.labelElements.length,this.nameLabelElement=ce}this.labelsMesh.material.set("textureAtlas",t.getTexture()),this.labelsMesh.material.set("uvScale",t.getCoordsScale()),a.convertToTypedArray(),o.convertToTypedArray()};yn.prototype.setSpriteAlign=function(e,t,r){for(var n=r.getDevicePixelRatio(),i=this.labelsMesh.geometry,a=0;a<this.labelElements.length;a++){var o=this.labelElements[a],s=o.getBoundingRect();i.setSpriteAlign(a,[s.width*n,s.height*n],e,t)}var f=this.nameLabelElement;if(f){var s=f.getBoundingRect();i.setSpriteAlign(f.__idx,[s.width*n,s.height*n],e,t),i.dirty()}this.textAlign=e,this.textVerticalAlign=t};var vi=Be.firstNotNull;L.Shader.import(Sf);var ut={x:0,y:2,z:1};const au=fn.extend({type:"grid3D",__ecgl__:!0,init:function(e,t){var r=[["y","z","x",-1,"left"],["y","z","x",1,"right"],["x","y","z",-1,"bottom"],["x","y","z",1,"top"],["x","z","y",-1,"far"],["x","z","y",1,"near"]],n=["x","y","z"],i=new L.Material({shader:L.createShader("ecgl.color"),depthMask:!1,transparent:!0}),a=new L.Material({shader:L.createShader("ecgl.meshLines3D"),depthMask:!1,transparent:!0});i.define("fragment","DOUBLE_SIDED"),i.define("both","VERTEX_COLOR"),this.groupGL=new L.Node,this._control=new oa({zr:t.getZr()}),this._control.init(),this._faces=r.map(function(s){var f=new Ar(s,a,i);return this.groupGL.add(f.rootNode),f},this),this._axes=n.map(function(s){var f=new yn(s,a);return this.groupGL.add(f.rootNode),f},this);var o=t.getDevicePixelRatio();this._axisLabelSurface=new nn({width:256,height:256,devicePixelRatio:o}),this._axisLabelSurface.onupdate=function(){t.getZr().refresh()},this._axisPointerLineMesh=new L.Mesh({geometry:new Er({useNativeLine:!1}),material:a,castShadow:!1,ignorePicking:!0,renderOrder:3}),this.groupGL.add(this._axisPointerLineMesh),this._axisPointerLabelsSurface=new nn({width:128,height:128,devicePixelRatio:o}),this._axisPointerLabelsMesh=new ji({ignorePicking:!0,renderOrder:4,castShadow:!1}),this._axisPointerLabelsMesh.material.set("textureAtlas",this._axisPointerLabelsSurface.getTexture()),this.groupGL.add(this._axisPointerLabelsMesh),this._lightRoot=new L.Node,this._sceneHelper=new on,this._sceneHelper.initLight(this._lightRoot)},render:function(e,t,r){this._model=e,this._api=r;var n=e.coordinateSystem;n.viewGL.add(this._lightRoot),e.get("show")?n.viewGL.add(this.groupGL):n.viewGL.remove(this.groupGL);var i=this._control;i.setViewGL(n.viewGL);var a=e.getModel("viewControl");i.setFromViewControlModel(a,0),this._axisLabelSurface.clear(),i.off("update"),e.get("show")&&(this._faces.forEach(function(o){o.update(e,t,r)},this),this._axes.forEach(function(o){o.update(e,this._axisLabelSurface,r)},this)),i.on("update",this._onCameraChange.bind(this,e,r),this),this._sceneHelper.setScene(n.viewGL.scene),this._sceneHelper.updateLight(e),n.viewGL.setPostEffect(e.getModel("postEffect"),r),n.viewGL.setTemporalSuperSampling(e.getModel("temporalSuperSampling")),this._initMouseHandler(e)},afterRender:function(e,t,r,n){var i=n.renderer;this._sceneHelper.updateAmbientCubemap(i,e,r),this._sceneHelper.updateSkybox(i,e,r)},showAxisPointer:function(e,t,r,n){this._doShowAxisPointer(),this._updateAxisPointer(n.value)},hideAxisPointer:function(e,t,r,n){this._doHideAxisPointer()},_initMouseHandler:function(e){var t=e.coordinateSystem,r=t.viewGL;e.get("show")&&e.get("axisPointer.show")?r.on("mousemove",this._updateAxisPointerOnMousePosition,this):r.off("mousemove",this._updateAxisPointerOnMousePosition)},_updateAxisPointerOnMousePosition:function(e){if(!e.target){for(var t=this._model,r=t.coordinateSystem,n=r.viewGL,i=n.castRay(e.offsetX,e.offsetY,new L.Ray),a,o=0;o<this._faces.length;o++){var s=this._faces[o];if(!s.rootNode.invisible){s.plane.normal.dot(n.camera.worldTransform.z)<0&&s.plane.normal.negate();var f=i.intersectPlane(s.plane);if(f){var u=r.getAxis(s.faceInfo[0]),l=r.getAxis(s.faceInfo[1]),c=ut[s.faceInfo[0]],d=ut[s.faceInfo[1]];u.contain(f.array[c])&&l.contain(f.array[d])&&(a=f)}}}if(a){var h=r.pointToData(a.array,[],!0);this._updateAxisPointer(h),this._doShowAxisPointer()}else this._doHideAxisPointer()}},_onCameraChange:function(e,t){e.get("show")&&(this._updateFaceVisibility(),this._updateAxisLinePosition());var r=this._control;t.dispatchAction({type:"grid3DChangeCamera",alpha:r.getAlpha(),beta:r.getBeta(),distance:r.getDistance(),center:r.getCenter(),from:this.uid,grid3DId:e.id})},_updateFaceVisibility:function(){var e=this._control.getCamera(),t=new L.Vector3;e.update();for(var r=0;r<this._faces.length/2;r++){for(var n=[],i=0;i<2;i++){var a=this._faces[r*2+i];a.rootNode.getWorldPosition(t),t.transformMat4(e.viewMatrix),n[i]=t.z}var o=n[0]>n[1]?0:1,s=this._faces[r*2+o],f=this._faces[r*2+1-o];s.rootNode.invisible=!0,f.rootNode.invisible=!1}},_updateAxisLinePosition:function(){var e=this._model.coordinateSystem,t=e.getAxis("x"),r=e.getAxis("y"),n=e.getAxis("z"),i=n.getExtentMax(),a=n.getExtentMin(),o=t.getExtentMin(),s=t.getExtentMax(),f=r.getExtentMax(),u=r.getExtentMin(),l=this._axes[0].rootNode,c=this._axes[1].rootNode,d=this._axes[2].rootNode,h=this._faces,v=h[4].rootNode.invisible?u:f,p=h[2].rootNode.invisible?i:a,m=h[0].rootNode.invisible?o:s,g=h[2].rootNode.invisible?i:a,T=h[0].rootNode.invisible?s:o,x=h[4].rootNode.invisible?u:f;l.rotation.identity(),c.rotation.identity(),d.rotation.identity(),h[4].rootNode.invisible&&(this._axes[0].flipped=!0,l.rotation.rotateX(Math.PI)),h[0].rootNode.invisible&&(this._axes[1].flipped=!0,c.rotation.rotateZ(Math.PI)),h[4].rootNode.invisible&&(this._axes[2].flipped=!0,d.rotation.rotateY(Math.PI)),l.position.set(0,p,v),c.position.set(m,g,0),d.position.set(T,0,x),l.update(),c.update(),d.update(),this._updateAxisLabelAlign()},_updateAxisLabelAlign:function(){var e=this._control.getCamera(),t=[new L.Vector4,new L.Vector4],r=new L.Vector4;this.groupGL.getWorldPosition(r),r.w=1,r.transformMat4(e.viewMatrix).transformMat4(e.projectionMatrix),r.x/=r.w,r.y/=r.w,this._axes.forEach(function(n){var i=n.axisLineCoords;n.labelsMesh.geometry;for(var a=0;a<t.length;a++)t[a].setArray(i[a]),t[a].w=1,t[a].transformMat4(n.rootNode.worldTransform).transformMat4(e.viewMatrix).transformMat4(e.projectionMatrix),t[a].x/=t[a].w,t[a].y/=t[a].w;var o=t[1].x-t[0].x,s=t[1].y-t[0].y,f=(t[1].x+t[0].x)/2,u=(t[1].y+t[0].y)/2,l,c;Math.abs(s/o)<.5?(l="center",c=u>r.y?"bottom":"top"):(c="middle",l=f>r.x?"left":"right"),n.setSpriteAlign(l,c,this._api)},this)},_doShowAxisPointer:function(){this._axisPointerLineMesh.invisible&&(this._axisPointerLineMesh.invisible=!1,this._axisPointerLabelsMesh.invisible=!1,this._api.getZr().refresh())},_doHideAxisPointer:function(){this._axisPointerLineMesh.invisible||(this._axisPointerLineMesh.invisible=!0,this._axisPointerLabelsMesh.invisible=!0,this._api.getZr().refresh())},_updateAxisPointer:function(e){var t=this._model.coordinateSystem,r=t.dataToPoint(e),n=this._axisPointerLineMesh,i=n.geometry,a=this._model.getModel("axisPointer"),o=this._api.getDevicePixelRatio();i.convertToDynamicArray(!0);function s(P){return Be.firstNotNull(P.model.get("axisPointer.show"),a.get("show"))}function f(P){var F=P.model.getModel("axisPointer",a),H=F.getModel("lineStyle"),I=L.parseColor(H.get("color")),V=vi(H.get("width"),1),k=vi(H.get("opacity"),1);return I[3]*=k,{color:I,lineWidth:V}}for(var u=0;u<this._faces.length;u++){var l=this._faces[u];if(!l.rootNode.invisible){for(var c=l.faceInfo,d=c[3]<0?t.getAxis(c[2]).getExtentMin():t.getAxis(c[2]).getExtentMax(),h=ut[c[2]],v=0;v<2;v++){var p=c[v],m=c[1-v],g=t.getAxis(p),T=t.getAxis(m);if(s(g)){var x=[0,0,0],y=[0,0,0],A=ut[p],C=ut[m];x[A]=y[A]=r[A],x[h]=y[h]=d,x[C]=T.getExtentMin(),y[C]=T.getExtentMax();var B=f(g);i.addLine(x,y,B.color,B.lineWidth*o)}}if(s(t.getAxis(c[2]))){var x=r.slice(),y=r.slice();y[h]=d;var B=f(t.getAxis(c[2]));i.addLine(x,y,B.color,B.lineWidth*o)}}}i.convertToTypedArray(),this._updateAxisPointerLabelsMesh(e),this._api.getZr().refresh()},_updateAxisPointerLabelsMesh:function(e){var t=this._model,r=this._axisPointerLabelsMesh,n=this._axisPointerLabelsSurface,i=t.coordinateSystem,a=t.getModel("axisPointer");r.geometry.convertToDynamicArray(!0),n.clear();var o={x:"y",y:"x",z:"y"};this._axes.forEach(function(s,f){var u=i.getAxis(s.dim),l=u.model,c=l.getModel("axisPointer",a),d=c.getModel("label"),h=c.get("lineStyle.color");if(!(!d.get("show")||!c.get("show"))){var v=e[f],p=d.get("formatter"),m=u.scale.getLabel({value:v});if(p!=null)m=p(m,e);else if(u.scale.type==="interval"||u.scale.type==="log"){var g=io(u.scale.getTicks()[0]);m=v.toFixed(g+2)}var T=d.get("color"),x=new Zr({style:Kr(d,{text:m,fill:T||h,align:"left",verticalAlign:"top"})}),y=n.add(x),A=x.getBoundingRect(),C=this._api.getDevicePixelRatio(),B=s.rootNode.position.toArray(),P=ut[o[s.dim]];B[P]+=(s.flipped?-1:1)*d.get("margin"),B[ut[s.dim]]=u.dataToCoord(e[f]),r.geometry.addSprite(B,[A.width*C,A.height*C],y,s.textAlign,s.textVerticalAlign)}},this),n.getZr().refreshImmediately(),r.material.set("uvScale",n.getCoordsScale()),r.geometry.convertToTypedArray()},dispose:function(){this.groupGL.removeAll(),this._control.dispose(),this._axisLabelSurface.dispose(),this._axisPointerLabelsSurface.dispose()}});function Yt(e){Si.call(this,e),this.type="cartesian3D",this.dimensions=["x","y","z"],this.size=[0,0,0]}Yt.prototype={constructor:Yt,model:null,containPoint:function(e){return this.getAxis("x").contain(e[0])&&this.getAxis("y").contain(e[2])&&this.getAxis("z").contain(e[1])},containData:function(e){return this.getAxis("x").containData(e[0])&&this.getAxis("y").containData(e[1])&&this.getAxis("z").containData(e[2])},dataToPoint:function(e,t,r){return t=t||[],t[0]=this.getAxis("x").dataToCoord(e[0],r),t[2]=this.getAxis("y").dataToCoord(e[1],r),t[1]=this.getAxis("z").dataToCoord(e[2],r),t},pointToData:function(e,t,r){return t=t||[],t[0]=this.getAxis("x").coordToData(e[0],r),t[1]=this.getAxis("y").coordToData(e[2],r),t[2]=this.getAxis("z").coordToData(e[1],r),t}};wi(Yt,Si);function gr(e,t,r){ln.call(this,e,t,r)}gr.prototype={constructor:gr,getExtentMin:function(){var e=this._extent;return Math.min(e[0],e[1])},getExtentMax:function(){var e=this._extent;return Math.max(e[0],e[1])},calculateCategoryInterval:function(){return Math.floor(this.scale.count()/8)}};wi(gr,ln);function ou(e,t){var r=e.getBoxLayoutParams(),n=ao(r,{width:t.getWidth(),height:t.getHeight()});n.y=t.getHeight()-n.y-n.height,this.viewGL.setViewport(n.x,n.y,n.width,n.height,t.getDevicePixelRatio());var i=e.get("boxWidth"),a=e.get("boxHeight"),o=e.get("boxDepth");this.getAxis("x").setExtent(-i/2,i/2),this.getAxis("y").setExtent(o/2,-o/2),this.getAxis("z").setExtent(-a/2,a/2),this.size=[i,a,o]}function su(e,t){var r={};function n(i,a){r[i]=r[i]||[1/0,-1/0],r[i][0]=Math.min(a[0],r[i][0]),r[i][1]=Math.max(a[1],r[i][1])}e.eachSeries(function(i){if(i.coordinateSystem===this){var a=i.getData();["x","y","z"].forEach(function(o){a.mapDimensionsAll(o,!0).forEach(function(s){n(o,a.getDataExtent(s,!0))})})}},this),["xAxis3D","yAxis3D","zAxis3D"].forEach(function(i){e.eachComponent(i,function(a){var o=i.charAt(0),s=a.getReferringComponents("grid3D").models[0],f=s.coordinateSystem;if(f===this){var u=f.getAxis(o);if(!u){var l=wo(r[o]||[1/0,-1/0],a);u=new gr(o,l),u.type=a.get("type");var c=u.type==="category";u.onBand=c&&a.get("boundaryGap"),u.inverse=a.get("inverse"),a.axis=u,u.model=a,u.getLabelModel=function(){return a.getModel("axisLabel",s.getModel("axisLabel"))},u.getTickModel=function(){return a.getModel("axisTick",s.getModel("axisTick"))},f.addAxis(u)}}},this)},this),this.resize(this.model,t)}var fu={dimensions:Yt.prototype.dimensions,create:function(e,t){var r=[];e.eachComponent("grid3D",function(a){a.__viewGL=a.__viewGL||new se;var o=new Yt;o.model=a,o.viewGL=a.__viewGL,a.coordinateSystem=o,r.push(o),o.resize=ou,o.update=su});var n=["xAxis3D","yAxis3D","zAxis3D"];function i(a,o){return n.map(function(s){var f=a.getReferringComponents(s).models[0];return f==null&&(f=o.getComponent(s)),f})}return e.eachSeries(function(a){if(a.get("coordinateSystem")==="cartesian3D"){var o=a.getReferringComponents("grid3D").models[0];if(o==null){var s=i(a,e),o=s[0].getCoordSysModel();s.forEach(function(l){l.getCoordSysModel()})}var f=o.coordinateSystem;a.coordinateSystem=f}}),r}},fa=yr.extend({type:"cartesian3DAxis",axis:null,getCoordSysModel:function(){return this.ecModel.queryComponents({mainType:"grid3D",index:this.option.gridIndex,id:this.option.gridId})[0]}});Ao(fa);var ua={show:!0,grid3DIndex:0,inverse:!1,name:"",nameLocation:"middle",nameTextStyle:{fontSize:16},nameGap:20,axisPointer:{},axisLine:{},axisTick:{},axisLabel:{},splitArea:{}},uu=rt({boundaryGap:!0,axisTick:{alignWithLabel:!1,interval:"auto"},axisLabel:{interval:"auto"},axisPointer:{label:{show:!1}}},ua),xn=rt({boundaryGap:[0,0],splitNumber:5,axisPointer:{label:{}}},ua),lu=Zt({scale:!0,min:"dataMin",max:"dataMax"},xn),la=Zt({logBase:10},xn);la.scale=!0;const cu={categoryAxis3D:uu,valueAxis3D:xn,timeAxis3D:lu,logAxis3D:la};var hu=["value","category","time","log"];function du(e,t,r,n,i){hu.forEach(function(a){var o=r.extend({type:t+"Axis3D."+a,__ordinalMeta:null,mergeDefaultAndTheme:function(s,f){var u=f.getTheme();rt(s,u.get(a+"Axis3D")),rt(s,this.getDefaultOption()),s.type=n(t,s)},optionUpdated:function(){var s=this.option;s.type==="category"&&(this.__ordinalMeta=So.createByAxisModel(this))},getCategories:function(){if(this.option.type==="category")return this.__ordinalMeta.categories},getOrdinalMeta:function(){return this.__ordinalMeta},defaultOption:rt(oo(cu[a+"Axis3D"]),i||{},!0)});e.registerComponentModel(o)}),e.registerSubTypeDefaulter(t+"Axis3D",so(n,t))}function vu(e,t){return t.type||(t.data?"category":"value")}function Su(e){e.registerComponentModel(wr),e.registerComponentView(au),e.registerCoordinateSystem("grid3D",fu),["x","y","z"].forEach(function(t){du(e,t,fa,vu,{name:t.toUpperCase()});const r=e.ComponentView.extend({type:t+"Axis3D"});e.registerComponentView(r)}),e.registerAction({type:"grid3DChangeCamera",event:"grid3dcamerachanged",update:"series:updateCamera"},function(t,r){r.eachComponent({mainType:"grid3D",query:t},function(n){n.setView(t)})}),e.registerAction({type:"grid3DShowAxisPointer",event:"grid3dshowaxispointer",update:"grid3D:showAxisPointer"},function(t,r){}),e.registerAction({type:"grid3DHideAxisPointer",event:"grid3dhideaxispointer",update:"grid3D:hideAxisPointer"},function(t,r){})}export{re as G,ji as L,D as M,Wi as P,E as V,nn as Z,Eu as a,Ef as b,Au as c,L as d,mn as e,wu as f,Vi as g,xu as h,Su as i,Tu as j,Be as r};
