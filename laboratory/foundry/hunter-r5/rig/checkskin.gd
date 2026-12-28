extends SceneTree
func _initialize():
 var checked=0
 var cracks=0
 var soft=0
 var worst=1.
 var cells=0
 for skin in ["black","ivory"]:
  for file in DirAccess.get_files_at("res://"+skin+"_bank"):
   if not file.ends_with(".png") or file.ends_with("_detail.png"):continue
   if file.begins_with("r") and abs(int(file.substr(1).get_basename()))>24:continue
   cells+=1
   var pic=Image.load_from_file("res://"+skin+"_bank/"+file)
   for y in range(72,102):
    for x in range(71,76):
     var alpha=pic.get_pixel(x,y).a
     worst=minf(worst,alpha)
     if alpha<.92:
      if soft<8:print(skin," ",file," ",x," ",y," ",alpha)
      soft+=1
   if not file.begins_with("f"):continue
   checked+=1
   var b=abs(int(file.split("_b")[1].get_basename()))
   var span=roundi(13.*cos(deg_to_rad(7.5*b)))
   for y in range(77,83):
    for x in range(73-span,74+span):
     if pic.get_pixel(x,y).a<.9:
      if cracks<4:print("shoulder ",skin," ",file," ",x," ",y)
      cracks+=1
 print("Total ",cells," control cells ",checked," seam failures ",cracks," central low alpha ",soft," minimum ",worst)
 quit(0 if soft+cracks==0 else 1)
