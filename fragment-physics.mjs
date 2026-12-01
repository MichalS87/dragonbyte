const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const state=['offsetX','offsetY','velocityX','velocityY','twist','angularVelocity'];

// A damped spring keeps each fragment near its drifting home, with a soft cursor collider.
export function stepFragment(body,baseX,baseY,field,elapsed,reduced=false){
  if(reduced){state.forEach(key=>{body[key]=0;});return false;}
  const frame=clamp(elapsed,0,.05),steps=Math.max(1,Math.ceil(frame*120)),dt=frame/steps;
  const radius=Math.max(.01,field.radius),mass=body.mass||1;
  let repelled=false;
  for(let step=0;step<steps;step++){
    if(field.active){
      const dx=baseX+body.offsetX-field.x,dy=baseY+body.offsetY-field.y;
      const distance=Math.hypot(dx,dy);
      if(distance<radius){
        const nx=distance>.00001?dx/distance:Math.cos(body.phase||0);
        const ny=distance>.00001?dy/distance:Math.sin(body.phase||0);
        const falloff=(1-distance/radius)**2;
        const strength=radius*36*(1+field.speed*.9)*falloff/mass;
        body.velocityX+=(nx*strength+field.vx*.18*falloff)*dt;
        body.velocityY+=(ny*strength+field.vy*.18*falloff)*dt;
        const turn=Math.sign(field.vx*ny-field.vy*nx)||1;
        body.angularVelocity+=turn*strength*.07*dt;
        repelled=true;
      }
    }
    const damping=Math.exp(-4.5*dt);
    body.velocityX=(body.velocityX-body.offsetX*10*dt)*damping;
    body.velocityY=(body.velocityY-body.offsetY*10*dt)*damping;
    const speed=Math.hypot(body.velocityX,body.velocityY),limit=radius*12;
    if(speed>limit){body.velocityX*=limit/speed;body.velocityY*=limit/speed;}
    body.offsetX+=body.velocityX*dt;body.offsetY+=body.velocityY*dt;
    const offset=Math.hypot(body.offsetX,body.offsetY),extent=radius*2.5;
    if(offset>extent){body.offsetX*=extent/offset;body.offsetY*=extent/offset;}
    body.angularVelocity=(body.angularVelocity-body.twist*2*dt)*Math.exp(-3*dt);
    body.twist+=body.angularVelocity*dt;
  }
  return repelled;
}
