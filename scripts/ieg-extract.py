import sys,json,re,hashlib
from pathlib import Path
sys.path.insert(0,str(Path('.tools').resolve()))
from bs4 import BeautifulSoup
ROOT=Path('research/ieg')
def text(el):return el.get_text(' ',strip=True)if el else ''
def num(label):
    # Only an unqualified single percentage is used for estimates.
    m=re.fullmatch(r'[-−]?\s*(\d+(?:[.,]\d+)?)\s*%\s*(?:de (?:remise|réduction)(?: toute l[’\']année)?|sur toutes les cartes cadeaux)?',label,re.I)
    return float(m.group(1).replace(',','.'))if m else None
brands=json.loads((ROOT/'jobs.json').read_text(encoding='utf8'));offers=[];fallback=[]
for b in brands:
    path=ROOT/b['file']
    soup=BeautifulSoup(path.read_text(encoding='utf8'),'html.parser')if path.exists()else None
    blocks=soup.select('.detail-offer')if soup else []
    mainlabels=set()
    for i,block in enumerate(blocks):
        label=text(block.select_one('.detail-offer__content .title-2'))
        if not label:continue
        content=text(block.select_one('.detail-offer__content .wysiwyg'))
        conditions=' '.join(text(el)for el in block.select('.accordion__content'))
        scope=block.find_parent(class_='offre--detail')
        title=text(scope.select_one('.offre__title'))if scope else text(soup.select_one('h1'))
        cta=block.select_one('.product-actions a[href]')
        offerid=re.search(r'/offre/(\d+)/',cta['href'])if cta else None
        key='ieg-'+offerid.group(1)if offerid else 'ieg-'+hashlib.sha256((b['url']+str(i)).encode()).hexdigest()[:16]
        value=num(label)
        offers.append({'id':key,'merchant':b['merchant'],'program':'ieg','label':label,'title':title,'value':value,'unit':'percent'if value is not None else'text','type':'Offre partenaire','category':b['subcategory'],'conditions':(content+' '+conditions).strip()or'Conditions à consulter sur la fiche du partenaire.','expires':'','url':b['url'],'public':True,'imported':True,'sourceKind':'ieg','checked':'2026-12-07'})
        mainlabels.add(label)
    if not mainlabels:
        label=b['label']or'Taux à consulter sur la fiche';value=num(label)
        offers.append({'id':'ieg-brand-'+b['url'].split('/marque/')[1].split('/')[0],'merchant':b['merchant'],'program':'ieg','label':label,'value':value,'unit':'percent'if value is not None else'text','type':'Avantage annoncé au catalogue','category':b['subcategory'],'summary':True,'conditions':'Avantage relevé dans l’index des marques Avantages IEG le 07/12/2026. Ce libellé peut résumer plusieurs tarifs selon les formules ou billets. Vérifier les prix et les conditions sur la fiche du partenaire.','expires':'','url':b['url'],'public':True,'imported':True,'sourceKind':'ieg','checked':'2026-12-07'})
        fallback.append(b['merchant'])
unique={}
for o in offers:unique.setdefault(o['id'],o)
Path('dist/ieg-data.js').write_text('const iegCatalogue = '+json.dumps(list(unique.values()),ensure_ascii=False,indent=2)+';\n',encoding='utf8')
print(json.dumps({'offers':len(unique),'detailed':len(unique)-len(fallback),'catalogueSummaries':len(fallback),'brands':len(brands)},ensure_ascii=False))
