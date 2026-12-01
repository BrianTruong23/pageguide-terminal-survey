import React, {useEffect, useRef, useState} from 'react';
import {ArrowRight, X, ZoomIn, ZoomOut} from 'lucide-react';

const parts = [
  {name:'Output', description:'Read the agent’s replies and command results here. You can scroll back to inspect earlier lines.'},
  {name:'Command box', description:'Type here, then press Enter or the ↑ Send button. Suggested commands only fill this box—they never run automatically.'},
];

function solidArrow(from, to) {
  const dx=to[0]-from[0], dy=to[1]-from[1], length=Math.hypot(dx,dy);
  const ux=dx/length, uy=dy/length, nx=-uy, ny=ux;
  const neck=[to[0]-ux*64,to[1]-uy*64];
  const point=(p,offset)=>`${(p[0]+nx*offset).toFixed(1)},${(p[1]+ny*offset).toFixed(1)}`;
  return [point(from,8),point(neck,8),point(neck,30),point(to,0),point(neck,-30),point(neck,-8),point(from,-8)].join(' ');
}

function OrientationPicture({active, zoom=1}) {
  return <div className="terminal-orientation-shot"><div className="terminal-orientation-canvas" style={{width:`${zoom*100}%`}}>
    <img src={`${import.meta.env.BASE_URL}examples/terminal-orientation.png`} width="1100" height="502" alt="Screenshot of the practice terminal: output is above the command box. The pink arrow points to the selected area." loading="eager"/>
    <svg viewBox="0 0 1100 502" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <rect className="orientation-target" x="8" y={active===0?52:396} width="1084" height={active===0?336:75} rx="5"/>
      <polygon className="orientation-arrow" points={active===0?solidArrow([940,310],[360,148]):solidArrow([950,250],[520,434])}/>
    </svg>
  </div></div>;
}

function PartTabs({active,onChange}) {
  return <div className="terminal-intro-tabs" role="group" aria-label="Terminal parts">{parts.map((part,index)=><button type="button" key={part.name} aria-pressed={active===index} onClick={()=>onChange(index)}><span>{index+1}</span>{part.name}</button>)}</div>;
}

function EnlargedOrientation({active,onChange,onClose}) {
  const dialog=useRef(null);
  const [zoom,setZoom]=useState(1);
  useEffect(()=>{const element=dialog.current;element.showModal();return ()=>{if(element.open)element.close()}},[]);
  return <dialog ref={dialog} className="terminal-orientation-dialog" aria-labelledby="orientation-dialog-title" onClose={onClose}>
    <div className="orientation-dialog-header"><div><h2 id="orientation-dialog-title">Practice terminal · {parts[active].name}</h2><p>Use the pink arrow to find the selected area.</p></div><div className="orientation-dialog-controls">
      <button type="button" aria-label="Zoom out on tutorial" disabled={zoom<=1} onClick={()=>setZoom(value=>Math.max(1,value-.5))}><ZoomOut size={19}/></button><span aria-live="polite">{Math.round(zoom*100)}%</span><button type="button" aria-label="Zoom in on tutorial" disabled={zoom>=2.5} onClick={()=>setZoom(value=>Math.min(2.5,value+.5))}><ZoomIn size={19}/></button><button type="button" aria-label="Close enlarged tutorial" onClick={()=>dialog.current.close()}><X size={21}/></button>
    </div></div>
    <div className="orientation-expanded-image"><OrientationPicture active={active} zoom={zoom}/></div>
    <div className="orientation-dialog-footer"><PartTabs active={active} onChange={onChange}/><p role="status">{parts[active].description}</p><small>Escape closes this enlarged view.</small></div>
  </dialog>;
}

export default function TerminalOrientation({onStart}) {
  const [active,setActive]=useState(0);
  const [enlarged,setEnlarged]=useState(false);
  return <section className="terminal-intro" aria-labelledby="terminal-intro-title">
    <div className="terminal-intro-heading"><span className="terminal-intro-kicker">A QUICK VISUAL GUIDE</span><h2 id="terminal-intro-title">Meet your practice terminal.</h2><p>Explore the two highlighted areas, then try the terminal yourself.</p></div>
    <figure className="terminal-orientation-figure">
      <figcaption className="terminal-intro-guide"><PartTabs active={active} onChange={setActive}/><p role="status">{parts[active].description}</p><div className="terminal-intro-actions"><button type="button" className="terminal-intro-enlarge" onClick={()=>setEnlarged(true)}><ZoomIn size={18}/> View larger</button>{active===1&&<button type="button" className="terminal-intro-back" onClick={()=>setActive(0)}>Back</button>}<button type="button" className="primary-button" onClick={active===0?()=>setActive(1):onStart}>{active===0?'Next: Command box':'Try the terminal'} <ArrowRight size={18}/></button></div></figcaption>
      <OrientationPicture active={active}/>
    </figure>
    {enlarged&&<EnlargedOrientation active={active} onChange={setActive} onClose={()=>setEnlarged(false)}/>}
  </section>;
}
