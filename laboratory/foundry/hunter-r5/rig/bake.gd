extends SceneTree
const Ship=preload("res://hunter.gd")
var stage:SubViewport
var model
var camera:Camera3D
var evidence:FileAccess
func _initialize():
 call_deferred("commission")
func commission():
 stage=SubViewport.new()
 stage.size=Vector2i(588,712)
 stage.transparent_bg=true
 stage.render_target_update_mode=SubViewport.UPDATE_ALWAYS
 stage.msaa_3d=Viewport.MSAA_4X
 root.add_child(stage)
 camera=Camera3D.new()
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.keep_aspect=Camera3D.KEEP_HEIGHT
 camera.size=178.
 camera.position=Vector3(0,-10,240)
 camera.far=490.
 stage.add_child(camera)
 var full=OS.get_cmdline_user_args().has("--bake")
 evidence=FileAccess.open("res://joints.csv",FileAccess.WRITE)
 evidence.store_line("skin,pose,side,vane,root_x,root_y,root_z,tip_x,tip_y,tip_z,arc,span,projected")
 for second in 2:
  model=Ship.new()
  stage.add_child(model)
  model.construct(second==1)
  var n="ivory" if second==0 else "black"
  var dir="res://"+n+"_bank"
  DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(dir))
  print(n," : ",model.mesh_count," rigid meshes / ",model.triangles," triangles")
  for j in range(13) if full else [0,6,12]:
   for i in range(-6,7) if full else [-6,0,6]:
    await snap(i*7.5,j/12.,dir+"/f%d_b%d"%[j,i])
  for r in range(-23,25) if full else [60,75,90,105,135,180]:
   await snap(r*7.5 if full else r,0.,dir+"/r%d"%r)
  model.free()
 evidence.close()
 print("Flight cells complete.")
 quit()
func snap(deg,close,file):
 model.pose(float(deg),close)
 var last={}
 for part in model.feathers:
  var mount:Vector3=part[0].global_position
  var end:Vector3=part[0].to_global(part[4])
  var offset=end-mount
  var projected=Vector2(offset.x,offset.y).length()
  if abs(offset.length()-part[4].length())>.0001:
   push_error("Vane length changed "+file)
   quit(1)
   return
  var id=part[1]
  if part[2]==2:last[id]=projected
  if part[2]==3 and file.get_file().begins_with("f") and projected>=last[id]:
   push_error("Vane 4 overtook vane 3 "+file)
   quit(1)
   return
  if file.get_file().begins_with("f") and part[2]==3 and end.y<=last[id+10]:
   push_error("Short vane trailed the long one "+file)
   quit(1)
   return
  if part[2]==2:last[id+10]=end.y
  evidence.store_csv_line(PackedStringArray([file.get_base_dir().get_file(),file.get_file(),id,part[2]+1,mount.x,mount.y,mount.z,end.x,end.y,end.z,part[3].get_meta("arc"),offset.length(),projected]))
 await RenderingServer.frame_post_draw
 var img=stage.get_texture().get_image()
 var bounds=img.get_used_rect()
 if bounds.size.x==0 or bounds.position.x==0 or bounds.end.x>=588 or bounds.position.y==0 or bounds.end.y>=712:
  printerr("Check frame margin ",file," ",bounds)
 img.convert(Image.FORMAT_RGBA8)
 if file.get_file() in ["f0_b0","f6_b0","f12_b0","f12_b6","f12_b-6","r60","r90","r120","r180"]:img.save_png(file+"_detail.png")
 img.resize(147,178,Image.INTERPOLATE_LANCZOS)
 assert(img.save_png(file+".png")==OK)

