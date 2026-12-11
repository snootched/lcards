import{f as j,c as U,P as B,g as F,d as f,r as W,b as E,a as V,M as O,h as q,j as H,i as Y}from"./install.eDhvPY33.js";import{f as X,L as Q}from"./LabelsBuilder.CPO7HhdJ.js";import{bv as $,g as J,ap as K,cM as tt,cf as et,by as it,I as rt,bz as at}from"./extension.66ST5KiX.js";import{i as nt}from"./installVisualMapContinuous.DaXQNjMh.js";import"./createDimensions.ByK0usyb.js";import"./SeriesDataSchema.Bljp7BG-.js";import"./installCanvasRenderer.vJqSRGni.js";import"./createSeriesData.CamSUkX1.js";import"./dataStackHelper.-lHu8Pt9.js";import"./scaleRawExtentInfo.DTKpoIM2.js";import"./axisBand.59XLcKZH.js";import"./Axis.CeQPsuKF.js";import"./axisNiceTicks.CGWeYtGH.js";import"./labelGuideHelper.98PrCXAQ.js";import"./labelLayoutHelper.Dt25cq3l.js";import"./installCommon.DJ6cp9Bh.js";import"./VisualMapping.DQU-48QC.js";const ot=$.extend({type:"series.scatter3D",dependencies:["globe","grid3D","geo3D"],visualStyleAccessPath:"itemStyle",hasSymbolVisual:!0,getInitialData:function(t,r){return U(this)},getFormattedLabel:function(t,r,a,e){var i=X.getFormattedLabel(this,t,r,a,e);if(i==null){var n=this.getData(),o=n.dimensions[n.dimensions.length-1];i=n.get(o,t)}return i},formatTooltip:function(t){return j(this,t)},defaultOption:{coordinateSystem:"cartesian3D",zlevel:-10,progressive:1e5,progressiveThreshold:1e5,grid3DIndex:0,globeIndex:0,symbol:"circle",symbolSize:10,blendMode:"source-over",label:{show:!1,position:"right",distance:5,textStyle:{fontSize:14,color:"#000",backgroundColor:"rgba(255,255,255,0.7)",padding:3,borderRadius:3}},itemStyle:{opacity:.8},emphasis:{label:{show:!0}},animationDurationUpdate:500}});function I(t,e,a){var e=e||document.createElement("canvas");e.width=t,e.height=t;var i=e.getContext("2d");return a&&a(i),e}function st(t,r,a,e){J(r)||(r=[r,r]);var i=w.getMarginByStyle(a),n=r[0]+i.left+i.right,o=r[1]+i.top+i.bottom,s=K(t,0,0,r[0],r[1]),h=Math.max(n,o);s.x=i.left,s.y=i.top,n>o?s.y+=(h-o)/2:s.x+=(h-n)/2;var u=s.getBoundingRect();return s.x-=u.x,s.y-=u.y,s.setStyle(a),s.update(),s.__size=h,s}function ht(t,r,a){var e=r.width,i=r.height,n=t.canvas.width,o=t.canvas.height,s=e/n,h=i/o;function u(d){return d<128?1:-1}function l(d,_){var C=1/0;d=Math.floor(d*s),_=Math.floor(_*h);for(var p=_*e+d,y=r.data[p*4],x=u(y),m=Math.max(_-a,0);m<Math.min(_+a,i);m++)for(var L=Math.max(d-a,0);L<Math.min(d+a,e);L++){var p=m*e+L,T=r.data[p*4],Z=u(T),z=L-d,P=m-_;if(x!==Z){var N=z*z+P*P;N<C&&(C=N)}}return x*Math.sqrt(C)}for(var v=t.createImageData(n,o),D=0;D<o;D++)for(var S=0;S<n;S++){var b=l(S,D),c=b/a*.5+.5,g=(D*n+S)*4;v.data[g++]=(1-c)*255,v.data[g++]=(1-c)*255,v.data[g++]=(1-c)*255,v.data[g++]=255}return v}var w={getMarginByStyle:function(t){var r=t.minMargin||0,a=0;t.stroke&&t.stroke!=="none"&&(a=t.lineWidth==null?1:t.lineWidth);var e=t.shadowBlur||0,i=t.shadowOffsetX||0,n=t.shadowOffsetY||0,o={};return o.left=Math.max(a/2,-i+e,r),o.right=Math.max(a/2,i+e,r),o.top=Math.max(a/2,-n+e,r),o.bottom=Math.max(a/2,n+e,r),o},createSymbolSprite:function(t,r,a,e){var i=st(t,r,a),n=w.getMarginByStyle(a);return{image:I(i.__size,e,function(o){tt(o,i)}),margin:n}},createSDFFromCanvas:function(t,r,a,e){return I(r,e,function(i){var n=t.getContext("2d"),o=n.getImageData(0,0,t.width,t.height);i.putImageData(ht(i,o,a),0,0)})},createSimpleSprite:function(t,r){return I(t,r,function(a){var e=t/2;a.beginPath(),a.arc(e,e,60,0,Math.PI*2,!1),a.closePath();var i=a.createRadialGradient(e,e,0,e,e,e);i.addColorStop(0,"rgba(255, 255, 255, 1)"),i.addColorStop(.5,"rgba(255, 255, 255, 0.5)"),i.addColorStop(1,"rgba(255, 255, 255, 0)"),a.fillStyle=i,a.fill()})}},R=F.vec3;const lt={needsSortVertices:function(){return this.sortVertices},needsSortVerticesProgressively:function(){return this.needsSortVertices()&&this.vertexCount>=2e4},doSortVertices:function(t,r){var a=this.indices,e=R.create();if(!a){a=this.indices=this.vertexCount>65535?new Uint32Array(this.vertexCount):new Uint16Array(this.vertexCount);for(var i=0;i<a.length;i++)a[i]=i}if(r===0){var n=this.attributes.position,t=t.array,o=0;(!this._zList||this._zList.length!==this.vertexCount)&&(this._zList=new Float32Array(this.vertexCount));for(var s,i=0;i<this.vertexCount;i++){n.get(i,e);var h=R.sqrDist(e,t);isNaN(h)&&(h=1e7,o++),i===0?(s=h,h=0):h=h-s,this._zList[i]=h}this._noneCount=o}if(this.vertexCount<2e4)r===0&&this._simpleSort(this._noneCount/this.vertexCount>.05);else for(var i=0;i<3;i++)this._progressiveQuickSort(r*3+i);this.dirtyIndices()},_simpleSort:function(t){var r=this._zList,a=this.indices;function e(i,n){return r[n]-r[i]}t?Array.prototype.sort.call(a,e):B.sort(a,e,0,a.length-1)},_progressiveQuickSort:function(t){var r=this._zList,a=this.indices;this._quickSort=this._quickSort||new B,this._quickSort.step(a,function(e,i){return r[i]-r[e]},t)}},ut=`@export ecgl.sdfSprite.vertex

uniform mat4 worldViewProjection : WORLDVIEWPROJECTION;
uniform float elapsedTime : 0;

attribute vec3 position : POSITION;

#ifdef VERTEX_SIZE
attribute float size;
#else
uniform float u_Size;
#endif

#ifdef VERTEX_COLOR
attribute vec4 a_FillColor: COLOR;
varying vec4 v_Color;
#endif

#ifdef VERTEX_ANIMATION
attribute vec3 prevPosition;
attribute float prevSize;
uniform float percent : 1.0;
#endif


#ifdef POSITIONTEXTURE_ENABLED
uniform sampler2D positionTexture;
#endif

varying float v_Size;

void main()
{

#ifdef POSITIONTEXTURE_ENABLED
 gl_Position = worldViewProjection * vec4(texture2D(positionTexture, position.xy).xy, -10.0, 1.0);
#else

 #ifdef VERTEX_ANIMATION
 vec3 pos = mix(prevPosition, position, percent);
 #else
 vec3 pos = position;
 #endif
 gl_Position = worldViewProjection * vec4(pos, 1.0);
#endif

#ifdef VERTEX_SIZE
#ifdef VERTEX_ANIMATION
 v_Size = mix(prevSize, size, percent);
#else
 v_Size = size;
#endif
#else
 v_Size = u_Size;
#endif

#ifdef VERTEX_COLOR
 v_Color = a_FillColor;
 #endif

 gl_PointSize = v_Size;
}

@end

@export ecgl.sdfSprite.fragment

uniform vec4 color: [1, 1, 1, 1];
uniform vec4 strokeColor: [1, 1, 1, 1];
uniform float smoothing: 0.07;

uniform float lineWidth: 0.0;

#ifdef VERTEX_COLOR
varying vec4 v_Color;
#endif

varying float v_Size;

uniform sampler2D sprite;

@import clay.util.srgb

void main()
{
 gl_FragColor = color;

 vec4 _strokeColor = strokeColor;

#ifdef VERTEX_COLOR
 gl_FragColor *= v_Color;
 #endif

#ifdef SPRITE_ENABLED
 float d = texture2D(sprite, gl_PointCoord).r;
 gl_FragColor.a *= smoothstep(0.5 - smoothing, 0.5 + smoothing, d);

 if (lineWidth > 0.0) {
 float sLineWidth = lineWidth / 2.0;

 float outlineMaxValue0 = 0.5 + sLineWidth;
 float outlineMaxValue1 = 0.5 + sLineWidth + smoothing;
 float outlineMinValue0 = 0.5 - sLineWidth - smoothing;
 float outlineMinValue1 = 0.5 - sLineWidth;

 if (d <= outlineMaxValue1 && d >= outlineMinValue0) {
 float a = _strokeColor.a;
 if (d <= outlineMinValue1) {
 a = a * smoothstep(outlineMinValue0, outlineMinValue1, d);
 }
 else {
 a = a * smoothstep(outlineMaxValue1, outlineMaxValue0, d);
 }
 gl_FragColor.rgb = mix(gl_FragColor.rgb * gl_FragColor.a, _strokeColor.rgb, a);
 gl_FragColor.a = gl_FragColor.a * (1.0 - a) + a;
 }
 }
#endif

#ifdef SRGB_DECODE
 gl_FragColor = sRGBToLinear(gl_FragColor);
#endif
}
@end`;var A=F.vec4;f.Shader.import(ut);var vt=f.Mesh.extend(function(){var t=new f.Geometry({dynamic:!0,attributes:{color:new f.Geometry.Attribute("color","float",4,"COLOR"),position:new f.Geometry.Attribute("position","float",3,"POSITION"),size:new f.Geometry.Attribute("size","float",1),prevPosition:new f.Geometry.Attribute("prevPosition","float",3),prevSize:new f.Geometry.Attribute("prevSize","float",1)}});Object.assign(t,lt);var r=new f.Material({shader:f.createShader("ecgl.sdfSprite"),transparent:!0,depthMask:!1});r.enableTexture("sprite"),r.define("both","VERTEX_COLOR"),r.define("both","VERTEX_SIZE");var a=new f.Texture2D({image:document.createElement("canvas"),flipY:!1});return r.set("sprite",a),t.pick=this._pick.bind(this),{geometry:t,material:r,mode:f.Mesh.POINTS,sizeScale:1}},{_pick:function(t,r,a,e,i,n){var o=this._positionNDC;if(o)for(var s=a.viewport,h=2/s.width,u=2/s.height,l=this.geometry.vertexCount-1;l>=0;l--){var v;this.geometry.indices?v=this.geometry.indices[l]:v=l;var D=o[v*2],S=o[v*2+1],b=this.geometry.attributes.size.get(v)/this.sizeScale,c=b/2;if(t>D-c*h&&t<D+c*h&&r>S-c*u&&r<S+c*u){var g=new f.Vector3,d=new f.Vector3;this.geometry.attributes.position.get(v,g.array),f.Vector3.transformMat4(d,g,this.worldTransform),n.push({vertexIndex:v,point:g,pointWorld:d,target:this,distance:d.distance(e.getWorldPosition())})}}},updateNDCPosition:function(t,r,a){var e=this._positionNDC,i=this.geometry;(!e||e.length/2!==i.vertexCount)&&(e=this._positionNDC=new Float32Array(i.vertexCount*2));for(var n=A.create(),o=0;o<i.vertexCount;o++)i.attributes.position.get(o,n),n[3]=1,A.transformMat4(n,n,t.array),A.scale(n,n,1/n[3]),e[o*2]=n[0],e[o*2+1]=n[1]}}),G=20,k=-10;function ft(t,r){return t&&r&&t[0]===r[0]&&t[1]===r[1]}function M(t,r){this.rootNode=new f.Node,this.is2D=t,this._labelsBuilder=new Q(256,256,r),this._labelsBuilder.getMesh().renderOrder=100,this.rootNode.add(this._labelsBuilder.getMesh()),this._api=r,this._spriteImageCanvas=document.createElement("canvas"),this._startDataIndex=0,this._endDataIndex=0,this._sizeScale=1}M.prototype={constructor:M,highlightOnMouseover:!0,update:function(t,r,a,e,i){var n=this._prevMesh;this._prevMesh=this._mesh,this._mesh=n;var o=t.getData();if(e==null&&(e=0),i==null&&(i=o.count()),this._startDataIndex=e,this._endDataIndex=i-1,!this._mesh){var s=this._prevMesh&&this._prevMesh.material;this._mesh=new vt({renderOrder:10,frustumCulling:!1}),s&&(this._mesh.material=s)}var s=this._mesh.material,h=this._mesh.geometry,u=h.attributes;this.rootNode.remove(this._prevMesh),this.rootNode.add(this._mesh),this._setPositionTextureToMesh(this._mesh,this._positionTexture);var l=this._getSymbolInfo(t,e,i),v=a.getDevicePixelRatio(),D=t.getModel("itemStyle").getItemStyle(),S=t.get("large"),b=1;l.maxSize>2?(b=this._updateSymbolSprite(t,D,l,v),s.enableTexture("sprite")):s.disableTexture("sprite"),u.position.init(i-e);var c=[];if(S){s.undefine("VERTEX_SIZE"),s.undefine("VERTEX_COLOR");var g=q(o),d=H(o);f.parseColor(g,c),c[3]*=d,s.set({color:c,u_Size:l.maxSize*this._sizeScale})}else s.set({color:[1,1,1,1]}),s.define("VERTEX_SIZE"),s.define("VERTEX_COLOR"),u.size.init(i-e),u.color.init(i-e),this._originalOpacity=new Float32Array(i-e);for(var _=o.getLayout("points"),C=u.position.value,p=0;p<i-e;p++){var y=p*3,x=p*2;if(this.is2D?(C[y]=_[x],C[y+1]=_[x+1],C[y+2]=k):(C[y]=_[y],C[y+1]=_[y+1],C[y+2]=_[y+2]),!S){var g=E(o,p),d=V(o,p);f.parseColor(g,c),c[3]*=d,u.color.set(p,c),c[3]<.99;var m=o.getItemVisual(p,"symbolSize");m=m instanceof Array?Math.max(m[0],m[1]):m,isNaN(m)&&(m=0),u.size.value[p]=m*b*this._sizeScale,this._originalOpacity[p]=c[3]}}this._mesh.sizeScale=b,h.updateBoundingBox(),h.dirty(),this._updateMaterial(t,D);var L=t.coordinateSystem;if(L&&L.viewGL){var T=L.viewGL.isLinearSpace()?"define":"undefine";s[T]("fragment","SRGB_DECODE")}S||this._updateLabelBuilder(t,e,i),this._updateHandler(t,r,a),this._updateAnimation(t),this._api=a},getPointsMesh:function(){return this._mesh},updateLabels:function(t){this._labelsBuilder.updateLabels(t)},hideLabels:function(){this.rootNode.remove(this._labelsBuilder.getMesh())},showLabels:function(){this.rootNode.add(this._labelsBuilder.getMesh())},dispose:function(){this._labelsBuilder.dispose()},_updateSymbolSprite:function(t,r,a,e){a.maxSize=Math.min(a.maxSize*2,200);var i=[];return a.aspect>1?(i[0]=a.maxSize,i[1]=a.maxSize/a.aspect):(i[1]=a.maxSize,i[0]=a.maxSize*a.aspect),i[0]=i[0]||1,i[1]=i[1]||1,(this._symbolType!==a.type||!ft(this._symbolSize,i)||this._lineWidth!==r.lineWidth)&&(w.createSymbolSprite(a.type,i,{fill:"#fff",lineWidth:r.lineWidth,stroke:"transparent",shadowColor:"transparent",minMargin:Math.min(i[0]/2,10)},this._spriteImageCanvas),w.createSDFFromCanvas(this._spriteImageCanvas,Math.min(this._spriteImageCanvas.width,32),G,this._mesh.material.get("sprite").image),this._symbolType=a.type,this._symbolSize=i,this._lineWidth=r.lineWidth),this._spriteImageCanvas.width/a.maxSize*e},_updateMaterial:function(t,r){var a=t.get("blendMode")==="lighter"?f.additiveBlend:null,e=this._mesh.material;e.blend=a,e.set("lineWidth",r.lineWidth/G);var i=f.parseColor(r.stroke);e.set("strokeColor",i),e.transparent=!0,e.depthMask=!1,e.depthTest=!this.is2D,e.sortVertices=!this.is2D},_updateLabelBuilder:function(t,o,a){var e=t.getData(),i=this._mesh.geometry,n=i.attributes.position.value,o=this._startDataIndex,s=this._mesh.sizeScale;this._labelsBuilder.updateData(e,o,a),this._labelsBuilder.getLabelPosition=function(h,u,l){var v=(h-o)*3;return[n[v],n[v+1],n[v+2]]},this._labelsBuilder.getLabelDistance=function(h,u,l){var v=i.attributes.size.get(h-o)/s;return v/2+l},this._labelsBuilder.updateLabels()},_updateAnimation:function(t){f.updateVertexAnimation([["prevPosition","position"],["prevSize","size"]],this._prevMesh,this._mesh,t)},_updateHandler:function(t,r,a){var e=t.getData(),i=this._mesh,n=this,o=-1,s=t.coordinateSystem&&t.coordinateSystem.type==="cartesian3D",h;s&&(h=t.coordinateSystem.model),i.seriesIndex=t.seriesIndex,i.off("mousemove"),i.off("mouseout"),i.on("mousemove",function(u){var l=u.vertexIndex+n._startDataIndex;l!==o&&(this.highlightOnMouseover&&(this.downplay(e,o),this.highlight(e,l),this._labelsBuilder.updateLabels([l])),s&&a.dispatchAction({type:"grid3DShowAxisPointer",value:[e.get(t.coordDimToDataDim("x")[0],l),e.get(t.coordDimToDataDim("y")[0],l),e.get(t.coordDimToDataDim("z")[0],l)],grid3DIndex:h.componentIndex})),i.dataIndex=l,o=l},this),i.on("mouseout",function(u){var l=u.vertexIndex+n._startDataIndex;this.highlightOnMouseover&&(this.downplay(e,l),this._labelsBuilder.updateLabels()),o=-1,i.dataIndex=-1,s&&a.dispatchAction({type:"grid3DHideAxisPointer",grid3DIndex:h.componentIndex})},this)},updateLayout:function(t,r,a){var e=t.getData();if(this._mesh){var i=this._mesh.geometry.attributes.position.value,n=e.getLayout("points");if(this.is2D)for(var o=0;o<n.length/2;o++){var s=o*3,h=o*2;i[s]=n[h],i[s+1]=n[h+1],i[s+2]=k}else for(var o=0;o<n.length;o++)i[o]=n[o];this._mesh.geometry.dirty(),a.getZr().refresh()}},updateView:function(t){if(this._mesh){var r=new O;O.mul(r,t.viewMatrix,this._mesh.worldTransform),O.mul(r,t.projectionMatrix,r),this._mesh.updateNDCPosition(r,this.is2D,this._api)}},highlight:function(t,r){if(!(r>this._endDataIndex||r<this._startDataIndex)){var a=t.getItemModel(r),e=a.getModel("emphasis.itemStyle"),i=e.get("color"),n=e.get("opacity");if(i==null){var o=E(t,r);i=et(o,-.4)}n==null&&(n=V(t,r));var s=f.parseColor(i);s[3]*=n,this._mesh.geometry.attributes.color.set(r-this._startDataIndex,s),this._mesh.geometry.dirtyAttribute("color"),this._api.getZr().refresh()}},downplay:function(t,r){if(!(r>this._endDataIndex||r<this._startDataIndex)){var a=E(t,r),e=V(t,r),i=f.parseColor(a);i[3]*=e,this._mesh.geometry.attributes.color.set(r-this._startDataIndex,i),this._mesh.geometry.dirtyAttribute("color"),this._api.getZr().refresh()}},fadeOutAll:function(t){if(this._originalOpacity){for(var r=this._mesh.geometry,a=0;a<r.vertexCount;a++){var e=this._originalOpacity[a]*t;r.attributes.color.value[a*4+3]=e}r.dirtyAttribute("color"),this._api.getZr().refresh()}},fadeInAll:function(){this.fadeOutAll(1)},setPositionTexture:function(t){this._mesh&&this._setPositionTextureToMesh(this._mesh,t),this._positionTexture=t},removePositionTexture:function(){this._positionTexture=null,this._mesh&&this._setPositionTextureToMesh(this._mesh,null)},setSizeScale:function(t){if(t!==this._sizeScale){if(this._mesh){var r=this._mesh.material.get("u_Size");this._mesh.material.set("u_Size",r/this._sizeScale*t);var a=this._mesh.geometry.attributes;if(a.size.value)for(var e=0;e<a.size.value.length;e++)a.size.value[e]=a.size.value[e]/this._sizeScale*t}this._sizeScale=t}},_setPositionTextureToMesh:function(t,r){r&&t.material.set("positionTexture",r),t.material[r?"enableTexture":"disableTexture"]("positionTexture")},_getSymbolInfo:function(t,r,a){if(t.get("large")){var e=W.firstNotNull(t.get("symbolSize"),1),s,n;return e instanceof Array?(s=Math.max(e[0],e[1]),n=e[0]/e[1]):(s=e,n=1),{maxSize:e,type:t.get("symbol"),aspect:n}}for(var i=t.getData(),n,o=i.getItemVisual(0,"symbol")||"circle",s=0,h=r;h<a;h++){var e=i.getItemVisual(h,"symbolSize"),u=i.getItemVisual(h,"symbol"),l;if(e instanceof Array)l=e[0]/e[1],s=Math.max(Math.max(e[0],e[1]),s);else{if(isNaN(e))continue;l=1,s=Math.max(e,s)}o=u,n=l}return{maxSize:s,type:o,aspect:n}}};const ct=it.extend({type:"scatter3D",hasSymbolVisual:!0,__ecgl__:!0,init:function(t,r){this.groupGL=new f.Node,this._pointsBuilderList=[],this._currentStep=0},render:function(t,r,a){if(this.groupGL.removeAll(),!!t.getData().count()){var e=t.coordinateSystem;if(e&&e.viewGL){e.viewGL.add(this.groupGL),this._camera=e.viewGL.camera;var i=this._pointsBuilderList[0];i||(i=this._pointsBuilderList[0]=new M(!1,a)),this._pointsBuilderList.length=1,this.groupGL.add(i.rootNode),i.update(t,r,a),i.updateView(e.viewGL.camera)}}},incrementalPrepareRender:function(t,r,a){var e=t.coordinateSystem;e&&e.viewGL&&(e.viewGL.add(this.groupGL),this._camera=e.viewGL.camera),this.groupGL.removeAll(),this._currentStep=0},incrementalRender:function(t,r,a,e){if(!(t.end<=t.start)){var i=this._pointsBuilderList[this._currentStep];i||(i=new M(!1,e),this._pointsBuilderList[this._currentStep]=i),this.groupGL.add(i.rootNode),i.update(r,a,e,t.start,t.end),i.updateView(r.coordinateSystem.viewGL.camera),this._currentStep++}},updateCamera:function(){this._pointsBuilderList.forEach(function(t){t.updateView(this._camera)},this)},highlight:function(t,r,a,e){this._toggleStatus("highlight",t,r,a,e)},downplay:function(t,r,a,e){this._toggleStatus("downplay",t,r,a,e)},_toggleStatus:function(t,r,a,e,i){var n=r.getData(),o=W.queryDataIndex(n,i),s=t==="highlight";o!=null?rt(X.normalizeToArray(o),function(h){for(var u=0;u<this._pointsBuilderList.length;u++){var l=this._pointsBuilderList[u];s?l.highlight(n,h):l.downplay(n,h)}},this):n.each(function(h){for(var u=0;u<this._pointsBuilderList.length;u++){var l=this._pointsBuilderList[u];s?l.highlight(n,h):l.downplay(n,h)}})},dispose:function(){this._pointsBuilderList.forEach(function(t){t.dispose()}),this.groupGL.removeAll()},remove:function(){this.groupGL.removeAll()}});function dt(t){t.registerChartView(ct),t.registerSeriesModel(ot),t.registerLayout({seriesType:"scatter3D",reset:function(r){var a=r.coordinateSystem;if(a){var e=a.dimensions;if(e.length<3)return;var i=e.map(function(s){return r.coordDimToDataDim(s)[0]}),n=[],o=[];return{progress:function(s,h){for(var u=new Float32Array((s.end-s.start)*3),l=s.start;l<s.end;l++){var v=(l-s.start)*3;n[0]=h.get(i[0],l),n[1]=h.get(i[1],l),n[2]=h.get(i[2],l),a.dataToPoint(n,o),u[v]=o[0],u[v+1]=o[1],u[v+2]=o[2]}h.setLayout("points",u)}}}}})}at([dt,Y,nt]);
