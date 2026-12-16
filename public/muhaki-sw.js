const cacheName="muhaki-standalone-5",url="/E20E-Lab.html";
async function refresh(){
 const res=await fetch(url,{cache:"no-store",credentials:"omit"});
 if(!res.ok||!res.headers.get("content-type")?.includes("text/html")||!(await res.clone().text()).includes("MUHAKI"))throw Error();
 const cache=await caches.open(cacheName);await cache.put(url,res)
}
self.addEventListener("install",e=>e.waitUntil(refresh()))
self.addEventListener("fetch",e=>{
 const dest=new URL(e.request.url)
 if(e.request.mode!=="navigate"||dest.origin!==self.location.origin||!["/lab","/lab/"].includes(dest.pathname))return;
 e.respondWith(fetch(e.request).catch(async()=>await (await caches.open(cacheName)).match(url)||Response.error()))
 e.waitUntil(refresh().catch(()=>{}))
})
