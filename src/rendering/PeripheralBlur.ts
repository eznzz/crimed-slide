import * as T from 'three';
// Keep the central road and chase vehicle sharp; HUD remains outside WebGL.
export class PeripheralBlur {
 private full=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});
 private half=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 private bokehTarget=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 private grainTexture=(()=>{const data=new Uint8Array(256*256);let seed=123456789;for(let i=0;i<data.length;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;data[i]=seed>>>24;}const t=new T.DataTexture(data,256,256,T.RedFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t;})();private grainFrame=0;
 private depth=new T.DepthTexture(1,1);private time=0;
 constructor(private cinematic=false,private v14=false,private grainEnabled=true){this.full.depthTexture=this.depth;this.quad.frustumCulled=false;this.scene.add(this.quad);this.composite.uniforms.cinema.value=cinematic?1:0;this.blur.uniforms.cinema.value=cinematic?1:0;this.composite.uniforms.v14.value=v14?1:0;this.composite.uniforms.grainEnabled.value=grainEnabled?1:0;}
 private size=new T.Vector2();private width=0;private height=0;private strength=0;
 private scene=new T.Scene();private camera=new T.Camera();private geometry=new T.PlaneGeometry(2,2);
 private vertex='varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
 private blur=new T.ShaderMaterial({vertexShader:this.vertex,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{source:{value:this.full.texture},amount:{value:0},pixel:{value:new T.Vector2()},cinema:{value:0}},fragmentShader:`varying vec2 vUv;uniform sampler2D source;uniform float amount;uniform vec2 pixel;uniform float cinema;
 void main(){vec2 d=(vUv-vec2(.5,.52))*amount*.42;vec2 r=pixel*mix(16.,22.,amount);vec4 sum=texture2D(source,vUv)*2.;vec3 glow=vec3(0.);
 for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 ring=vec2(cos(a),sin(a))*r;vec3 c=texture2D(source,vUv+ring+d*(float(i)/7.-.5)*3.).rgb;sum+=vec4(c,1.);glow+=max(c-vec3(.65),vec3(0.));}
 gl_FragColor=vec4(sum.rgb*.1,dot(glow*.125,vec3(.2126,.7152,.0722))*cinema);}`});
 private bokeh=new T.ShaderMaterial({vertexShader:this.vertex,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{source:{value:this.full.texture},depthMap:{value:this.depth},pixel:{value:new T.Vector2()},nearPlane:{value:.1},farPlane:{value:650}},fragmentShader:`varying vec2 vUv;uniform sampler2D source;uniform sampler2D depthMap;uniform vec2 pixel;uniform float nearPlane;uniform float farPlane;
 float depthAt(vec2 uv){float z=texture2D(depthMap,uv).r;return nearPlane*farPlane/(farPlane-z*(farPlane-nearPlane));}
 void main(){float center=depthAt(vUv);float central=(1.-smoothstep(.14,.32,abs(vUv.x-.5)))*smoothstep(.49,.70,vUv.y);float radius=mix(3.,mix(18.,6.,central),smoothstep(8.,85.,center));vec3 sum=vec3(0.);float total=0.;
 for(int i=0;i<32;i++){float k=float(i)+.5;float a=k*2.39996323;vec2 uv=clamp(vUv+vec2(cos(a),sin(a))*sqrt(k/32.)*radius*pixel,vec2(0.),vec2(1.));float d=depthAt(uv);vec3 c=texture2D(source,uv).rgb;float w=smoothstep(center*.55,center*.90,d);w*=1.+min(2.,max(0.,dot(c,vec3(.2126,.7152,.0722))-.65));sum+=c*w;total+=w;}
 gl_FragColor=vec4(total>.001?sum/total:texture2D(source,vUv).rgb,1.);}`});
 private composite=new T.ShaderMaterial({vertexShader:this.vertex,depthTest:false,depthWrite:false,uniforms:{source:{value:this.full.texture},soft:{value:this.half.texture},bokehMap:{value:this.bokehTarget.texture},depthMap:{value:this.depth},nearPlane:{value:.1},farPlane:{value:650},time:{value:0},amount:{value:0},cinema:{value:0},tunnel:{value:0},v14:{value:0},grainEnabled:{value:1},noiseMap:{value:this.grainTexture},noiseOffset:{value:new T.Vector2()}},fragmentShader:`varying vec2 vUv;uniform sampler2D source;uniform sampler2D soft;uniform sampler2D bokehMap;uniform sampler2D depthMap;uniform float nearPlane;uniform float farPlane;uniform float time;uniform float amount;uniform float cinema;uniform float tunnel;uniform float v14;uniform float grainEnabled;uniform sampler2D noiseMap;uniform vec2 noiseOffset;
 void main(){vec2 p=(vUv-vec2(.5,.48))*vec2(2.5,1.7);float mask=smoothstep(.14,.38,abs(vUv.x-.5))*amount;
 float z=texture2D(depthMap,vUv).r;float dist=nearPlane*farPlane/(farPlane-z*(farPlane-nearPlane));
 float distant=smoothstep(65.,180.,dist)*.26;
 float skyline=smoothstep(.53,.73,vUv.y)*smoothstep(12.,38.,dist)*.88*(1.-tunnel);
 float sideBuildings=smoothstep(.19,.36,abs(vUv.x-.5))*smoothstep(8.,28.,dist)*.85*(1.-tunnel);
 float upperCenter=(1.-smoothstep(.14,.32,abs(vUv.x-.5)))*smoothstep(.49,.70,vUv.y);float radialAllowed=1.-(1.-smoothstep(.20,.36,abs(vUv.x-.5)))*smoothstep(.46,.52,vUv.y);mask*=radialAllowed;float focus=smoothstep(12.,55.,dist);float dof=max(distant,max(skyline,sideBuildings));dof=max(dof,(1.-smoothstep(.14,.38,abs(vUv.x-.5)))*amount*focus*.48);
 dof=max(dof,upperCenter*focus*.25);dof=mix(dof,min(dof,.25),upperCenter);float sourceLum=dot(texture2D(source,vUv).rgb,vec3(.2126,.7152,.0722));dof*=1.-upperCenter*.55*smoothstep(.55,1.2,sourceLum);vec4 blurred=texture2D(soft,vUv);vec3 c=mix(texture2D(source,vUv).rgb,texture2D(bokehMap,vUv).rgb,dof);c=mix(c,blurred.rgb,mask);float haze=smoothstep(45.,230.,dist)*(1.-tunnel)*.34;c=mix(c,vec3(.018,.019,.021),haze);if(cinema>.5){float edge=smoothstep(.18,.46,abs(vUv.x-.5))*smoothstep(18.,65.,dist)*(1.-tunnel);c*=1.-edge*.48;c+=radialAllowed*mix(blurred.a*.65,min(blurred.a,.65)*.32,v14)*vec3(1.,.72,.52);float lum=dot(c,vec3(.2126,.7152,.0722));c=mix(c*vec3(.78,.92,1.12),c*vec3(1.10,1.02,.86),smoothstep(.06,.8,lum));c*=1.-smoothstep(.45,1.25,length(p))*(.12+.17*amount);}gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 vec3 hash=fract(vec3(floor(gl_FragCoord.xy),mod(floor(time*48.),1024.))*.1031);hash+=dot(hash,hash.yzx+33.33);float grain=fract((hash.x+hash.y)*hash.z)-.5;gl_FragColor.rgb=clamp(gl_FragColor.rgb+mix(grain,texture2D(noiseMap,(floor(gl_FragCoord.xy)+noiseOffset)/256.).r-.5,v14)*grainEnabled*mix(.085,mix(.14,.045,smoothstep(.05,.75,dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722)))),cinema),0.,1.);
 }`});
 private quad=new T.Mesh(this.geometry,this.blur);
 
 async warm(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera){
 if(!renderer.extensions.has('EXT_color_buffer_float')){await renderer.compileAsync(scene,camera);return;}
 const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),material=this.quad.material;
 try{renderer.setRenderTarget(this.full);await renderer.compileAsync(scene,camera);this.quad.material=this.blur;renderer.setRenderTarget(this.half);await renderer.compileAsync(this.scene,this.camera);this.quad.material=this.bokeh;renderer.setRenderTarget(this.bokehTarget);await renderer.compileAsync(this.scene,this.camera);this.quad.material=this.composite;renderer.setRenderTarget(null);await renderer.compileAsync(this.scene,this.camera);}finally{this.quad.material=material;renderer.setRenderTarget(previous,face,mip);}
 }
 render(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,speed:number,dt:number,enabled:boolean,tunnel=0,measure?:(label:string,run:()=>void)=>void){
 const pass=(label:string,run:()=>void)=>measure?measure(label,run):run();
 const target=enabled?T.MathUtils.smoothstep(speed,10/3.6,115/3.6):0;
 this.strength=enabled?T.MathUtils.lerp(this.strength,target,1-Math.exp(-4*Math.min(.1,Math.max(0,dt)))):0;
 if(!enabled||!renderer.extensions.has('EXT_color_buffer_float')){pass('scene',()=>renderer.render(scene,camera));return;}
 renderer.getDrawingBufferSize(this.size);const w=Math.max(1,this.size.x),h=Math.max(1,this.size.y);
 if(w!==this.width||h!==this.height){this.width=w;this.height=h;this.full.setSize(w,h);this.half.setSize(Math.max(1,Math.floor(w/2)),Math.max(1,Math.floor(h/2)));this.bokehTarget.setSize(Math.max(1,Math.floor(w/2)),Math.max(1,Math.floor(h/2)));}
 this.composite.uniforms.tunnel.value=tunnel;this.time+=dt;this.grainFrame++;this.composite.uniforms.noiseOffset.value.set((Math.imul(this.grainFrame,73)&255),(Math.imul(this.grainFrame,151)&255));this.composite.uniforms.time.value=this.time; if(camera instanceof T.PerspectiveCamera){this.composite.uniforms.nearPlane.value=camera.near;this.composite.uniforms.farPlane.value=camera.far;}this.bokeh.uniforms.pixel.value.set(1/w,1/h);this.bokeh.uniforms.nearPlane.value=this.composite.uniforms.nearPlane.value;this.bokeh.uniforms.farPlane.value=this.composite.uniforms.farPlane.value;this.blur.uniforms.pixel.value.set(1/w,1/h);this.blur.uniforms.amount.value=this.strength;this.composite.uniforms.amount.value=this.strength;
 try{pass('scene',()=>{renderer.setRenderTarget(this.full);renderer.render(scene,camera);});pass('blur',()=>{this.quad.material=this.blur;renderer.setRenderTarget(this.half);renderer.render(this.scene,this.camera);});pass('bokeh',()=>{this.quad.material=this.bokeh;renderer.setRenderTarget(this.bokehTarget);renderer.render(this.scene,this.camera);});pass('composite',()=>{this.quad.material=this.composite;renderer.setRenderTarget(null);renderer.render(this.scene,this.camera);});}finally{renderer.setRenderTarget(null);}
 }
 dispose(){this.grainTexture.dispose();this.full.dispose();this.half.dispose();this.bokehTarget.dispose();this.bokeh.dispose();this.geometry.dispose();this.blur.dispose();this.composite.dispose();}
}
