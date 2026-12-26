import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import planeData from './Plane.glb'
import castleData from './Castle.glb'
import {world,placeCastle} from './world.js'
import {start,step,action,clamp,angle,dragDirection,changeSpeed} from './physics.mjs'
const $=id=>document.getElementById(id),scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.1,850)
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.appendChild(renderer.domElement)
renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
resize();window.addEventListener('resize',resize)
scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture
scene.environmentIntensity=.38
scene.add(new T.HemisphereLight(0xfffcfa,0xb7d1ec,1.02))
let sun=new T.DirectionalLight(0xffedd3,1.78);sun.position.set(6,10,5);scene.add(sun)
const {sky,obstacles,balloons}=world(scene),ship=new T.Group()
scene.add(ship)
let shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128
let ctx=shadowCanvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,5,64,64,64)
grad.addColorStop(0,'#000000dd');grad.addColorStop(.48,'#00000088');grad.addColorStop(1,'#00000000');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
let shadow=new T.Mesh(new T.PlaneGeometry(5,5.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}))
shadow.rotation.x=-Math.PI/2;scene.add(shadow)
const p=start(),keys=new Set(),padButtons=new Set(),surface=renderer.domElement
const runwayViewOffset=.10
let ready=false,paused=false,drag,touch={x:0,y:0},audio,motor,gain,enabled=true,time=0,camYaw=0,offset=runwayViewOffset,prev=0,old='',pad=false
function initSound(){
 if(!enabled||!window.AudioContext)return
 if(!audio){
 audio=new AudioContext();motor=audio.createOscillator();gain=audio.createGain();gain.gain.value=0
 motor.type='triangle';motor.connect(gain);gain.connect(audio.destination);motor.start()
 }
 if(audio.state==='suspended')audio.resume().catch(()=>{})
}
function go(){if(!ready||paused)return;initSound();action(p)}
function home(){clear();Object.assign(p,start());offset=runwayViewOffset;camYaw=0;update(0)}
function clearDrag(){
 const pointerId=drag?.id
 drag=undefined
 touch={x:0,y:0}
 if(pointerId!==undefined&&surface.hasPointerCapture(pointerId))surface.releasePointerCapture(pointerId)
}
function clear(){keys.clear();clearDrag()}
function pause(title='Пауза'){
 if(paused)return
 clear();paused=true;if(gain){gain.gain.cancelScheduledValues(audio.currentTime);gain.gain.setTargetAtTime(0,audio.currentTime,.01)}
 $('heading').textContent=title;$('panel').showModal()
}
function resume(){$('panel').close();paused=false;prev=performance.now()}
$('panel').oncancel=e=>{e.preventDefault();resume()}
$('pause').onclick=()=>pause();$('help').onclick=()=>pause('Як літати');$('resume').onclick=resume
$('home').onclick=home;$('go').onclick=go
$('plus').onclick=()=>changeSpeed(p,3)
$('minus').onclick=()=>changeSpeed(p,-3)
$('sound').onclick=()=>{enabled=!enabled;$('waves').setAttribute('d',enabled?'M16 8q4 4 0 8M19 5q6 7 0 14':'M16 9l6 6M22 9l-6 6');initSound()}
window.addEventListener('keydown',e=>{
 if(!['Space','KeyR','KeyP','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyS','KeyA','KeyD','ShiftLeft'].includes(e.code))return
 e.preventDefault();if(e.repeat)return
 if(e.code==='KeyP'){paused?resume():pause();return}
 if(paused)return
 keys.add(e.code)
 if(e.code==='Space')go()
 if(e.code==='KeyR')home()
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{clear();if(p.mode!=='ready')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&p.mode!=='ready')pause()})
surface.onpointerdown=e=>{
 if(!ready||paused||drag||e.button!==0)return
 drag={id:e.pointerId,x:e.clientX,y:e.clientY}
 surface.setPointerCapture(e.pointerId)
}
surface.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 touch=dragDirection(e.clientX-drag.x,e.clientY-drag.y)
}
for(const name of ['pointerup','pointercancel','lostpointercapture']){
 surface.addEventListener(name,e=>{if(drag?.id===e.pointerId)clearDrag()})
}
function input(){
 const k=c=>+keys.has(c),i={x:k('ArrowRight')-k('ArrowLeft')+k('KeyD')-k('KeyA')+touch.x,y:k('ArrowUp')-k('ArrowDown')+touch.y,power:k('KeyW')-k('KeyS')}
 let device
 try{device=Array.from(navigator.getGamepads?.()||[]).find(Boolean)}catch{}
 pad=!!device
 if(pad){
  const btn=n=>device.buttons[n]?.value||0,axis=n=>Math.abs(device.axes[n])>.15?device.axes[n]:0
  i.x+=axis(0)+btn(15)-btn(14);i.y+=-axis(1)+btn(12)-btn(13);i.power+=btn(7)-btn(6)
  for(let n of [0,9]){if(btn(n)>.5){if(!padButtons.has(n)){if(n===9)paused?resume():pause();else go()}padButtons.add(n)}else padButtons.delete(n)}
 }else padButtons.clear()
 for(let n in i)i[n]=clamp(i[n],-1,1)
 return i
}
function hud(){
 let m=p.mode
 $('speed').textContent=Math.round(p.v*3.6);$('alt').textContent=Math.round(p.y)
 let key=m+pad
 if(key!==old){
 old=key;$('label').textContent={ready:'Злетіти',launch:'Злітаємо',fly:'Посадка',land:'Керувати',roll:'Сідаємо'}[m]
 $('go').disabled=m==='launch'||m==='roll'
 $('minus').disabled=$('plus').disabled=m!=='fly'
 $('keyboard-hint').innerHTML=pad?'<b>A</b> Зліт і посадка <b>Стік</b> Напрямок <b>RT / LT</b> Швидкість':'<b>Пробіл</b> '+(m==='ready'?'Старт':m==='land'?'Керувати':'Посадка')+' <b>← →</b> Поворот <b>↑ ↓</b> Висота <b>W / S</b> Швидкість'
 }
 let msg=m==='land'?(p.stage?'Заходимо на посадку':'Летимо до смуги'):p.bump>0?'М’який відскок':p.edge?'Повертаємо до аеродрому':m==='ready'&&p.z!==68?'Чудова посадка!':''
 $('msg').hidden=!msg;$('msg').textContent=msg
}
function update(dt){
 time+=dt
 offset*=Math.exp(-dt*(p.mode==='ready'?0:2.6))
 camYaw+=angle(p.yaw-camYaw)*(1-Math.exp(-dt*5.2))
 ship.position.set(p.x,p.y+1.34,p.z)
 ship.rotation.set(p.pitch,-p.yaw,p.roll,'YXZ')
 shadow.position.set(p.x,.106,p.z);shadow.material.opacity=.67/(1+p.y*.13)
 let a=camYaw+offset,d=8.8*Math.max(1,.75/camera.aspect),rise=(2.84+Math.min(2.55,p.y*.11))*Math.pow(d/8.8,.75)
 camera.position.set(p.x-Math.sin(a)*d,ship.position.y+rise,p.z+Math.cos(a)*d)
 camera.lookAt(p.x,ship.position.y+d*(.056+p.vy*.003),p.z)
 sky.position.copy(camera.position)
 for(let b of balloons){b.obj.position.y=b.y+Math.sin(time*.7+b.y)*1.3;b.collider[3]=b.obj.position.y+10;b.collider[4]=b.obj.position.y-16}
 if(gain){gain.gain.setTargetAtTime(enabled&&p.v>0?.033:0,audio.currentTime,.11);motor.frequency.setTargetAtTime(54+p.v*2.7+Math.sin(time*22)*2,audio.currentTime,.07)}
 hud();renderer.render(scene,camera)
}
function tick(now){
 let dt=Math.min(.09,Math.max(0,(now-prev)/1000));prev=now
 let i=input();if(paused)return
 let steps=Math.max(1,Math.ceil(dt*90))
 for(let j=0;j<steps;j++)step(p,dt/steps,i,obstacles)
 update(dt)
}
async function load(){
 const loader=new GLTFLoader()
 const readModel=async data=>(await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')).scene
 const [model,castle]=await Promise.all([readModel(planeData),readModel(castleData)])
 obstacles.push(placeCastle(scene,castle))
 model.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3()),map=new Map()
 model.traverse(o=>{
 if(!o.isMesh)return
 let m=o.material,geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 geo.applyMatrix4(o.matrixWorld);geo.translate(-center.x,-center.y,-center.z);geo.rotateY(Math.PI);geo.scale(.16,.16,.16)
 if(!map.has(m))map.set(m,[]);map.get(m).push(geo)
 })
 for(let [m,list] of map)ship.add(new T.Mesh(mergeGeometries(list),m))
 ready=true;update(0);renderer.setAnimationLoop(tick)
}
load().catch(e=>{console.error(e);$('label').textContent='Помилка завантаження'})
