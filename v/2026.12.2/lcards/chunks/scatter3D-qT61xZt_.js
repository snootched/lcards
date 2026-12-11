var U=Object.defineProperty;var h=(t,r)=>U(t,"name",{value:r,configurable:true});import{f as q,c as H,P as R,g as W,e as d,r as X,a as V,b as O,M as I,h as Y,j as Q,i as $}from"./echarts-install-DkEJODJp.js";import{f as Z,L as J}from"./LabelsBuilder-Bkt1Yl2C.js";import{S as K,T as tt,ax as et,dW as it,dr as rt,C as at,e as nt,E as ot}from"./echarts-extension-Cbfaad4i.js";import{i as st}from"./echarts-installVisualMapContinuous-Dofsdjed.js";const ht=K.extend({type:"series.scatter3D",dependencies:["globe","grid3D","geo3D"],visualStyleAccessPath:"itemStyle",hasSymbolVisual:true,getInitialData:h(function(t,r){return H(this)},"getInitialData"),getFormattedLabel:h(function(t,r,a,e){var i=Z.getFormattedLabel(this,t,r,a,e);if(i==null){var n=this.getData(),o=n.dimensions[n.dimensions.length-1];i=n.get(o,t)}return i},"getFormattedLabel"),formatTooltip:h(function(t){return q(this,t)},"formatTooltip"),defaultOption:{coordinateSystem:"cartesian3D",zlevel:-10,progressive:1e5,progressiveThreshold:1e5,grid3DIndex:0,globeIndex:0,symbol:"circle",symbolSize:10,blendMode:"source-over",label:{show:false,position:"right",distance:5,textStyle:{fontSize:14,color:"#000",backgroundColor:"rgba(255,255,255,0.7)",padding:3,borderRadius:3}},itemStyle:{opacity:.8},emphasis:{label:{show:true}},animationDurationUpdate:500}});function A(t,e,a){var e=e||document.createElement("canvas");e.width=t,e.height=t;var i=e.getContext("2d");return a&&a(i),e}h(A,"makeSprite");function lt(t,r,a,e){tt(r)||(r=[r,r]);var i=T.getMarginByStyle(a),n=r[0]+i.left+i.right,o=r[1]+i.top+i.bottom,s=et(t,0,0,r[0],r[1]),l=Math.max(n,o);s.x=i.left,s.y=i.top,n>o?s.y+=(l-o)/2:s.x+=(l-n)/2;var v=s.getBoundingRect();return s.x-=v.x,s.y-=v.y,s.setStyle(a),s.update(),s.__size=l,s}h(lt,"makePath");function ut(t,r,a){var e=r.width,i=r.height,n=t.canvas.width,o=t.canvas.height,s=e/n,l=i/o;function v(p){return p<128?1:-1}h(v,"sign");function u(p,S){var L=1/0;p=Math.floor(p*s),S=Math.floor(S*l);for(var g=S*e+p,D=r.data[g*4],b=v(D),m=Math.max(S-a,0);m<Math.min(S+a,i);m++)for(var x=Math.max(p-a,0);x<Math.min(p+a,e);x++){var g=m*e+x,E=r.data[g*4],j=v(E),P=x-p,N=m-S;if(b!==j){var B=P*P+N*N;B<L&&(L=B)}}return b*Math.sqrt(L)}h(u,"searchMinDistance");for(var f=t.createImageData(n,o),C=0;C<o;C++)for(var y=0;y<n;y++){var w=u(y,C),c=w/a*.5+.5,_=(C*n+y)*4;f.data[_++]=(1-c)*255,f.data[_++]=(1-c)*255,f.data[_++]=(1-c)*255,f.data[_++]=255}return f}h(ut,"generateSDF");var T={getMarginByStyle:h(function(t){var r=t.minMargin||0,a=0;t.stroke&&t.stroke!=="none"&&(a=t.lineWidth==null?1:t.lineWidth);var e=t.shadowBlur||0,i=t.shadowOffsetX||0,n=t.shadowOffsetY||0,o={};return o.left=Math.max(a/2,-i+e,r),o.right=Math.max(a/2,i+e,r),o.top=Math.max(a/2,-n+e,r),o.bottom=Math.max(a/2,n+e,r),o},"getMarginByStyle"),createSymbolSprite:h(function(t,r,a,e){var i=lt(t,r,a),n=T.getMarginByStyle(a);return{image:A(i.__size,e,function(o){it(o,i)}),margin:n}},"createSymbolSprite"),createSDFFromCanvas:h(function(t,r,a,e){return A(r,e,function(i){var n=t.getContext("2d"),o=n.getImageData(0,0,t.width,t.height);i.putImageData(ut(i,o,a),0,0)})},"createSDFFromCanvas"),createSimpleSprite:h(function(t,r){return A(t,r,function(a){var e=t/2;a.beginPath(),a.arc(e,e,60,0,Math.PI*2,false),a.closePath();var i=a.createRadialGradient(e,e,0,e,e,e);i.addColorStop(0,"rgba(255, 255, 255, 1)"),i.addColorStop(.5,"rgba(255, 255, 255, 0.5)"),i.addColorStop(1,"rgba(255, 255, 255, 0)"),a.fillStyle=i,a.fill()})},"createSimpleSprite")},G=W.vec3;const vt={needsSortVertices:h(function(){return this.sortVertices},"needsSortVertices"),needsSortVerticesProgressively:h(function(){return this.needsSortVertices()&&this.vertexCount>=2e4},"needsSortVerticesProgressively"),doSortVertices:h(function(t,r){var a=this.indices,e=G.create();if(!a){a=this.indices=this.vertexCount>65535?new Uint32Array(this.vertexCount):new Uint16Array(this.vertexCount);for(var i=0;i<a.length;i++)a[i]=i}if(r===0){var n=this.attributes.position,t=t.array,o=0;(!this._zList||this._zList.length!==this.vertexCount)&&(this._zList=new Float32Array(this.vertexCount));for(var s,i=0;i<this.vertexCount;i++){n.get(i,e);var l=G.sqrDist(e,t);isNaN(l)&&(l=1e7,o++),i===0?(s=l,l=0):l=l-s,this._zList[i]=l}this._noneCount=o}if(this.vertexCount<2e4)r===0&&this._simpleSort(this._noneCount/this.vertexCount>.05);else for(var i=0;i<3;i++)this._progressiveQuickSort(r*3+i);this.dirtyIndices()},"doSortVertices"),_simpleSort:h(function(t){var r=this._zList,a=this.indices;function e(i,n){return r[n]-r[i]}h(e,"compare"),t?Array.prototype.sort.call(a,e):R.sort(a,e,0,a.length-1)},"_simpleSort"),_progressiveQuickSort:h(function(t){var r=this._zList,a=this.indices;this._quickSort=this._quickSort||new R,this._quickSort.step(a,function(e,i){return r[i]-r[e]},t)},"_progressiveQuickSort")},ft=`@export ecgl.sdfSprite.vertex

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
@end`;var z=W.vec4;d.Shader.import(ft);var dt=d.Mesh.extend(function(){var t=new d.Geometry({dynamic:true,attributes:{color:new d.Geometry.Attribute("color","float",4,"COLOR"),position:new d.Geometry.Attribute("position","float",3,"POSITION"),size:new d.Geometry.Attribute("size","float",1),prevPosition:new d.Geometry.Attribute("prevPosition","float",3),prevSize:new d.Geometry.Attribute("prevSize","float",1)}});Object.assign(t,vt);var r=new d.Material({shader:d.createShader("ecgl.sdfSprite"),transparent:true,depthMask:false});r.enableTexture("sprite"),r.define("both","VERTEX_COLOR"),r.define("both","VERTEX_SIZE");var a=new d.Texture2D({image:document.createElement("canvas"),flipY:false});return r.set("sprite",a),t.pick=this._pick.bind(this),{geometry:t,material:r,mode:d.Mesh.POINTS,sizeScale:1}},{_pick:h(function(t,r,a,e,i,n){var o=this._positionNDC;if(o)for(var s=a.viewport,l=2/s.width,v=2/s.height,u=this.geometry.vertexCount-1;u>=0;u--){var f;this.geometry.indices?f=this.geometry.indices[u]:f=u;var C=o[f*2],y=o[f*2+1],w=this.geometry.attributes.size.get(f)/this.sizeScale,c=w/2;if(t>C-c*l&&t<C+c*l&&r>y-c*v&&r<y+c*v){var _=new d.Vector3,p=new d.Vector3;this.geometry.attributes.position.get(f,_.array),d.Vector3.transformMat4(p,_,this.worldTransform),n.push({vertexIndex:f,point:_,pointWorld:p,target:this,distance:p.distance(e.getWorldPosition())})}}},"_pick"),updateNDCPosition:h(function(t,r,a){var e=this._positionNDC,i=this.geometry;(!e||e.length/2!==i.vertexCount)&&(e=this._positionNDC=new Float32Array(i.vertexCount*2));for(var n=z.create(),o=0;o<i.vertexCount;o++)i.attributes.position.get(o,n),n[3]=1,z.transformMat4(n,n,t.array),z.scale(n,n,1/n[3]),e[o*2]=n[0],e[o*2+1]=n[1]},"updateNDCPosition")}),k=20,F=-10;function ct(t,r){return t&&r&&t[0]===r[0]&&t[1]===r[1]}h(ct,"isSymbolSizeSame");function M(t,r){this.rootNode=new d.Node,this.is2D=t,this._labelsBuilder=new J(256,256,r),this._labelsBuilder.getMesh().renderOrder=100,this.rootNode.add(this._labelsBuilder.getMesh()),this._api=r,this._spriteImageCanvas=document.createElement("canvas"),this._startDataIndex=0,this._endDataIndex=0,this._sizeScale=1}h(M,"PointsBuilder");M.prototype={constructor:M,highlightOnMouseover:true,update:h(function(t,r,a,e,i){var n=this._prevMesh;this._prevMesh=this._mesh,this._mesh=n;var o=t.getData();if(e==null&&(e=0),i==null&&(i=o.count()),this._startDataIndex=e,this._endDataIndex=i-1,!this._mesh){var s=this._prevMesh&&this._prevMesh.material;this._mesh=new dt({renderOrder:10,frustumCulling:false}),s&&(this._mesh.material=s)}var s=this._mesh.material,l=this._mesh.geometry,v=l.attributes;this.rootNode.remove(this._prevMesh),this.rootNode.add(this._mesh),this._setPositionTextureToMesh(this._mesh,this._positionTexture);var u=this._getSymbolInfo(t,e,i),f=a.getDevicePixelRatio(),C=t.getModel("itemStyle").getItemStyle(),y=t.get("large"),w=1;u.maxSize>2?(w=this._updateSymbolSprite(t,C,u,f),s.enableTexture("sprite")):s.disableTexture("sprite"),v.position.init(i-e);var c=[];if(y){s.undefine("VERTEX_SIZE"),s.undefine("VERTEX_COLOR");var _=Y(o),p=Q(o);d.parseColor(_,c),c[3]*=p,s.set({color:c,u_Size:u.maxSize*this._sizeScale})}else s.set({color:[1,1,1,1]}),s.define("VERTEX_SIZE"),s.define("VERTEX_COLOR"),v.size.init(i-e),v.color.init(i-e),this._originalOpacity=new Float32Array(i-e);for(var S=o.getLayout("points"),L=v.position.value,g=0;g<i-e;g++){var D=g*3,b=g*2;if(this.is2D?(L[D]=S[b],L[D+1]=S[b+1],L[D+2]=F):(L[D]=S[D],L[D+1]=S[D+1],L[D+2]=S[D+2]),!y){var _=V(o,g),p=O(o,g);d.parseColor(_,c),c[3]*=p,v.color.set(g,c),c[3]<.99;var m=o.getItemVisual(g,"symbolSize");m=m instanceof Array?Math.max(m[0],m[1]):m,isNaN(m)&&(m=0),v.size.value[g]=m*w*this._sizeScale,this._originalOpacity[g]=c[3]}}this._mesh.sizeScale=w,l.updateBoundingBox(),l.dirty(),this._updateMaterial(t,C);var x=t.coordinateSystem;if(x&&x.viewGL){var E=x.viewGL.isLinearSpace()?"define":"undefine";s[E]("fragment","SRGB_DECODE")}y||this._updateLabelBuilder(t,e,i),this._updateHandler(t,r,a),this._updateAnimation(t),this._api=a},"update"),getPointsMesh:h(function(){return this._mesh},"getPointsMesh"),updateLabels:h(function(t){this._labelsBuilder.updateLabels(t)},"updateLabels"),hideLabels:h(function(){this.rootNode.remove(this._labelsBuilder.getMesh())},"hideLabels"),showLabels:h(function(){this.rootNode.add(this._labelsBuilder.getMesh())},"showLabels"),dispose:h(function(){this._labelsBuilder.dispose()},"dispose"),_updateSymbolSprite:h(function(t,r,a,e){a.maxSize=Math.min(a.maxSize*2,200);var i=[];return a.aspect>1?(i[0]=a.maxSize,i[1]=a.maxSize/a.aspect):(i[1]=a.maxSize,i[0]=a.maxSize*a.aspect),i[0]=i[0]||1,i[1]=i[1]||1,(this._symbolType!==a.type||!ct(this._symbolSize,i)||this._lineWidth!==r.lineWidth)&&(T.createSymbolSprite(a.type,i,{fill:"#fff",lineWidth:r.lineWidth,stroke:"transparent",shadowColor:"transparent",minMargin:Math.min(i[0]/2,10)},this._spriteImageCanvas),T.createSDFFromCanvas(this._spriteImageCanvas,Math.min(this._spriteImageCanvas.width,32),k,this._mesh.material.get("sprite").image),this._symbolType=a.type,this._symbolSize=i,this._lineWidth=r.lineWidth),this._spriteImageCanvas.width/a.maxSize*e},"_updateSymbolSprite"),_updateMaterial:h(function(t,r){var a=t.get("blendMode")==="lighter"?d.additiveBlend:null,e=this._mesh.material;e.blend=a,e.set("lineWidth",r.lineWidth/k);var i=d.parseColor(r.stroke);e.set("strokeColor",i),e.transparent=true,e.depthMask=false,e.depthTest=!this.is2D,e.sortVertices=!this.is2D},"_updateMaterial"),_updateLabelBuilder:h(function(t,o,a){var e=t.getData(),i=this._mesh.geometry,n=i.attributes.position.value,o=this._startDataIndex,s=this._mesh.sizeScale;this._labelsBuilder.updateData(e,o,a),this._labelsBuilder.getLabelPosition=function(l,v,u){var f=(l-o)*3;return[n[f],n[f+1],n[f+2]]},this._labelsBuilder.getLabelDistance=function(l,v,u){var f=i.attributes.size.get(l-o)/s;return f/2+u},this._labelsBuilder.updateLabels()},"_updateLabelBuilder"),_updateAnimation:h(function(t){d.updateVertexAnimation([["prevPosition","position"],["prevSize","size"]],this._prevMesh,this._mesh,t)},"_updateAnimation"),_updateHandler:h(function(t,r,a){var e=t.getData(),i=this._mesh,n=this,o=-1,s=t.coordinateSystem&&t.coordinateSystem.type==="cartesian3D",l;s&&(l=t.coordinateSystem.model),i.seriesIndex=t.seriesIndex,i.off("mousemove"),i.off("mouseout"),i.on("mousemove",function(v){var u=v.vertexIndex+n._startDataIndex;u!==o&&(this.highlightOnMouseover&&(this.downplay(e,o),this.highlight(e,u),this._labelsBuilder.updateLabels([u])),s&&a.dispatchAction({type:"grid3DShowAxisPointer",value:[e.get(t.coordDimToDataDim("x")[0],u),e.get(t.coordDimToDataDim("y")[0],u),e.get(t.coordDimToDataDim("z")[0],u)],grid3DIndex:l.componentIndex})),i.dataIndex=u,o=u},this),i.on("mouseout",function(v){var u=v.vertexIndex+n._startDataIndex;this.highlightOnMouseover&&(this.downplay(e,u),this._labelsBuilder.updateLabels()),o=-1,i.dataIndex=-1,s&&a.dispatchAction({type:"grid3DHideAxisPointer",grid3DIndex:l.componentIndex})},this)},"_updateHandler"),updateLayout:h(function(t,r,a){var e=t.getData();if(this._mesh){var i=this._mesh.geometry.attributes.position.value,n=e.getLayout("points");if(this.is2D)for(var o=0;o<n.length/2;o++){var s=o*3,l=o*2;i[s]=n[l],i[s+1]=n[l+1],i[s+2]=F}else for(var o=0;o<n.length;o++)i[o]=n[o];this._mesh.geometry.dirty(),a.getZr().refresh()}},"updateLayout"),updateView:h(function(t){if(this._mesh){var r=new I;I.mul(r,t.viewMatrix,this._mesh.worldTransform),I.mul(r,t.projectionMatrix,r),this._mesh.updateNDCPosition(r,this.is2D,this._api)}},"updateView"),highlight:h(function(t,r){if(!(r>this._endDataIndex||r<this._startDataIndex)){var a=t.getItemModel(r),e=a.getModel("emphasis.itemStyle"),i=e.get("color"),n=e.get("opacity");if(i==null){var o=V(t,r);i=rt(o,-.4)}n==null&&(n=O(t,r));var s=d.parseColor(i);s[3]*=n,this._mesh.geometry.attributes.color.set(r-this._startDataIndex,s),this._mesh.geometry.dirtyAttribute("color"),this._api.getZr().refresh()}},"highlight"),downplay:h(function(t,r){if(!(r>this._endDataIndex||r<this._startDataIndex)){var a=V(t,r),e=O(t,r),i=d.parseColor(a);i[3]*=e,this._mesh.geometry.attributes.color.set(r-this._startDataIndex,i),this._mesh.geometry.dirtyAttribute("color"),this._api.getZr().refresh()}},"downplay"),fadeOutAll:h(function(t){if(this._originalOpacity){for(var r=this._mesh.geometry,a=0;a<r.vertexCount;a++){var e=this._originalOpacity[a]*t;r.attributes.color.value[a*4+3]=e}r.dirtyAttribute("color"),this._api.getZr().refresh()}},"fadeOutAll"),fadeInAll:h(function(){this.fadeOutAll(1)},"fadeInAll"),setPositionTexture:h(function(t){this._mesh&&this._setPositionTextureToMesh(this._mesh,t),this._positionTexture=t},"setPositionTexture"),removePositionTexture:h(function(){this._positionTexture=null,this._mesh&&this._setPositionTextureToMesh(this._mesh,null)},"removePositionTexture"),setSizeScale:h(function(t){if(t!==this._sizeScale){if(this._mesh){var r=this._mesh.material.get("u_Size");this._mesh.material.set("u_Size",r/this._sizeScale*t);var a=this._mesh.geometry.attributes;if(a.size.value)for(var e=0;e<a.size.value.length;e++)a.size.value[e]=a.size.value[e]/this._sizeScale*t}this._sizeScale=t}},"setSizeScale"),_setPositionTextureToMesh:h(function(t,r){r&&t.material.set("positionTexture",r),t.material[r?"enableTexture":"disableTexture"]("positionTexture")},"_setPositionTextureToMesh"),_getSymbolInfo:h(function(t,r,a){if(t.get("large")){var e=X.firstNotNull(t.get("symbolSize"),1),s,n;return e instanceof Array?(s=Math.max(e[0],e[1]),n=e[0]/e[1]):(s=e,n=1),{maxSize:e,type:t.get("symbol"),aspect:n}}for(var i=t.getData(),n,o=i.getItemVisual(0,"symbol")||"circle",s=0,l=r;l<a;l++){var e=i.getItemVisual(l,"symbolSize"),v=i.getItemVisual(l,"symbol"),u;if(e instanceof Array)u=e[0]/e[1],s=Math.max(Math.max(e[0],e[1]),s);else{if(isNaN(e))continue;u=1,s=Math.max(e,s)}o=v,n=u}return{maxSize:s,type:o,aspect:n}},"_getSymbolInfo")};const pt=at.extend({type:"scatter3D",hasSymbolVisual:true,__ecgl__:true,init:h(function(t,r){this.groupGL=new d.Node,this._pointsBuilderList=[],this._currentStep=0},"init"),render:h(function(t,r,a){if(this.groupGL.removeAll(),!!t.getData().count()){var e=t.coordinateSystem;if(e&&e.viewGL){e.viewGL.add(this.groupGL),this._camera=e.viewGL.camera;var i=this._pointsBuilderList[0];i||(i=this._pointsBuilderList[0]=new M(false,a)),this._pointsBuilderList.length=1,this.groupGL.add(i.rootNode),i.update(t,r,a),i.updateView(e.viewGL.camera)}}},"render"),incrementalPrepareRender:h(function(t,r,a){var e=t.coordinateSystem;e&&e.viewGL&&(e.viewGL.add(this.groupGL),this._camera=e.viewGL.camera),this.groupGL.removeAll(),this._currentStep=0},"incrementalPrepareRender"),incrementalRender:h(function(t,r,a,e){if(!(t.end<=t.start)){var i=this._pointsBuilderList[this._currentStep];i||(i=new M(false,e),this._pointsBuilderList[this._currentStep]=i),this.groupGL.add(i.rootNode),i.update(r,a,e,t.start,t.end),i.updateView(r.coordinateSystem.viewGL.camera),this._currentStep++}},"incrementalRender"),updateCamera:h(function(){this._pointsBuilderList.forEach(function(t){t.updateView(this._camera)},this)},"updateCamera"),highlight:h(function(t,r,a,e){this._toggleStatus("highlight",t,r,a,e)},"highlight"),downplay:h(function(t,r,a,e){this._toggleStatus("downplay",t,r,a,e)},"downplay"),_toggleStatus:h(function(t,r,a,e,i){var n=r.getData(),o=X.queryDataIndex(n,i),s=t==="highlight";o!=null?nt(Z.normalizeToArray(o),function(l){for(var v=0;v<this._pointsBuilderList.length;v++){var u=this._pointsBuilderList[v];s?u.highlight(n,l):u.downplay(n,l)}},this):n.each(function(l){for(var v=0;v<this._pointsBuilderList.length;v++){var u=this._pointsBuilderList[v];s?u.highlight(n,l):u.downplay(n,l)}})},"_toggleStatus"),dispose:h(function(){this._pointsBuilderList.forEach(function(t){t.dispose()}),this.groupGL.removeAll()},"dispose"),remove:h(function(){this.groupGL.removeAll()},"remove")});function gt(t){t.registerChartView(pt),t.registerSeriesModel(ht),t.registerLayout({seriesType:"scatter3D",reset:h(function(r){var a=r.coordinateSystem;if(a){var e=a.dimensions;if(e.length<3)return;var i=e.map(function(s){return r.coordDimToDataDim(s)[0]}),n=[],o=[];return{progress:h(function(s,l){for(var v=new Float32Array((s.end-s.start)*3),u=s.start;u<s.end;u++){var f=(u-s.start)*3;n[0]=l.get(i[0],u),n[1]=l.get(i[1],u),n[2]=l.get(i[2],u),a.dataToPoint(n,o),v[f]=o[0],v[f+1]=o[1],v[f+2]=o[2]}l.setLayout("points",v)},"progress")}}},"reset")})}h(gt,"install");ot([gt,$,st]);
//# sourceMappingURL=scatter3D-qT61xZt_.js.map
