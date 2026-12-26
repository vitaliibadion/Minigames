export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const ease=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))

export function dragDirection(dx,dy){
 const distance=Math.hypot(dx,dy)
 if(distance<=8)return {x:0,y:0}
 const strength=Math.min(1,(distance-8)/54)
 return {x:dx/distance*strength,y:-dy/distance*strength}
}

export function changeSpeed(p,delta){
 if(p.mode==='fly')p.throttle=clamp(p.throttle+delta,7,33)
}

export function start(){return {x:0,z:68,y:0,yaw:0,turn:0,roll:0,pitch:0,v:0,vy:0,throttle:19,mode:'ready',stage:0,edge:false,bump:0}}
export function action(p){
 if(p.mode==='ready'){let z=p.z;Object.assign(p,start(),{mode:'launch',z,yaw:z < -35?Math.PI:0})}
 else if(p.mode==='fly')Object.assign(p,{mode:'land',stage:0,edge:false})
 else if(p.mode==='land')Object.assign(p,{mode:'fly',throttle:17})
}
export function step(p,dt,i,obstacles){
 if(p.mode==='ready')return
 let steer=i.x,climb=i.y*9,speed=p.throttle
 const dist=Math.hypot(p.x,p.z)
 p.bump=Math.max(0,p.bump-dt)
 if(p.mode==='launch'){
  p.v=Math.min(19,p.v+10*dt);speed=p.v;steer=0;climb=p.v>12?7:0
  if(p.y>9)p.mode='fly'
 }else if(p.mode==='land'){
  let tx=0,tz=148,alt=22
  if(!p.stage&&Math.hypot(p.x,p.z-148)<24)p.stage=1
  if(p.stage){tz=Math.max(-60,p.z-24);alt=clamp((p.z-30)*.185,0,22)}
  let err=angle(Math.atan2(tx-p.x,p.z-tz)-p.yaw)
  steer=clamp(err*2,-1,1);speed=p.stage?14:23
  if(Math.abs(err)>.62)speed=10
  climb=clamp((alt-p.y)*1.8,-10,10)
 }else if(p.mode==='roll'){
  p.v=Math.max(0,p.v-11*dt);speed=p.v;steer=climb=0
  if(p.v===0){Object.assign(p,start(),{z:p.z,x:p.x,yaw:p.yaw,mode:'ready'});return}
 }else{
  changeSpeed(p,i.power*14*dt)
  if(dist>218)p.edge=true
  if(dist<188)p.edge=false
  if(p.edge){steer=clamp(angle(Math.atan2(-p.x,p.z)-p.yaw)*2,-1,1);speed=16;climb=Math.max(0,climb)}
 }
 p.v=ease(p.v,speed,2.1,dt)
 p.turn=ease(p.turn,steer*(p.mode==='land'?1.48:1.04),5,dt)
 p.yaw+=p.turn*dt
 p.vy=ease(p.vy,climb,4.8,dt)
 p.y=clamp(p.y+p.vy*dt,0,65)
 p.x+=Math.sin(p.yaw)*p.v*dt;p.z-=Math.cos(p.yaw)*p.v*dt
 const strip=Math.abs(p.x)<9&&Math.abs(p.z)<85
 if(p.mode==='fly'&&p.y<1.6){
  const approach=strip&&i.y<-.15&&p.v<22&&Math.abs(Math.sin(p.yaw))<.45&&Math.abs(p.z-Math.cos(p.yaw)*24)<85
  if(approach&&p.y<.3){p.mode='roll';p.y=p.vy=0}
  else if(!approach){p.y=1.6;p.vy=Math.max(p.vy,0)}
 }
 if(p.mode==='land'&&p.stage&&p.y<.17&&strip){p.mode='roll';p.y=p.vy=0}
 if(p.mode==='fly'||p.mode==='land')for(const [x,z,r,h,low=-1] of obstacles){
  if(p.y>low&&p.y<h&&Math.hypot(p.x-x,p.z-z)<r+1.65){
   p.y=h+.15;p.vy=6;p.bump=1;p.v*=.8
  }
 }
 p.roll=ease(p.roll,-p.turn*.47,5,dt);p.pitch=ease(p.pitch,p.vy*.035,4,dt)
}
