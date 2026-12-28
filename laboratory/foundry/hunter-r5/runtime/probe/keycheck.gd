extends SceneTree
# Drive the manual practice room through public input events and inspect its settled state.
var n:=0
var player
var peak:=0
var low:=36
var entered_focus:=false
var trail_count:=0
var audit_ready:=false
func key(code:int, down:bool):
 var ev=InputEventKey.new()
 ev.keycode=code
 ev.physical_keycode=code
 ev.pressed=down
 Input.parse_input_event(ev)
func _initialize():
 player=load("res://main.tscn").instantiate()
 root.add_child.call_deferred(player)
func _process(_delta):
 if player.study==null or player.study.current=="":return false
 if not audit_ready:
  assert(not player.study.auto and player.study.arena)
  audit_ready=true
 n+=1
 if n==4:key(KEY_G,true)
 if n==75:key(KEY_SHIFT,true)
 if n==217:
  key(KEY_G,false)
  key(KEY_SHIFT,false)
  print("Growth ",player.plate_count()," level ",player.study.progress)
 if n==227:key(KEY_H,true)
 if n==249:key(KEY_H,false)
 if n==258:
  print("Damage ",player.plate_count()," hits ",player.study.actions[1])
  key(KEY_X,true)
 if n==308:key(KEY_X,false)
 if n==330:
  print("After cast ",player.plate_count()," count ",player.study.actions," focused ",entered_focus)
  key(KEY_G,true)
 if n==410:
  key(KEY_G,false)
  print("Regrown ",player.plate_count())
  var ok:bool=peak==36 and entered_focus and player.study.actions[1]>0 and player.study.actions[2]>0 and low==0 and player.plate_count()>2
  print("INPUT PROOF ",ok)
  player.finish_review(0 if ok else 6)
 if n>=308 and n<=330:low=mini(low,player.plate_count())
 if player.focus:entered_focus=true
 peak=maxi(peak,player.plate_count())
 return false

