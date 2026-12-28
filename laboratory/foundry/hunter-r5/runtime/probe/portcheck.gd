extends SceneTree
# Controlled, unobscured contact check. The game's flight renderer draws the exhaust.
var game
var index:=0
var primed:=false
var total:=0
var missing:=0
var states:={}
func _initialize():
 game=load("res://main.tscn").instantiate()
 root.add_child.call_deferred(game)
 RenderingServer.frame_post_draw.connect(check_image)
func _process(_dt):
 if game.study==null or game.study.current=="" or index>=507:return false
 game.set_process(false)
 game.enter_t=0.
 game.inv=0.
 game.shake=0.
 game.pan=0.
 game.pos=Vector2(180.,444.)
 game.t+=1./60.
 var row:=index%169
 game.bank=((row%13)-6)/6.
 game.hvk=floori(row/13.)/12.
 game.hunter.tick(1./60.)
 var st=game.study
 st.elapsed=game.t
 st.progress=floori(index/169.)*.5
 st.seat=smoothstep(.33,.795,st.progress)
 st.tension.fill(st.progress)
 st.set_pose(game.hunter)
 st.deform(game.hunter)
 st.body.material.set_shader_parameter("seat",st.seat)
 for part in [st.body,st.moving]:
  part.material.set_shader_parameter("level",st.progress)
 game.queue_redraw()
 primed=true
 return false
func check_image():
 if not primed:return
 primed=false
 var st=game.study
 var img:Image=game.get_viewport().get_texture().get_image()
 for sd in [-1.,1.]:
  var pos:=Vector2i(game.pos+st.outlet(sd).round())*2
  var connected:=true
  for y in 4:
   var lit:=false
   for dx in [-1,0,1,2]:
    var c=img.get_pixelv(pos+Vector2i(dx,y*2))
    if c.b>.52 and c.g>.56 and (c.b-c.r>.10 or (c.g>.89 and c.b>.9)):lit=true
   connected=connected and lit
  total+=1
  if not connected:
   if missing<4:print("GAP ",st.current," sd ",sd," plate ",st.progress," ",pos)
   missing+=1
 states[st.current]=true
 index+=1
 if index==507:
  print("Roots ",total," missed ",missing," poses ",states.size())
  RenderingServer.frame_post_draw.disconnect(check_image)
  game.finish_review(0 if missing==0 and states.size()==169 else 8)

