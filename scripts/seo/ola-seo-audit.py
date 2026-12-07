#!/usr/bin/env python3
import argparse, json, sys, re
from collections import Counter
from html.parser import HTMLParser
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

LOCALES={'en':'en','ru':'ru','sr':'sr-Latn'}
BRAND='OLA Floral Studio'
PATHS=['','/bouquets','/balloons','/weddings-events','/about','/contact','/catalog']
API='https://zhn2ddaj.api.sanity.io/v2025-02-19/data/query/staging'
class Parser(HTMLParser):
    def __init__(self):
        super().__init__(); self.titles=[]; self.in_title=False; self.meta={}; self.links={}; self.lang=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='html': self.lang=a.get('lang')
        if tag=='title': self.in_title=True; self.titles.append('')
        if tag=='meta':
            key=a.get('name') or a.get('property')
            if key: self.meta.setdefault(key,[]).append(a.get('content',''))
        if tag=='link' and a.get('rel') in ('canonical','alternate'):
            self.links.setdefault((a['rel'],a.get('hreflang','')),[]).append(a.get('href',''))
    def handle_endtag(self,tag):
        if tag=='title': self.in_title=False
    def handle_data(self,data):
        if self.in_title: self.titles[-1]+=data

def get(url):
    return urlopen(Request(url,headers={'User-Agent':'Googlebot','Accept':'*/*'}),timeout=35)
def query(q):
    with get(API+'?'+urlencode({'query':q,'perspective':'published'})) as r: return json.load(r)['result']

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--base',default='http://localhost:3000'); ap.add_argument('--origin'); ap.add_argument('--images',action='store_true'); args=ap.parse_args()
    base=args.base.rstrip('/'); origin=args.origin.rstrip('/') if args.origin else None
    if origin and (urlsplit(origin).scheme!='https' or urlsplit(origin).path): ap.error('origin must be HTTPS origin without path')
    slugs=query('*[_type == "product" && active == true]{"slug":slug.current}')
    if not isinstance(slugs,list) or not all(isinstance(x.get('slug'),str) and re.fullmatch(r'[a-z0-9][a-z0-9-]{0,95}',x['slug']) for x in slugs): raise ValueError('Invalid product slugs')
    slugs=[x['slug'] for x in slugs]
    if len(set(slugs))!=len(slugs): raise ValueError('Duplicate active product slugs')
    paths=PATHS+['/catalog/'+s for s in sorted(slugs)]
    errors=0; warnings=0; seen_titles={}; seen_desc={}; image_cache={}
    print(f'Checking {len(paths)*3} public routes + 3 preview + 3 filtered catalogue routes; {len(slugs)} active products',flush=True)
    for locale,lang in LOCALES.items():
        for path in paths+['/preview/bouquet','/catalog?category=bouquets']:
            route='/'+locale+path; issues=[]; warn=[]
            preview=path.startswith('/preview/'); variant='?' in path
            try:
                with get(base+route) as r:
                    if r.status!=200: raise ValueError(f'HTTP {r.status}')
                    p=Parser(); p.feed(r.read().decode('utf-8'))
                def one(key):
                    values=p.meta.get(key,[])
                    if len(values)!=1 or not values[0].strip(): issues.append('missing/duplicate '+key); return ''
                    return values[0]
                if p.lang!=lang: issues.append(f'html lang {p.lang!r} != {lang}')
                if len(p.titles)!=1 or not p.titles[0].strip(): issues.append('missing/duplicate title')
                title=p.titles[0] if p.titles else ''
                robots=one('robots').lower()
                if not {'noindex','nofollow'} <= set(re.split(r'[,\s]+',robots)): issues.append('indexing guard missing')
                if not preview:
                    desc=one('description'); ogtitle=one('og:title'); ogdesc=one('og:description'); img=one('og:image')
                    if title.count(BRAND)!=1: issues.append('brand missing/duplicated')
                    if title!=ogtitle or desc!=ogdesc: issues.append('HTML and OG metadata differ')
                    if one('og:site_name')!=BRAND: issues.append('wrong OG site name')
                    if one('og:image:width')!='1200' or one('og:image:height')!='630': issues.append('wrong OG dimensions')
                    one('og:image:alt')
                    if one('twitter:card')!='summary_large_image': issues.append('wrong twitter card')
                    if one('twitter:title')!=title or one('twitter:description')!=desc or one('twitter:image')!=img: issues.append('Twitter mismatch')
                    if len(title)>75: warn.append(f'title {len(title)} chars')
                    if len(desc)>160 or len(desc)<60: warn.append(f'description {len(desc)} chars')
                    if not img.startswith('https://cdn.sanity.io/images/zhn2ddaj/staging/'): issues.append('wrong OG image source')
                    elif args.images:
                        if img not in image_cache:
                            try:
                                with get(img) as ir:
                                    image_cache[img]=ir.status==200 and ir.headers.get_content_type()=='image/jpeg' and ir.read(2)==b'\xff\xd8'
                            except Exception: image_cache[img]=False
                        if not image_cache[img]: issues.append('OG image unavailable/not JPEG')
                    if not variant:
                        for value,seen,label in [(title,seen_titles,'title'),(desc,seen_desc,'description')]:
                            key=(locale,value)
                            if value and key in seen: warn.append(f'duplicate {label}: {seen[key]}')
                            if value: seen[key]=route
                    if origin and not variant:
                        expected=origin+route
                        if p.links.get(('canonical',''))!=[expected]: issues.append('canonical mismatch')
                        if one('og:url')!=expected: issues.append('og:url mismatch')
                        for l,tag in LOCALES.items():
                            if p.links.get(('alternate',tag))!=[origin+'/'+l+path]: issues.append('hreflang '+tag)
                        if p.links.get(('alternate','x-default'))!=[origin+'/en'+path]: issues.append('hreflang x-default')
                if preview or variant or not origin:
                    if any(k[0]=='canonical' or (k[0]=='alternate' and k[1]) for k in p.links): issues.append('unexpected canonical/hreflang')
            except Exception as e: issues.append(str(e))
            errors+=len(issues); warnings+=len(warn)
            print(('FAIL' if issues else 'PASS')+' '+route+(' | '+'; '.join(issues+warn) if issues or warn else ''),flush=True)
    print(f'\nErrors: {errors}; warnings: {warnings}; unique OG images fetched: {len(image_cache)}')
    return int(errors>0)
if __name__=='__main__': sys.exit(main())
