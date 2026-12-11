import * as THREE from 'three';
// One depth-ordered quad per Spark combines the existing core/halo/nova material.
// Sorting the combined material back-to-front avoids the earlier experiment's
// independently batched transparent-core/halo ordering error.
const vertex=`
attribute vec3 sparkCenter;
attribute vec4 sparkRadii;
attribute vec4 sparkOpacity;
attribute vec3 coreColor;
attribute vec3 haloColor;
attribute vec3 regionColor;
attribute vec3 novaColor;
uniform float viewportHeight;
uniform float cameraTangent;
varying vec2 localPoint;
varying vec4 radii;
varying vec4 opacity;
varying vec3 coreTint;
varying vec3 haloTint;
varying vec3 regionTint;
varying vec3 novaTint;
#include <fog_pars_vertex>
void main(){
 vec4 mvPosition=modelViewMatrix*vec4(sparkCenter,1.0);
 float bound=max(max(sparkRadii.x,sparkRadii.y),max(sparkRadii.z,sparkRadii.w));
 localPoint=position.xy*bound;
 mvPosition.xy+=localPoint*(2.0*cameraTangent*max(.001,-mvPosition.z)/viewportHeight);
 gl_Position=projectionMatrix*mvPosition;
 radii=sparkRadii;opacity=sparkOpacity;coreTint=coreColor;haloTint=haloColor;regionTint=regionColor;novaTint=novaColor;
 #include <fog_vertex>
}`;
const fragment=`
uniform sampler2D haloMap;
uniform sampler2D inkMap;
uniform sampler2D novaMap;
uniform bool dark;
varying vec2 localPoint;
varying vec4 radii;
varying vec4 opacity;
varying vec3 coreTint;
varying vec3 haloTint;
varying vec3 regionTint;
varying vec3 novaTint;
#include <fog_pars_fragment>
vec4 over(vec4 foreground,vec4 background){float a=foreground.a+background.a*(1.0-foreground.a);return vec4((foreground.rgb*foreground.a+background.rgb*background.a*(1.0-foreground.a))/max(.00001,a),a);}
float radial(sampler2D map,float radius){if(radius<=0.0)return 0.0;vec2 uv=localPoint/(2.0*radius)+.5;if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0)return 0.0;return texture2D(map,uv).a;}
void main(){
 vec4 color=vec4(0.0);
 color=over(vec4(novaTint,radial(novaMap,radii.w)*opacity.w),color);
 float halo=dark?radial(haloMap,radii.y):radial(inkMap,radii.y);
 color=over(vec4(haloTint,halo*opacity.y),color);
 float edge=max(.5,fwidth(length(localPoint))*.7);
 float core=1.0-smoothstep(max(0.0,radii.x-edge),radii.x+edge,length(localPoint));
 color.a*=1.0-core;
 color=over(vec4(coreTint,core*opacity.x),color);
 if(color.a<.0001)discard;
 gl_FragColor=color;
 #include <fog_fragment>
 #include <colorspace_fragment>
}`;
const components={sparkCenter:3,sparkRadii:4,sparkOpacity:4,coreColor:3,haloColor:3,regionColor:3,novaColor:3};
export function createStellarBatch(cache){
 let geometry,capacity=0,previousProjection,ordered=[];const uniforms={...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),haloMap:{value:cache.glow},inkMap:{value:cache.ink},novaMap:{value:cache.nova},viewportHeight:{value:1},cameraTangent:{value:1},dark:{value:true}},material=new THREE.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,depthTest:false,fog:true}),mesh=new THREE.Mesh(new THREE.BufferGeometry(),material);mesh.frustumCulled=false;mesh.renderOrder=1;cache.scene.add(mesh);
 function resize(size){if(size<=capacity)return;capacity=Math.max(64,2**Math.ceil(Math.log2(size)));const plane=new THREE.PlaneGeometry(2,2);geometry=new THREE.InstancedBufferGeometry();geometry.index=plane.index.clone();geometry.setAttribute('position',plane.attributes.position.clone());geometry.setAttribute('uv',plane.attributes.uv.clone());plane.dispose();for(const [key,n] of Object.entries(components))geometry.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(capacity*n),n).setUsage(THREE.DynamicDrawUsage));mesh.geometry.dispose();mesh.geometry=geometry;}
 return {mesh,update(camera,height,projection){
  if(projection!==previousProjection){ordered=projection.frames.filter(f=>f.node.ready!==false&&(f.visible||f.renderVisible)).sort((a,b)=>b.depth-a.depth||a.node.label.id.localeCompare(b.node.label.id));previousProjection=projection;}
  resize(ordered.length);if(!geometry){mesh.visible=false;return;}mesh.visible=ordered.length>0;geometry.instanceCount=ordered.length;uniforms.viewportHeight.value=height;uniforms.cameraTangent.value=Math.tan(camera.fov*Math.PI/360);uniforms.dark.value=cache.props.theme==='dark';const novas=new Map(cache.novaSprites.filter(n=>n.visible).map(n=>[n.userData.sparkId,n])),dirty=new Set();
  const set3=(key,index,a,b,c)=>{const attribute=geometry.attributes[key],offset=index*3,v0=Math.fround(a),v1=Math.fround(b),v2=Math.fround(c);if(attribute.array[offset]!==v0||attribute.array[offset+1]!==v1||attribute.array[offset+2]!==v2){attribute.array[offset]=v0;attribute.array[offset+1]=v1;attribute.array[offset+2]=v2;dirty.add(attribute);}};
  const set4=(key,index,a,b,c,d)=>{const attribute=geometry.attributes[key],offset=index*4,v0=Math.fround(a),v1=Math.fround(b),v2=Math.fround(c),v3=Math.fround(d);if(attribute.array[offset]!==v0||attribute.array[offset+1]!==v1||attribute.array[offset+2]!==v2||attribute.array[offset+3]!==v3){attribute.array[offset]=v0;attribute.array[offset+1]=v1;attribute.array[offset+2]=v2;attribute.array[offset+3]=v3;dirty.add(attribute);}};
  for(let i=0;i<ordered.length;i++){const {node,depth}=ordered[i],ppu=height/(2*Math.tan(camera.fov*Math.PI/360)*depth),nova=novas.get(node.label.id),position=node.sphere.position;set3('sparkCenter',i,position.x,position.y,position.z);set4('sparkRadii',i,node.sphere.scale.x*ppu,node.sprite.visible?node.sprite.scale.x*ppu/2:0,0,nova?nova.scale.x*ppu/2:0);set4('sparkOpacity',i,node.sphere.material.opacity,node.sprite.visible?node.sprite.material.opacity:0,0,nova?.material.opacity||0);const core=node.sphere.material.color,halo=node.sprite.material.color,light=nova?.material.color;set3('coreColor',i,core.r,core.g,core.b);set3('haloColor',i,halo.r,halo.g,halo.b);set3('regionColor',i,0,0,0);set3('novaColor',i,light?.r||0,light?.g||0,light?.b||0);}

  for(const attribute of dirty)attribute.needsUpdate=true;cache.batchDiagnostic={instances:ordered.length,capacity,draws:mesh.visible?1:0,depthOrdered:true};
 },dispose(){cache.scene.remove(mesh);mesh.geometry.dispose();material.dispose();ordered=[];}};
}
// Regional color is a separate, stable backdrop. It cannot change the stellar
// quad bounds, inherit core/halo opacity, or reorder itself as Spark depths swap.
export function createRegionalFieldBatch(cache){
 const uniforms={...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),regionalMap:{value:cache.regionalField},viewportHeight:{value:1},cameraTangent:{value:1}};
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,depthTest:false,fog:true,vertexShader:`
 attribute vec3 fieldCenter;attribute float fieldRadius;attribute float fieldOpacity;attribute vec3 fieldColor;
 uniform float viewportHeight;uniform float cameraTangent;varying vec2 fieldUv;varying float alpha;varying vec3 tint;
 #include <fog_pars_vertex>
 void main(){vec4 mvPosition=modelViewMatrix*vec4(fieldCenter,1.0);mvPosition.xy+=position.xy*fieldRadius*(2.0*cameraTangent*max(.001,-mvPosition.z)/viewportHeight);gl_Position=projectionMatrix*mvPosition;fieldUv=uv;alpha=fieldOpacity;tint=fieldColor;
 #include <fog_vertex>
 }`,fragmentShader:`
 uniform sampler2D regionalMap;varying vec2 fieldUv;varying float alpha;varying vec3 tint;
 #include <fog_pars_fragment>
 void main(){gl_FragColor=vec4(tint,texture2D(regionalMap,fieldUv).a*alpha);if(gl_FragColor.a<.0001)discard;
 #include <fog_fragment>
 #include <colorspace_fragment>
 }`});
 const mesh=new THREE.Mesh(new THREE.BufferGeometry(),material);mesh.frustumCulled=false;mesh.renderOrder=-1;cache.scene.add(mesh);let capacity=0,geometry,previousProjection,frames=[];
 return {mesh,update(camera,height,projection){
  if(previousProjection!==projection){frames=projection.frames.filter(f=>f.node.ready!==false&&f.renderVisible&&f.node.region).sort((a,b)=>a.node.label.id.localeCompare(b.node.label.id));previousProjection=projection;}
  if(frames.length>capacity){capacity=Math.max(64,2**Math.ceil(Math.log2(frames.length)));const plane=new THREE.PlaneGeometry(2,2);geometry=new THREE.InstancedBufferGeometry();geometry.index=plane.index.clone();geometry.setAttribute('position',plane.attributes.position.clone());geometry.setAttribute('uv',plane.attributes.uv.clone());plane.dispose();for(const [name,n] of Object.entries({fieldCenter:3,fieldRadius:1,fieldOpacity:1,fieldColor:3}))geometry.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(capacity*n),n).setUsage(THREE.DynamicDrawUsage));mesh.geometry.dispose();mesh.geometry=geometry;}
  mesh.visible=frames.some(f=>f.node.region.visible);if(!geometry)return;geometry.instanceCount=frames.length;uniforms.viewportHeight.value=height;uniforms.cameraTangent.value=Math.tan(camera.fov*Math.PI/360);const dirty=new Set();
  const write=(name,offset,value)=>{const a=geometry.attributes[name],v=Math.fround(value);if(a.array[offset]!==v){a.array[offset]=v;dirty.add(a);}};
  for(let i=0;i<frames.length;i++){const {node,depth}=frames[i],region=node.region,ppu=height/(2*Math.tan(camera.fov*Math.PI/360)*depth);for(const [k,axis] of ['x','y','z'].entries())write('fieldCenter',i*3+k,region.position[axis]);write('fieldRadius',i,region.scale.x*ppu/2);write('fieldOpacity',i,region.visible?region.material.opacity:0);for(const [k,axis] of ['r','g','b'].entries())write('fieldColor',i*3+k,region.material.color[axis]);}
  for(const a of dirty)a.needsUpdate=true;
 },dispose(){cache.scene.remove(mesh);mesh.geometry.dispose();material.dispose();}};
}
export function pickAtlasSpark(cache,x,y,{touch=false}={}){const projection=cache.stellarProjection;if(!projection)return null;let best=null,score=Infinity;const radius=touch?24:14,cell=48,ix=Math.floor(x/cell),iy=Math.floor(y/cell);if(projection.pickCell!==cell){projection.pickCell=cell;projection.picking=new Map();for(const f of projection.frames){if(!f.visible)continue;const key=Math.floor(f.x/cell)+':'+Math.floor(f.y/cell);if(!projection.picking.has(key))projection.picking.set(key,[]);projection.picking.get(key).push(f);}}
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const f of projection.picking.get(`${ix+dx}:${iy+dy}`)||[]){const d=Math.hypot(x-f.x,y-f.y),candidateRadius=Math.max(radius,Math.min(32,f.node.sphere.scale.x*cache.host.clientHeight/(2*Math.tan(Math.PI/8)*f.depth)*1.8));if(d>candidateRadius)continue;const value=d/candidateRadius+f.depth*.00001;if(value<score){best=f.node.sphere.userData.spark;score=value;}}return best;
}
