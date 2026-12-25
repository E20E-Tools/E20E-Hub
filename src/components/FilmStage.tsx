"use client";

import { useEffect, useRef, useState } from "react";
import { Companion } from "./Companion";

import "./film-stage.css";

const character = "Archi";

type WatchProps = { iconOnly?: boolean; name?: string; ar?: boolean; poster?: boolean };

export function WatchFilm({ iconOnly = false, name = character, ar = false, poster = false }: WatchProps) {
 const modal = useRef<HTMLDialogElement>(null);
 const trigger = useRef<HTMLButtonElement>(null);
 const [open, setOpen] = useState(false);
 const [failed, setFailed] = useState(false);

 const base = "/films/" + name;
 const version = name === "E20E.Tools" ? "?v=eight-cc4" : name === "Muhaki" ? "?v=m1a" : "";
 const family = name === "E20E.Tools";
 const title = family ? (ar ? "فيلم العائلة" : "The family film") : name;
 const play = ar ? "شاهد " : (family ? "Watch " : "Meet ");
 const close = ar ? "إغلاق" : "Close";
 useEffect(() => {
   if (open) modal.current?.showModal();
 }, [open]);

 return <>
  <button ref={trigger} type="button" aria-expanded={open} dir={ar?"rtl":"ltr"} aria-haspopup="dialog" aria-label={iconOnly ? play + title : undefined} title={iconOnly ? play + title : undefined} className={iconOnly ? "ea-film-icon" : poster ? "ea-film-thumb" : "ea-watch"} onClick={()=>{setFailed(false);setOpen(true)}}>
    {poster && <img src={base+".jpg"+version} width={320} height={180} alt="" loading="lazy" decoding="async" />}
    <span className="ea-play" aria-hidden="true" />
    {!iconOnly && <><span>{!poster && play}<bdi>{title}</bdi></span>
    <time dir="ltr">{family ? "02:55" : name === "Nouri" ? "01:16" : "00:30"}</time></>}
  </button>
  {open && <dialog ref={modal} className="ea-cinema" aria-label={title} dir={ar?"rtl":"ltr"}
    onClose={()=>{setOpen(false);trigger.current?.focus()}} onClick={e=>{if(e.target === e.currentTarget)modal.current?.close()}}>
    <div className="ea-toolbar"><strong><bdi>{title}</bdi></strong><button type="button" aria-label={close} onClick={()=>modal.current?.close()}>×</button></div>
    <video key={family && ar ? "ar" : "en"} src={base+".mp4"+version} aria-label={title} poster={base+".jpg"+version} autoPlay playsInline controls preload="metadata" onError={()=>setFailed(true)}>
     <track src={base+".en.vtt"+version} srcLang="en" kind="captions" label="English" default={!family || !ar} />
     {family && <track src={base+".ar.vtt"+version} srcLang="ar" kind="captions" label="العربية" default={ar} />}
    </video>
    {name==="Muhaki" ? <a href="https://muhaki.e20e.tools/family/Muhaki.html" target="_blank" rel="noopener noreferrer">{ar?"استكشف محاكي ثلاثي الأبعاد":"Explore Muhaki in 3D"} ↗</a> : <a href={"/experience/films/index.html#"+name}>{ar?"مكتبة الأفلام الإنجليزية":"More English films"}</a>}
    {failed && <a href={base+".mp4"+version}>{ar?"فتح الفيديو مباشرة":"Open the video directly"}</a>}
  </dialog>}
 </>
}

export function WelcomeScene({ compact = false, ar = false }: { compact?: boolean; ar?: boolean }) {
 const [paused, setPaused] = useState(false);
 const [reduced, setReduced] = useState(false);
 useEffect(()=>{
   const media=window.matchMedia?.("(prefers-reduced-motion: reduce)");
   if (!media) return;
   const sync=()=>setReduced(media.matches);
   sync();
   media.addEventListener?.("change",sync);
   return ()=>media.removeEventListener?.("change",sync);
 },[]);
 const quiet=paused||reduced;
 return <div className={compact?"ea-scene ea-small":"ea-scene"} data-quiet={quiet} dir={ar?"rtl":"ltr"}>
  <svg viewBox="0 0 600 360" className="ea-lines" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 91H103Q141 91 141 129V216Q141 254 177 254H603M4 171H600M470 254V109Q470 70 507 70H601" opacity=".37"/><path d="M6 91H103Q141 91 141 129V216Q141 254 177 254H603M4 171H600M470 254V109Q470 70 507 70H601" className="ea-lights" strokeWidth="3"/><g transform="translate(103 91)"><circle r="14" opacity=".37"/><circle className="ea-blip" cx="0" cy="0" fill="currentColor" r="6" stroke="none"/></g><g transform="translate(141 171)"><circle r="14" opacity=".37"/><circle className="ea-blip" cx="0" cy="0" fill="#ffce73" r="6" stroke="none"/></g><g transform="translate(85 171)"><circle r="14" opacity=".37"/><circle className="ea-blip" cx="0" cy="0" fill="currentColor" r="6" stroke="none"/></g><g transform="translate(470 171)"><circle r="14" opacity=".37"/><circle className="ea-blip" cx="0" cy="0" fill="#ffce73" r="6" stroke="none"/></g><g transform="translate(470 254)"><circle r="14" opacity=".37"/><circle className="ea-blip" cx="0" cy="0" fill="currentColor" r="6" stroke="none"/></g><g transform="translate(522 70)"><circle r="14" opacity=".37"/><circle className="ea-blip" cx="0" cy="0" fill="#ffce73" r="6" stroke="none"/></g></svg>
  <div className="ea-model">
   <Companion character={character} paused={quiet} pose="idle">
     <img src="/family/Archi.webp" alt="" width={300} height={320} />
   </Companion>
  </div>
  <div className="ea-caption">
    <p className="ea-greeting">{ar?"أهلًا بك، أنا ":"Hi, I’m "}<bdi>{character}</bdi></p>
    <p className="ea-message">{ar?"لنُدِر أدوات مكتبتك معًا.":"Let’s manage the tools in your library."}</p>
    <WatchFilm ar={ar} />
  </div>
  <button type="button" className="ea-pause" onClick={()=>setPaused(!paused)}
    aria-label={ar?(paused?"تشغيل الحركة":"إيقاف الحركة"):(paused?"Resume animation":"Pause animation")}>{paused?"▶":"Ⅱ"}</button>
 </div>
}
