// Encounter Composer P0 — composition grammar + brief-to-three-candidates.
// Isolated tool candidates only (encounter hold stands; no campaign merge).
// Deterministic: same brief+seed => same candidates. Output is ordinary
// graft.encounter v1 JSON, editable in Encounter Lab, exportable to native lab.
(function (root) {
  "use strict";
  // Curated subset of the 28-pattern library (docs/patterns): id, type, tiers, role.
  const CATALOG = [
    ["ribbon-lesson","wave",[1,2],"teach"],["crosscurrent-school","wave",[1,2],"teach"],
    ["growing-armour","wave",[2,3],"harvest"],["staggered-confession","boss",[2,3],"tactical"],
    ["restream-meadow","wave",[3,4],"evasion"],["two-colour-gate","wave",[3,5],"tactical"],
    ["slow-bloom-ledger","wave",[4,5],"harvest"],["point-blank-tithe","wave",[4,5],"harvest"],
    ["suture-metronome","boss",[2,4,5],"pattern"],["breathing-reliquary","boss",[3,4],"pattern"],
    ["cathedral-of-parts","boss",[4,5],"tactical"],["spirit-ledger","boss",[4,5],"evasion"],
    ["squeeze-and-release","wave",[3,4],"release"],["carrier-convoy","wave",[2,3],"tactical"],
    ["sidewinder-ambush","wave",[3,4],"assault"],["spiral-shepherd","wave",[4,5],"pattern"],
    ["harbour-bell","boss",[1,2],"teach"],["gate-of-mouths","boss",[2,3],"assault"],
    ["twin-mirrors","boss",[3,4],"pattern"],["spiral-abbess","boss",[3,4,5],"pattern"]
  ].map(([id,type,tiers,role])=>({id,type,tiers,role}));
  const ARCHETYPES = ["assault","evasion","harvest","tactical","pattern","spectacle","hybrid"];
  const RHYTHMS = { // segment role sequences (grammar productions)
    assault:["teach","assault","assault","release"],
    evasion:["teach","evasion","pattern","release"],
    harvest:["teach","harvest","harvest","release"],
    tactical:["teach","tactical","assault","release"],
    pattern:["teach","pattern","pattern","release"],
    spectacle:["teach","assault","pattern","release"],
    hybrid:["teach","harvest","tactical","release"]
  };
  function rng(seed){let a=seed>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  function pick(r,arr){return arr[Math.floor(r()*arr.length)];}
  function compatible(brief,role){
    return CATALOG.filter(p=>p.role===role && p.tiers.some(t=>Math.abs(t-brief.tier)<=1));
  }
  function segmentEncounter(brief,candIdx,segIdx,pattern,segStart,segDur,r){
    const gid="seg"+segIdx+"-"+pattern.id;
    const members=[],emitters=[];
    const n=pattern.type==="boss"?1:3;
    for(let i=0;i<n;i++){
      const x=n===1?180:70+i*110, mid="m"+i;
      members.push({id:mid,kind:pattern.type==="boss"?"gunship":"loop",hp:pattern.type==="boss"?220:14,
        path:{waypoints:[{t:0,x,y:-40},{t:1.2,x,y:pattern.type==="boss"?120:150,ease:"smooth"},
          {t:segDur-1,x:x+(i%2?36:-36),y:170},{t:segDur,x,y:-60}]}});
      const pinkShare=Math.max(0.15,Math.min(0.9,brief.graft));
      const seq=[];const seqLen=5;
      for(let k=0;k<seqLen;k++)seq.push(k/seqLen<pinkShare?
        {ammo:"seed",compatibility:"pink",look:1}:{ammo:"thorn",compatibility:"red",look:3});
      emitters.push({id:gid+"-e"+i,source:{group:gid,member:mid},
        start_s:Math.round((segStart+1.4+i*0.18)*1000)/1000,
        end_s:Math.round((segStart+segDur-0.6)*1000)/1000,
        period_s:Math.round((1.5-brief.pressure*0.7)*100)/100,stop_on_source_death:true,
        pattern:{type:pattern.role==="pattern"?"fan":"aimed",count:pattern.type==="boss"?5:3,
          spread_deg:44,speed:78+brief.tier*9,angle_deg:90,sequence:seq}});
    }
    return {group:{id:gid,spawn:{at_s:segStart},members},emitters,
      rationale:pattern.id+" ("+pattern.type+", T"+pattern.tiers.join("/")+", "+pattern.role+
        ") for "+brief.archetype+" segment "+(segIdx+1)};
  }
  // brief: {archetype,duration_s,tier,pressure 0..1,graft 0..1,seed,locks?{segIdx:patternId}}
  function compose(brief){
    if(!ARCHETYPES.includes(brief.archetype))throw new Error("archetype one of "+ARCHETYPES.join("/"));
    const roles=RHYTHMS[brief.archetype], segDur=brief.duration_s/roles.length;
    const biases=[{name:"rich line",graft:Math.min(1,brief.graft+0.2),pressure:brief.pressure},
      {name:"safe line",graft:Math.max(0,brief.graft-0.2),pressure:Math.max(0,brief.pressure-0.2)},
      {name:"pressure line",graft:brief.graft,pressure:Math.min(1,brief.pressure+0.2)}];
    return biases.map((bias,ci)=>{
      const r=rng((brief.seed||1)*1000+ci*77+brief.tier);
      const b=Object.assign({},brief,bias);
      const groups=[],emitters=[],segments=[];
      roles.forEach((role,si)=>{
        const locked=brief.locks&&brief.locks[si];
        const pool=compatible(b,role);
        const pattern=locked?CATALOG.find(p=>p.id===locked):pick(r,pool.length?pool:CATALOG);
        const seg=segmentEncounter(b,ci,si,pattern,si*segDur,segDur,r);
        groups.push(seg.group);emitters.push(...seg.emitters);
        segments.push({index:si,role,pattern:pattern.id,locked:!!locked,rationale:seg.rationale});
      });
      const enc={schema:"graft.encounter",version:1,
        id:"composer-"+brief.archetype+"-t"+brief.tier+"-s"+(brief.seed||1)+"-c"+ci,
        duration_s:brief.duration_s,
        phase_clock:{period_s:brief.duration_s,phases:roles.map((role,i)=>(
          {id:role+"-"+i,start_s:i*segDur,end_s:(i+1)*segDur}))},
        groups,emitters,
        composer:{brief:{archetype:brief.archetype,tier:brief.tier,seed:brief.seed||1,
          pressure:brief.pressure,graft:brief.graft},candidate:bias.name,segments,
          status:"isolated candidate; encounter hold stands, no production merge"}};
      return {name:bias.name,encounter:enc,segments};
    });
  }
  // Lock a segment pattern and regenerate the rest from a new seed.
  function regenerate(brief,lockedSegments,newSeed){
    const locks={};lockedSegments.forEach(s=>{locks[s.index]=s.pattern;});
    return compose(Object.assign({},brief,{seed:newSeed,locks}));
  }
  const api={CATALOG,ARCHETYPES,RHYTHMS,compose,regenerate};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  root.GraftComposer=api;
})(typeof window!=="undefined"?window:globalThis);
