extends RefCounted
var frames:=0
var last:=0
var out_dir:=""

var folds:={}


var effective:=0
var k0:=0
var bank_peak:=0.

var audit_view:SubViewport
var seen_pose:={}


var exact:=0
var gref:WeakRef
var owner_ref:WeakRef
func start(game,study):
 gref=weakref(game)
 owner_ref=weakref(study)
 game.enter_t=0.
 game.inv=0.
 game.pos=Vector2(180.,444.)
 game.rng.seed=31
 if study.film:
  out_dir=ProjectSettings.globalize_path("res://combat")
  DirAccess.make_dir_recursive_absolute(out_dir)
  # Compare the full-size tip regions against a parallel draw with two orange samplers.
  audit_view=SubViewport.new()
  audit_view.size=study.size
  audit_view.render_target_update_mode=SubViewport.UPDATE_ALWAYS
  audit_view.transparent_bg=true
  audit_view.canvas_item_default_texture_filter=Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
  game.add_child(audit_view)
  var twin=study.moving.duplicate()
  var poison:=Image.create(147,178,false,Image.FORMAT_RGBA8)
  poison.fill(Color(1.,.7,0.,1.))
  twin.texture=ImageTexture.create_from_image(poison)
  twin.material=study.moving.material.duplicate()
  twin.material.set_shader_parameter("level",1.0)
  twin.material.set_shader_parameter("cloth_mid",twin.texture)
  twin.mesh=study.mesh
  twin.position=study.moving.position
  audit_view.add_child(twin)
  var torso=study.body.duplicate()
  torso.material=study.body.material
  audit_view.add_child(torso)
  study.comparison=torso
  RenderingServer.frame_post_draw.connect(frame)
# Verify the actual sleeve-to-plume path in the final game frame. The study
# captures use the same 2x canvas scaling as the QA practice room.
var port_frames:={}
var port_pairs:=0
var missing_port:=0
func verify_ports(img:Image,game,study):
 if img.get_size()!=Vector2i(720,1280) or not game.alive:return
 var phase:="bare" if study.progress<=.00001 else ("sealed" if study.progress>=.99999 else "growing")
 var mode:="Focus" if study.tucked>=.999 else ("open" if study.tucked<=.001 else "folding")
 var direction:="straight" if absf(study.yaw)<.01 else ("left" if study.yaw<0. else "right")
 var label=phase+"/"+mode+"/"+direction
 var render_offset:=Vector2(-roundf(game.pan),0.)
 if game.shake>0.:
  var k:=minf(1.,game.shake)*3.
  render_offset+=Vector2(roundf(sin(game.t*91.)*k),roundf(cos(game.t*77.)*k))
 var location:Vector2=game.pos.round()+render_offset
 for sd in [-1.,1.]:
  var base:Vector2i=Vector2i(location+study.outlet(sd).round())*2
  var connected:=true
  for height in range(0,4):
   var cyan:=false
   for xx in range(-2,4):
    var xy:=base+Vector2i(xx,2*height)
    if Rect2i(Vector2i.ZERO,img.get_size()).has_point(xy):
     var c:=img.get_pixelv(xy)
     if c.b>.52 and c.g>.56 and (c.b-c.r>.10 or (c.g>.89 and c.b>.9)):
      cyan=true
      break
   connected=connected and cyan
  if connected:
   port_frames[label]=port_frames.get(label,0)+1
   port_pairs+=1
  else:
   missing_port+=1
   if missing_port<=4:print("THROAT CHECK ",frames," ",label," ",sd," ",base)


func frame():
 var g=gref.get_ref()
 var h=owner_ref.get_ref()
 if not g or not h:return
 if h.progress==1. and h.reached and not seen_pose.has(h.current):
  var live:Image=h.get_texture().get_image().get_region(Rect2i(0,140,147,38))
  var control:Image=audit_view.get_texture().get_image().get_region(Rect2i(0,140,147,38))
  if live.get_used_rect().size.y>11:
   var same:bool=live.get_data()==control.get_data()
   if not same and seen_pose.is_empty():
    live.save_png("res://actual.png")
    control.save_png("res://expected.png")
    print("MISMATCH ",h.current," ",live.get_used_rect()," ",control.get_used_rect())
   seen_pose[h.current]=same
   var pix:=0
   for yy in live.get_height():
    for xx in live.get_width():
     var c:=live.get_pixel(xx,yy)
     if c.a>.12 and c.r>c.g and c.g>=c.b and c.r-c.b>.018:pix+=1
   if pix>0:printerr("warm ends ",h.current,": ",pix)
   if pix>0:seen_pose[h.current]=false
   if same and pix==0:exact+=1
 if frames%60==0:print("State ",frames," ",h.current," plates ",g.plate_count()," level ",h.progress)
 var img=g.get_viewport().get_texture().get_image()
 verify_ports(img,g,h)
 if "--isolated" in OS.get_cmdline_user_args() and frames%2==0:
  var cel:Image=h.get_texture().get_image()
  var dest=ProjectSettings.globalize_path("res://../lacquer-cells/")
  DirAccess.make_dir_recursive_absolute(dest)
  assert(cel.save_png(dest+"%03d.png"%frames)==OK)
 var result=img.save_png(out_dir+"/%03d.png"%frames)
 if result!=OK:
  printerr("capture failed")
  g.finish_review(4)
  return
 frames+=1
 if frames==480:
  print("THROAT registered ",port_pairs," inspect ",missing_port," coverage ",port_frames)
  print("Landed counts: ",h.events_seen.size()," / 37; max step ",h.peak_step)
  RenderingServer.frame_post_draw.disconnect(frame)
  print("Settled tip keys: ",seen_pose.keys())
  print("FIN audit ",exact," / peak bank ",bank_peak)
  print("COMBAT ",h.actions," peak ",h.high," deaths ",g.stats.deaths," poses ",h.audit.size()," phase ",folds.keys()," full ",h.reached," peak shots ",g.stats.shots_peak," progress ",h.progress," reversals ",effective)
  g.finish_review(0 if h.reached and exact==seen_pose.size() and exact>=2 and h.peak_step<=4.25/120.+.0001 and h.events_seen.size()==37 and g.stats.deaths==0 and h.actions[1]>0 and h.actions[2]>0 and folds.size()==4 else 5)
func control(g,n):
 var sec=n/120.
 var vx=112.*cos(sec*2.3)
 g.in_move=Vector2(vx/215.,0)
 g.in_focus=(sec>2.04 and sec<3.22) or (sec>5.5 and sec<6.66) or (sec>9.25 and sec<10.9) or (sec>13.25 and sec<14.94)
 g.in_release=(sec>6.25 and sec<6.39) or (sec>9.96 and sec<10.67) or (sec>14.33 and sec<14.99)
 # Pink passes graze the heart, red darts collide with armor. No direct count edits.
 if sec>.58 and sec<14.49 and n%9==0 and g.plate_count()<36:
  var sign_side=1 if (n/9)%2==0 else -1
  g.fire(g.pos.x+sign_side*75.,g.pos.y-11.,PI if sign_side==1 else 0.,310.,false,0)
 if n%15==0 and ((sec>4.45 and sec<5.19) or (sec>7.55 and sec<8.62) or (sec>12.8 and sec<13.41)):
  var found:=false
  for i in [2,1,0]:
   for j in g.RING_N[i]:
    var p=g.rings[i][j]
    if p==null or p.fly>0.:continue
    var q:Vector2=g.slot_pos(i,j)
    var r:Vector2=(q-g.pos).normalized()
    if r.y>-.25:continue
    var start_at:Vector2=q+r*12.
    g.fire(start_at.x,start_at.y,(-r).angle(),310.,true)
    found=true
    break
   if found:break
 if n%47==0:
  # Leave an open lane in the middle while the player banks. Other shots are live.
  for i in range(-6,7):
   if abs(i)<5:continue
   g.fire(180.+i*26.,263.,PI/2.+.02*sin(sec*2.+i),156.,i%3==0,2)
func after(g,_n):
 bank_peak=maxf(bank_peak,absf(g.bank))
 folds[clampi(roundi(g.hvk*3.),0,3)]=true
 var a:int=g.plate_count()
 if (a-last)*k0<0:effective+=1
 if a!=last:k0=a-last
 last=a


