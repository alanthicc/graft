extends SceneTree

# Identify the blue nozzle throat in the rendered pod, independent of steering inputs.
func register(src:Image,dark:bool,wing:int,theta:float)->Array:
 var pivot:=Vector2(73.,79.)
 var axis:=Vector2(wing*(9.7 if dark else 8.375)*cos(theta)-(5.88 if dark else 4.5)*sin(theta),51.3 if dark else 55.2)
 var expected:=pivot+axis
 var total:=0.
 var centroid:=Vector2.ZERO
 var facing:=absf(cos(theta))
 for y in range(roundi(expected.y)-3,roundi(expected.y)+4):
  for x in range(roundi(expected.x)-6,roundi(expected.x)+7):
   var d:=Vector2(x,y)-expected
   if d.x*wing*cos(theta)<-absf(axis.x+sin(theta)*(5.88 if dark else 4.5))+.36:continue
   var c:=src.get_pixel(x,y)
   var w:=maxf(0.,minf(c.g,c.b)-c.r-.145)*c.a*exp(-.027*d.x*d.x-.091*d.y*d.y)
   total+=w
   centroid+=Vector2(x,y)*w
 if total>.04:axis=centroid/total-pivot
 return [snappedf(axis.x,.01),snappedf(axis.y,.01),snappedf(total,.01)]

func _initialize():
 var output:={}
 var checked:=0
 var lowest:=10.
 for mark in ["ivory","black"]:
  var dir="res://probe/flight/"+mark+"_bank/"
  for file in DirAccess.get_files_at(dir):
   if not file.ends_with(".png"):continue
   var key:=file.get_basename()
   var spin:=key.begins_with("r")
   var angle:float=deg_to_rad(float(key.substr(1) if spin else key.split("_b")[1])*7.5)
   var img=Image.load_from_file(dir+file)
   if not output.has(key):output[key]={}
   var pair=[]
   for sd in [-1,1]:
    var fix=register(img,mark=="black",sd,angle)
    if not spin:
     lowest=minf(lowest,fix[2])
     if fix[2]<.045:
      printerr("Unpainted port ",mark," ",file," ",sd)
      quit(2)
      return
     checked+=1
    pair.append(fix)
   output[key][mark]=pair
 var log=FileAccess.open("res://probe/exhaust.json",FileAccess.WRITE)
 log.store_string(JSON.stringify(output))
 log.close()
 print("Registered ",checked," steering sockets, minimum signal ",lowest," plus ",output.size()-169," roll cells.")
 for key in ["f0_b0","f12_b6","f12_b-6","r12","r24"]:print(key," ",output[key])
 quit()

