#!/usr/bin/env python3
import argparse, json, sys, re
import xml.etree.ElementTree as ET
from collections import Counter
from html.parser import HTMLParser
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

LOCALES={'en':'en','ru':'ru','sr':'sr-Latn'}
BRAND='OLA Floral Studio'
PATHS=['','/bouquets','/balloons','/weddings-events','/about','/contact','/catalog']
API='https://zhn2ddaj.api.sanity.io/v2025-02-19/data/query/staging'
VARIANTS=['/catalog?category=bouquets','/catalog?sort=price-desc','/catalog?page=2']
NS={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','x':'http://www.w3.org/1999/xhtml'}
class Parser(HTMLParser):
    def __init__(self):
        super().__init__(); self.titles=[]; self.in_title=False; self.meta={}; self.links={}; self.lang=None; self.jsonld=[]; self.in_jsonld=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='html': self.lang=a.get('lang')
        if tag=='script' and a.get('type')=='application/ld+json': self.in_jsonld=True; self.jsonld.append('')
        if tag=='title': self.in_title=True; self.titles.append('')
        if tag=='meta':
            key=a.get('name') or a.get('property')
            if key: self.meta.setdefault(key,[]).append(a.get('content',''))
        if tag=='link' and a.get('rel') in ('canonical','alternate'):
            self.links.setdefault((a['rel'],a.get('hreflang','')),[]).append(a.get('href',''))
    def handle_endtag(self,tag):
        if tag=='title': self.in_title=False
        if tag=='script': self.in_jsonld=False
    def handle_data(self,data):
        if self.in_title: self.titles[-1]+=data
        if self.in_jsonld: self.jsonld[-1]+=data

def get(url):
    return urlopen(Request(url,headers={'User-Agent':'Googlebot','Accept':'*/*'}),timeout=35)
def query(q):
    with get(API+'?'+urlencode({'query':q,'perspective':'published'})) as r: return json.load(r)['result']

def valid_origin(value, schemes):
    try:
        u=urlsplit(value)
        return bool(u.scheme in schemes and u.hostname and not u.username and not u.password and not u.path and not u.query and not u.fragment and (u.port is None or 0 < u.port <= 65535))
    except ValueError:
        return False


def check_discovery(base, origin, indexing, paths):
    issues=[]
    try:
        with get(base+'/robots.txt') as r:
            if r.status != 200: raise ValueError(f'HTTP {r.status}')
            robots=r.read().decode()
        directives=[(m[0].strip().lower(),m[1].strip()) for line in robots.splitlines() if ':' in line and not line.lstrip().startswith('#') for m in [line.split(':',1)]]
        if ('user-agent','*') not in directives or ('allow','/') not in directives or ('disallow','/api/') not in directives: issues.append('robots.txt rules mismatch')
        if ('disallow','/') in directives: issues.append('robots.txt hides noindex from crawler')
        if [v for k,v in directives if k=='sitemap'] != ([origin+'/sitemap.xml'] if indexing else []): issues.append('robots.txt sitemap directive mismatch')
    except Exception as e: issues.append('robots.txt: '+str(e))
    try:
        with get(base+'/sitemap.xml') as r:
            if r.status != 200: raise ValueError(f'HTTP {r.status}')
            xml=ET.fromstring(r.read())
        if xml.tag != '{'+NS['s']+'}urlset': issues.append('sitemap root mismatch')
        entries=xml.findall('s:url',NS)
        expected={origin+'/'+locale+path for locale in LOCALES for path in paths} if indexing else set()
        actual=[e.findtext('s:loc',namespaces=NS) for e in entries]
        if len(actual)!=len(set(actual)): issues.append('duplicate sitemap URLs')
        if set(actual)!=expected: issues.append(f'sitemap inventory mismatch: missing={len(expected-set(actual))}, unexpected={len(set(actual)-expected)}')
        if indexing:
            for e,loc in zip(entries,actual):
                if loc not in expected: continue
                path=loc[len(origin)+3:]
                wanted={tag:origin+'/'+locale+path for locale,tag in LOCALES.items()}
                wanted['x-default']=origin+'/en'+path
                links=e.findall('x:link',NS)
                got={link.get('hreflang'):link.get('href') for link in links if link.get('rel')=='alternate'}
                if got!=wanted or len(links)!=len(wanted): issues.append('sitemap hreflang mismatch: '+loc)
        print(f'Sitemap entries: {len(entries)}',flush=True)
    except Exception as e: issues.append('sitemap.xml: '+str(e))
    print(('FAIL' if issues else 'PASS')+' discovery'+(' | '+'; '.join(issues) if issues else ''),flush=True)
    return len(issues)


def check_structured(parser, origin, locale, path, products):
    issues=[]
    expected_types = ({'Organization','WebSite'} if path=='' else
                      {'Product','BreadcrumbList'} if path.startswith('/catalog/') else set()) if origin else set()
    if not expected_types:
        return ['unexpected JSON-LD'] if parser.jsonld else []
    if len(parser.jsonld)!=1: return ['missing/duplicate JSON-LD']
    try:
        data=json.loads(parser.jsonld[0]); graph=data['@graph']
        if data.get('@context')!='https://schema.org' or not isinstance(graph,list): raise ValueError('invalid JSON-LD graph')
        nodes={node['@type']:node for node in graph}
        if set(nodes)!=expected_types or len(nodes)!=len(graph): raise ValueError('wrong JSON-LD types')
        if path=='':
            org,web=nodes['Organization'],nodes['WebSite']
            if (org.get('name'),org.get('url'),org.get('@id'))!=(BRAND,origin,origin+'/#organization'): issues.append('Organization mismatch')
            if (web.get('name'),web.get('url'),web.get('@id'),web.get('publisher'))!=(BRAND,origin,origin+'/#website',{'@id':origin+'/#organization'}): issues.append('WebSite mismatch')
        else:
            doc=products[path.split('/')[-1]]; node=nodes['Product']; url=origin+'/'+locale+path; offer=node['offers']
            if (node.get('name'),node.get('description'),node.get('url'),node.get('@id'))!=(doc['title'][locale],doc['description'][locale],url,url+'#product'): issues.append('Product content mismatch')
            if offer.get('@type')!='Offer' or offer.get('priceCurrency')!='EUR' or offer.get('url')!=url or type(offer.get('price')) not in (int,float) or round(offer['price']*100)!=doc['priceCents']: issues.append('Offer price/currency mismatch')
            if any(k in offer for k in ('availability','priceValidUntil','shippingDetails','hasMerchantReturnPolicy')) or any(k in node for k in ('aggregateRating','review','gtin','brand')): issues.append('unverified Product/Offer claims')
            expected_images=[]
            for ref in doc['imageRefs']:
                match=re.fullmatch(r'image-([a-f0-9]{40}-[1-9]\d*x[1-9]\d*)-(jpg|png|webp)',ref or '')
                if not match: raise ValueError('invalid CMS image ref')
                asset='https://cdn.sanity.io/images/zhn2ddaj/staging/'+match[1]+'.'+match[2]
                if asset not in expected_images: expected_images.append(asset)
            images=node.get('image',[])
            # Compare asset identity, not crop/width transformation parameters.
            actual_images=list(dict.fromkeys(img.split('?')[0] for img in images))
            if not images or actual_images!=expected_images: issues.append('Product image mismatch')
            items=nodes['BreadcrumbList']['itemListElement']
            if len(items)!=2 or [(i.get('position'),i.get('item')) for i in items]!=[(1,origin+'/'+locale+'/catalog'),(2,url)] or not items[0].get('name') or items[1].get('name')!=doc['title'][locale]: issues.append('BreadcrumbList mismatch')
    except (ValueError, TypeError, KeyError, AttributeError, IndexError) as e: issues.append('JSON-LD: '+str(e))
    return issues


def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--base',default='http://localhost:3000'); ap.add_argument('--origin'); ap.add_argument('--images',action='store_true'); ap.add_argument('--expect-indexing',action='store_true',help='Expect production index/follow and populated sitemap'); args=ap.parse_args()
    base=args.base.rstrip('/'); origin=args.origin.rstrip('/') if args.origin else None
    if not valid_origin(base, ('http','https')): ap.error('base must be a nonempty HTTP(S) origin without path')
    if args.origin is not None and not valid_origin(origin or '', ('https',)): ap.error('origin must be a nonempty HTTPS origin without path')
    if args.expect_indexing and not origin: ap.error('--expect-indexing requires --origin')
    slugs=query('*[_type == "product" && active == true]{"slug":slug.current,title,description,priceCents,"imageRefs":images[_type == "image" || !defined(_type)].asset._ref}')
    if not isinstance(slugs,list) or not all(isinstance(x.get('slug'),str) and re.fullmatch(r'[a-z0-9][a-z0-9-]{0,95}',x['slug']) for x in slugs): raise ValueError('Invalid product slugs')
    products={x['slug']:x for x in slugs}
    slugs=[x['slug'] for x in slugs]
    if len(set(slugs))!=len(slugs): raise ValueError('Duplicate active product slugs')
    paths=PATHS+['/catalog/'+s for s in sorted(slugs)]
    errors=0; warnings=0; seen_titles={}; seen_desc={}; image_cache={}
    print(f'Checking {len(paths)*3} public routes + 3 preview + {len(VARIANTS)*3} catalogue variants; {len(slugs)} active products',flush=True)
    for locale,lang in LOCALES.items():
        for path in paths+['/preview/bouquet']+VARIANTS:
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
                tokens=set(re.split(r'[,\s]+',robots))
                expected_robots={'noindex','nofollow'} if preview or not args.expect_indexing else ({'noindex','follow'} if variant else {'index','follow'})
                if not expected_robots <= tokens or (tokens & {'index','noindex','follow','nofollow'}) != expected_robots: issues.append(f'robots mismatch: {robots!r}, expected {sorted(expected_robots)}')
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
                issues.extend(check_structured(p, origin, locale, path, products))
                if preview or variant or not origin:
                    if any(k[0]=='canonical' or (k[0]=='alternate' and k[1]) for k in p.links): issues.append('unexpected canonical/hreflang')
            except Exception as e: issues.append(str(e))
            errors+=len(issues); warnings+=len(warn)
            print(('FAIL' if issues else 'PASS')+' '+route+(' | '+'; '.join(issues+warn) if issues or warn else ''),flush=True)
    errors+=check_discovery(base,origin,args.expect_indexing,paths)
    print(f'\nErrors: {errors}; warnings: {warnings}; unique OG images fetched: {len(image_cache)}')
    return int(errors>0)
if __name__=='__main__': sys.exit(main())
