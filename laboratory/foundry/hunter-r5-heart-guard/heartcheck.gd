extends SceneTree
var game
var study
var out_dir:=ProjectSettings.globalize_path("res://../guard-final/")
var checks:=0
var flags:=0
func _initialize():
 DirAccess.make_dir_recursive_absolute(out_dir)
 game=load("res://main.tscn").instantiate()
 root.add_child.call_deferred(game)
 call_deferred("test")

func seat(n:int,fly:float=0.):
 for row in game.rings.size():
  for ix in game.rings[row].size():
   game.rings[row][ix]=game.new_plate(row,ix,fly) if n>0 else null
   n-=1

func frame(n:int,bank:float,focus:float,steps:int=90,fly:float=0.):
 seat(n,fly)
 game.focus=focus>.99
 game.hvk=focus
 game.bank=bank
 for _i in steps:
  game.t+=1./120.
  game.hunter.tick(1./120.)
  study.tick(1./120.)
 game.queue_redraw()
 await RenderingServer.frame_post_draw
 return study.get_texture().get_image()

func proof(k:String,n:int,bank:float,focus:float):
 var img:Image=await frame(n,bank,focus,144)
 var main_img:Image=game.get_viewport().get_texture().get_image()
 img.save_png(out_dir+k+".png")
 main_img.save_png(out_dir+k+"-live.png")
 verify(guard()==(n>0),k+" state")
 study.body.material.set_shader_parameter("heart_guard",false)
 study.render_target_update_mode=SubViewport.UPDATE_ONCE
 await RenderingServer.frame_post_draw
 var unmodified:Image=study.get_texture().get_image()
 if n==0 or n>=6:
  verify(img.get_data()==unmodified.get_data(),k+" fidelity")
 elif n==1:
  var changed:=0
  var center:=Vector2i(73,79)
  for y in range(64,94):
   for x in range(59,88):
    if img.get_pixel(x,y)==unmodified.get_pixel(x,y):continue
    if Vector2i(x,y).distance_squared_to(center)<16:flags+=1
    changed+=1
  verify(changed>200,k+" coverage")
  print("MANTLE ",k," ",changed)
 study.body.material.set_shader_parameter("heart_guard",n>0)
 print(k," ",study.plates," ",study.current," ",game.pos," ",main_img.get_size())

func guard()->bool:
 return study.body.material.get_shader_parameter("heart_guard")==true
func verify(ok:bool,label:String):
 checks+=1
 if not ok:
  printerr("BAD ",label)
  flags+=1
func step_flight():
 game.hunter.tick(1./120.)
 study.tick(1./120.)

func test():
 await process_frame
 game.set_process(false)
 game.enter_t=0.
 game.alive=true
 game.inv=0.
 game.mode="play"
 game.shake=0.
 game.pan=0.
 game.pos=Vector2(180,429)
 game.shots.clear()
 study=game.hunter.graft
 for a in 4:
  for b in 11:
   var point:Vector2=game.pos+Vector2(-109.+b*21.+(a%2)*6.,-57.+a*31.+sin(b*2.8+a)*8.)
   if point.distance_to(game.pos)>17.:
    game.fire(point.x,point.y,.65+a*.28,100.,b%4!=1)
 for n in [0,1,6,36]:
  await proof("open%d"%n,n,0.,0.)
  await proof("focus%d"%n,n,0.,1.)
  await proof("bank%d"%n,n,-1.,1.)
  await proof("right%d"%n,n,1.,0.)
 await proof("two",2,0.,0.)
 await proof("six",6,0.,0.)
 await proof("graft",36,0.,0.)
 await proof("bare",0,0.,0.)
 # One means seated. Incoming, broken and reset plates must never show as safety.
 game.hvk=0.
 game.bank=0.
 game.focus=false
 seat(1,.1)
 step_flight()
 verify(study.plates==0 and not guard(),"in flight")
 game.rings[0][0].fly=0.
 step_flight()
 verify(study.plates==1 and guard(),"first seat")
 seat(2)
 step_flight()
 game.break_plate(0,1)
 step_flight()
 verify(study.plates==1 and guard(),"second to last hit")
 study.slivers.clear()
 game.break_plate(0,0)
 step_flight()
 verify(study.slivers.size()==2,"last plate split")
 for shard in study.slivers:
  var spawn:Vector2=shard[0]
  var velocity:Vector2=shard[1]
  verify(absf(spawn.x)>4. and spawn.x*velocity.x>0.,"away from core")
 verify(study.plates==0 and not guard(),"last break")
 seat(1)
 step_flight()
 verify(study.plates==1 and guard(),"reseat")
 study.reset()
 verify(not guard(),"reset")
 verify(study.slivers.is_empty(),"no debris left after reset")
 seat(0)
 await proof("cleared",0,0.,0.)
 # Film the seating and break using real seat and damage events, with no HUD count edits.
 game.hvk=1.
 game.focus=true
 game.bank=0.
 game.shots.clear()
 seat(0)
 study.reset()
 for ix in 56:
  if ix==6:seat(1,.125)
  if ix==33:game.break_plate(0,0)
  game._tick_shell(1./30.)
  game.t+=1./30.
  game.hunter.tick(1./30.)
  study.tick(1./30.)
  game.queue_redraw()
  await RenderingServer.frame_post_draw
  var ship:Image=game.get_viewport().get_texture().get_image().get_region(Rect2i(266,773,188,182))
  ship.save_png(out_dir+"guard-%02d.png"%ix)
  if ix in [4,8,9,10,13,31,33,35,43,54]:
   print("MOMENT ",ix," ",study.plates," ",guard()," ",study.slivers.size())
  verify(guard()==(study.plates>0),"live frame "+str(ix))
 seat(1)
 step_flight()
 game.release(true)
 step_flight()
 verify(study.plates==0 and not guard(),"voluntary release")
 print("GUARD results ",checks," checks, ",flags," failures")
 game.set_physics_process(false)
 for voice in game.sfx.get_children():
  if voice is AudioStreamPlayer:voice.stop()
 await create_timer(.23,true,false,true).timeout
 quit(flags)

