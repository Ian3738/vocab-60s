import json,re,sys
S,dst=sys.argv[1],sys.argv[2]
d=json.load(open(f'{S}/words.json',encoding='utf8'))
def fix(lst,m):
    return [m.get(e,(e,z)) if e in m else (e,z) for e,z in lst]
# 300
a=[]
for e,z in d['300']:
    if e.startswith('CD') and e!='CD': e,z='CD','CD 唱片'   # 舊表的寫法；站長更新後的表已經是 CD＋她寫的中文
    if e=='he is/she is': z='他是／她是'
    a.append((e,z))
assert len(a)==300
seen=set();a=[x for x in a if not (x in seen or seen.add(x))]
# 600：補上換行與 T 恤那四筆
b={i+1:None for i in range(600)}
import re as _r
txt=open(f'{S}/600.txt',encoding='utf8').read()
pat=_r.compile(r"(?<![\w（(])(\d{1,3})\.?[ \t]+([A-Za-z][A-Za-z .'/’\-]*?)[ \t]+([^\x00-\x7f][^ \t\n]*(?: ?[^\x00-\x7f\s][^ \t\n]*)*)")
for m in pat.finditer(txt): b[int(m.group(1))]=(m.group(2).strip(),m.group(3).strip())
b[128]=('department store','百貨公司'); b[161]=('elementary school','小學'); b[397]=('police officer','警察'); b[548]=('T-shirt','T 恤')
# 2026-12-29 站長更新過的 600 字表（更新/國小600單字.docx）已經整理成 words.json 的 600：有 600 筆就用它
if len(d.get('600',[]))==600:
    b={i+1:(e,('T 恤' if e=='T-shirt' else z)) for i,(e,z) in enumerate(d['600'])}
assert all(b.values()) and len(b)==600
b=[(e.replace('’',"'"),z) for e,z in (b[i] for i in range(1,601))]
# 1200：括號裡的變化形不出題，只留主要寫法
c=[]
for e,z in d['1200']:
    e=re.sub(r'\s*\(.*\)\s*$','',e).strip()
    if e=='may': z='可以、可能'
    if e=='May': z='五月'
    if e=='Miss': z='小姐'
    if e=='miss': z='想念、錯過'
    c.append((e,z))
assert len(c)==1211
out={'300':a,'600':b,'1200':c}
D={'零':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9}
def num(z):
    m=re.fullmatch(r'.+（(\d+)）',z)
    if m: return m.group(1)
    if not re.fullmatch(r'[零一二三四五六七八九十百千]+',z): return z
    if z in D: return str(D[z])
    m=re.fullmatch(r'([一二三四五六七八九])?千',z)
    if m: return str((D[m.group(1)] if m.group(1) else 1)*1000)
    m=re.fullmatch(r'([一二三四五六七八九])?百',z)
    if m: return str((D[m.group(1)] if m.group(1) else 1)*100)
    m=re.fullmatch(r'([一二三四五六七八九])?十([一二三四五六七八九])?',z)
    if m: return str((D[m.group(1)] if m.group(1) else 1)*10+(D[m.group(2)] if m.group(2) else 0))
    return z
for k in out:
    new=[(e,num(z)) for e,z in out[k]]
    print(k,'數字題',[(e,z0,z1) for (e,z0),(_,z1) in zip(out[k],new) if z0!=z1])
    # 2026-12-29 站長：數字題改成照她檔案裡寫的（國字：一、十八、百…），不再換成阿拉伯數字；上面只印出來對照
    # out[k]=new
for k,v in out.items():
    assert all(e and z for e,z in v),k
    es=[e for e,_ in v]; print(k,len(v),'重複英文',sorted({e for e in es if es.count(e)>1}))
html=open(f'{S}/template.html',encoding='utf8').read()
assert '/*DATA*/' in html
html=html.replace('/*DATA*/',json.dumps(out,ensure_ascii=False,separators=(',',':')))
open(dst,'w',encoding='utf8').write(html); print('ok',len(html))
print([x for x in c if x[0] in('be','I','may','May','Miss','miss','a/an','good-bye')])
print(b[127],b[160],b[396],b[547], a[60], a[268])
