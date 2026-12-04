/* FXLYF processor scene: deterministic receive -> process -> dispatch choreography. Decorative, not a market feed. */
(() => {
  if (window.__fxChainMotionV3) return;
  window.__fxChainMotionV3 = true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mounted = new Map();
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { const v=clamp(x); return v*v*(3-2*v); };
  const pulse = (time, center, width) => Math.exp(-Math.pow((time-center)/width,2)*2);
  function sprite(color) {
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
    if(!g)return c;
    const glow=g.createRadialGradient(32,32,0,32,32,32);glow.addColorStop(0,'rgba(255,255,239,1)');glow.addColorStop(.12,`rgba(${color},.95)`);glow.addColorStop(.35,`rgba(${color},.24)`);glow.addColorStop(1,`rgba(${color},0)`);
    g.fillStyle=glow;g.fillRect(0,0,64,64);return c;
  }
  const lime=sprite('203,255,94'),mint=sprite('160,255,218');
  const facePath=new Path2D('M1410 114 Q1430 106 1446 117 L1682 272 Q1703 287 1684 303 L1451 465 Q1434 480 1416 469 L1151 306 Q1130 292 1150 278 Z');
  const rim=[[1118,304],[1434,496],[1725,307]];
  const geometry=vertices=>{
    const lengths=[0];for(let i=1;i<vertices.length;i++)lengths.push(lengths[i-1]+Math.hypot(vertices[i][0]-vertices[i-1][0],vertices[i][1]-vertices[i-1][1]));
    return {vertices,lengths,total:lengths.at(-1)};
  };
  const rimRoute=geometry(rim);
  function point(route,p) {
    const distance=clamp(p)*route.total;let i=1;while(i<route.lengths.length-1&&route.lengths[i]<distance)i++;
    const t=(distance-route.lengths[i-1])/(route.lengths[i]-route.lengths[i-1]);return [route.vertices[i-1][0]+(route.vertices[i][0]-route.vertices[i-1][0])*t,route.vertices[i-1][1]+(route.vertices[i][1]-route.vertices[i-1][1])*t];
  }
  function segment(ctx,route,start,end) {
    const a=point(route,start),b=point(route,end);ctx.beginPath();ctx.moveTo(...a);
    if(start<end){for(let i=1;i<route.vertices.length-1;i++){const p=route.lengths[i]/route.total;if(p>start&&p<end)ctx.lineTo(...route.vertices[i]);}}
    else {for(let i=route.vertices.length-2;i>0;i--){const p=route.lengths[i]/route.total;if(p<start&&p>end)ctx.lineTo(...route.vertices[i]);}}
    ctx.lineTo(...b);return [a,b];
  }
  function mount(card) {
    if(!CSS.supports('clip-path','polygon(evenodd,0% 0%,100% 0%,100% 100%,0% 0%)'))return ()=>{};
    const board=card.querySelector('.fx-chain-data'),face=card.querySelector('.fx-chain-face');
    const ctx=board?.getContext('2d',{alpha:true}),light=face?.getContext('2d',{alpha:true});
    const processor=card.querySelector('.fx-chain-processor'),contact=card.querySelector('.fx-chain-contact');
    if(!ctx||!light||!processor||!contact)return ()=>{};
    const routes=[...card.querySelectorAll('[data-chain-route]')].map(el=>({...geometry(el.dataset.points.split(' ').map(p=>p.split(',').map(Number))),period:Number(el.dataset.period),phase:Number(el.dataset.phase)}));
    let visible=false,dead=false,ready=false,manualPaused=false,raf=0,last=0,clock=1.37,scale=1,cssScale=1;
    let energy=.48,profile=card.dataset.chainProfile==='signal'?1:0,profileTarget=profile;
    let frames=0,drawTotal=0,maxDraw=0,activePackets=0,liftValue=0;
    const run=()=>ready&&visible&&!dead&&!manualPaused&&!document.hidden&&!reduced.matches;
    const packet=(route,progress,incoming,alpha)=>{
      if(progress<=0||progress>=1||alpha<.005)return;
      const p=incoming?1-progress:progress;
      const tailLength=Math.min(.38,62/route.total);
      const tail=incoming?Math.min(1,p+tailLength):Math.max(0,p-tailLength);
      const [a,b]=segment(ctx,route,tail,p);
      const rgb=incoming?'153,255,216':'211,255,107';
      const gradient=ctx.createLinearGradient(a[0],a[1],b[0]+.001,b[1]+.001);
      gradient.addColorStop(0,`rgba(${rgb},0)`);gradient.addColorStop(.5,`rgba(${rgb},.45)`);gradient.addColorStop(1,'rgba(248,255,224,1)');
      ctx.strokeStyle=gradient;ctx.globalAlpha=alpha*.13;ctx.lineWidth=12;ctx.stroke();
      ctx.globalAlpha=alpha*.58;ctx.lineWidth=4;ctx.stroke();ctx.globalAlpha=alpha;ctx.lineWidth=1.8;ctx.stroke();
      ctx.drawImage(incoming?mint:lime,b[0]-13,b[1]-13,26,26);ctx.fillStyle='#f6ffe4';ctx.beginPath();ctx.arc(b[0],b[1],2.4,0,Math.PI*2);ctx.fill();activePackets++;
    };
    const glow=(ctx,xy,amount,color=lime,size=30)=>{if(amount<.008)return;ctx.globalAlpha=amount;ctx.drawImage(color,xy[0]-size/2,xy[1]-size/2,size,size);};
    const draw=dt=>{
      const start=performance.now();profile+=(profileTarget-profile)*(1-Math.exp(-dt*5));
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,board.width,board.height);ctx.setTransform(scale,0,0,scale,0,0);ctx.lineCap='round';ctx.lineJoin='round';
      light.setTransform(1,0,0,1,0,0);light.clearRect(0,0,face.width,face.height);light.setTransform(scale,0,0,scale,0,0);light.lineCap='round';light.lineJoin='round';
      let work=.12;activePackets=0;
      for(const r of routes){
        const phase=((clock+r.phase*r.period)%r.period+r.period)%r.period;
        const pin=r.vertices[0],node=r.vertices.at(-1);
        const charge=pulse(phase,1.16,.23);work+=charge*.15;
        // A node requests data, the core receives it, then the same channel dispatches a response.
        for(let j=0;j<3;j++){
          const presence=j===2?profile:.9;
          const input=(phase-j*.105)/.92;
          packet(r,input,true,presence*smooth(input/.12)*(1-smooth((input-.9)/.1)));
          const output=(phase-1.28-j*.115)/1.06;
          packet(r,output,false,presence*smooth(output/.1)*(1-smooth((output-.9)/.1)));
        }
        glow(ctx,node,pulse(phase,.1,.24)*.65,mint,32);
        glow(ctx,pin,pulse(phase,1.02,.22)*.85,mint,32);
        glow(ctx,pin,pulse(phase,1.38,.2)*.8,lime,36);
        const arrival=pulse(phase,2.46,.24);
        glow(ctx,node,arrival*.9,lime,36);
        if(arrival>.03){ctx.globalAlpha=arrival*.65;ctx.strokeStyle='#d5ff83';ctx.lineWidth=1.35;ctx.beginPath();ctx.arc(node[0],node[1],4+smooth((phase-2.25)/.65)*12,0,Math.PI*2);ctx.stroke();}
      }
      const target=clamp(work+.14+.05*Math.sin(clock*1.1));energy+=(target-energy)*(1-Math.exp(-dt*7));
      // The separate package moves against a dark socket, so its original logo is never duplicated underneath.
      const lift=2.5+2.4*(.5+.5*Math.sin(clock*.92))+(2.4+profile*1.8)*energy;
      const angle=Math.sin(clock*.61)*(.055+profile*.035);liftValue=lift*cssScale;
      processor.style.transform=`translate3d(0,${(-liftValue).toFixed(3)}px,0) rotate(${angle.toFixed(4)}deg)`;
      contact.style.opacity=(.42+energy*.5).toFixed(3);
      ctx.globalAlpha=.1+energy*.14;ctx.strokeStyle='#b9ee57';ctx.lineWidth=7;
      ctx.beginPath();ctx.ellipse(1432,389,410,265,0,.12,1.1);ctx.stroke();
      // Pin/edge lighting and reflection share the processor transform, including at mobile widths.
      light.globalAlpha=1;
      segment(light,rimRoute,0,1);light.lineWidth=15;light.strokeStyle=`rgba(183,246,64,${.05+energy*.17})`;light.stroke();
      light.lineWidth=2.5;light.strokeStyle=`rgba(224,255,141,${.3+energy*.6})`;light.stroke();
      const bevel=(clock*.29)%1;const [ba,bb]=segment(light,rimRoute,Math.max(0,bevel-.16),bevel);
      const bg=light.createLinearGradient(ba[0],ba[1],bb[0]+.001,bb[1]+.001);bg.addColorStop(0,'rgba(245,255,219,0)');bg.addColorStop(1,'rgba(248,255,233,.94)');light.strokeStyle=bg;light.lineWidth=4;light.stroke();
      light.save();light.clip(facePath);
      const surface=light.createRadialGradient(1430,330,20,1430,330,275);surface.addColorStop(0,`rgba(185,242,101,${energy*.07})`);surface.addColorStop(1,'rgba(185,242,101,0)');light.fillStyle=surface;light.fillRect(1100,100,650,420);
      const sweep=(clock%5.9)/5.9;
      const x=1000+sweep*1000;
      const reflection=light.createLinearGradient(x-80,100,x+80,200);reflection.addColorStop(0,'rgba(255,255,242,0)');reflection.addColorStop(.5,`rgba(255,255,242,${Math.sin(sweep*Math.PI)**4*(.16+profile*.04)})`);reflection.addColorStop(1,'rgba(255,255,242,0)');light.fillStyle=reflection;light.fillRect(1100,100,650,430);light.restore();
      frames++;const ms=performance.now()-start;drawTotal+=ms;maxDraw=Math.max(maxDraw,ms);
      board.__fxMotionStats={version:3,frames,avgDrawMs:drawTotal/frames,maxDrawMs:maxDraw,streams:routes.length,activePackets,energy,liftPx:liftValue,clock,profile:profileTarget?'signal':'precision'};
    };
    const frame=now=>{raf=0;if(!run())return;const dt=last?Math.min((now-last)/1000,.04):1/60;last=now;clock+=dt*(1+profile*.16);draw(dt);raf=requestAnimationFrame(frame);};
    const update=()=>{
      if(run()){if(!raf){last=0;draw(1/60);raf=requestAnimationFrame(frame);}}
      else {cancelAnimationFrame(raf);raf=0;last=0;}
      if(reduced.matches){ctx.clearRect(0,0,2065,761);light.clearRect(0,0,2065,761);}
    };
    const measure=()=>{
      const width=board.parentElement.getBoundingClientRect().width;cssScale=width/2065;
      const dpr=Math.min(devicePixelRatio||1,1.75);const w=Math.max(1,Math.round(width*dpr)),h=Math.max(1,Math.round(w*761/2065));
      for(const c of [board,face]){if(c.width!==w||c.height!==h){c.width=w;c.height=h;}}scale=w/2065;if(ready&&!reduced.matches)draw(1/60);
    };
    const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;card.dataset.chainVisible=String(visible);update();},{rootMargin:'0px'});
    const ro=new ResizeObserver(measure);ro.observe(board.parentElement);io.observe(card);
    const onProfile=e=>{profileTarget=e.detail==='signal'?1:0;card.dataset.chainProfile=profileTarget?'signal':'precision';};
    const onPlayback=e=>{manualPaused=e.detail==='pause';update();};
    card.addEventListener('fx:chain-playback',onPlayback);
    card.addEventListener('fx:chain-profile',onProfile);document.addEventListener('visibilitychange',update);reduced.addEventListener('change',update);
    Promise.all([...card.querySelectorAll('img')].map(img=>img.decode().catch(()=>{}))).then(()=>{if(dead)return;ready=true;card.dataset.chainReady='true';measure();update();});
    return ()=>{dead=true;cancelAnimationFrame(raf);io.disconnect();ro.disconnect();card.removeEventListener('fx:chain-profile',onProfile);card.removeEventListener('fx:chain-playback',onPlayback);document.removeEventListener('visibilitychange',update);reduced.removeEventListener('change',update);};
  }
  let scanRaf=0;
  const scan=()=>{scanRaf=0;for(const [card,dispose]of mounted)if(!card.isConnected){dispose();mounted.delete(card);}for(const card of document.querySelectorAll('.fx-chain-card[data-chain-version="3"]'))if(!mounted.has(card))mounted.set(card,mount(card));};
  const start=()=>{scan();new MutationObserver(()=>{if(!scanRaf)scanRaf=requestAnimationFrame(scan);}).observe(document.body,{childList:true,subtree:true});};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
