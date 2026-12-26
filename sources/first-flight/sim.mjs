import {step,start,action,dragDirection,changeSpeed} from './physics.mjs'
import assert from 'node:assert/strict'
let input={x:0,y:0,power:0}
function run(p,s,i=input,obs=[]){for(let t=0;t<s*60;t++)step(p,1/60,i,obs)}
let p=start();action(p);run(p,4);assert(p.mode==='fly'&&p.y>8)
assert.deepEqual(dragDirection(4,-4),{x:0,y:0})
assert(dragDirection(67,-67).x>0&&dragDirection(67,-67).y>0)
assert(dragDirection(-67,67).x<0&&dragDirection(-67,67).y<0)
changeSpeed(p,3);assert.equal(p.throttle,22)
changeSpeed(p,-3);assert.equal(p.throttle,19)
run(p,1,{x:1,y:1,power:1});assert(p.roll<0&&p.x>0&&p.y>14&&p.v>20)
run(p,2,{x:-1,y:-1,power:-1});assert(p.roll>0&&p.y<10&&p.v<15)
run(p,.1,input,[[p.x,p.z,2,12]]);assert(p.bump>0&&p.y>12)
p=start();action(p);run(p,4);run(p,5,{...input,y:-1});assert(p.mode==='ready')
for(let j=0;j<600;j++){
 let a=j*7.592,r=j%219
 p={...start(),mode:'fly',x:r*Math.sin(a),z:r*Math.cos(a),y:2+j%64,v:7+j%27,yaw:j*.691}
 action(p);run(p,43)
 assert(p.mode==='ready'&&Math.abs(p.x)<9&&Math.abs(p.z)<85,JSON.stringify(p))
}
console.log('Flight simulation passed')
