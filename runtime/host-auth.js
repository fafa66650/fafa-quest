import {storage} from './storage.js';
const KEY='hostPinHash';
const UNLOCK='fafaquest-host-unlocked';
let memoryUnlocked=null;
const revisionKey='hostPinRevision';
function pinRevision(){return storage.get(revisionKey)||storage.get(KEY)||null}
function unlockCurrent(){memoryUnlocked=pinRevision();ssSet(UNLOCK,memoryUnlocked)}
function ssGet(k){try{return sessionStorage.getItem(k)}catch{return null}}
function ssSet(k,v){try{sessionStorage.setItem(k,v)}catch{}}
function ssRemove(k){try{sessionStorage.removeItem(k)}catch{}}
function fallbackHash(value){
  let h1=0x811c9dc5,h2=0x9e3779b9;const s=String(value);
  for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,0x01000193)>>>0;h2=Math.imul(h2^(c+i),0x85ebca6b)>>>0}
  return `local-v1:${h1.toString(16).padStart(8,'0')}${h2.toString(16).padStart(8,'0')}`;
}
async function digest(v){
  if(globalThis.crypto?.subtle&&globalThis.TextEncoder){
    try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(v)));
    return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch{}
  }
  return fallbackHash(v);
}
export const hostPinExists=()=>typeof storage.get(KEY)==='string'&&!!storage.get(KEY);
export const hostUnlocked=()=>hostPinExists()&&!!pinRevision()&&(memoryUnlocked===pinRevision()||ssGet(UNLOCK)===pinRevision());
export async function setHostPin(pin){
  if(!/^\d{4,8}$/.test(String(pin)))throw new Error('Le code doit contenir 4 à 8 chiffres.');
  const hash=await digest(pin);
  storage.set(KEY,hash);
  storage.set(revisionKey,globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`);
  unlockCurrent();
  return true;
}
export async function verifyHostPin(pin){
  if(!/^\d{4,8}$/.test(String(pin)))return false;
  const stored=storage.get(KEY),revision=pinRevision();if(typeof stored!=='string'||!stored)return false;
  const ok=(stored.startsWith('local-v1:')?fallbackHash(pin):await digest(pin))===stored;
  if(ok&&storage.get(KEY)===stored&&pinRevision()===revision){unlockCurrent();return true}
  return false;
}
export function lockHost(){memoryUnlocked=null;ssRemove(UNLOCK)}
export function resetHostPin(){memoryUnlocked=null;storage.remove(KEY);storage.remove(revisionKey);ssRemove(UNLOCK)}
