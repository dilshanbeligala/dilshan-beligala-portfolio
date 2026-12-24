"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Pause, Play, X } from "lucide-react";
import { navigation } from "@/lib/portfolio";
import "./flight-controls.css";

function Wing() {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
    <path d="M2 11a10 10 0 0 1 20 0Q17 8 12 11Q7 8 2 11ZM2 11l10 9 10-9M12 20v-9M7 10q0-6 5-9 5 3 5 9"/>
    <circle cx="12" cy="21" r="1.4" fill="currentColor"/>
  </svg>;
}

export function FlightControls() {
  const [flying,setFlying] = useState(false);
  const [error,setError] = useState(false);
  const [auto,setAuto] = useState(false);
  const [canopy,setCanopy] = useState(false);
  const [index,setIndex] = useState(0);
  const launch = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const move = useRef<(direction:number)=>void>(()=>{});
  const controls = useRef({auto:false,canopy:false});
  function tour(value:boolean) {
    controls.current.auto=value;
    setAuto(value);
  }
  function deploy(value:boolean) {
    controls.current.canopy=value;
    setCanopy(value);
  }
  const exit = useCallback(()=>{
    controls.current={auto:false,canopy:false};
    setAuto(false);
    setCanopy(false);
    setFlying(false);
    requestAnimationFrame(()=>launch.current?.focus({preventScroll:true}));
  },[]);

  useEffect(()=>{
    const pilot=canvas.current;
    if (!flying || !pilot) return;
    const controller=new AbortController();
    const {signal}=controller;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const keys=new Set<string>();
    const stops=navigation.map(({id})=>document.getElementById(id));
    let scene:ReturnType<typeof import("./flight").flight>|undefined;
    let frame=0,last=0,clock=0,open=0,bank=0,pitch=0;
    let x=.09,y=.52,dx=0,dy=0,drag=-1,active=-1;
    let current=0,goal:number|null=null,carry=0;
    const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
    const cancel=()=>{tour(false);goal=null;carry=0;};
    const clear=()=>{keys.clear();dx=dy=0;drag=-1;};
    const fail=()=>{setError(true);exit();};
    const section=()=>{
      const i=stops.findLastIndex(el=>el && el.getBoundingClientRect().top<innerHeight*.36);
      current=Math.max(0,i);
      if(current!==active) {active=current;setIndex(current);}
    };
    move.current=(direction)=>{
      const next=clamp((goal??current)+direction,0,stops.length-1);
      cancel();
      goal=next;
    };
    const keydown=(event:KeyboardEvent)=>{
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector("dialog[open]")) return;
      if ((event.target as Element)?.closest("input,textarea,select,[contenteditable=true]")) return;
      if (event.key==="Escape") {exit();return;}
      if(event.code==="Space" && !(event.target as Element)?.closest("button,a")) {
        event.preventDefault();
        if(!event.repeat) deploy(!controls.current.canopy);
        return;
      }
      if (!["ArrowDown","ArrowUp","ArrowLeft","ArrowRight","KeyA","KeyD","KeyW","KeyS"].includes(event.code)) return;
      event.preventDefault();
      cancel();
      keys.add(event.code);
    };
    window.addEventListener("keydown",keydown,{signal});
    window.addEventListener("keyup",e=>keys.delete(e.code),{signal});
    window.addEventListener("blur",clear,{signal});
    window.addEventListener("wheel",cancel,{signal,passive:true});
    window.addEventListener("touchstart",e=>{if(!(e.target as Element).closest(".flight-dock")) cancel();},{signal,passive:true});
    window.addEventListener("pointerdown",e=>{
      if(!(e.target as Element).closest(".flight-dock")) cancel();
    },{signal});
    pilot.addEventListener("webglcontextlost",fail,{signal});
    pilot.addEventListener("pointerdown",e=>{
      if(drag!==-1)return;
      pilot.setPointerCapture(e.pointerId);
      drag=e.pointerId;
      pilot.focus({preventScroll:true});
    },{signal});
    pilot.addEventListener("pointermove",e=>{
      if(e.pointerId!==drag)return;
      dx=clamp((e.clientX-x*innerWidth)/80,-1,1);
      dy=clamp((e.clientY-y*innerHeight)/80,-1,1);
    },{signal});
    pilot.addEventListener("lostpointercapture",clear,{signal});
    const held=(a:string,b:string)=>Number(keys.has(a)||keys.has(b));
    function tick(now:number) {
      if(!pilot||!scene||signal.aborted)return;
      const dt=Math.min(.06,(now-last)/1000);
      last=now;
      if(!reduced.matches) clock+=dt;
      section();
      const ease=reduced.matches?1:1-Math.exp(-dt*9);
      open+=(Number(controls.current.canopy)-open)*ease;
      const horizontal=held("ArrowRight","KeyD")-held("ArrowLeft","KeyA")+dx;
      let vertical=held("ArrowDown","KeyS")-held("ArrowUp","KeyW")+dy;
      const max=document.documentElement.scrollHeight-innerHeight;
      if(controls.current.auto){
        goal=null;
        vertical=.48;
        if(scrollY>=max-1)cancel();
      }
      if(goal!==null){
        const target=stops[goal];
        const top=goal===0?0:clamp((target?.getBoundingClientRect().top??0)+scrollY-115,0,max);
        const dist=top-scrollY;
        vertical=Math.sign(dist);
        if(Math.abs(dist)<2 || reduced.matches){window.scrollTo({top,behavior:"instant"});goal=null;}
        else window.scrollBy({top:dist*(1-Math.exp(-dt*5)),behavior:"instant"});
      }else if(vertical){
        carry+=vertical*dt*innerHeight*(1.18-.79*open);
        const step=Math.trunc(carry);
        carry-=step;
        window.scrollBy({top:step,behavior:"instant"});
      }
      bank+=(clamp(horizontal,-1,1)-bank)*ease;
      pitch+=(clamp(vertical,-1,1)-pitch)*ease;
      const radius=pilot.clientWidth/2;
      const margin=Math.min(.49,(.68+.29*open)*radius/innerWidth);
      x=clamp(x+bank*dt*.63,margin,1-margin);
      y+=((.5+pitch*.18)-y)*ease;
      const center=clamp(y*innerHeight,Math.min(innerHeight*.5,100+radius),Math.max(innerHeight*.5,innerHeight-radius-95));
      pilot.style.transform="translate3d("+(innerWidth*x-radius)+"px,"+(center-radius)+"px,0)";
      scene.steer(open,bank,pitch,clock);
      frame=requestAnimationFrame(tick);
    }
    pilot.focus({preventScroll:true});
    document.body.setAttribute("data-flight","");
    void import("./flight").then(({flight})=>{
      if(signal.aborted)return;
      scene=flight(pilot,null,fail);
      frame=requestAnimationFrame(tick);
    }).catch(fail);
    return ()=>{
      controller.abort();
      cancelAnimationFrame(frame);
      scene?.dispose();
      document.body.removeAttribute("data-flight");
    };
  },[flying,exit]);

  if(!flying) return <button ref={launch} className="fly-start" onClick={()=>{setError(false);setFlying(true);}}>
    <Wing/>{error?"3D unavailable · Retry":"Fly with me"}
  </button>;
  return <>
    <canvas className="flight-pilot" ref={canvas} tabIndex={-1} aria-label="Drag to steer or use arrow keys. Space toggles the parachute. Escape exits."/>
    <div className="flight-dock" role="group" aria-label="Flight controls">
      <div className="flight-guide">Drag or use arrow keys to steer · {canopy?"Gliding":"Freefall"} · Esc to exit</div>
      <button aria-label="Previous section" onClick={()=>move.current(-1)}><ArrowUp size={17}/></button>
      <span aria-live="polite">{navigation[index].label}</span>
      <button aria-label="Next section" onClick={()=>move.current(1)}><ArrowDown size={17}/></button>
      <button aria-label="Parachute" aria-pressed={canopy} onClick={()=>deploy(!canopy)}><Wing/><b>{canopy?"Dive":"Glide"}</b></button>
      <button aria-label="Auto tour" aria-pressed={auto} onClick={()=>tour(!auto)}>{auto?<Pause size={16}/>:<Play size={16}/>}<b>{auto?"Pause":"Tour"}</b></button>
      <button aria-label="Exit flight" onClick={exit}><X size={18}/></button>
    </div>
  </>;
}
