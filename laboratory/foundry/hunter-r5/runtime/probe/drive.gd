extends SubViewport
# Isolated QA renderer; the simulation is the sole owner of hatching, slots and movement.
var moving:MeshInstance2D
var body:Sprite2D
var mesh:=ArrayMesh.new()
var progress:=0.0
var drive:=0.0
var impulse:=0.0
var tension:=[0.,0.,0.,0.,0.,0.,0.]
var cache:={}
var atlas:={}
var yaw:=0.
var tucked:=0.
var current:=""
var elapsed:=0.
var braced:=0.
var tip_v:=0.
var spring:=0.
var pulse:=0.
var hit:=0.
var side:=0.
var shed:=0.
var audit:={}
var mode_age:=0.
var auto:=false
var arena:=false
var film:=false
var tick:=0
var g
var comparison:Sprite2D
var runner
var high:=0
var actions:=[0,0,0]
var reached:=false
var skin_change:=0
var contact:=Vector2.ZERO
var last_fill:=Vector2.ZERO
var peak_step:=0.
var events_seen:={}
var primary=preload("res://probe/grow.gdshader")
func image(key:String)->Texture2D:
 # Import the registered sprites with Godot so resource remapping also works in a PCK.
 var tex:=load('res://probe/'+key+'.png') as Texture2D
 assert(tex!=null)
 return tex
func pair(n:String,new_name:String)->ShaderMaterial:
 var mat:=ShaderMaterial.new()
 mat.shader=primary
 mat.set_shader_parameter("tail",n=="tails")
 mat.set_shader_parameter("shell",image(new_name))
 return mat

func row_extent(img:Image,side:int,sy:int)->Vector2:
 var lo:=147
 var hi:=-1
 for x in range(side*74,74+side*73):
  if img.get_pixel(x,sy).a>.055:
   lo=mini(lo,x)
   hi=maxi(hi,x)
 if hi<lo:return Vector2.ZERO
 return Vector2(lo,hi+1)
func spans():
 var map=Image.create(2,178,false,Image.FORMAT_RGBAF)
 var cloth=image("tails").get_image()
 var fin=image("fin").get_image()
 for s in 2:
  var last=Vector2(66,70) if s==0 else Vector2(77,81)
  var next=last
  for y in range(97,178):
   var u=clampi(roundi((y-97)*67./74.)+97,97,177)
   var a=row_extent(cloth,s,u)
   var b=row_extent(fin,s,y)
   if a!=Vector2.ZERO:last=a
   if b!=Vector2.ZERO:next=b
   map.set_pixel(s,y,Color(last.x/147.,last.y/147.,next.x/147.,next.y/147.))
 return ImageTexture.create_from_image(map)

func start(game,args):
 g=weakref(game)
 ports=JSON.parse_string(FileAccess.get_file_as_string("res://probe/exhaust.json"))
 size=Vector2i(147,178)
 transparent_bg=true
 disable_3d=true
 canvas_item_default_texture_filter=Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
 render_target_update_mode=SubViewport.UPDATE_ALWAYS
 var rig=game.hunter
 rig.symbiote=self
 moving=MeshInstance2D.new()
 moving.mesh=mesh
 moving.position=Vector2(73.5,89)
 moving.material=pair("tails","fin")
 moving.material.set_shader_parameter("bounds",spans())
 moving.material.set_shader_parameter("cloth_mid",image("tendon"))
 add_child(moving)
 body=Sprite2D.new()
 body.position=moving.position
 body.material=pair("torso","hb0_p0_s")
 add_child(body)
 for k in rig.rig.frames:
  if k.ends_with("_p0"):cache[k]=image(k+"_t")
 for f in 13:
  for b in range(-6,7):load_pose("f%d_b%d"%[f,b])
 for i in range(-23,25):load_pose("r%d"%i)
 set_pose(rig)
 arena="--bench" in args
 auto=arena and not "--hands" in args
 film="--film" in args
 if arena:
  runner=load("res://probe/pilot.gd").new()
  runner.start(game,self)
func load_pose(id:String):
 atlas[id]=[image("flight/ivory_bank/"+id),image("flight/black_bank/"+id)]
func set_pose(r):
 var radians:float=g.get_ref().victory.get("roll",0.)
 var spin:=wrapi(roundi(rad_to_deg(radians)/7.5),-23,25)
 var f:=roundi(clampf(r.fold(),0.,1.)*12.)
 var b:=roundi(clampf(r.bank_v(),-1.,1.)*6.)
 var k:="r%d"%spin if spin!=0 else "f%d_b%d"%[f,b]
 if k==current:return
 current=k
 yaw=deg_to_rad((spin if spin!=0 else b)*7.5)
 tucked=f/12. if spin==0 else 0.
 ivory_port=pair_of_ports(ports[k].ivory)
 black_port=pair_of_ports(ports[k].black)
 body.material.set_shader_parameter("out_open",ivory_port)
 body.material.set_shader_parameter("out_sealed",black_port)
 body.texture=atlas[k][0]
 if comparison:comparison.texture=body.texture
 body.material.set_shader_parameter("shell",atlas[k][1])
 body.material.set_shader_parameter("closing",tucked)
 moving.texture=cache["hb%d_p0"%roundi(tucked*3.)]
 audit[k]=true
# Positions are relative to the red heart, on the same integer pivot as the sprite.
# Each pair comes from the exposed blue ellipses on this exact bank and fold cell.
var ports:Dictionary
var ivory_port:Vector4
var black_port:Vector4
var seat:=0.
var old_scar:=Vector2.ZERO
var old_age:=1.
var strike_level:=0.

func pair_of_ports(frame:Array)->Vector4:
 return Vector4(frame[0][0],frame[0][1],frame[1][0],frame[1][1])

func outlet(sd:float)->Vector2:
 var sockets:=ivory_port.lerp(black_port,seat)
 return Vector2(sockets.x,sockets.y) if sd<0. else Vector2(sockets.z,sockets.w)

func merged()->bool:
 return absf(outlet(1.).x-outlet(-1.).x)<3.15

# The mouth stays on the painted cyan ellipse. Sweep, split and taper below
# the lip only. The two exhausts run at different phases to avoid a blinking pair.
func jet(canvas:Node2D,origin:Vector2,sd:float,steer:float,forward:float):
 var p0:=origin+outlet(sd).round()+Vector2(.5,.5)
 var time:=elapsed*27.+sd*.89
 var flutter:=sin(time)*.66+.44*sin(time*1.72+1.8*sd)
 var load_factor:=clampf(.54+forward*.37-.22*sd*steer+.28*thrust,.0,1.)
 var heat:=lerpf(.70,1.,load_factor)
 var radius:=lerpf(2.18,2.88,seat)*sqrt(maxf(.32,absf(cos(yaw))))
 var length:=maxf(6.,12.7-2.65*tucked+forward*(7. if forward>0. else 5.)-sd*steer*1.95+flutter+8.*thrust)
 var lean:=clampf(-steer*3.7-velocity*.18,-4.2,4.2)
 # Light the inside of the elliptical opening. Keep its metal rim visible.
 canvas.draw_circle(p0+Vector2.DOWN*1.15,radius+2.1+thrust,Color(.02,.63,.99,.095+.14*thrust))
 canvas.draw_rect(Rect2(p0-Vector2(radius,.7),Vector2(radius*2.,1.5)),Color(.035,.86,1.,.67))
 canvas.draw_rect(Rect2(p0-Vector2(.5,1.45),Vector2(1.,2.)),Color(.48,1.,1.,.91))
 var cold:=Color(.04,.58,.99)
 var blue:=Color(.035,.89,.99)
 var white:=Color(.81,1.,1.)
 for i in ceili(length):
  var u:=float(i)/length
  var plume:=smoothstep(.13,.84,u)
  var bend:=lean*u*u+.68*plume*sin(1.3*time-u*5.)
  var ridge:=p0+Vector2(roundf(bend),i)
  var neck:=radius*lerpf(.49,.74,smoothstep(.0,.21,u))
  var trunk:=neck*pow(1.-u,1.09)
  var taper:=1.-smoothstep(.33,1.,u)
  var diamond:=exp(-pow((u-.21)*10.,2.))+.46*exp(-pow((u-.52)*15.,2.))
  var width:=maxf(.53,trunk+.32*diamond+.08*flutter)
  var core:=white.lerp(blue,smoothstep(.03,.6,u)).lerp(cold,smoothstep(.42,.99,u))
  var light:=clampf((.63+.30*heat+.22*diamond+.25*thrust)*(.21+.79*taper),.0,1.)
  canvas.draw_rect(Rect2(ridge.x-width-1.35,ridge.y-.5,2.*width+2.7,1.),Color(.045,.61,.97,.196*taper))
  canvas.draw_rect(Rect2(ridge.x-width,ridge.y-.5,width*2.,1.),Color(core,light))
  if u<.56:
   canvas.draw_rect(Rect2(ridge-Vector2(.5,.5),Vector2.ONE),Color(.86,1.,1.,(.85+.15*diamond)*(1.-smoothstep(.07,.56,u))))

func pilot():
 runner.control(g.get_ref(),tick)
 tick+=1
# Visual events follow the plate seats. All trajectories here are local to the study.
var slivers:Array=[]
var closure_age:=4.
var fracture_age:=4.
var surge_age:=4.
var unseal_age:=4.
var velocity:=0.
var bank_light:=0.
var last_bank:=0.
var thrust:=0.
var seated_axis:=Vector2.ZERO
var closed_count:=0
var poised:=false

func chip(axis:Vector2,n:int):
 var port:float=1. if axis.x>=0. else -1.
 var at:=Vector2(port*lerpf(31.,20.,tucked)*maxf(.34,absf(axis.x)),clampf(21.*axis.y+13.,-17.,42.))
 for j in n:
  var velocity_px:=Vector2(port*(24.+j*16.),46.+(j%2)*24.)
  slivers.append([at,velocity_px,0.,port*(1.9+j*.95),.24+j*.044])
 while slivers.size()>10:slivers.pop_front()

func debris(canvas:Node2D,origin:Vector2):
 for shard in slivers:
  var age:float=shard[2]
  var u:float=clampf(age/shard[4],0.,1.)
  var center:Vector2=origin+shard[0]+shard[1]*age+Vector2(0.,87.*age*age)
  var long:Vector2=Vector2.from_angle(shard[3]*(1.+age*6.))*(1.-u*.62)
  var edge:=long.orthogonal()*(.31+absf(cos(age*19.))*.79)
  var alpha:=1.-smoothstep(.48,1.,u)
  var a:=center-long*3.
  var b:=center+long*2.3
  canvas.draw_colored_polygon(PackedVector2Array([a,center+edge*1.6,b,center-edge]),Color(.043,.047,.095,alpha))
  canvas.draw_line(a,center+edge*1.6,Color(.55,.71,.98,alpha*.94),1.)
  canvas.draw_line(center-edge,b,Color(.84,.036,.13,alpha*.91),1.)

func signals(dt:float,rig,count:int):
 if count>skin_change:
  seated_axis=last_fill
  closure_age=0.
 if count<36:poised=true
 if count==36 and progress>=.99999 and poised:
  poised=false
  if surge_age>1.:
   surge_age=0.
   closed_count+=1
   if film:print("SEALED at ",elapsed)
 if count<36 and surge_age<.65:surge_age=.65
 if tucked>.84 and rig.fold()<.83 and unseal_age>.25:unseal_age=0.
 closure_age+=dt
 fracture_age+=dt
 old_age+=dt
 surge_age+=dt
 unseal_age+=dt
 var bank:float=rig.bank_v()
 velocity=lerpf(velocity,clampf((bank-last_bank)/dt,-6.,6.),1.-exp(-dt*18.))
 last_bank=bank
 bank_light=lerpf(bank_light,bank,1.-exp(-dt*18.))
 thrust=smoothstep(.065,.125,surge_age)*(1.-smoothstep(.125,.36,surge_age))
 for j in range(slivers.size()-1,-1,-1):
  slivers[j][2]+=dt
  if slivers[j][2]>=slivers[j][4]:slivers.remove_at(j)
 if not g.get_ref().alive:
  slivers.clear()
  surge_age=4.
  thrust=0.

func struck(v:Vector2):
 hit=1.
 old_scar=contact
 old_age=fracture_age
 strike_level=progress
 contact=v.normalized()
 fracture_age=0.
 if progress>.085:chip(contact,2 if progress<.7 else 3)
 side=signf(v.x)
 actions[1]+=1
func cast_off(n:int):
 shed=clampf(.3+n/36.,.35,1.)
 if progress>.1:
  for wing in [-1.,1.]:chip(Vector2(wing,.2),3 if n>12 else 1)
 tip_v+=minf(80.,n*3.6)
 actions[2]+=1
func adapt(dt:float):
 var game=g.get_ref()
 var rig=game.hunter

 if arena:runner.after(game,tick)

 # Count plates when they seat, never during the incoming flight.
 var count:=0
 for row in game.rings:
  for pl in row:
   if pl!=null and pl.fly<=0.:
    count+=1
 signals(dt,rig,count)
 if count>high:high=count
 if count!=skin_change:events_seen[count]=true
 if count==36:reached=true
 if count>skin_change:
  pulse=minf(1.,pulse+.43)
  actions[0]+=count-skin_change
 if count<skin_change and hit>.75:tip_v+=minf(5.,abs(skin_change-count)*4.)
 skin_change=count
 # Every seated plate advances the same spring. The old six-plate thresholds
 # remain visible as overlaps, without a jump in the amount of material grown.
 var target:=float(count)/36. if game.alive else 0.
 var old:=progress
 var rate:=2.32 if target>progress else 4.25
 var tau:=.063 if target>progress else .044
 var filtered:=lerpf(old,target,1.-exp(-dt/tau))
 if absf(target-filtered)<.0006:filtered=target
 progress=move_toward(old,filtered,dt*rate)
 # Both UVs travel with this one socket track, including a hit mid-seal.
 seat=smoothstep(.33,.795,progress)
 peak_step=maxf(peak_step,absf(progress-old))
 drive=lerpf(drive,clampf((progress-old)/dt,-1.,1.),1.-exp(-dt*25.))
 impulse=lerpf(impulse,(progress-old)/dt,1.-exp(-dt*16.))
 pulse*=exp(-dt*10.)
 hit*=exp(-dt*15.)
 shed*=exp(-dt*8.)
 elapsed+=dt
 tip_v+=(-223.*spring-22.*tip_v)*dt
 spring+=tip_v*dt
 for i in 7:
  var u=i/6.
  var grown=smoothstep(-.132,.132,progress*1.40-.236-u)
  tension[i]=lerpf(tension[i],grown,1.-exp(-dt*(17. if grown>tension[i] else 23.)))
 set_pose(rig)
 if not game.alive or rig.sash.is_empty() :
  render_target_update_mode=SubViewport.UPDATE_DISABLED
  return
 render_target_update_mode=SubViewport.UPDATE_ALWAYS
 for n in [moving,body]:
  n.material.set_shader_parameter("level",progress)
  n.material.set_shader_parameter("activity",drive)
 body.material.set_shader_parameter("seat",seat)
 body.material.set_shader_parameter("prior_hit",Vector4(old_scar.x,old_scar.y,old_age,strike_level))
 body.material.set_shader_parameter("waves",Vector4(elapsed,closure_age,fracture_age,surge_age))
 body.material.set_shader_parameter("roll_light",Vector4(bank_light,velocity,unseal_age,cos(yaw)))
 body.material.set_shader_parameter("seated_axis",seated_axis)
 body.material.set_shader_parameter("hit_axis",contact)
 body.material.set_shader_parameter("graze_axis",last_fill)
 body.material.set_shader_parameter("hit",hit)
 body.material.set_shader_parameter("hit_side",side)
 body.material.set_shader_parameter("thrown",shed)
 body.material.set_shader_parameter("latch",pulse)
 deform(rig)
func deform(rig):
 mesh.clear_surfaces()
 for j in 2:
  var st=rig.sash["hv_tl" if j==0 else "hv_tr"]
  var pin:Vector2=st.p[0]
  var uv=PackedVector2Array()
  var v=PackedVector3Array()
  var idx=PackedInt32Array()
  for i in 7:
   var u=i/6.
   var y=lerpf(79.+pin.y,178.,u)
   var drift:float=clampf(st.p[i].x-pin.x,-32,32)
   var grown:float=tension[i]
   # Keep momentum on the same Verlet chain. Announce release with a brief outward flick.
   # Taper sideways travel from the braced joint out to a trailing elastic tip.
   var sign_side:=1. if j==1 else -1.
   var u_tip:float=u*u
   var follow:float=drift*(.035+.28*u_tip)
   # A narrow Focus fold pulls the tissue toward the keel without unpinning the root.
   var curl:float=tucked*(4.4*u_tip+7.35*sin(u*PI))
   follow-=sign_side*curl
   var flex:float=sin(elapsed*4.3-u*4.25+sign_side*.54)*u_tip*lerpf(2.27,1.03,tucked)
   flex+=sign_side*sin(6.1*elapsed-u*4.85)*sin(u*PI)*.78
   flex-=velocity*u_tip*.31
   flex+=sign_side*thrust*sin(u*PI)*.9
   drift=lerpf(drift,follow+flex,grown)
   drift+=sign_side*sin(PI*u)*3.4*grown*(1.-grown)
   drift+=sign_side*u_tip*(spring+hit*maxf(0.,side*sign_side)*2.2)
   drift=clampf(drift,-22.,22.)
   var seam:float=progress*1.40-.236-u
   var tug:float=(1.0-smoothstep(.0,.42,absf(seam)))*clampf(impulse,-2.,1.6)
   drift+=(1. if j==0 else -1.)*u*tug*1.1
   for x in [j*73.5,(j+1)*73.5]:
    # Keep both pendants on the ventral rail through the full turn.
    var axis:float=sign_side*lerpf(9.,31.,u)
    var depth:float=lerpf(-5.5,-9.,u)
    var projected:float=(axis+drift)*cos(yaw)+depth*sin(yaw)
    var width:float=sqrt(pow(cos(yaw),2.)+.0324*pow(sin(yaw),2.))*(1.+grown*.068*sin(u*PI))
    v.append(Vector3(projected+(x-73.5-axis)*width,y-89.,0))
    uv.append(Vector2(x/147.,y/178.))
   if i>0:
    var a=(i-1)*2
    idx.append_array([a,a+1,a+2,a+1,a+3,a+2])
  var arr=[]
  arr.resize(Mesh.ARRAY_MAX)
  arr[Mesh.ARRAY_VERTEX]=v
  arr[Mesh.ARRAY_TEX_UV]=uv
  arr[Mesh.ARRAY_INDEX]=idx
  mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr)

# Manual arena only. Keep the real seed flight and the game's release and break logic.
var clock:=0.
var next_dart:=0.
func practice(dt:float):
 var gm=g.get_ref()
 if not gm.alive or gm.enter_t>0. or not gm.victory.is_empty():return
 if not auto and Input.is_key_pressed(KEY_V):
  gm.start_victory(180.,120.,gm.t)
  return
 clock=maxf(clock-dt,0.)
 next_dart=maxf(next_dart-dt,0.)
 if Input.is_key_pressed(KEY_G) and clock<=0. and gm.plate_count()<36:
  clock=.079
  var direction:=1. if int(elapsed*12.)%2==0 else -1.
  gm.fire(gm.pos.x+direction*59.,gm.pos.y-11.,PI if direction>0. else 0.,299.,false,0)
 if Input.is_key_pressed(KEY_H) and next_dart<=0.:
  next_dart=.17
  for ri in [2,1,0]:
   for si in gm.RING_N[ri]:
    var pl=gm.rings[ri][si]
    if pl==null or pl.fly>0.:continue
    var point:Vector2=gm.slot_pos(ri,si)
    var heading:Vector2=(point-gm.pos).normalized()
    gm.fire(point.x+heading.x*8.,point.y+heading.y*8.,(-heading).angle(),292.,true)
    return
