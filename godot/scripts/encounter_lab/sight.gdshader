shader_type canvas_item;
render_mode unshaded;
uniform sampler2D frame : hint_screen_texture, repeat_disable, filter_nearest;
uniform int lens;
void fragment(){
    vec3 c=textureLod(frame,SCREEN_UV,0.).rgb;
    if(lens==1) c=vec3(dot(c,vec3(.2126,.7152,.0722)));
    // Approximate full-severity deutan/protan previews (Machado et al.).
    else if(lens==2) c=vec3(dot(c,vec3(.367,.861,-.228)),dot(c,vec3(.280,.673,.047)),dot(c,vec3(-.012,.043,.969)));
    else if(lens==3) c=vec3(dot(c,vec3(.152,1.053,-.205)),dot(c,vec3(.115,.786,.099)),dot(c,vec3(-.004,-.048,1.052)));
    COLOR=vec4(clamp(c,vec3(0.),vec3(1.)),1.);
}
