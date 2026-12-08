import sys, json, re, hashlib
from pathlib import Path
from urllib.parse import urljoin
sys.path.insert(0,str(Path('.tools').resolve()))
from bs4 import BeautifulSoup
BASE='https://services-et-avantages.maaf.fr'
ROOT=Path('research/maaf')
def text(el): return el.get_text(' ',strip=True) if el else ''
def slug(s): return hashlib.sha256(s.encode()).hexdigest()[:20]
def save_jobs(jobs):
    unique={}
    for j in jobs: unique.setdefault(j['url'],j)
    for j in unique.values(): j['file']=slug(j['url'])+'.html'
    (ROOT/'jobs.json').write_text(json.dumps(list(unique.values()),ensure_ascii=False),encoding='utf8')
    print('Jobs:',len(unique))
if sys.argv[1]=='prepare':
    soup=BeautifulSoup((ROOT/'index.html').read_text(encoding='utf8'),'html.parser')
    entries=[];jobs=[]
    for c in soup.select('#container-vue-type-index .card-index'):
        merchant=text(c.select_one('.titre-offre'))
        img=c.select_one('img')
        entry={'merchant':merchant,'logo':urljoin(BASE,img['src']) if img else '', 'url':urljoin(BASE,c.get('href','/index'))}
        entries.append(entry)
        if c.name=='a': jobs.append({'merchant':merchant,'url':entry['url'],'kind':'detail'})
        else:
            for path in json.loads(c.get('data-path-view','[]')):jobs.append({'merchant':merchant,'url':urljoin(BASE,path),'kind':'ajax'})
    (ROOT/'partners.json').write_text(json.dumps(entries,ensure_ascii=False),encoding='utf8')
    save_jobs(jobs);print('Partners:',len(entries))
elif sys.argv[1]=='expand':
    jobs=json.loads((ROOT/'jobs.json').read_text(encoding='utf8'));extra=[]
    for j in jobs:
        if j['kind']!='ajax':continue
        path=ROOT/j['file']
        if not path.exists():continue
        soup=BeautifulSoup(path.read_text(encoding='utf8'),'html.parser')
        for a in soup.select('[data-seo]'):
            href=a['data-seo']
            if href.startswith('/'):
                extra.append({'merchant':j['merchant'],'url':urljoin(BASE,href),'kind':'detail'})
    save_jobs(jobs+extra);print('Extra detail links:',len(extra))
elif sys.argv[1]=='inspect':
    jobs=json.loads((ROOT/'jobs.json').read_text(encoding='utf8'))
    for j in jobs[:7]:
        path=ROOT/j['file']
        if not path.exists():continue
        soup=BeautifulSoup(path.read_text(encoding='utf8'),'html.parser')
        print(j['merchant'],j['kind'],str(soup)[:500] if j['kind']=='ajax' else text(soup.select_one('#presentation-offre .tarif-negocie-format-desktop')))
elif sys.argv[1]=='export':
    jobs=json.loads((ROOT/'jobs.json').read_text(encoding='utf8'));offers=[];missing=[]
    for j in jobs:
        if j['kind']!='detail':continue
        path=ROOT/j['file']
        if not path.exists():missing.append(j);continue
        soup=BeautifulSoup(path.read_text(encoding='utf8'),'html.parser')
        if '/sites/pfsmaaf/' in j['url']:continue
        label=text(soup.select_one('#presentation-offre .tarif-negocie-format-desktop') or soup.select_one('#presentation-offre .tarif-negocie-desktop-to-replace'))
        if not label:missing.append(j);continue
        conditions=text(soup.select_one('#conditions-avantage'))
        details=text(soup.select_one('#caracteristisquesOffre'))
        title=text(soup.select_one('#presentation-offre h1'))
        numeric=re.fullmatch(r'[-−]?\s*(\d+(?:[,.]\d+)?)\s*%',label)
        value=float(numeric.group(1).replace(',','.')) if numeric else None
        dates=re.findall(r'jusqu[’\']au\s+(\d{2})/(\d{2})/(\d{4})',conditions,re.I)
        expiry='-'.join(reversed(dates[-1])) if dates else ''
        kind='Bon d’achat' if re.search(r'e[ -]?cartes|bons? d[’\']achat',conditions,re.I) else 'Voir les conditions'
        offers.append({'id':'maaf-'+slug(j['url']),'merchant':j['merchant'],'label':label,'title':title,'program':'maaf','value':value,'unit':'percent' if numeric else 'text','type':kind,'conditions':conditions or 'Conditions détaillées à vérifier sur la fiche MAAF Privilèges.', 'expires':expiry,'url':j['url'],'public':True,'imported':True,'sourceKind':'maaf','checked':'2026-12-07'})
    (ROOT/'extracted.json').write_text(json.dumps(offers,ensure_ascii=False,indent=2),encoding='utf8')
    (ROOT/'missing.json').write_text(json.dumps(missing,ensure_ascii=False,indent=2),encoding='utf8')
    print('Extracted:',len(offers),'Missing:',len(missing));print([(o['merchant'],o['label'],o['expires']) for o in offers[:15]])
