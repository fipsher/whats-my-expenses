const version="68fc0c4aed30e583c8dfec6f76a569f71f634a87a4041ab48c1fa36132661303",files=["index.html","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","assets/index-i-XdDYE7.js","assets/style-iIApr92s.css"],integrityByFile=["sha256-jZQKi+LLw6oUxQL41kDc0o1Mej5NVyhkFgZb2hlo6hk=","sha256-A6HJ9j5N2T109rxIZ2qbghyFv9PVAKbMPDXD6qpDuks=","sha256-oyuyHKrVweA42zRfTKw4kPzrsnTvY9be4VzyYps3EL8=","sha256-dqLndNxknEAoblxTgEwMTa347jfEv+xU4avwEJoQpa0=","sha256-no6LL0yROqHWX42K4b/COJIK8iyAyBtyBhHBQrEk4UQ=","sha256-lkC95dA923AuhswfR2V2v519o2/rA7SmfX9AER69XR0=","sha256-ONLaoTMEF189PX6rqwmsKAnKcONwh812gC3egOrTnC0="];
/* global files, version, integrityByFile */
const scope=self.registration.scope
const prefix='wme:'+scope+':'
const key=prefix+version
const assets=files.map(name=>new URL(name,scope).href)
async function install(){
  // Reject partial releases, including stale index.html from an HTTP cache.
  // Wait for all tabs to close unless the user requests activation in Settings.
  const requests=assets.map((url,i)=>new Request(url,{
    cache:'reload',integrity:integrityByFile[i],credentials:'omit'
  }))
  const cache=await caches.open(key)
  await cache.addAll(requests)
}
self.addEventListener('install',event=>event.waitUntil(install()))
self.addEventListener('message',event=>{
  if(event.data==='activate-update'){
    event.waitUntil(self.skipWaiting())
    return
  }
  if(!['check-cache','repair-cache'].includes(event.data)||!event.ports[0])return
  event.waitUntil((async()=>{
    if(event.data==='repair-cache')await install()
    const cache=await caches.open(key)
    const entries=await cache.keys()
    event.ports[0].postMessage(assets.every(url=>entries.some(entry=>entry.url===url)))
  })().catch(()=>event.ports[0].postMessage(false)))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const old of await caches.keys()){
      if(old.startsWith(prefix)&&old!==key)await caches.delete(old)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET')return
  const path=request.mode==='navigate'&&request.url.startsWith(scope)?assets[0]:request.url
  if(!assets.includes(path))return
  event.respondWith(caches.open(key).then(async cache=>(await cache.match(path))||fetch(path)))
})
