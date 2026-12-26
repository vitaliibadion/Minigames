import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const castleSite = { x: 44, z: -75, height: 32, courtyard: 22 }

export function placeCastle(scene, model) {
 const {x,z,height}=castleSite
 model.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(model)
 const center=bounds.getCenter(new T.Vector3())
 const size=bounds.getSize(new T.Vector3())
 const scale=height/size.y
 const castle=new T.Group()
 const opaque=new Map()

 function addBatches(batches) {
  for (const [material,geometries] of batches) {
   castle.add(new T.Mesh(mergeGeometries(geometries),material))
  }
 }

 // Keep translucent pieces grouped per panel so they can be depth-sorted as the camera moves.
 for (const panel of model.getObjectByName('Castle').children) {
  const translucent=new Map()
  panel.traverse(mesh=>{
   if (!mesh.isMesh) return
   const geometry=mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
   geometry.applyMatrix4(mesh.matrixWorld)
   geometry.translate(-center.x,-bounds.min.y,-center.z)
   const batches=mesh.material.transparent ? translucent : opaque
   if (!batches.has(mesh.material)) batches.set(mesh.material,[])
   batches.get(mesh.material).push(geometry)
  })
  addBatches(translucent)
 }
 addBatches(opaque)
 castle.name='Castle'
 castle.position.set(x,.07,z)
 castle.scale.setScalar(scale)
 castle.rotation.y=-Math.PI/9
 scene.add(castle)
 return [x,z,Math.hypot(size.x,size.z)*scale/2,height+.07]
}

export function world(scene){
const obstacles=[],pi=Math.PI,white=0xfff9df,red=0xf14036,blue=0x187ace,yellow=0xffc228,ink=0x334961
let seed=581,rand=()=> (seed=seed*16807%2147483647)/2147483647
scene.fog=new T.FogExp2(0xc6f4ff,.0036)
const sky=new T.Mesh(new T.SphereGeometry(620,36,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;void main(){vec3 n=normalize(v);float a=pow(clamp(n.y*1.55,0.,1.),.6);float sun=max(0.,dot(n,normalize(vec3(.54,.42,-1.))));gl_FragColor=vec4(mix(vec3(.69,.94,1.),vec3(.025,.35,.92),a)+vec3(1.,.88,.5)*(.5*pow(sun,60.)+1.4*smoothstep(.996,.9965,sun)),1.);
#include <colorspace_fragment>
}`}))
scene.add(sky)
let parts=[],m=new T.MeshStandardMaterial({vertexColors:true,roughness:.72})
function put(geo,k,x,y,z,rx=0,ry=0,rz=0){
 if(geo.index)geo=geo.toNonIndexed()
 geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z)
 let color=new T.Color(k),n=geo.attributes.position.count,arr=new Float32Array(n*3)
 for(let i=0;i<n;i++)color.toArray(arr,i*3)
 geo.setAttribute('color',new T.BufferAttribute(arr,3));parts.push(geo)
}
function flush(parent=scene){let obj=new T.Mesh(mergeGeometries(parts),m);parts=[];parent.add(obj);return obj}
function block(x,y,z,w,h,d,k,r=0,a=0){put(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),k,x,y,z,0,0,a)}
function ball(x,y,z,w,h,d,k){put(new T.SphereGeometry(1,12,9).scale(w,h,d),k,x,y,z)}
function pole(x,y,z,r,h,k,t=r){put(new T.CylinderGeometry(t,r,h,16),k,x,y,z)}
function base(x,z,w,d){ball(x,.022,z,w,.012,d,0x529742)}
for(let i=-38;i<=38;i++)block(i*16,-.5,0,16,1,1250,i%2?0x88ce50:0x93d755)
block(0,.01,0,22,.08,182,0x44597a)
for(let i of [-1,1]){
 block(10*i,.06,0,.24,.02,180,white)
 for(let j=-22;j<=22;j++){
 block(10.73*i,.075,j*4,.58,.11,3.98,j%2?white:red)
 if(!(j%2)){pole(11.9*i,.32,j*4,.14,.62,ink);ball(11.9*i,.69,j*4,.29,.26,.29,yellow)}
 }
 for(let j=0;j<6;j++)block((j*1.46+1)*i,.062,-83,1,.02,9,white)
}
for(let j=-7;j<=9;j++)block(0,.062,j*9,.48,.02,4.6,white)
for(let z of [40,-55])for(let i of [-1,1])block(6*i,.065,z,1.7,.02,7,white)
for(let j=0;j<1200;j++){
 let x=rand()*560-280,z=rand()*560-280
 if(Math.abs(x)<14&&Math.abs(z)<95)continue
 put(new T.CircleGeometry(rand()*2+.25,8).scale(1,.42,1),[0x76bd4b,0x98d857,0xa7dd5b][j%3],x,.017,z,-pi/2)
}
function tower(x,z){
 base(x,z,9,6);obstacles.push([x,z,5,21])
 pole(x,6,z,3.3,12,white,2.4)
 for(let i=0;i<3;i++)pole(x,2+i*4,z,3.25-i*.3,1.9,red,3.11-i*.3)
 pole(x,12,z,4.8,.72,ink);pole(x,13.8,z,3.7,3.3,0x2d98c0,4.55)
 for(let i=0;i<12;i++)pole(x+4*Math.cos(i*pi/6),13.8,z+4*Math.sin(i*pi/6),.105,3.55,white)
 pole(x,15.7,z,5,.64,white);pole(x,16.3,z,4.9,.7,red,3.5)
 pole(x,18.3,z,.14,4,ink);ball(x,20.35,z,.48,.48,.48,red)
}
tower(-33,-21)
function hangar(x,z,k){
 base(x,z,18,14);obstacles.push([x,z,15,12])
 block(x,4,z,24,8,18,white,.4)
 block(x,8.5,z,25,2.8,19,k,1.3)
 block(x,3.7,z+9,17,7.4,.4,ink)
 for(let i=-3;i<=3;i++)block(x+i*2.35,3.55,z+9.26,2.26,6.85,.18,0x6485a3)
 for(let i=-3;i<=3;i++)block(x+i*2.35,5.6,z+9.4,1.85,1.12,.14,0xa6ecff)
 for(let i of [-1,1])block(x+i*10,3,z+9.05,1,6,.45,k)
}
hangar(46,1,blue);hangar(64,-28,yellow);hangar(-57,-53,red)
pole(castleSite.x,.055,castleSite.z,castleSite.courtyard,.03,0xedded0)
block(24,.035,castleSite.z,25,.03,3.8,0xedded0)
for(let [x,z] of [[-18,24],[19,-67]]){
 obstacles.push([x,z,1,9]);base(x,z,2,1.1);pole(x,4,z,.15,8,white);pole(x,.35,z,.55,.7,ink)
 for(let j=0;j<6;j++)put(new T.CylinderGeometry(.9-.09*j,.81-.09*j,.88,16,1,true),j%2?white:red,x+.44+j*.86,7.95-j*.14,z,0,0,1.41)
}
for(let i=0;i<186;i++){
 let a=rand()*pi*2,r=62+rand()*172,x=Math.cos(a)*r,z=Math.sin(a)*r
 if(Math.hypot(x-castleSite.x,z-castleSite.z)<castleSite.courtyard+9)continue
 if(Math.abs(x)<30||obstacles.some(([a,b,r])=>Math.hypot(a-x,b-z)<r+4))continue
 let h=4+rand()*9
 base(x,z,h*.42,h*.3);pole(x,h*.22,z,h*.075,h*.42,0x995128)
 if(i%2){for(let j=0;j<3;j++)pole(x,h*(.42+.2*j),z,h*(.34-.06*j),h*.44,[0x087656,0x10a568,0x4ab953][j],.15)}
 else ball(x,h*.63,z,h*.34,h*.42,h*.34,[0x54b735,0x279646,0xa0ce32][i%3])
 obstacles.push([x,z,h*.29,h])
}
for(let j=0;j<43;j++){
 let a=j*2*pi/43,r=294+rand()*50,x=r*Math.sin(a),z=r*Math.cos(a),h=37+rand()*77
 pole(x,h*.48,z,62,h,0x5781b4,2)
 pole(x,h*.88,z,15,h*.22,0xfffcf4,1)
 ball(.9*x,0,.9*z,63,h*.38,63,0x39a669)
}
for(let i=0;i<54;i++){
 let a=rand()*pi*2,r=145+rand()*220,x=r*Math.sin(a),z=r*Math.cos(a),y=55+rand()*72
 for(let j=-2;j<=2;j++)ball(x+j*9,y,z,12,6+rand()*8-2*Math.abs(j),9,0xffffff)
}
flush()
const balloons=[]
for(let [x,y,z,k] of [[-68,33,-117,red],[74,47,-147,yellow],[145,27,73,blue],[-94,42,110,0xf25998]]){
 for(let j=0;j<12;j++)put(new T.SphereGeometry(8,4,16,j*pi/6,pi/6).scale(1,1.19,1),j%2?k:white,0,0,0)
 pole(0,-8,0,2.35,3,k,4.6);block(0,-12,0,3,2.2,3,0xb46024,.2)
 for(let i of [-1,1])pole(i*1.25,-10,0,.1,3,ink)
 let obj=flush();obj.position.set(x,y,z);let collider=[x,z,8,y+10,y-16];obstacles.push(collider);balloons.push({obj,y,collider})
}
return {sky,obstacles,balloons}
}
