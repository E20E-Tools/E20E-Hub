"use client";

import { useEffect, useRef, useState } from "react";
import { Companion } from "./Companion";

import "./film-stage.css";

const character = "Archi";

type WatchProps = { name?: string; ar?: boolean; poster?: boolean };

export function WatchFilm({ name = character, ar = false, poster = false }: WatchProps) {
 const modal = useRef<HTMLDialogElement>(null);
 const [open, setOpen] = useState(false);
 const [failed, setFailed] = useState(false);

 const base = "/films/" + name;
 const family = name === "E20E.Tools";
 const title = family ? (ar ? "فيلم العائلة" : "The family film") : name;
 const play = ar ? "شاهد " : (family ? "Watch " : "Meet ");
 const close = ar ? "إغلاق" : "Close";
 useEffect(() => {
   if (open) modal.current?.showModal();
 }, [open]);

 return <>
  <button type="button" dir={ar?"rtl":"ltr"} aria-haspopup="dialog" className={poster ? "ea-film-thumb" : "ea-watch"} onClick={()=>{setFailed(false);setOpen(true)}}>
    {poster && <img src={base+".jpg"} width={320} height={180} alt="" loading="lazy" />}
    <span className="ea-play" aria-hidden="true" />
    <span>{!poster && play}<bdi>{title}</bdi></span>
    <time dir="ltr">{family ? "03:00" : "00:30"}</time>
  </button>
  {open && <dialog ref={modal} className="ea-cinema" aria-label={title} dir={ar?"rtl":"ltr"}
    onClose={()=>setOpen(false)} onClick={e=>{if(e.target === e.currentTarget)modal.current?.close()}}>
    <div className="ea-toolbar"><strong><bdi>{title}</bdi></strong><button type="button" aria-label={close} onClick={()=>modal.current?.close()}>×</button></div>
    <video src={base+".mp4"} aria-label={title} poster={base+".jpg"} autoPlay playsInline controls preload="metadata" onError={()=>setFailed(true)}>
     <track src={base+".en.vtt"} srcLang="en" kind="captions" label="English" default={!ar} />
     <track src={base+".ar.vtt"} srcLang="ar" kind="subtitles" label="العربية" default={ar} />
    </video>
    {failed && <a href={base+".mp4"}>{ar?"فتح الفيديو مباشرة":"Open the video directly"}</a>}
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


export function FamilyFilms({ ar }: { ar: boolean }) {
 return <section dir={ar?"rtl":"ltr"} className="ea-reel s-section" id="family-films" aria-labelledby="ea-reel-heading">
 <div className="ea-feature">
  <WatchFilm poster ar={ar} name="E20E.Tools" />
  <div>
   <h2 id="ea-reel-heading">{ar?"هل نوقف نظام الفوترة؟":"Can we switch off the old billing system?"}</h2>
   <p>{ar?"مرّ تسعون يومًا دون تسجيل دخول. تتبّع مع نوري فاتورة واحدة واكتشف ما يحدث عند منتصف الليل.":"No one has signed in for 90 days. Follow one invoice with Nouri and see what still happens at midnight."}</p>
   <WatchFilm ar={ar} name="E20E.Tools" />
  </div>
 </div>
 <h3>{ar?"تعرّف على كل شخصية في ٣٠ ثانية":"Meet the team in 30 seconds each"}</h3>
 <div className="ea-grid">
 {["Nouri","Mimari","Marsadi","Marji","Mizani","Mulhimi","Manhaji","Archi"].map(name=><WatchFilm ar={ar} name={name} poster key={name} />)}
 </div>
 </section>
}
