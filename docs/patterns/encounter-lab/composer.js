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
  // Roles that can stand in when a role has no fresh pattern left at this tier (there is only one "release").
  const KIN={teach:["tactical","harvest"],release:["harvest","evasion"],assault:["tactical","evasion"],
    harvest:["evasion","tactical"],tactical:["assault","pattern"],evasion:["pattern","harvest"],pattern:["evasion","tactical"]};
  // Three candidates must be three different fights: no pattern twice until every fitting one is used.
  function pool(brief,role,mine,taken){
    const fresh=p=>!mine.has(p.id)&&!taken.has(p.id), fit=CATALOG.filter(p=>p.tiers.some(t=>Math.abs(t-brief.tier)<=1));
    const tries=[compatible(brief,role).filter(fresh),fit.filter(p=>KIN[role].includes(p.role)&&fresh(p)),fit.filter(fresh),
      fit.filter(p=>!mine.has(p.id)),CATALOG.filter(p=>!mine.has(p.id))];
    return tries.find(t=>t.length);
  }
  // Measured in the game, not guessed: bullets near the test pilot on average, each pattern alone (compose.mjs --each --tier=4
  // --pressure=0.6, 12 s, seeds 6 and 9). Measure again when a recipe changes.
  const WEIGHT={"harbour-bell":3.7,"growing-armour":6.9,"ribbon-lesson":9,"restream-meadow":9.6,"crosscurrent-school":10.3,
    "two-colour-gate":10.5,"staggered-confession":10.6,"spiral-abbess":11.2,"spiral-shepherd":11.5,"slow-bloom-ledger":11.8,
    "breathing-reliquary":12,"gate-of-mouths":12.7,"spirit-ledger":13.7,"sidewinder-ambush":14.4,"suture-metronome":17.3,
    "cathedral-of-parts":20.7,"point-blank-tithe":20.9,"carrier-convoy":21.5,"squeeze-and-release":22.8,"twin-mirrors":25.7};
  // open on the lighter half of what fits, close on the heavier half
  function fitting(list,si){
    const by=list.slice().sort((a,b)=>WEIGHT[a.id]-WEIGHT[b.id]), half=Math.ceil(by.length/2);
    return si===0?by.slice(0,half):si===3?by.slice(-half):list;
  }
  // what the pattern fires is its own recipe (recipes.js), so a different pattern is a different fight
  const Recipes=typeof module!=="undefined"&&module.exports?require("./recipes.js"):root.GraftRecipes;
  function segmentEncounter(brief,candIdx,segIdx,pattern,segStart,segDur){
    const gid="seg"+segIdx+"-"+pattern.id, drawn=Recipes.draw(pattern.id,brief,gid,segStart,segDur);
    return {group:{id:gid,spawn:{at_s:segStart},members:drawn.members},emitters:drawn.emitters,
      rationale:pattern.id+" ("+pattern.type+", T"+pattern.tiers.join("/")+", "+pattern.role+
        ") for "+brief.archetype+" segment "+(segIdx+1)};
  }
  // The lead ship of every part is the same ship: one path from its first part to the end of the fight. Between its turns it waits high
  // up with its guns quiet while the others have the screen. It can be worn down all the way but falls only in its last part.
  function joinLead(groups,emitters,total){
    const r3=v=>Math.round(v*1000)/1000, way=[], from={}; let hp=0,kind,lives=0;
    groups.forEach(g=>{const i=g.members.findIndex(m=>m.lead); if(i<0)return;
      const m=g.members.splice(i,1)[0], pts=m.path.waypoints.map(w=>Object.assign({},w,{t:r3(w.t+g.spawn.at_s)}));
      from[g.id+"/"+m.id]=true; kind=m.kind; hp+=m.hp;
      lives=g.spawn.at_s+0.6*(m.path.waypoints[m.path.waypoints.length-1].t);
      if(way.length){way.pop();                                  // it does not leave
        const back=pts[1].t-1.3, was=way[way.length-1].t;
        if(back-was>2.2)way.push({t:r3(was+1.1),x:180,y:64,ease:"smooth"},{t:r3(back),x:180,y:64});
        pts.shift();                                             // nor come in again
        while(pts.length&&pts[0].t<=way[way.length-1].t+0.05)pts.shift();}
      way.push(...pts);});
    if(!way.length)return;
    const end=way.pop(), was=way[way.length-1].t, t0=way[0].t;
    if(total-end.t>2)way.push({t:r3(was+1.1),x:180,y:64,ease:"smooth"},{t:r3(total-1),x:180,y:64},{t:total,x:180,y:-150,ease:"smooth"});
    else way.push(end);
    way.forEach(w=>{w.t=r3(w.t-t0);});
    const span=total-t0, mine=emitters.filter(e=>from[e.source.group+"/"+e.source.member]);
    mine.forEach(e=>{e.source={group:"lead",member:"ship"};});
    // nobody sits out the finale: a lead with no drawing in the last part adds slow rings behind the others
    const fin=groups[groups.length-1];
    if(!Object.keys(from).some(k=>k.startsWith(fin.id+"/")))emitters.push({id:"lead-finale",source:{group:"lead",member:"ship"},start_s:r3(fin.spawn.at_s+1.6),
      end_s:r3(total-1.5),period_s:1.5,stop_on_source_death:true,offset:{x:0,y:30},
      pattern:{type:"ring",count:16,angle_deg:90,angle_step_deg:11,speed:66,sequence:[{ammo:"orb",compatibility:"pink",look:2}]}});
    groups.unshift({id:"lead",spawn:{at_s:t0},members:[{id:"ship",kind,hp:Math.round(Math.max(hp,26*span)),lives_s:r3(lives-t0),path:{waypoints:way}}]});
    for(let i=groups.length-1;i>=0;i--)if(!groups[i].members.length)groups.splice(i,1);
  }
  // brief: {archetype,duration_s,tier,pressure 0..1,graft 0..1,seed,locks?{segIdx:patternId}}
  function compose(brief){
    if(!ARCHETYPES.includes(brief.archetype))throw new Error("archetype one of "+ARCHETYPES.join("/"));
    const roles=RHYTHMS[brief.archetype];
    // One fight, not four ideas: each part is longer than the last, comes in while the one before it still leaves, and asks more.
    const OVER=1.5, full=brief.duration_s+OVER*(roles.length-1), durs=[0.2,0.23,0.25,0.32].map(k=>k*full);
    const starts=durs.map((d,i)=>Math.round((durs.slice(0,i).reduce((a,v)=>a+v,0)-OVER*i)*1000)/1000);
    const AIM=[6,11,15,26];                        // how heavy each part should be, on the WEIGHT scale
    const LEAD=["gunship","shell","lancer"];      // each of the three is led by another High Orbit ship
    const biases=[{name:"rich line",graft:Math.min(1,brief.graft+0.2),pressure:brief.pressure},
      {name:"safe line",graft:Math.max(0,brief.graft-0.2),pressure:Math.max(0,brief.pressure-0.2)},
      {name:"pressure line",graft:brief.graft,pressure:Math.min(1,brief.pressure+0.2)}];
    const taken=new Set(Object.values(brief.locks||{}));
    return biases.map((bias,ci)=>{
      const mine=new Set(Object.values(brief.locks||{}));
      const r=rng((brief.seed||1)*1000+ci*77+brief.tier);
      const b=Object.assign({},brief,bias);
      const groups=[],emitters=[],segments=[];
      roles.forEach((role,si)=>{
        const locked=brief.locks&&brief.locks[si];
        const pattern=locked?CATALOG.find(p=>p.id===locked):pick(r,fitting(pool(b,role,mine,taken),si));
        mine.add(pattern.id);taken.add(pattern.id);
        const part=Object.assign({},b,{lead:LEAD[ci%3],dense:Math.max(0.72,Math.min(1.35,Math.sqrt(AIM[si]/WEIGHT[pattern.id])))});
        const seg=segmentEncounter(part,ci,si,pattern,starts[si],durs[si],r);
        groups.push(seg.group);emitters.push(...seg.emitters);
        segments.push({index:si,role,pattern:pattern.id,locked:!!locked,standin:!locked&&pattern.role!==role,rationale:seg.rationale});
      });
      joinLead(groups,emitters,brief.duration_s);
      const enc={schema:"graft.encounter",version:1,
        id:"composer-"+brief.archetype+"-t"+brief.tier+"-s"+(brief.seed||1)+"-c"+ci,
        duration_s:brief.duration_s,
        phase_clock:{period_s:brief.duration_s,phases:roles.map((role,i)=>(
          {id:role+"-"+i,start_s:starts[i],end_s:i+1<roles.length?starts[i+1]:brief.duration_s}))},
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
  const api={CATALOG,WEIGHT,ARCHETYPES,RHYTHMS,compose,regenerate};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  root.GraftComposer=api;
})(typeof window!=="undefined"?window:globalThis);
