import * as T from 'three';
export class SpeedMotionBlur {
 private target=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
 private size=new T.Vector2();
 private scene=new T.Scene();
 private camera=new T.Camera();
 private geometry=new T.PlaneGeometry(2,2);
 private material=new T.ShaderMaterial({
  uniforms:{image:{value:this.target.texture},strength:{value:0},aspect:{value:1},taps:{value:5}},
  depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D image;uniform float strength;uniform float aspect;uniform float taps;varying vec2 vUv;
  void main(){vec2 delta=vUv-vec2(.5,.48);float r=length(delta*vec2(aspect,1.));float edge=smoothstep(.22,.65,r);vec2 stepUV=delta*strength*edge;
  vec4 c; if(edge<.015){c=texture2D(image,vUv);}else if(taps<4.){c=texture2D(image,vUv)*.42+texture2D(image,clamp(vUv-stepUV*.5,0.,1.))*.36+texture2D(image,clamp(vUv-stepUV,0.,1.))*.22;}else{
  c=texture2D(image,vUv)*.24;
  c+=texture2D(image,clamp(vUv-stepUV*.25,0.,1.))*.24;
  c+=texture2D(image,clamp(vUv-stepUV*.5,0.,1.))*.22;
  c+=texture2D(image,clamp(vUv-stepUV*.75,0.,1.))*.18;
  c+=texture2D(image,clamp(vUv-stepUV,0.,1.))*.12;}
  gl_FragColor=c; #include <colorspace_fragment>
  }`.replace('c; #include','c;\n#include')
 });
 constructor(){this.scene.add(new T.Mesh(this.geometry,this.material));}
 render(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,speed:number,detail=1){
  const strength=T.MathUtils.smoothstep(speed,18,75)*.22;
  if(strength<.001){renderer.render(scene,camera);return;}
  renderer.getDrawingBufferSize(this.size);if(this.target.width!==this.size.x||this.target.height!==this.size.y)this.target.setSize(this.size.x,this.size.y);
  this.material.uniforms.taps.value=detail<.85?3:5;this.material.uniforms.strength.value=strength;this.material.uniforms.aspect.value=this.size.x/Math.max(1,this.size.y);
  const old=renderer.getRenderTarget(),auto=renderer.info.autoReset;renderer.info.reset();renderer.info.autoReset=false;
  try{renderer.setRenderTarget(this.target);renderer.render(scene,camera);renderer.setRenderTarget(old);renderer.render(this.scene,this.camera);}finally{renderer.setRenderTarget(old);renderer.info.autoReset=auto;}
 }
 dispose(){this.target.dispose();this.geometry.dispose();this.material.dispose();}
}
