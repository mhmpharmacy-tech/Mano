"""Normalize owner-supplied package visuals without recreating label text."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps
import hashlib, json, shutil
ROOT=Path(__file__).resolve().parents[2]
SOURCE=ROOT/'docs/review/source-originals/20261223-owner-images'
OUT=ROOT/'public/assets/images/regional-pack-references'
MANIFEST=ROOT/'src/data/catalog-review/20261223-owner-package-images.json'
# Pixel coordinates on the original files. Separate contours preserve the box and bottle.
POLYS={
6720:[[(305,49),(834,45),(839,1136),(832,1146),(307,1144)]],
6721:[[(17,25),(218,3),(282,19),(284,78),(270,535),(75,565),(17,549)]],
6722:[[(151,110),(206,110),(210,154),(235,190),(252,226),(253,438),(244,463),(224,470),(144,470),(121,457),(108,438),(108,226),(122,192),(149,155)],[(270,94),(422,88),(455,101),(454,450),(427,476),(271,468)]],
6723:[[(105,100),(526,83),(690,110),(690,1177),(288,1222),(106,1147)],[(1020,228),(1050,215),(1225,215),(1255,229),(1255,365),(1242,391),(1270,424),(1310,501),(1330,582),(1336,1118),(1310,1174),(1268,1191),(1003,1189),(957,1162),(927,1110),(927,588),(950,496),(982,428),(1025,386),(1019,358)],[(1311,1002),(1384,940),(1464,916),(1518,956),(1548,1045),(1516,1135),(1436,1219),(1359,1227),(1295,1175),(1256,1096)]],
6724:[[(369,175),(420,159),(851,159),(980,189),(982,511),(950,573),(964,679),(1013,758),(1074,859),(1108,974),(1123,2100),(1092,2249),(1014,2315),(351,2323),(275,2273),(246,2170),(245,1012),(271,916),(315,826),(369,752),(410,676),(411,584),(367,529)]],
6725:[[(174,105),(223,100),(330,103),(329,418),(225,422),(175,405)]],
6726:[[(150,70),(651,71),(651,1271),(150,1271)]],
6727:[[(327,62),(662,52),(791,103),(780,1007),(397,1029),(329,925)]],
6728:[[(171,32),(295,26),(365,33),(365,395),(225,403),(172,397)],[(135,71),(217,68),(225,119),(212,146),(226,177),(230,207),(228,388),(216,413),(197,420),(110,417),(87,400),(80,370),(80,211),(91,179),(118,146),(134,120)]],
6729:[[(16,148),(1630,97),(1751,128),(1758,695),(111,796),(16,733)]],
}
# Identity is transcribed from the visible package; unknown fields remain unknown.
DEFS={
6720:('flixotide-gsk-evohaler-125-120','فلیکسوتاید اووهیلر GSK','GSK','فلوتیکازون پروپیونات','اسپری استنشاقی','125 µg/dose','120 پاف','family:flixotide-armad-mdi-125'),
6721:('loradine-iran-60','لورادین','ایران دارو','لوراتادین','شربت خوراکی','5 mg/5 mL','60 mL',None),
6722:('velotyl-kharazmi-120','ولوتیل','خوارزمی','استامینوفن','سوسپانسیون خوراکی','120 mg/5 mL','120 mL',None),
6723:('acetaminophen-emad-120','استامینوفن عماد','عماد درمان پارس','استامینوفن','سوسپانسیون خوراکی','120 mg/5 mL','120 mL','family:acetaminophen-emad'),
6724:('acetaminophen-nixada-60','استامینوفن نیکسادا','نیک سامان دارو','استامینوفن','محلول خوراکی','120 mg/5 mL','60 mL',None),
6725:('minophen-minoo-120','مینوفن','مینو','استامینوفن','شربت خوراکی','120 mg/5 mL','120 mL',None),
6726:('paratel-alborz-120','پاراتل','البرز دارو','استامینوفن','سوسپانسیون خوراکی','120 mg/5 mL','120 mL',None),
6727:('corizan-pain-fever-120','کوریزان کودکان درد و تب','دکتر عبیدی','استامینوفن','محلول خوراکی','120 mg/5 mL','120 mL',None),
6728:('corizan-cold-120','کوریزان سرماخوردگی کودکان','دکتر عبیدی','ترکیبی؛ متن کامل نیازمند بررسی','شربت خوراکی',None,'120 mL',None),
6729:('pulmicort-astrazeneca-025-20','پالمیکورت (Pulmicort)','AstraZeneca','بودزوناید','سوسپانسیون استنشاقی نبولایزر','0.25 mg/mL','20 × 2 mL','family:pulmicort-cobel-neb-025'),
}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 OUT.mkdir(parents=True,exist_ok=True)
 rows=[]
 archived=[]
 for n,(slug,name,company,active,form,strength,pack,catalog) in DEFS.items():
  source=next(SOURCE.glob(f'IMG_{n}.*'))
  with Image.open(source) as im:
   im=ImageOps.exif_transpose(im).convert('RGB')
   mask=Image.new('L',im.size); d=ImageDraw.Draw(mask)
   for poly in POLYS[n]: d.polygon(poly,fill=255)
   cut=Image.composite(im,Image.new('RGB',im.size,'white'),mask).crop(mask.getbbox())
  scale=1312/max(cut.size)
  size=tuple(max(1,round(v*scale)) for v in cut.size)
  canvas=Image.new('RGB',(1600,1600),'white')
  canvas.paste(cut.resize(size,Image.Resampling.LANCZOS),((1600-size[0])//2,(1600-size[1])//2))
  if n==6721:
   archived.append(dict(sourceOriginal=str(source.relative_to(ROOT)),sourceSha256=sha(source),name=name,reason='Watermark overlaps label; clean matching source needed.',ownerVisualApproved=True))
   continue
  tmp=OUT/'owner-dec23-tmp.webp'; canvas.save(tmp,'WEBP',lossless=True,method=4)
  digest=sha(tmp); tmp.rename(OUT/(digest+'.webp'))
  key=catalog or 'pack:owner-dec23-'+slug
  limitation='تصویر ارسالی برای شناسایی ظاهری بسته است؛ متن برچسب و تطابق بازار ایران مستقلاً تأیید نشده است.'
  if n==6721: limitation+=' واترمارک روی برچسب در اصل تصویر وجود دارد؛ نسخه بدون واترمارک هنوز تأیید نشده است.'
  if n in (6720,6729): limitation+=' بسته مرجع خارجی است؛ معادل بسته ایرانی محسوب نمی‌شود.'
  rows.append(dict(key=key,catalogKey=catalog,name=f'{name} — {form}، {strength or "غلظت تأیید نشده"}، {pack}',company=company,group='medicine',
    identity=dict(active=active,form=form,strength=strength,pack=pack),
    sourceOriginal=str(source.relative_to(ROOT)),sourceSha256=sha(source),sha256=digest,
    path='/assets/images/regional-pack-references/'+digest+'.webp',origin='owner_supplied_package_visual',
    normalization='polygon_mask_white_canvas_1600_lossless_webp_82pct',ownerVisualApproved=True,
    clinicalApprovalGranted=False,labelTextVerified=False,iranianRetailPackVerified=False,
    watermarkOnLabel=(n==6721),limitation=limitation))
 MANIFEST.write_text(json.dumps(dict(schemaVersion=1,scope='owner_package_visual_only',clinicalApprovalGranted=False,labelTextVerified=False,entries=rows,archived=archived),ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
