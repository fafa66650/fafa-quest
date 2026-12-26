function b64urlEncode(obj){const s=JSON.stringify(obj),bytes=new TextEncoder().encode(s);let bin='';bytes.forEach(b=>bin+=String.fromCharCode(b));return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64urlDecode(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const bin=atob(s),bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));return JSON.parse(new TextDecoder().decode(bytes))}
// V3 compact : aucune donnée nominative. Format court pour garder un QR facile à scanner.
export function makeTeamPayload(session,team){return {v:3,s:session.scenarioId,d:session.difficulty,m:session.durationMin,t:[team.name,team.code,(team.members||[]).length,team.teamKey,team.startWorldIndex||0]}}
export function makeTeamLink(session,team){const u=new URL(location.href);u.hash='';u.search='';u.searchParams.set('team',b64urlEncode(makeTeamPayload(session,team)));return u.toString()}
export function parseTeamPayload(raw){try{
  if(typeof raw!=='string'||!raw||raw.length>4096||!/^[A-Za-z0-9_-]+$/.test(raw))return null;
  const p=b64urlDecode(raw);if(!p||typeof p!=='object')return null;
  let scenarioId,difficulty,durationMin,team;
  if(p.v===3&&Array.isArray(p.t)&&p.t.length>=5){scenarioId=p.s;difficulty=p.d;durationMin=p.m;team={name:p.t[0],code:p.t[1],memberCount:p.t[2],teamKey:p.t[3],startWorldIndex:p.t[4]}}
  else if([1,2].includes(p.v)&&p.team&&typeof p.team==='object'){scenarioId=p.scenarioId;difficulty=p.difficulty;durationMin=p.durationMin;team={name:p.team.name,code:p.team.code,memberCount:p.team.memberCount??(Array.isArray(p.team.members)?p.team.members.length:0),teamKey:p.team.teamKey,startWorldIndex:p.team.startWorldIndex}}
  else return null;
  if(typeof scenarioId!=='string'||!scenarioId||scenarioId.length>80||typeof team.code!=='string'||!/^[A-Za-z0-9]{6}$/.test(team.code))return null;
  const integer=(value,min,max,defaultValue)=>{const n=Number(value);return Number.isFinite(n)?Math.min(max,Math.max(min,Math.round(n))):defaultValue};
  return {v:3,scenarioId,difficulty:['decouverte','aventure','expert','maitre'].includes(difficulty)?difficulty:'aventure',durationMin:integer(durationMin,10,1440,60),team:{name:typeof team.name==='string'?team.name.slice(0,30):'Équipe',code:team.code.toUpperCase(),memberCount:integer(team.memberCount,0,99,0),teamKey:/^(0[1-9]|1[0-2])$/.test(String(team.teamKey))?String(team.teamKey):'01',startWorldIndex:integer(team.startWorldIndex,0,11,0)}};
}catch{return null}}
