extends Node3D
# Hunter flight reference. Units: 1=8 master pixels. X starboard / Y forward / Z dorsal.
# Each fuselage station is (y, left, right, half-depth, depth-center).
# Each blade station is (x, leading edge, aft edge, half-depth, depth-center).
var armor:=false
var art:={}
var hinges:=[]
var nose:=[]
var wing_sockets:=[]
var feathers:=[]
var plugs:=[]
var materials:=[]
var mesh_count:=0
var triangles:=0
var heart:=Vector2.ZERO
const TURN=[54.,41.,30.,15.]
const LEAVES=[
 [[99,767,769],[132,740,763],[173,702,745],[213,667,723],[262,624,690],[296,602,676],[321,599,655],[330,605,626]],
 [[57,873,877],[95,842,872],[143,795,855],[185,748,833],[210,720,816],[254,695,780],[277,681,739],[300,678,708],[309,680,701]],
 [[91,981,983],[125,940,971],[168,885,945],[205,832,915],[253,797,869],[283,747,823],[304,725,764],[331,711,734],[349,701,708]],
 [[231,948,954],[254,907,939],[280,847,916],[309,798,877],[332,742,832],[350,727,788],[364,720,779],[373,721,737]]
]
const CARAPACE=[
 [[19,434,435],[95,421,433],[156,398,424],[209,367,404],[259,339,388],[313,312,367],[362,314,358],[400,339,366],[436,372,393]],
 [[19,550,551],[81,536,542],[139,512,528],[210,467,502],[253,425,481],[300,391,443],[336,370,409],[378,358,392],[409,361,375]],
 [[41,673,674],[98,634,655],[147,588,626],[198,530,587],[242,484,550],[278,455,518],[305,426,496],[332,400,445],[368,373,404],[393,372,383]],
 [[226,651,652],[265,608,628],[306,539,592],[330,476,555],[353,415,517],[372,401,450],[393,384,408],[411,379,389]]
]
# Cross sections across the flight axis form sealed elliptical rings.
# Two registered section sets. Each row runs from the shoulder to the tip.
# Sections rotate from transverse cuts to longitudinal cuts, keeping the vein on its vane.
const FAN=[
 [[421,359,402],[365,304,361],[317,309,359],[272,332,381],[218,371,408],[166,399,423],[110,417,433],[54,427,434],[19,429,431]],
 [[404,368,391],[358,359,400],[303,372,440],[252,405,471],[211,444,495],[159,488,521],[104,522,539],[61,540,548],[19,548,550]],
 [[397,374,391],[354,379,428],[316,409,477],[275,464,528],[230,523,571],[177,581,611],[130,621,638],[87,649,657],[41,669,672]],
 [[417,380,390],[390,386,414],[374,404,449],[360,426,495],[344,473,531],[324,508,560],[299,558,589],[267,604,619],[226,648,651]]
]
const MANTLE=[
 [[355,383,447],[337,349,411],[338,343,389],[364,331,373],[405,312,347],[453,292,319],[502,281,300],[550,279,289],[594,284,286]],
 [[365,400,442],[383,366,417],[413,345,397],[459,328,373],[501,310,346],[552,300,331],[600,293,314],[648,294,306],[698,303,306]],
 [[370,421,455],[395,396,432],[442,379,414],[494,360,398],[552,335,369],[611,324,351],[674,316,340],[741,314,327],[803,321,323]],
 [[378,437,454],[398,418,440],[429,406,427],[469,395,414],[508,380,405],[542,366,396],[579,355,380],[620,344,359],[655,337,339]]
]
func graft_vane(part:MeshInstance3D,side:int,i:int,f:float):
 var geo=SurfaceTool.new()
 geo.begin(Mesh.PRIMITIVE_TRIANGLES)
 var start:Vector3=part.get_parent().position+part.get_parent().get_parent().position
 var bands:=28
 var turn:=f*PI*.5
 var path:PackedVector3Array=[]
 for j in 9:
  var a=FAN[i][j]
  var b=MANTLE[i][j]
  var t:=j/8.
  var dorsal:=Vector2(a[0],(a[1]+a[2])*.5)
  var shut:=Vector2((b[1]+b[2])*.5,b[0])
  # Swing each rib on its own shoulder bearing, then bend the exposed span.
  var center:=dorsal.lerp(shut,f)
  center.x-=sin(f*PI)*t*[91.,70.,54.,36.][i]
  center.y+=sin(f*PI)*t*[77.,45.,31.,18.][i]
  var half:=lerpf((a[2]-a[1])*.5,(b[2]-b[1])*.5,f)
  var cp=map_xy(center.x,center.y,side)
  var point:=Vector3(cp.x-73.5,79.-cp.y,-2.8-i*1.68+sin(t*PI)*.65-f*t*(1.2+i*.32))
  path.append(point)
  for k in bands:
   var phi:=TAU*k/bands
   var u:=.5+.5*sin(phi)
   # Preserve the lacquer and red channel across a deeper, wider load-bearing section.
   var swell:=sin(PI*pow(t,1.64))
   var breadth:float=1.+swell*lerpf([.31,.27,.34,.28][i],[.23,.32,.33,.36][i],f)
   var span:=half*breadth*(2.*u-1.)*.147
   var rim:=Vector3(side*sin(turn),-cos(turn),0.)
   var pt:=point+span*rim
   pt.z+=cos(phi)*minf(2.12,half*.093)
   var coverage:=lerpf(.052,.948,u)
   var top:=Vector2(a[0],lerpf(a[1],a[2],coverage))
   var folded:=Vector2(lerpf(b[1],b[2],coverage),b[0])
   geo.set_uv(top/Vector2(1000,992))
   geo.set_uv2(folded/Vector2(1000,992))
   geo.set_color(Color(.5+.5*cos(phi),u,0.,1.))
   geo.set_normal(rim*sin(phi)+Vector3.BACK*cos(phi))
   geo.add_vertex(pt-start)
   if j:
    var v=(j-1)*bands+k
    var w=(j-1)*bands+(k+1)%bands
    for vi in [v,w,w+bands,v,w+bands,v+bands]:geo.add_index(vi)
 for end in [0,8*bands]:
  for k in range(1,bands-1):
   for vi in [end,end+k,end+k+1]:geo.add_index(vi)
 part.mesh=geo.commit()
 part.set_meta("arc",path_length(path))
 return path[-1]-start
func path_length(points:PackedVector3Array)->float:
 var size:=0.
 for j in range(1,points.size()):size+=points[j].distance_to(points[j-1])
 return size

const SPINE=[
 [275,474,478,2,-26],[329,462,490,17,-24],[382,443,509,27,-24],[455,437,515,41,-27],
 [522,428,524,56,-28],[556,378,574,63,-33],[612,348,604,66,-41],[635,344,608,65,-41],[661,346,606,65,-41],[680,352,600,62,-41],
 [744,403,549,60,-39],[809,439,513,59,-38],[889,412,540,58,-37],[933,426,526,57,-37],
 [994,449,503,29,-39],[1065,462,490,16,-40],[1093,475,477,1,-40]]
const COWL=[
 [541,403,413,4,-40],[566,374,416,19,-37],[599,345,427,38,-31],[626,341,433,45,-29],
 [660,346,431,42,-30],[698,371,417,32,-39],[729,392,416,18,-48],[756,404,411,3,-53]]
const PRONG=[
 [235,461.25,461.75,.1,-13],[253,451,463,6,-13],[282,443,464,10,-14],[326,437,464,12,-15],[380,428,452,15,-17],
 [441,420,446,17,-19],[484,416,445,20,-19],[520,408,453,23,-17],[532,415,451,19,-18],[544,428,450,16,-17],[552,437,445,3,-21]]
const MOTOR=[
 [858,406,412,6,-38],[875,365,419,18,-35],[899,362,431,33,-29],[935,334,452,50,-28],
 [970,334,454,61,-28],[1010,334,455,62,-30],[1040,350,457,48,-33],[1063,365,455,37,-35],
 [1078,372,446,33,-36],[1091,404,412,5,-36]]
const ORGAN=[
 [103,499,501,1,-26],[156,479,521,17,-25],[220,464,536,28,-24],[255,445,555,38,-25],
 [290,415,585,49,-29],[311,401,599,58,-37],[322,393,607,59,-39],[333,387,613,61,-41],[346,382,618,60,-41],[365,394,606,59,-41],[380,411,589,58,-39],[395,421,579,57,-37],
 [420,445,555,54,-35],[440,454,546,54,-35],[460,451,549,54,-35],[479,446,554,54,-35],[499,433,567,54,-35],[532,411,589,56,-36],
 [595,402,598,53,-39],[680,456,544,29,-43],[734,498,502,3,-42]]
const CLOSED_CAP=[
 [217,451,459,2,-24],[261,425,456,26,-24],[293,401,465,34,-24],[309,367,464,36,-25],
 [331,347,462,35,-23],[355,333,465,32,-21],[373,332,461,24,-26],[392,375,455,16,-30],[404,450,462,4,-32]]
const CAP=[
 [217,438,448,2,-24],[261,405,456,26,-24],[293,368,465,34,-24],[309,335,464,36,-25],
 [331,306,462,35,-23],[355,281,465,32,-21],[373,304,461,24,-26],[392,390,455,16,-30],[404,450,462,4,-32]]
const HORN=[
 [18,484,485,.1,-12],[50,466,482,7,-16],[99,456,484,10,-17],[170,451,480,15,-17],[235,439,480,19,-19],
 [267,432,481,22,-18],[312,433,480,24,-18],[344,448,463,10,-20],[355,456,460,2,-23]]
const POD=[
 [515,434,440,7,-43],[542,413,456,30,-41],[580,381,478,45,-39],[601,369,486,56,-37],[621,361,488,60,-37],
 [640,359,491,64,-37],[660,360,492,67,-37],[681,365,488,61,-40],[696,370,485,47,-39],[710,376,471,32,-39],
 [719,396,452,9,-40],[721,422,427,1,-39]]
const FOCUS_ANGLE=[26.,35.,27.,14.]
func map_xy(x:float,y:float,side:int=1)->Vector2:
 var span:=.147 if armor else .125
 return Vector2(73.5+(x-heart.x)*span*side,79.+(y-heart.y)*span)
func node(parent:Node3D,n:String,xyz:=Vector3.ZERO)->Node3D:
 var o:=Node3D.new()
 o.name=n
 o.position=xyz
 parent.add_child(o)
 return o
var masters:={}
# Fit the UV interval to the painted section. The hinge, rim and belly all share the
# same endpoints. Keep a one-texel allowance inside each antialiased contour.
func registered_band(tex:String,row:Array,blade:bool)->Vector2:
 var img:Image=masters["top" if armor else tex]
 var lo:int=row[1]
 var hi:int=row[2]
 var fixed:int=row[0]
 var start:=9999
 var end:=-1
 for r in range(0,17):
  for sign_dir in [-1,1]:
   var k:int=fixed+sign_dir*r
   for m in range(lo-4,hi+5):
    var px:=Vector2i(k,m) if blade else Vector2i(m,k)
    if not Rect2i(Vector2i.ZERO,img.get_size()).has_point(px):continue
    if img.get_pixelv(px).a<.84:continue
    start=mini(start,m)
    end=maxi(end,m)
   if end>=start:
    break
  if end>=start:break
 if end<start:return Vector2(lo,hi)
 var padding:=minf(1.7,(end-start)*.32)
 return Vector2(maxf(lo,start+padding),minf(hi,end-padding)) if end>=lo and start<=hi else Vector2(start,end)

func load_tex(file:String)->ImageTexture:
 var img=Image.load_from_file('res://'+file+'.png')
 assert(img and not img.is_empty())
 var role=file if file not in ["black","ivory"] else "top"
 masters[role]=img
 return ImageTexture.create_from_image(img)
func paint(file:String,face:int,blade:bool)->ShaderMaterial:
 var m=ShaderMaterial.new()
 m.shader=preload("res://surface.gdshader")
 m.set_shader_parameter("dorsal",art[file])
 m.set_shader_parameter("ventral",art.b)
 m.set_shader_parameter("edge",art.l if face<0 else art.r)
 m.set_shader_parameter("side_range",Vector2(.44,.56) if armor else Vector2(.43,.57))
 m.set_shader_parameter("graft",armor)
 m.set_shader_parameter("blade",blade)
 m.set_shader_parameter("folded",art.folded if armor else art.top)
 m.set_shader_parameter("master",art.top)
 m.set_shader_parameter("horn",file=="tips")
 m.set_shader_parameter("trunk",file=="mid")
 materials.append(m)
 return m
func station(row:Array,d:float,is_blade:bool)->Array:
 var left=float(row[1])
 var right=float(row[2])
 var r:float=maxf(.8,(right-left)*.5)
 var hl:float=(row[3] if row.size()>3 else minf(13.,r*.55))
 var oz:float=(row[4] if row.size()>4 else 0.)
 return [float(row[0]),left,right,hl,oz]
func solid(parent:Node3D,n:String,path:Array,tex:String,side:int=1,blade:bool=false,layer:float=0.)->MeshInstance3D:
 var m:=MeshInstance3D.new()
 m.name=n
 var geo=SurfaceTool.new()
 geo.begin(Mesh.PRIMITIVE_TRIANGLES)
 var rad:=.147 if armor else .125
 var outward:=-1 if side==1 else 1
 var bands=36 if blade else 56
 var local_offset=parent.global_position-global_position
 var aimage:Texture2D=art[tex]
 var pixels:Vector2=aimage.get_size()
 var distance=0.
 var last:=Vector2.ZERO
 for j in range(path.size()):
  var p=station(path[j],j,blade)
  var band:=registered_band(tex,p,blade)
  var mid:float=(p[1]+p[2])*.5
  var minrad:float=.4*(p[2]-p[1])
  var xy:=Vector2(p[0],mid) if blade else Vector2(mid,p[0])
  if j:distance+=xy.distance_to(last)*rad
  last=xy
  for k in range(bands):
   var ang=k*TAU/bands
   var s=sin(ang)
   var c=cos(ang)
   var q:float=lerpf(p[1],p[2],.5+.5*s)
   var x:float=p[0] if blade else q
   var y:float=q if blade else p[0]
   # Give the leading lips a mating face without moving UVs on the prongs.
   var lip:=0.
   if tex=="tips":
    lip=(1.-smoothstep(0.,36.,y-path[0][0]))*(1.8+s*1.5)
   var world2:=map_xy(x+lip,y,side)
   var z:float=(p[4]+p[3]*c)*rad+layer
   # The transparent heart window is a convex blister set into the dorsal keel.
   if n=="Keel":
    var extent:=Vector2(34.,47.) if armor else Vector2(49.,51.)
    var center_y:=345. if armor else 635.
    var radius:=Vector2((x-heart.x)/extent.x,(y-center_y)/extent.y).length()
    z+=maxf(c,0.)*pow(maxf(0.,1.-radius*radius),2.)*1.28
   var pos:=Vector3(world2.x-73.5,79.-world2.y,z)
   if blade:
    pos.z+=sin(j*PI/(path.size()-1))*.54
   var sample_pos:=lerpf(band.x,band.y,.5+.5*s)
   if tex=="tips" and not armor and y<439.:
    var inner:float=lerpf(459.,438.,smoothstep(324.,440.,y))
    var lim:=minf(band.y,inner)
    sample_pos=lerpf(minf(band.x,lim),lim,.5+.5*s)
   var u:float=x if blade else sample_pos
   if side==-1 and armor:u=heart.x*2.-u
   if blade:y=sample_pos
   var uv:Vector2=Vector2(clampf(u,.5,pixels.x-.5),y)/pixels
   if armor and tex=="mid":uv=Vector2(world2.x-73.5,world2.y-79.)/(.147*pixels)+heart/pixels
   if tex=="tips" and y<=path[0][0]+2.:
    uv.y+=3.5/pixels.y
   var uv_back:Vector2=uv
   if side<0 and not armor:uv_back.x=(heart.x*2.-u)/pixels.x
   if armor:uv_back=Vector2(.5+(u-500.)/pixels.x*1.016,(y-347.)/pixels.y*1.035+.347)
   geo.set_uv(uv)
   geo.set_uv2(uv_back)
   geo.set_color(Color(.5+.5*c,(1.+s)*.5,0.,1.))
   var norm=Vector3(0,-s,c) if blade else Vector3(side*s,0,c)
   geo.set_normal(norm)
   geo.add_vertex(pos-local_offset)
   if j>0:
    var a=(j-1)*bands+k
    var b=(j-1)*bands+(k+1)%bands
    for ix in [a,b,b+bands,a,b+bands,a+bands]:geo.add_index(ix)
    triangles+=2
 # Seal the forward and aft rings, including the ends hidden inside the sockets.
 for first in [0,(path.size()-1)*bands]:
  for i in range(1,bands-1):
   for idx in [first,first+i,first+i+1]:geo.add_index(idx)
   triangles+=1
 var mm=geo.commit()
 m.mesh=mm
 m.material_override=paint(tex,outward,blade)
 m.set_meta("arc",distance)
 parent.add_child(m)
 mesh_count+=1
 return m
func construct(dark:bool):
 armor=dark
 heart=Vector2(500,346) if armor else Vector2(476,632)
 var key="black" if armor else "ivory"
 for slot in ["","_l","_r","_b"]:
  art["top" if slot=="" else slot.right(1)]=load_tex(key+slot)
 for k in ["mid","wing","tips","engines"]:art[k]=art.top if armor else load_tex(k)
 if armor:art.folded=load_tex("folded")
 solid(self,"Keel",ORGAN if armor else SPINE,"mid")
 for s in [1,-1]:
  var prefix="Port" if s==1 else "Starboard"
  var nose_pin:=Vector3(-5.5*s,14.25,-2.2)
  var spear=node(self,prefix+"Prong",nose_pin)
  nose.append([spear,s])
  solid(spear,"NoseSkin",HORN if armor else PRONG,"tips",s)
  solid(self,prefix+"Engine",POD if armor else MOTOR,"engines",s)
  var shoulder=solid(self,prefix+"Collar",CAP if armor else COWL,"mid",s)
  if armor:collars.append([shoulder,s])
  var bridge=[[305,376,382,9,-30],[328,354,421,30,-32],[353,348,441,39,-32],[372,361,438,33,-34],[390,411,446,20,-36]] if armor else [[599,334,374,12,-43],[638,307,407,30,-43],[686,291,408,28,-47],[716,319,410,20,-48],[741,367,409,12,-50],[765,394,413,5,-51]]
  if not armor:solid(self,prefix+"Bearing",bridge,"wing",s)
  var root=node(self,prefix+"Hinge",Vector3(-s*16.6,-8.,-6.8))
  hinges.append([root,s])
  for i in 4:
   var coords:Array=CARAPACE[i] if armor else LEAVES[i]
   var tip=map_xy(coords[0][0],coords[0][1],s)
   var base=map_xy(coords[-1][0],coords[-1][1],s)
   if armor and i==0:base=map_xy(321,351,s)
   var pin=Vector3(base.x-73.5,79.-base.y,-2.5-i*1.85)
   var joint=node(root,prefix+"Pin"+str(i+1),pin-root.position)
   var vane=solid(joint,"Vane"+str(i+1),coords,"wing",s,true,pin.z)
   if armor:vane.material_override.set_shader_parameter("fan",true)
   feathers.append([joint,s,i,vane,Vector3(tip.x-73.5,79.-tip.y,pin.z)-pin])
   # Hide the physical pivots underneath the shoulder when deployed.
  var cap=solid(root,prefix+"Socket",[[612,334,341,1,-40],[630,304,357,11,-32],[674,284,382,18,-31],[706,287,385,25,-32],[735,335,369,16,-32],[745,350,358,4,-42]],"wing",s) if not armor else null
var collars:=[]
var prior:=-1.
# Each vane has an independent bearing. Keep the outer two in order as the
# last hinge tucks. Use the same detents when opening or reversing mid-stroke.
func fold_station(vane:int,fold:float)->float:
 var lag:float=[.045,.084,.114,.145][vane]
 var q:=clampf((fold-lag)/(.924-lag),0.,1.)
 return lerpf(q,smoothstep(0.,1.,q),.33)
func pose(bank:float,fold:float):
 rotation.y=deg_to_rad(bank)
 if armor and prior!=fold:
  var path=[]
  for j in CAP.size():
   var sec=CAP[j].duplicate()
   for d in [1,2]:sec[d]=lerpf(CAP[j][d],CLOSED_CAP[j][d],smoothstep(0.,.86,fold))
   path.append(sec)
  for attach in collars:
   var skin=solid(self,"ShoulderFit",path,"mid",attach[1])
   attach[0].mesh=skin.mesh
   materials.pop_back()
   skin.free()
 for row in hinges:
  row[0].position=Vector3(-row[1]*(16.6-1.75*fold),-8.-1.75*fold,-6.8)
 for row in nose:row[0].rotation.z=-row[1]*deg_to_rad(3.91 if armor else 3.27)*smoothstep(.33,1.,fold)
 for row in feathers:
  var phase:=fold_station(row[2],fold)
  if armor:
   if prior!=fold:
    row[4]=graft_vane(row[3],row[1],row[2],phase)
    row[3].material_override.set_shader_parameter("closure",phase)
   continue
  # The upper ivory shaft rides out along the shoulder track as it folds.
  var bearing:Vector2=map_xy(LEAVES[row[2]][-1][0],LEAVES[row[2]][-1][1],row[1])
  var slide:float=phase*2.18 if row[2]==0 else 0.
  row[0].position.x=bearing.x-73.5-row[0].get_parent().position.x-row[1]*(slide-1.75*fold)
  row[0].rotation.y=row[1]*deg_to_rad(2.+row[2]*.45)*phase
  row[0].rotation.z=row[1]*deg_to_rad(FOCUS_ANGLE[row[2]])*phase
 prior=fold
 for mat in materials:
  if not mat.get_shader_parameter("fan"):
   mat.set_shader_parameter("closure",smoothstep(.33,1.,fold) if mat.get_shader_parameter("horn") else fold)
  mat.set_shader_parameter("facing",cos(rotation.y))
