var b=Object.defineProperty;var o=(e,t)=>b(e,"name",{value:t,configurable:true});import{n as _,a5 as D,a6 as v,V as k,i as C,D as R,G as F,Q as A}from"./three.module--5r-bcdV.js";import{F as S}from"./lines-BaeXbSBq.js";const T=5,m=.25,I=`
vec4 encodeViewDepth(float d, float far) {
  float x = clamp(d / far, 0.0, 1.0 - 1.0 / 16777216.0);
  vec3 enc = fract(x * vec3(1.0, 255.0, 65025.0));
  enc -= enc.yzz * vec3(1.0 / 255.0, 1.0 / 255.0, 0.0);
  return vec4(enc, 1.0);
}
`;function L(e,t,a){return e[t+3]<128?1/0:(e[t]/255+e[t+1]/65025+e[t+2]/16581375)*a}o(L,"decodeViewDepth");function P(){return new C({name:"lcards-occluder-depth",uniforms:{uFar:{value:1e3}},side:R,vertexShader:`
      varying float vDepth;
      #include <common>
      #include <skinning_pars_vertex>
      #include <morphtarget_pars_vertex>
      void main() {
        #include <skinbase_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        #include <skinning_vertex>
        vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      uniform float uFar;
      varying float vDepth;
      ${I}
      void main() { gl_FragColor = encodeViewDepth(vDepth, uFar); }`})}o(P,"depthMaterial");function O(e,t,a,r=1){const i=Math.floor(t*e.w),h=Math.floor((1-a)*e.h);let d=1/0;for(let l=-r;l<=r;l++){const n=h+l;if(!(n<0||n>=e.h))for(let s=-r;s<=r;s++){const c=i+s;if(c<0||c>=e.w)continue;const u=L(e.data,(n*e.w+c)*4,e.far);u<d&&(d=u)}}return d}o(O,"depthNear");const f=class f2{constructor({onSnapshot:t}={}){this.material=P(),this.target=null,this.snapshot=null,this.pending=false,this.disposed=false,this.key="",this.onSnapshot=t,this._clear=new _}capture(t,a,r,i,h,d){if(this.pending||this.disposed||d===this.key)return;const l=Math.max(8,Math.round(i*m)),n=Math.max(8,Math.round(h*m));(!this.target||this.target.width!==l||this.target.height!==n)&&(this.target?.dispose(),this.target=new D(l,n,{minFilter:v,magFilter:v,depthBuffer:true}));const s=r.far;this.material.uniforms.uFar.value=s;const c=r.layers.mask,u=a.overrideMaterial,x=a.background,M=t.getRenderTarget();t.getClearColor(this._clear);const w=t.getClearAlpha();try{r.layers.set(T),a.overrideMaterial=this.material,a.background=null,t.setRenderTarget(this.target),t.setClearColor(0,0),t.clear(true,true,false),t.render(a,r)}finally{r.layers.mask=c,a.overrideMaterial=u,a.background=x,t.setRenderTarget(M),t.setClearColor(this._clear,w)}this.key=d,this.pending=true;const g=new Uint8Array(l*n*4),p=this.target;t.readRenderTargetPixelsAsync(p,0,0,l,n,g).then(()=>{this.pending=false,!(this.disposed||p!==this.target)&&(this.snapshot={w:l,h:n,data:g,far:s},this.onSnapshot?.())},()=>{this.pending=false})}clear(){this.snapshot=null,this.key=""}dispose(){this.disposed=true,this.target?.dispose(),this.target=null,this.material.dispose()}};o(f,"DepthOcclusion");let y=f;function Q(e,t,a=new k){return-a.copy(e).applyMatrix4(t.matrixWorldInverse).z}o(Q,"viewDepth");const E=1.5;function N(e="body"){const t=new F;return t.name=e,t}o(N,"bodyGroup");function j(e,{runs:t,color:a,body:r,parent:i=e.node,width:h=E,opacity:d=1,facing:l=false}){const n=new S([],{color:a,width:h,opacity:d*(a[3]??1),dash:null,additive:false,tube:false});n.setRuns(t);const s=n.object;s.name="diagram",s.renderOrder=2,s.visible=false,l&&G(s),i.add(s),e.lines.push(n);const c=e.lookParts??{};return e.lookParts={...c,diagramOnly:[...c.diagramOnly??[],s],realistic:[...c.realistic??[],...r]},n}o(j,"addDiagram");function q(e,t){const a=e.object.visible;e.setRuns(t),e.object.visible=a&&t.length>0}o(q,"redrawDiagram");function G(e){const t=new A;e.onBeforeRender=(a,r,i)=>{e.parent?.getWorldQuaternion(t),e.quaternion.copy(t.invert().multiply(i.quaternion)),e.updateMatrixWorld()}}o(G,"faceCamera");function B(e,t=64){const a=[];for(let r=0;r<=t;r++){const i=r/t*Math.PI*2;a.push(e*Math.cos(i),e*Math.sin(i),0)}return a}o(B,"circleXY");function H(e,t=0,a=128){const r=[];for(let i=0;i<=a;i++){const h=i/a*Math.PI*2;r.push(e*Math.sin(h),t,-e*Math.cos(h))}return r}o(H,"circleXZ");function U(e,t=1){const a=e.getAttribute("position").array,r=[];for(let i=0;i+5<a.length;i+=6)r.push([a[i]*t,a[i+1]*t,a[i+2]*t,a[i+3]*t,a[i+4]*t,a[i+5]*t]);return r}o(U,"edgeRuns");export{y as D,T as O,j as a,N as b,B as c,O as d,H as e,U as f,q as r,Q as v};
//# sourceMappingURL=diagram-C6J88rEv.js.map
