shader_type spatial;
render_mode unshaded,cull_disabled;
uniform sampler2D dorsal:source_color,filter_linear,repeat_disable;
uniform sampler2D ventral:source_color,filter_linear,repeat_disable;
uniform sampler2D edge:source_color,filter_linear,repeat_disable;
uniform sampler2D master:source_color,filter_linear,repeat_disable;
uniform sampler2D folded:source_color,filter_linear,repeat_disable;
uniform float closure=0.;
uniform bool fan=false;
uniform bool horn=false;
uniform bool trunk=false;
uniform bool graft=false;
uniform bool blade=false;
uniform float facing=1.;
uniform vec2 side_range;

// Register bare edges to a nearby covered point in the same painted part.
vec4 lacquer(sampler2D atlas,vec2 loc,vec4 initial,vec2 direction){
 if(initial.a>.92)return initial;
 vec2 px=1./vec2(textureSize(atlas,0));
 vec2 crosswise=vec2(-direction.y,direction.x);
 vec4 total=vec4(0.);
 for(int n=0;n<9;n++){
    float jump=exp2(.84*float(n));
    for(int axis=0;axis<4;axis++){
      vec2 offset=axis<2?direction:crosswise;
      if(axis%2==1)offset=-offset;
      vec4 candidate=textureLod(atlas,loc+px*offset*jump,0.);
      float weight=smoothstep(.43,.99,candidate.a)/pow(jump,1.65);
      total+=vec4(candidate.rgb,1.)*weight;
    }
 }
 return vec4(mix(total.rgb/max(.000001,total.a),initial.rgb,smoothstep(.1,.91,initial.a)),max(initial.a,step(.00001,total.a)));
}
void fragment(){
 vec4 d=texture(dorsal,UV);
 vec2 underside=UV2;
 if(fan){
    vec4 shut=texture(folded,UV2);
    d=lacquer(dorsal,UV,d,vec2(0.,1.));
    shut=lacquer(folded,UV2,shut,vec2(1.,0.));
    d=mix(d,shut,smoothstep(.1,.9,closure));
    underside=vec2(.5+(UV.x-.5)*1.016,(UV.y-.35)*1.035+.347);
 }else if(graft && !horn){
    d=mix(d,texture(folded,UV),smoothstep(.0,1.,closure));
 }
 if(!fan && d.a<.92){
    vec4 compound=texture(master,UV);
    if(compound.a>.91)d=mix(compound,d,smoothstep(.08,.9,d.a));
    d=lacquer(dorsal,UV,d,blade?vec2(0.,1.):vec2(1.,0.));
    if(d.a<.88)d=lacquer(master,UV,d,vec2(0.,1.));
 }
 vec4 b=texture(ventral,underside);
 vec4 s=texture(edge,vec2(mix(side_range.x,side_range.y,COLOR.r),UV.y));
 float belly=smoothstep(-.6,.65,-facing);
 vec3 c=mix(d.rgb,mix(b.rgb,d.rgb*.72,1.-smoothstep(.06,.55,b.a)),belly);
 float a=d.a;
 // Side panels use the registered edge master only when they face the camera.
 float wall=(1.-smoothstep(.02,.69,abs(facing)))*(1.-smoothstep(.54,.995,abs(COLOR.g*2.-1.)));
 if(!blade){
    float edge_alpha=s.a*wall;
    c=mix(c,s.rgb,edge_alpha*(1.-.17*d.a));
    a=max(a,edge_alpha);
 }
 // Re-light the leading and trailing rims as they rotate through the fixed key.
 vec3 n=normalize(NORMAL);
 if(n.z<0.)n=-n;
 float lit=max(0.,dot(n,normalize(vec3(-.52,.37,.78))));
 float glint=pow(max(0.,dot(n,normalize(vec3(-.28,.34,.9)))),21.);
 float turn=1.-abs(facing);
 c*=1.+turn*(lit*.38-.22);
 c+=vec3(.135,.18,.26)*glint*(.18+turn*.62);
 // Texture masks describe paint coverage. The skin under the paint is solid.
 vec3 rim=mix(d.rgb,s.rgb,s.a*wall);
 if(graft && horn && closure>.0){
    vec2 pt=UV*vec2(1000.,992.);
    float side=sign(pt.x-500.);
    vec2 pin=vec2(500.+side*37.42,249.06);
    float ang=-side*.06824;
    vec2 q=mat2(vec2(cos(ang),sin(ang)),vec2(-sin(ang),cos(ang)))*(pt-pin)+pin;
    vec4 nose=texture(folded,q/vec2(1000.,992.));
    c=mix(c,nose.rgb,closure*smoothstep(.3,.97,nose.a)*(1.-belly));
 }

 // Dark registered areas still carry the underlying material at grazing angles.
 float ink=smoothstep(.0001,.0007,max(c.b,max(c.r,c.g)));
 ALBEDO=mix(rim,c,smoothstep(.06,.65,a)*ink);
}
