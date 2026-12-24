import json, os, re, sys

SRC = sys.argv[1]          # path to cloned repo
OUT = sys.argv[2]          # output json path
skills_dir = os.path.join(SRC, "Skills")

# Human-friendly category metadata (title + short blurb)
CATS = {
  "active-directory": ("Active Directory", "On-prem AD attack methodology"),
  "ai": ("AI Security", "LLM / ML model attack surface"),
  "api": ("API", "REST/GraphQL abuse & API security"),
  "auth": ("Auth & Identity", "JWT, OAuth/OIDC exploitation"),
  "cicd": ("CI/CD", "Pipeline & secret compromise"),
  "cloud": ("Cloud", "AWS, Azure, GCP attack paths"),
  "container": ("Containers", "Container escape & Kubernetes"),
  "crypto": ("Cryptography", "Crypto & TLS attacks"),
  "exploit-dev": ("Exploit Dev", "Binary exploitation & mitigations"),
  "forensics": ("Forensics / C2", "Anti-forensics & C2 frameworks"),
  "fuzzing": ("Fuzzing", "Bug discovery & vuln classes"),
  "infrastructure": ("Infrastructure", "Red team infra, initial access, implants"),
  "iot": ("IoT", "Embedded & IoT attack surface"),
  "mobile": ("Mobile", "Android & iOS app testing"),
  "network": ("Network", "Network protocol attacks & pivoting"),
  "post-exploitation": ("Post-Exploitation", "Persistence, looting, lateral movement"),
  "privesc": ("Privilege Escalation", "Linux & Windows local privesc"),
  "recon": ("Recon", "OSINT & attack surface mapping"),
  "social-engineering": ("Social Engineering", "Phishing & pretext methodology"),
  "supply-chain": ("Supply Chain", "Dependency & build-system attacks"),
  "utility": ("Utility", "Operator helpers & workflow"),
  "web": ("Web Application", "OWASP Top 10 & advanced web classes"),
  "wireless": ("Wireless", "802.11, BLE, Zigbee, sub-GHz"),
}

def parse(path):
    raw = open(path, encoding="utf-8", errors="replace").read()
    name, desc, body = None, "", raw
    m = re.match(r'^---\s*\n(.*?)\n---\s*\n?(.*)$', raw, re.S)
    if m:
        fm, body = m.group(1), m.group(2)
        nm = re.search(r'^\s*name:\s*(.+?)\s*$', fm, re.M)
        if nm: name = nm.group(1).strip().strip('"').strip("'")
        # description: single-line or YAML block scalar ('>' / '|')
        lines = fm.split("\n")
        for i,ln in enumerate(lines):
            dm = re.match(r'^\s*description:\s*(.*)$', ln)
            if not dm: continue
            val = dm.group(1).strip()
            if val in (">", "|", ">-", "|-", ">+", "|+"):
                buf=[]
                for cont in lines[i+1:]:
                    if re.match(r'^[A-Za-z_][A-Za-z0-9_]*:\s', cont): break
                    if cont.strip()=="" and not buf: continue
                    buf.append(cont.strip())
                desc=" ".join(x for x in buf if x).strip()
            else:
                desc=val.strip().strip('"').strip("'")
            break
    return name, desc, body.strip()

def title_from(name):
    t = re.sub(r'^offensive[-_]', '', name)
    t = t.replace('-', ' ').replace('_', ' ')
    small = {'and','or','to','of','the','a','via','for','in','on'}
    acr = {'sqli':'SQLi','jwt':'JWT','oauth':'OAuth','api':'API','ai':'AI','ssrf':'SSRF',
           'xss':'XSS','xxe':'XXE','rce':'RCE','edr':'EDR','adcs':'ADCS','c2':'C2',
           'cicd':'CI/CD','k8s':'K8s','tls':'TLS','iot':'IoT','ble':'BLE','toctou':'TOCTOU',
           'oidc':'OIDC','netexec':'NetExec','lora':'LoRa','wps':'WPS','eap':'EAP',
           'ssti':'SSTI','idor':'IDOR','csrf':'CSRF','waf':'WAF','mfa':'MFA'}
    words=[]
    for i,w in enumerate(t.split()):
        lw=w.lower()
        if lw in acr: words.append(acr[lw])
        elif lw in small and i>0: words.append(lw)
        else: words.append(w[:1].upper()+w[1:])
    return ' '.join(words)

skills=[]
for cat in sorted(os.listdir(skills_dir)):
    cdir=os.path.join(skills_dir,cat)
    if not os.path.isdir(cdir): continue
    for sk in sorted(os.listdir(cdir)):
        sp=os.path.join(cdir,sk,"SKILL.md")
        if not os.path.isfile(sp): continue
        name,desc,body=parse(sp)
        name = name or sk
        skills.append({
            "id": f"{cat}/{name}",
            "name": name,
            "title": title_from(name),
            "category": cat,
            "description": desc,
            "body": body,
            "chars": len(body),
        })

categories=[]
bycat={}
for s in skills: bycat.setdefault(s["category"],[]).append(s["id"])
for cat in sorted(bycat):
    title,blurb=CATS.get(cat,(cat.replace('-',' ').title(), ""))
    categories.append({"id":cat,"title":title,"blurb":blurb,"count":len(bycat[cat])})

out={
  "meta":{
    "source":"https://github.com/SnailSploit/Claude-Red",
    "license":"MIT",
    "skillCount":len(skills),
    "categoryCount":len(categories),
    "generated":"claude-red-android asset",
  },
  "categories":categories,
  "skills":skills,
}
json.dump(out, open(OUT,"w",encoding="utf-8"), ensure_ascii=False)
print("skills:",len(skills),"categories:",len(categories),"bytes:",os.path.getsize(OUT))
