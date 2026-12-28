extends SceneTree
var game
var t:=0
var seen:={}
var roll_seen:={}
func _initialize():
 DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://../motion"))
 game=load("res://main.tscn").instantiate()
 root.add_child.call_deferred(game)
 RenderingServer.frame_post_draw.connect(capture)
func capture():
 if game.study==null or game.study.current=="":return
 var h=game.study
 var k=h.current
 if k.begins_with("r"):roll_seen[k]=true
 if t>=96 and t<192:
  var img=h.get_texture().get_image()
  for y in range(140,178):
   for x in 147:
    var c=img.get_pixel(x,y)
    if c.a>.12 and c.r>c.g and c.g>=c.b and c.r-c.b>.018:
     print(k," warm ",x," ",y," ",c)
 if t<192:
  var skin="bare" if t<96 else "sealed"
  var file="res://../motion/"+skin+"%03d.png"%(t%96)
  h.get_texture().get_image().save_png(ProjectSettings.globalize_path(file))
 if t>=192 and t<612 and k.begins_with("r") and not seen.has(k):
  seen[k]=true
  h.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../motion/"+k+".png"))
 t+=1
 if t==612:
  print("Verified ",roll_seen.size()," corkscrew poses. ",h.current)
  RenderingServer.frame_post_draw.disconnect(capture)
  game.finish_review(0 if roll_seen.size()==47 else 1)
func _process(_dt):
 if game.study==null or game.study.current=="":return false
 game.enter_t=0.
 if t<192:
  game.set_process(false)
  game.t+=1./60.
  game.hunter.tick(1./60.)
  game.study.elapsed=game.t
  var u=t%96
  game.bank=clampf(sin(TAU*u/48.),-1.,1.)
  game.hvk=clampf(minf((u-17.)/13.,(80.-u)/13.),0.,1.)
  game.study.progress=0. if t<96 else 1.
  game.study.tension.fill(game.study.progress)
  game.study.current=""
  game.study.set_pose(game.hunter)
  game.study.deform(game.hunter)
  for n in [game.study.body,game.study.moving]:
   n.material.set_shader_parameter("level",game.study.progress)
 elif t==192:
  game.set_process(true)
  for row in game.rings:
   for pl in row:
    if pl!=null:pl.fly=0.
  game.start_victory(180.,120.,game.t)
 if t>=192:
  game.study.progress=1.
  for n in [game.study.body,game.study.moving]:n.material.set_shader_parameter("level",1.)
 return false


