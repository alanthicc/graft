shader_type canvas_item;
uniform sampler2D shell : source_color, filter_linear, repeat_disable;
uniform sampler2D bounds : filter_linear, repeat_disable;
uniform float level;
uniform bool heart_guard=false;
uniform float lift=0.;
uniform float activity;
uniform bool tail;
uniform sampler2D cloth_mid : source_color, filter_linear, repeat_disable;
uniform float hit;
uniform bool verify_sample;
uniform float hit_side;
uniform vec2 hit_axis;
uniform vec2 graze_axis;
uniform float thrown;
uniform float latch;
uniform float closing;
// Seconds on the flight clock, time since socket seating, fracture and seal.
uniform vec4 waves=vec4(0.,4.,4.,4.);
uniform vec4 roll_light=vec4(0.,0.,4.,1.);
uniform vec2 seated_axis;
float band(float dist,float w){
 return 1.-smoothstep(.0,w,abs(dist));
}
uniform vec4 out_open;
uniform vec4 out_sealed;
uniform float seat;
uniform vec4 prior_hit=vec4(0.,0.,4.,0.);

// Three overlapping edges on each run of vanes and two concentric engine guards.
// The section beneath each lip continues through the seam.
float layer_front(float path,float width,float bend,float t){
 float row=floor(path/width);
 float rib=row*width+width*.13+bend;
 float start=rib-width*.14;
 float end=rib+width*.86;
 float rise=smoothstep(start-.047,start+.047,t);
 float seat_back=1.-smoothstep(end-.052,end+.052,t);
 return rise*seat_back;
}
void fragment(){
 vec2 size=vec2(147.,178.);
 vec2 p=UV*size;
 vec2 d=abs(p-vec2(73.5,79.));
 bool full=level>=.99999;
 bool empty=level<=.00001;
 
 vec2 a_uv=UV;
 vec2 b_uv=UV;
 float route=0.;
 float overlap=0.;
 float lip=0.;
 float woven=0.;
 float offset;
 vec2 vpos=p-vec2(73.5,79.);
 float plate=0.;
 float seating=0.;
 float opening=0.;
 float injury=0.;
 float frame_side=sign(vpos.x);
 float beat=fract(waves.x*.87);
 float groove=0.;
 float bank=roll_light.x;
 float growth;
 float cover=1.;
 if(tail){
   // Register both sides of the moving strip to their actual material widths.
   float v=clamp((p.y-97.)/74.,0.,1.);
   float front=level*1.4-.236;
   float amount=smoothstep(-.15,.15,front-v);
   float sy=97.+(p.y-97.)/mix(67./74.,1.,amount);
   float side=step(73.5,p.x);
   vec4 limits=texture(bounds,vec2(.25+.5*side,sy/178.))*147.;
   vec2 span=mix(limits.xy,limits.zw,amount);
   float across=(p.x-span.x)/max(1.,span.y-span.x);
   float m=clamp(across,0.,1.);
   float fold=(side>.5?1.0-m:m);
   float arc=(.033*sin(4.2*fold+5.*v)+.019*sin(13.*v+fold*2.))*(1.-smoothstep(.72,.96,v));
   float dist_out=max(span.x-p.x,p.x-span.y);
   cover=1.-smoothstep(1.,2.5,dist_out);
   offset=front-(sy-97.)/74.-arc;
   a_uv=vec2(mix(limits.x,limits.y,across),97.+(sy-97.)*67./74.)/size;
   b_uv=vec2(mix(limits.z,limits.w,across),sy)/size;
   // Woven cord travels into the frayed channels first. Coat the two outer lips last.
   float knuckle=band(fold-.41-.12*sin(7.*v),.2);
   offset+=.045*knuckle-.019*band(fold-.89,.18);
   woven=band(offset+.081,.134);
   growth=smoothstep(-.114,.106,offset);
   if(full||empty){a_uv=UV;b_uv=UV;cover=1.;}
 }else{
   // One continuous wake from the heart. Start near the sash pin.
   float wingSpan=mix(55.,30.,closing);
   float center=length(vec2(d.x*.011,d.y*.012));
   float wing=.19+length(vec2(d.x-16.,(p.y-89.)*mix(.78,.42,closing)))*.70/wingSpan;
   float engine=.29+clamp((p.y-102.)/43.,0.,1.)*.53+d.x*.001;
   float along=mix(center,wing,smoothstep(14.,24.,d.x)*smoothstep(59.,75.,p.y));
   along=mix(along,engine,smoothstep(99.,115.,p.y)*(1.-smoothstep(20.,29.,d.x)));
   if(p.y<59.)along=mix(.57+.38*clamp((56.-p.y)/25.,0.,1.),along,smoothstep(43.,59.,p.y));
   float lateral=abs(vpos.x+bank*3.2);
   float span=mix(54.,34.,closing);
   float spread=clamp((lateral-14.)/span,.0,1.);
   float root_mask=smoothstep(11.,22.,lateral)*smoothstep(56.,77.,p.y);
   float vane_depth=(p.y-84.)-max(0.,lateral-18.)*mix(.43,.12,closing);
   float zone=smoothstep(-7.,20.,vane_depth);
   float wing_path=.14+.62*spread+.148*zone;
   wing_path=mix(wing_path,.14+clamp((p.y-80.)/69.,0.,1.)*.7+spread*.085,closing);
   float wing_mask=root_mask*(1.-smoothstep(112.,133.,p.y)*(1.-smoothstep(22.,33.,lateral)));
   // Compensate angular projection near the receding engine.
   float side_pick=step(0.,vpos.x+bank*4.);
   vec2 silver=mix(out_open.xy,out_open.zw,side_pick);
   vec2 dark=mix(out_sealed.xy,out_sealed.zw,side_pick);
   vec2 pin=mix(silver,dark,seat);
   vec2 local=vpos-pin;
   float pod_zone=smoothstep(-37.,-19.,local.y)*(1.-smoothstep(9.,15.,abs(local.x)))*(1.-smoothstep(3.,9.,local.y));
   float shoulder=smoothstep(8.,22.,lateral)*smoothstep(52.,74.,p.y)*(1.-smoothstep(85.,100.,p.y));
   float descent=clamp((local.y+33.)/35.,0.,1.);
   float pod_path=.325+.41*descent+.063*abs(local.x)/10.;
   float ribs=.023*sin(.57*vane_depth+.042*lateral);
   along=mix(along,wing_path+ribs,wing_mask);
   along=mix(along,.104+.0092*length(vec2(lateral-8.,p.y-76.))+.0042*max(0.,lateral-10.),shoulder);
   along=mix(along,pod_path,pod_zone);
   float route_band=max(wing_mask,pod_zone);
   float seat_phase=level*1.17-.075;
   float curve=.022*sin(.28*vane_depth+.18*lateral);
   overlap=layer_front(along,.158,curve,seat_phase)*route_band;
   lip=band(fract((along-curve)/.158)-.12,.125)*overlap*band(seat_phase-along,.173);
   // Stabilize each outlet. Both paint samples follow the same moving, projected point.
   float socket_mask=pod_zone*(1.-smoothstep(3.5,11.,length(vec2(local.x*.95,local.y))));
   vec2 delta=(dark-silver)*socket_mask/size;
   a_uv=UV-delta*seat;
   b_uv=UV+delta*(1.-seat);
   float fold_lift=band(seat_phase-along-.014,.113)*wing_mask;
   b_uv-=vec2(frame_side,mix(.25,1.,closing))*(.96*fold_lift+.62*lip)/size;
   // Cap at the tips so full graft always seals. Keep a clear area around the heart.
   along=clamp(along,.03,.955);
   route=along;
   // Shallow overlapping ribs are registered to the leading growth edge.
   float grain=along*6.+.093*sin(.46*p.y+.29*d.x);
   plate=fract(grain);
   float area=smoothstep(6.,14.,length(d));
   groove=band(plate-.14,.095)*area;
   float last_step=1.-smoothstep(.13,.23,waves.y);
   float travel=waves.y*3.88;
   float track=smoothstep(-.32,.86,dot(normalize(vpos+.001),seated_axis));
   seating=band(along-travel,.17)*last_step*(.34+.66*track)*area;
   opening=band(along-travel+.08,.085)*last_step*area;
   vec2 near_edge=hit_axis*clamp(dot(vpos,hit_axis),11.,38.);
   injury=(1.-smoothstep(2.,12.,length(vpos-near_edge)))*area;
   float peel=injury*smoothstep(.015,.061,waves.z)*(1.-smoothstep(.075,.29,waves.z));
   // The native silver surface is visible under the lift. Use subpixel parallax only on the slip edge.
   b_uv-=normalize(vpos+vec2(.0001))*(.66*seating-1.1*peel)/size;
   offset=level*1.17-.075-along-.023*sin(.40*p.y+d.x*.26+.8);
   
   // Open the material nearest the hit while the rest of the shell stays braced.
   float damage_side=smoothstep(1.,12.,vpos.x*(hit_axis.x<0.?-1.:1.));
   float wing_hit=damage_side*band(vane_depth-(7.+hit_axis.y*10.),12.);
   float pod_hit=damage_side*pod_zone*smoothstep(.12,.85,hit_axis.y);
   float fault=max(wing_hit*wing_mask,pod_hit);
   float chip=band(waves.z-.114,.118)*fault;
   float regrow=band(waves.y-.138,.14)*max(.0,dot(seated_axis,hit_axis));
   float scuff=band(waves.z-.185,.229)*fault*(1.-regrow);
   offset+=.024*overlap-.064*scuff;
   growth=smoothstep(-.078,.071,offset);
   growth=mix(growth,seat,socket_mask);
   growth*=1.-.79*chip;
   b_uv+=vec2(frame_side,-.62)*chip*1.45/size;
   b_uv=mix(b_uv,UV+delta*(1.-seat),socket_mask);
   growth*=1.-.76*peel*(1.-socket_mask);
   if(full||empty){a_uv=UV;b_uv=UV;}
 }
 vec4 a=texture(TEXTURE,a_uv);
 vec4 b=texture(shell,b_uv);
 if(tail){
   // The existing cloth darkens ahead of the new tissue, then lets go on release.
   float darken=smoothstep(-.29,-.02,offset);
   a.rgb=mix(a.rgb,a.rgb*vec3(.47,.33,.50),darken);
 }
 if(tail && !full && !empty){
    float fray=1.-smoothstep(.038,.245,abs(offset+.047));
    vec2 ft_uv=vec2(a_uv.x,96.+(a_uv.y*178.-97.)*72./67.)/size;
    vec4 mid=texture(cloth_mid,ft_uv);
    float weave=clamp((fray*.6+woven*.52)*mid.a,0.,1.);
    if(offset<0.)a=mix(a,mid,weave);
    else b=mix(b,mid,weave);
 }
 // The edge pulls over a still-visible underlayer. Avoid a dissolving double silhouette.
 float lock_in=smoothstep(.13,.88,growth);
 float alpha=mix(a.a,b.a,lock_in);
 float shared=min(a.a,b.a);
 alpha=mix(alpha,max(a.a,b.a),shared*4.*growth*(1.-growth)*.61);
 vec3 rgb=mix(a.rgb*a.a,b.rgb*b.a,growth)/max(.001,mix(a.a,b.a,growth));
 float join=4.*growth*(1.-growth);
 rgb*=1.-.32*lip*join;
 rgb+=vec3(.43,.54,.75)*band(offset-.039,.025)*join*(.34+.66*overlap);
 rgb+=vec3(.38,.012,.024)*woven*band(offset+.008,.04);
 rgb+=vec3(.12,.05,.08)*woven*band(offset-.075,.03);
 float line=1.-smoothstep(.0,tail?.043:.021,abs(offset));
 float hot=max(0.,activity);
 float shed=max(0.,-activity);
 float rim=1.-smoothstep(0.,.11,abs(offset));
 rgb+=vec3(.32,.009,.028)*line*(.45+.65*hot)+vec3(.10,.002,.009)*rim*hot;
 rgb+=vec3(.22,.095,.082)*line*shed;
 // No source filtering or interpolation at the endpoints.
 if(full){rgb=b.rgb;alpha=b.a;}
 if(empty){rgb=texture(TEXTURE,UV).rgb;alpha=texture(TEXTURE,UV).a;}
 if(!tail){
   // Respond to impacts only at the shell edge. The cyan heart stays exposed.
   float side=max(0.,hit_side*sign(p.x-73.5));
   float local=side*smoothstep(7.,15.,d.x)*(1.-smoothstep(6.,22.,abs(p.y-88.)));
   rgb+=hit*local*vec3(.24,.15,.14);
   float quiet=1.-smoothstep(4.,15.,length(d));
   rgb=mix(rgb,mix(a.rgb,b.rgb,growth),quiet);
   float channel=clamp((b.r-b.g)*5.,0.,1.);
   rgb+=vec3(.14,.007,.018)*channel*growth*(latch+thrown)*(1.-quiet);
   rgb+=vec3(.06,.064,.07)*latch*growth*max(0.,b.b-.18)*(1.-quiet);
   // A landed seed feeds one channel; a broken slot briefly opens one side.
   vec2 outward=p-vec2(73.5,79.);
   float lane=1.-smoothstep(3.,14.,length(outward-hit_axis*clamp(dot(outward,hit_axis),9.,33.)));
   float wound=hit*lane*(1.-quiet);
   float arc_graft=smoothstep(.54,.94,dot(normalize(outward+vec2(.0001)),graze_axis));
   rgb+=vec3(.16,.035,.039)*arc_graft*latch*(1.-quiet)*max(b.b-.11,channel);
   rgb=mix(rgb,a.rgb,.39*wound*a.a);
   rgb+=vec3(.18,.166,.14)*wound;
   // High, cool key traveling down the arched shell as the hull banks.
   float wing_pos=clamp((d.x-9.+closing*max(0.,p.y-88.)*.59)/mix(56.,48.,closing),0.,1.);
   float slope=vpos.x/67.+vpos.y*.0038+sin(.085*p.y+.027*vpos.x)*.087;
   float spec=band(slope-bank*.98+.11,.235);
   float weight=clamp(abs(bank)*.9+.08*abs(roll_light.y),0.,1.);
   float facing=smoothstep(.04,.76,roll_light.w);
   float paint=clamp(.13+rgb.b*1.8-rgb.r*.48,0.,1.);
   float coat=pow(spec,1.57)*weight*paint*1.21;
   float organ=clamp(channel+.32*growth,.0,1.);
   float heartBeat=band(beat-.085,.10)+.48*band(beat-.231,.094);
   float beatTravel=band(route-(beat-.084)*1.29,.112);
   float fan_mask=smoothstep(18.,29.,d.x)*smoothstep(66.,80.,p.y);
   float uncoil=band(wing_pos-(roll_light.z-.01)*3.2,.215)*fan_mask;
   float bang=band(route-(waves.w-.065)*1.94,.159)*(1.-smoothstep(.60,.72,waves.w));
   float core=1.-smoothstep(2.,7.8,length(vpos*vec2(1.,.79)));
   float seize=band(waves.w-.067,.069);
   vec3 blue=vec3(.46,.71,1.);
   vec3 red=vec3(.74,.012,.076);
   vec3 pearl=mix(vec3(.19,.16,.138),blue*.69,growth);
   // Veins drain inward on a break. A narrow repair trace fades as the shell returns.
   float retract=band(route-max(.0,.83-waves.z*4.2),.117)*(1.-smoothstep(.14,.22,waves.z));
   // A torn seam follows the silhouette, even for a head-on hit. Keep it on the hull.
   float struck_side=hit_axis.x<0.?-1.:1.;
   float across_hit=smoothstep(3.,10.,struck_side*vpos.x);
   float front_y=6.+clamp(hit_axis.y,-1.,1.)*11.;
   float scoreline=vpos.y-front_y-(d.x-12.)*mix(.42,1.02,closing);
   float spur=abs(scoreline-abs(d.x-23.)*.63)-1.06;
   float crack=max(band(scoreline+.81*sin(.53*d.x),1.52),.62*band(spur,1.18)*band(d.x-24.,8.));
   float healed=1.-step(waves.y,waves.z)*smoothstep(.045,.188,waves.y)*smoothstep(.22,.82,dot(seated_axis,hit_axis));
   float peel_face=across_hit*smoothstep(7.,16.,d.x)*(1.-smoothstep(31.,52.,d.x));
   float trace=1.-smoothstep(.18,.55,waves.z);
   float scar=crack*peel_face*trace*healed*(1.-smoothstep(.075,.53,waves.z));
   // Keep the preceding cut while the next point lifts in a multi-hit volley.
   vec2 old_line=prior_hit.xy*clamp(dot(vpos,prior_hit.xy),12.,35.);
   float prev_cut=band(length(vpos-old_line),2.15)*(1.-smoothstep(.04,.285,prior_hit.z))*smoothstep(7.,16.,length(vpos));
   scar+=prev_cut*.38;
   float exposed=crack*peel_face*band(waves.z-.112,.082)*growth;
   rgb=mix(rgb,a.rgb,.86*exposed*a.a);
   rgb*=1.-.32*trace*across_hit*retract*growth*quiet;
   float torn=injury*band(waves.z-.036,.06);
   float jag=band(plate-.16,.12);
   rgb*=1.-.2*injury*band(waves.z-.104,.078);
   rgb+=facing*quiet*(pearl*coat+blue*paint*(.52*uncoil+.86*bang));
   rgb+=facing*quiet*red*(organ*(.48*beatTravel+.38*retract)+.56*seating+.84*scar+torn*(.26+.72*jag));
   rgb+=facing*quiet*vec3(.79,.85,.99)*(.41*opening+.72*groove*seating+.44*groove*hot);
   rgb+=vec3(.43,.59,.81)*band(offset-.023,.022)*lip*max(.0,activity);
   // First on, last off. Keep the lacquered collar
   // until the ordinary growth front has overtaken it. Do not armor the hit point.
   if(heart_guard && level*36.<6. && d.x<14. && d.y<15. && roll_light.w>.05){
     // Recessed red seam, two raised lips and a point just above the sash.
     float rise=vpos.y+1.;
     float flank=abs(vpos.x+3.9*sin(bank*.785));
     float rim_top=-7.5-.41*min(flank,10.)+.63*max(0.,flank-10.);
     float rim_base=13.6-.91*flank+.014*flank*flank;
     float outline=max(max(rim_top-rise,rise-rim_base),flank-12.8+.23*abs(rise+6.));
     float cut=max(outline,4.75-length(vpos*vec2(.95,.78)));
     float mantle=1.-smoothstep(-.48,.48,cut);
     // Both skins use the active pose's own UVs and the same bank highlight.
     float weight_guard=mantle*min(a.a,b.a)*smoothstep(.05,.49,roll_light.w);
     weight_guard*=(1.-growth)*(1.-smoothstep(1.,6.,level*36.));
     float sheen=band(outline+1.14,1.16)*(.44+.56*band(flank-7.3-bank*5.*frame_side,4.));
     float tendon=band(outline+2.55,1.05)*smoothstep(.5,5.,flank);
     vec3 guard_rgb=b.rgb+vec3(.32,.43,.61)*sheen+vec3(.38,.010,.027)*tendon;
     // Briefly catch the light as the two edges seat. No pulse on an empty chest.
     float latch_edge=band(rise+12.-waves.y*198.,3.8)*(1.-smoothstep(.105,.144,waves.y));
     guard_rgb+=vec3(.34,.42,.53)*latch_edge*band(outline+1.65,2.);
     rgb=mix(rgb,guard_rgb,weight_guard);
   }
   if(length(d)<3.8)rgb=mix(a.rgb,b.rgb,growth);
   rgb*=1.-.35*core*seize*facing;
   rgb+=core*facing*vec3(.15,.23,.27)*(.48*heartBeat+.87*band(waves.y,.066)+band(waves.w-.125,.074));
 }else if(full){
   // Material identity test: all full-fin pixels come directly from shell.
   vec4 sealed=texture(shell,UV);
   rgb=sealed.rgb;
   alpha=sealed.a;
   // Carry the lacquer down to the finest end. Preserve the tendon and its highlights.
   float cobalt=smoothstep(111.,151.,p.y);
   float vein=smoothstep(.032,.112,rgb.r-rgb.b);
   vec3 black_blue=vec3(min(rgb.r,.81*rgb.b),min(rgb.g,.94*rgb.b),rgb.b*1.12);
   vec3 scarlet=vec3(rgb.r*1.18,rgb.g*.53,min(rgb.b,.39*rgb.r));
   rgb=mix(rgb,mix(black_blue,scarlet,vein),cobalt);
   cover=1.;

 }
 // When sealed, the lower shell and tips share the same cool lacquer even in a graze flash.
 if(full && p.y>=136. && rgb.r>=rgb.g && rgb.g>=rgb.b){
    rgb.g=min(rgb.g,.65*rgb.r);
    rgb.b=max(rgb.b,.74*rgb.r+0.016);
 }
 // Protect the blue channel on translucent edge samples at 8-bit precision.
 if(full && p.y>=136. && alpha<.62){
    rgb.b=max(rgb.b,rgb.g+.046);
    rgb.r=min(rgb.r,rgb.b*.88);
 }
 // Cold Worn Tape sinks near-black into the sky, and the grafted hull with it: lift only its darks there (hunter_graft.gd LIFT)
 rgb=mix(rgb,pow(max(rgb,vec3(0.)),vec3(.55)),lift*level*(1.-smoothstep(.15,.6,dot(rgb,vec3(.333)))));
 COLOR=vec4(rgb,alpha*cover);
}
