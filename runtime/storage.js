const P='fafaquest:';
const memory=new Map(),removed=new Set();let degraded=false;
export const storage={
  get(k,f=null){if(removed.has(k))return f;if(memory.has(k)){try{return JSON.parse(memory.get(k))}catch{return f}}try{const v=localStorage.getItem(P+k);return v===null?f:JSON.parse(v)}catch{return f}},
  set(k,v){const json=JSON.stringify(v);removed.delete(k);try{localStorage.setItem(P+k,json);memory.delete(k)}catch{memory.set(k,json);degraded=true}return v},
  remove(k){memory.delete(k);try{localStorage.removeItem(P+k);removed.delete(k)}catch{removed.add(k);degraded=true}},
  keys(){const out=new Set(memory.keys());try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(P))out.add(k.slice(P.length))}}catch{}return [...out].filter(k=>!removed.has(k))}
};
export function persistentStorageAvailable(){if(degraded)return false;try{const k=P+'storage-probe';localStorage.setItem(k,'1');const ok=localStorage.getItem(k)==='1';localStorage.removeItem(k);return ok}catch{return false}}
let ch=null;try{if('BroadcastChannel'in globalThis)ch=new BroadcastChannel('fafaquest-live')}catch{}
let serial=0;const sender=Math.random().toString(36).slice(2);
export function publish(type,payload={}){const msg={type,payload,at:Date.now(),id:sender+':'+(++serial)};try{ch?.postMessage(msg)}catch{}try{localStorage.setItem(P+'pulse',JSON.stringify(msg))}catch{}}
export function subscribe(fn){const seen=new Set();const receive=m=>{if(!m||typeof m.type!=='string')return;if(m.id){if(seen.has(m.id))return;seen.add(m.id);if(seen.size>256)seen.delete(seen.values().next().value)}fn(m)};if(ch)ch.onmessage=e=>receive(e.data);addEventListener('storage',e=>{if(e.key===P+'pulse'&&e.newValue)try{receive(JSON.parse(e.newValue))}catch{}})}
/**
 * Migration non destructive : les parties et progressions locales compatibles sont conservées.
 */
export function migrateStorage(schema=8){
  const current=Number(storage.get('schemaVersion',0)||0);if(current>=schema)return;
  for(const k of storage.keys()){
    if(!k.startsWith('sessions:'))continue;
    const s=storage.get(k);if(!s||typeof s!=='object')continue;
    s.version=Math.max(Number(s.version||0),9);s.rotationMode=s.rotationMode!==false;s.pausedTotalMs=Number(s.pausedTotalMs||0);s.teams=Array.isArray(s.teams)?s.teams.filter(t=>t&&typeof t==='object'&&typeof t.id==='string'):[];
    s.teams.forEach((t,i)=>{t.teamKey=t.teamKey||String((i%12)+1).padStart(2,'0');t.members=Array.isArray(t.members)?t.members:[];t.roles=t.roles||{};t.startWorldIndex=Number(t.startWorldIndex||0)});storage.set(k,s);
  }
  for(const k of storage.keys()){
    if(!k.startsWith('progress:'))continue;const p=storage.get(k);if(!p||typeof p!=='object')continue;
    p.completedSteps=Array.isArray(p.completedSteps)?p.completedSteps:[];p.skippedSteps=Array.isArray(p.skippedSteps)?p.skippedSteps:[];p.skippedWorlds=Array.isArray(p.skippedWorlds)?p.skippedWorlds:[];p.inventory=Array.isArray(p.inventory)?p.inventory:[];p.answers=p.answers||{};p.events=Array.isArray(p.events)?p.events:[];p.seenChapters=Array.isArray(p.seenChapters)?p.seenChapters:[];p.memoryViews=p.memoryViews||{};p.hintsUsed=Number(p.hintsUsed||0);p.hintCost=Number(p.hintCost||0);p.attempts=Number(p.attempts||0);p.score=Number(p.score||0);if(!Number.isFinite(p.elapsedMs))p.elapsedMs=null;storage.set(k,p);
  }
  storage.set('schemaVersion',schema);
}
