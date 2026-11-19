// Sample a tube around a trefoil. Surface normals provide lighting and back-face culling.
(() => {
  const canvas = document.getElementById('aa-sculpture');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const tau = 2 * Math.PI;
  const rings = 232, samples = 40;
  const points = [];
  const normalize = v => {
    const length = Math.hypot(...v);
    return v.map(x => x / length);
  };
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function center(t) {
    const r = 1.48 + .66 * Math.cos(3*t);
    return [r*Math.cos(2*t),r*Math.sin(2*t),.89*Math.sin(3*t)];
  }
  for (let i=0;i<rings;i++) {
    const t = tau*i/rings;
    const p = center(t);
    const tangent = normalize(center(t+.001).map((v,j)=>v-p[j]));
    const side = normalize(cross(tangent,[0,0,1]));
    const up = cross(tangent,side);
    for (let j=0;j<samples;j++) {
      const u = tau*j/samples;
      const n = side.map((v,k)=>v*Math.cos(u)+up[k]*Math.sin(u));
      points.push({x:p[0]+.38*n[0],y:p[1]+.38*n[1],z:p[2]+.38*n[2],nx:n[0],ny:n[1],nz:n[2],rib:i%4===0});
    }
  }
  let width=0,height=0,phase=0,lastFrame=0,frame=0,visible=false;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const palette=Array.from({length:32},(_,i)=>{
    const f=i/31;
    return 'rgb('+[37+205*f,58+193*f,30+104*f].map(Math.round).join(',')+')';
  });
  function draw() {
    ctx.clearRect(0,0,width,height);
    const cx=width*.51,cy=height*.50;
    const scale=Math.min(width*.179,height*.211);
    const angle=-.24+.19*Math.sin(phase);
    const c=Math.cos(angle),s=Math.sin(angle);
    const tilt=.57+.1*Math.sin(phase*.83);
    const ct=Math.cos(tilt),st=Math.sin(tilt);
    const projected=[];
    for (const p of points) {
      const normalY=p.nx*s+p.ny*c;
      const normalZ=normalY*st+p.nz*ct;
      if (normalZ<-.12) continue;
      const y=p.x*s+p.y*c;
      const depth=y*st+p.z*ct;
      const px=(p.x*c-p.y*s)*scale;
      const py=(y*ct-p.z*st)*scale;
      const normalX=p.nx*c-p.ny*s;
      const light=.42+.19*normalZ-.16*normalX+.13*(normalY*ct-p.nz*st)+.11*depth+(p.rib?.12:0);
      projected.push({x:cx+px*1.23,y:cy-py,z:depth,shade:Math.max(0,Math.min(31,Math.round(light*31)))});
    }
    projected.sort((a,b)=>a.z-b.z);
    const size=Math.max(.9,scale*.025);
    for (const p of projected) {
      ctx.fillStyle=palette[p.shade];
      ctx.fillRect(p.x,p.y,size,size*.85);
    }
    ctx.strokeStyle='#69765a';
    for(const x of [width*.09,width*.93]){
      for(const y of [height*.14,height*.86]){
        ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x+3,y);ctx.moveTo(x,y-3);ctx.lineTo(x,y+3);ctx.stroke();
      }
    }
  }
  function tick(time) {
    frame=0;
    if (!visible || document.hidden || motion.matches) return;
    if (time-lastFrame>65) {
      phase+=Math.min(time-lastFrame,100)*.00028;
      lastFrame=time;
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && !motion.matches) frame=requestAnimationFrame(tick);
  }
  new ResizeObserver(()=>{
    const box=canvas.getBoundingClientRect();
    width=box.width;height=box.height;
    const ratio=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(canvas);
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
})();
