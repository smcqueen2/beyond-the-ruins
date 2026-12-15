from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
P={k:np.array(v) for k,v in json.load(open('Layout.json')).items()}
d=np.load('survey.npz')['dsm']
m=np.load('Landscape.npz')['heights'][20:120,12:132]
paper='#f6f4ec';ink='#192f32';mist='#536866';orange='#ac4828';teal='#00686a'
sheet=Image.new('RGB',(2080,1260),paper)
p=ImageDraw.Draw(sheet)
def text(x,y,msg,size=25,c=ink,b=False,anchor='la'):
 font=ImageFont.truetype('C:/Windows/Fonts/'+('segoeuib' if b else 'segoeui')+'.ttf',size)
 p.text((x,y),msg,font=font,fill=c,anchor=anchor)
text(58,35,'OGMORE CASTLE     /     GEOGRAPHY                                  01     OF     06',23,teal,True)
text(55,67,'Ogmore Castle and the outer bailey',56,ink,True)
text(2024,92,'Grid north ↑      •      British National Grid      •      1 m source cells',24,mist,False,'ra')
def shaded(a,model):
 gy,gx=np.gradient(a)
 illum=(.84+gx*.62+gy*.58)/np.sqrt(1+gx*gx+gy*gy)
 h=np.clip((a-4.1)/6,0,1)
 base=np.array([175,181,161]) if model else np.array([160,172,170])
 colors=(base+42*h[...,None])*(.60+.48*illum[...,None])
 if model:
  colors[np.load('survey.npz')['wet']]=[68,139,149]

 return Image.fromarray(np.clip(colors,0,255).astype('uint8')).resize((960,800),Image.Resampling.BICUBIC)
for j,(title,elev) in enumerate([('01   /   Present-day surface, including ruins',d),('02   /   Proposed footprints on the terrain',m)]):
 left=60+j*1000;top=218
 text(left,160,title,30,ink,True)
 sheet.paste(shaded(elev,j),(left,top))
 def loc(pt):return (round(left+8*(70+pt[0])),round(top+8*(60-pt[1])))
 def line(key,c,w,loop=True):
  arr=[loc(v) for v in P[key]]
  p.line(arr+arr[:int(loop)],fill=c,width=w,joint='curve')
 if j==0:
  line('corridor',teal,4);line('court',teal,5)
 else:
  for key in ['ward','gate','keep','cellar','hall','bridge']:
   line(key,orange,5,key!='ward')
  line('precursor','#805300',6)
  for x,y in P['stones']:
   i,k=loc((x,y));p.ellipse((i-3,k-3,i+3,k+3),fill='white')
  for pt,s in [((-6,4),'1'),((4,28),'2'),((-9,-12),'3'),((-46,27),'4'),((-31,-15.5),'5')]:
   x,y=loc(pt);p.ellipse((x-16,y-16,x+16,y+16),fill=ink)
   text(x,y-2,s,20,'white',True,'mm')
 x,y=loc((25,-34))
 p.line((x,y,x+160,y),fill=ink,width=4)
 for dx in [0,80,160]:p.line((x+dx,y-7,x+dx,y+7),fill=ink,width=3)
 text(x+80,y-32,'20 m',20,ink,True,'ma')
text(60,1045,'Teal outlines     Crossing corridor and later courthouse',26,teal,True)
text(60,1091,'The courthouse postdates the lime kiln built around 1300.',24,mist)
text(1060,1045,'1   Keep       2   Hall       3   Bridge       4   Stones       5   Earlier building',26,orange,True)
text(1060,1091,'The earlier building is conjectural in size and survival by 1280.',24,mist)
p.line((60,1162,2020,1162),fill='#adbbb4',width=2)
text(60,1185,'Welsh Government / NRW LiDAR and Cadw via DataMapWales   •   OGL v3.0',22,mist)
text(2020,1185,'Centre of map    E 288176    N 176970     /     120 × 100 m',22,mist,False,'ra')
sheet.save('Review.png')
sheet.resize((1040,630)).save('smReview.png')
