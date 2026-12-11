#!/usr/bin/env python3
"""Read-only Git working-tree audit. Python 3.9+, Git. No network calls."""
import argparse
import difflib
import gzip
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import stat
import subprocess
import sys
import tempfile
from datetime import datetime, timezone

VERSION = 1
TEXT_LIMIT = 512 * 1024
SENSITIVE = re.compile(r'(?i)(?:^|[._-])(?:secret[s]?|credentials?|private[-_]?key|access[-_]?token|auth[-_]?token|api[-_]?key|service[-_]?account|password[s]?)(?:[._-]|$)')
SECRET_LINE = re.compile(r'''(?ix)
    -----BEGIN\s+(?:[A-Z ]+\s+)?PRIVATE\s+KEY-----
    |\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-(?:proj-)?[A-Za-z0-9_-]{20,}|AKIA[A-Z0-9]{16})\b
    |\b(?:[A-Z0-9_]*(?:TOKEN|SECRET|PASSWORD|API_KEY|PRIVATE_KEY)[A-Z0-9_]*|authorization)\b["']?\s*[:=]\s*["']?[A-Za-z0-9_./+\-=]{12,}
    |\bBearer\s+[A-Za-z0-9_./+\-=]{12,}
    |sanity-preview-secret=[A-Za-z0-9_%+\-=]{8,}
    |https?://[^\s/@:]+:[^\s/@]+@
''')
LOCKS = {'package-lock.json','npm-shrinkwrap.json','pnpm-lock.yaml','yarn.lock','bun.lock','bun.lockb','poetry.lock','uv.lock','Cargo.lock','composer.lock'}
SKIP_DIRS = {'node_modules','.next','.git','dist','build','coverage','playwright-report','test-results','.turbo','.cache','.venv','venv','__pycache__'}
BINARY_SUFFIXES = {'.png','.jpg','.jpeg','.gif','.webp','.ico','.pdf','.zip','.gz','.tgz','.tar','.7z','.rar','.woff','.woff2','.ttf','.otf','.mp4','.mov','.mp3','.sqlite','.db','.exe','.dll','.so','.bin'}

def git(root, *args, check=True):
    p = subprocess.run(['git','-C',str(root),*args], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if check and p.returncode:
        raise RuntimeError('Git command failed: git '+ ' '.join(args[:2]) + '\n' + p.stderr.decode('utf-8','replace').strip())
    return p.stdout if p.returncode == 0 else b''

def s(b): return b.decode('utf-8','replace')
def paths(b): return [os.fsdecode(p) for p in b.split(b'\0') if p]
def now(): return datetime.now(timezone.utc).isoformat(timespec='seconds')
def stamp(): return datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S-%f')
def display(p): return json.dumps(p, ensure_ascii=False) if any(ord(c)<32 or 0xD800<=ord(c)<=0xDFFF for c in p) else p

def policy(path):
    p = PurePosixPath(path)
    low = p.name.lower()
    if any(x.lower() in SKIP_DIRS for x in p.parts[:-1]): return 'generated directory'
    if any(x.lower() in {'.ssh','.gnupg','.aws','.azure','.kube','.sanity'} for x in p.parts[:-1]): return 'sensitive directory'
    if low.startswith('.env') or low in {'.npmrc','.pypirc','.netrc','auth.json','id_rsa','id_ed25519','config.json.bak'} or p.suffix.lower() in {'.pem','.key','.p12','.pfx','.jks','.kdbx'}: return 'sensitive filename'
    if SENSITIVE.search(low) and p.suffix.lower() not in {'.ts','.tsx','.js','.jsx','.py','.md'}: return 'sensitive filename'
    if ('raw-published' in low or 'raw-draft' in low or 'export' in low or 'dump' in low or 'backup' in low) and p.suffix.lower() in {'.json','.jsonl','.ndjson','.sql','.csv','.txt','.gz','.zip','.tar'}: return 'possible data export'
    if low.endswith(('.log','.bak','.backup','.swp')): return 'log/backup'
    if low in {x.lower() for x in LOCKS}: return 'lockfile (hash only)'
    if p.suffix.lower() in BINARY_SUFFIXES: return 'binary/media (hash only)'
    return None

def private_only(reason): return reason in {'sensitive filename','sensitive directory','possible data export','log/backup','generated directory'}

def fingerprint_stream(f, size, reason=None):
    if private_only(reason): return {'kind':'excluded','reason':reason,'size':size}
    h = hashlib.sha256(); data = bytearray() if reason is None and size <= TEXT_LIMIT else None
    actual = 0
    while True:
        b = f.read(1024*1024)
        if not b: break
        actual += len(b); h.update(b)
        if data is not None:
            if actual <= TEXT_LIMIT: data.extend(b)
            else: data = None
    entry = {'kind':'metadata','size':actual,'sha256':h.hexdigest(),'reason':reason or 'large/non-text file'}
    if data is not None and b'\x00' not in data:
        try: content = data.decode('utf-8')
        except UnicodeDecodeError: return entry
        if SECRET_LINE.search(content):
            entry['reason'] = 'possible embedded credential (content withheld)'
        else:
            entry.update(kind='text', text=content); entry.pop('reason',None)
    return entry

def working(root):
    names = sorted(set(paths(git(root,'ls-files','-z','--cached','--others','--exclude-standard'))))
    result = {}
    for name in names:
        p = root / name; reason = policy(name)
        try:
            st = p.lstat()
            # Never follow symlinks in the working tree, including parent dirs.
            if stat.S_ISLNK(st.st_mode) or any(parent.is_symlink() for parent in p.parents if parent != root and root in parent.parents):
                result[name] = {'kind':'excluded','reason':'symlink (not followed)','size':st.st_size}; continue
            if not stat.S_ISREG(st.st_mode):
                result[name] = {'kind':'excluded','reason':'non-regular file/submodule','size':st.st_size}; continue
            if private_only(reason):
                result[name] = {'kind':'excluded','reason':reason,'size':st.st_size,'mtime_ns':st.st_mtime_ns}; continue
            with p.open('rb') as f: entry = fingerprint_stream(f,st.st_size,reason)
            entry['mode'] = '100755' if st.st_mode & stat.S_IXUSR else '100644'
            result[name] = entry
        except FileNotFoundError: continue
        except OSError as e: result[name] = {'kind':'excluded','reason':'read error: '+type(e).__name__}
    return result

def tree(root, ref):
    import io
    result = {}
    for record in git(root,'ls-tree','-r','-z','-l',ref).split(b'\0'):
        if not record: continue
        meta, name_b = record.split(b'\t',1); mode, typ, oid, size = s(meta).split(); name = os.fsdecode(name_b)
        reason = policy(name)
        if typ != 'blob' or mode == '120000':
            result[name] = {'kind':'excluded','reason':'symlink/submodule (not followed)'}; continue
        n = int(size)
        if private_only(reason): result[name] = {'kind':'excluded','reason':reason,'size':n}; continue
        # Avoid loading large blobs into RAM.
        proc = subprocess.Popen(['git','-C',str(root),'cat-file','blob',oid],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
        try:
            entry = fingerprint_stream(proc.stdout,n,reason)
        finally:
            proc.stdout.close()
            if proc.wait() != 0: raise RuntimeError('Unable to read Git blob: '+display(name))
        entry['mode'] = mode; result[name] = entry
    return result

def staged_state(root):
    """Read index entries for staged paths, including staged-only content."""
    names=set(paths(git(root,'diff','--cached','--name-only','--no-renames','-z','HEAD','--')))
    result={name:None for name in names}
    for record in git(root,'ls-files','--stage','-z').split(b'\0'):
        if not record: continue
        meta,name_b=record.split(b'\t',1); mode,oid,stage=s(meta).split(); name=os.fsdecode(name_b)
        if name not in names: continue
        if stage != '0':
            result[name]={'kind':'excluded','reason':'unmerged index stages'}; continue
        reason=policy(name)
        if mode not in {'100644','100755'} or private_only(reason):
            result[name]={'kind':'excluded','reason':reason or 'non-regular index entry'}; continue
        n=int(git(root,'cat-file','-s',oid))
        proc=subprocess.Popen(['git','-C',str(root),'cat-file','blob',oid],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
        try: entry=fingerprint_stream(proc.stdout,n,reason)
        finally:
            proc.stdout.close()
            if proc.wait()!=0: raise RuntimeError('Unable to read index blob: '+display(name))
        entry['mode']=mode; result[name]=entry
    return result

def metadata(root):
    return {'time':now(),'head':s(git(root,'rev-parse','HEAD')).strip(),'branch':s(git(root,'branch','--show-current')).strip() or '(detached HEAD)', 'status':s(git(root,'-c','core.quotePath=false','status','--short','--untracked-files=all'))}

def state_dir(root):
    home = Path(os.environ.get('XDG_STATE_HOME',str(Path.home()/'.local/state')))
    p = home/'ola-audit'/hashlib.sha256(os.fsencode(str(root))).hexdigest()[:16]
    p.mkdir(parents=True,exist_ok=True,mode=0o700); p.chmod(0o700)
    return p

def write_private(path, data):
    path.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
    fd,tmp = tempfile.mkstemp(prefix='.audit-',dir=path.parent)
    try:
        with os.fdopen(fd,'wb') as f: f.write(data)
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)

def safe_text(value):
    return '\n'.join('[line withheld: possible credential]' if SECRET_LINE.search(line) else line for line in value.split('\n'))

def same(a,b):
    if a is None or b is None: return a is b
    if a.get('sha256') and b.get('sha256'): return (a['sha256'],a.get('mode')) == (b['sha256'],b.get('mode'))
    return a == b

def desc(e):
    if not e: return '(absent)'
    return f"{e.get('kind')} / {e.get('size','?')} bytes" + (f" / {e['reason']}" if 'reason' in e else '') + (f" / mode {e['mode']}" if 'mode' in e else '')

def diff_for(name,a,b):
    if any(e and e['kind'] != 'text' for e in (a,b)):
        return None
    x = a['text'].splitlines(keepends=True) if a else []
    y = b['text'].splitlines(keepends=True) if b else []
    chunks = list(difflib.unified_diff(x,y,fromfile='a/'+display(name) if a else '/dev/null',tofile='b/'+display(name) if b else '/dev/null',n=3))
    out=[]
    for line in chunks:
        out.append(line)
        if not line.endswith('\n'): out.append('\n\\ No newline at end of file\n')
    return ''.join(out)

def report(root, before, after, label, cap):
    old,new=before['files'],after['files']
    changed=[]
    for name in sorted(set(old)|set(new)):
        a,b=old.get(name),new.get(name)
        if not same(a,b):
            code='A' if a is None else 'D' if b is None else 'M'
            if (a and a['kind']=='excluded') or (b and b['kind']=='excluded'): code += '?'
            changed.append((code,name,a,b))
    lines=['OLA WORKTREE AUDIT v1',f'Repository: {root.name}',f'Comparison: {label}',f'Before: {before["time"]} | {before["branch"]} | {before["head"]}',f'After:  {after["time"]} | {after["branch"]} | {after["head"]}', '', 'Read-only report. No tests executed; no proof of functional correctness.', 'Ignored untracked files not scanned. Excluded/large/binary files have no content diff. A ? marks metadata-only/uncertain comparisons. Renames appear as deletion + addition.', 'Credential detection is heuristic; review before sharing. No environment variables or remote URLs collected.', 'Snapshot is not atomic; stop the agent while capturing. Baseline stores working-tree contents and Git status, not a separate historical index copy.', '', '=== GIT STATUS AT BASELINE ===', before['status'] or '(clean or Git commit baseline)', '', '=== GIT STATUS NOW ===', after['status'] or '(clean)', '', '=== COMMITS REACHABLE FROM CURRENT HEAD, NOT BASELINE ===']
    if before['head']==after['head']: lines.append('(HEAD unchanged)')
    else: lines.append(s(git(root,'log','--max-count=100','--format=%h %ad %s','--date=iso-strict',before['head']+'..'+after['head'],check=False)).strip() or '(none / baseline commit unavailable)')
    lines += ['',f'=== CHANGE INVENTORY ({len(changed)} paths) ===']
    counts={c:sum(1 for code,*_ in changed if code.startswith(c)) for c in 'AMD'}
    lines.append(f'Added {counts["A"]} | Modified {counts["M"]} | Deleted {counts["D"]}')
    diffs=[]
    for code,name,a,b in changed:
        d=diff_for(name,a,b)
        stats='' if d is None else f' | +{sum(l.startswith("+") and not l.startswith("+++") for l in d.splitlines())} -{sum(l.startswith("-") and not l.startswith("---") for l in d.splitlines())}'
        lines.append(f'{code:2} {display(name)}{stats} | {desc(a)} -> {desc(b)}')
        if d: diffs.append((name,d))
    lines += ['', '=== TEXT DIFFS ===']
    used=0; omitted=[]
    for name,d in diffs:
        block='\n'+d; n=len(block.encode('utf-8','replace'))
        if cap and used+n>cap: omitted.append(name); continue
        lines.append(block); used+=n
    lines += ['', '=== STAGED INDEX CONTENT DIFFERENT FROM CURRENT WORKTREE ===', 'This section shows staged-only differences, not changes since the baseline.']
    staged=staged_state(root)
    hidden=0; index_omitted=[]
    for name,b in sorted(staged.items()):
        a=new.get(name)
        if same(a,b): continue
        hidden+=1
        lines.append(f'{display(name)} | WORKTREE {desc(a)} -> INDEX {desc(b)}')
        d=diff_for(name,a,b)
        if d:
            n=len(d.encode('utf-8','replace'))
            if cap and used+n>cap: index_omitted.append(name)
            else: lines.append(d); used+=n
    if not hidden: lines.append('(none)')
    if index_omitted: lines += ['Index diffs omitted by report size limit:']+[display(p) for p in index_omitted]
    lines += ['', '=== COVERAGE ===',f'Included working-tree text diffs: {len(diffs)-len(omitted)}/{len(diffs)}', f'Total diff bytes: {used}']
    if omitted: lines += ['Omitted by report size limit (rerun with --max-diff-kb 0):']+[display(p) for p in omitted]
    excluded_now=[(name,e) for name,e in new.items() if e['kind']=='excluded']
    lines += [f'Excluded working-tree entries: {len(excluded_now)}']+[f'{display(name)} | {e["reason"]}' for name,e in excluded_now]
    return safe_text('\n'.join(lines)+'\n')

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--repo',default='.',help='Git repository (default: current directory)')
    sub=ap.add_subparsers(dest='command',required=True)
    start=sub.add_parser('start',help='capture working tree as the next audit baseline')
    start.add_argument('--replace',action='store_true',help='explicitly replace previous baseline (old baseline archived)')
    r=sub.add_parser('report',help='compare current working tree against snapshot or Git commit')
    r.add_argument('--base',help='Git commit/ref instead of snapshot, e.g. HEAD or origin/development')
    r.add_argument('--output',type=Path,help='report path (default: private state directory)')
    r.add_argument('--max-diff-kb',type=int,default=1024,help='diff budget in KiB; 0 = unlimited (per-file text limit still applies)')
    args=ap.parse_args()
    root=Path(os.fsdecode(git(Path(args.repo).expanduser().resolve(),'rev-parse','--show-toplevel').rstrip(b'\n'))).resolve()
    state=state_dir(root); baseline=state/'baseline.json.gz'
    if args.command=='start':
        if baseline.exists() and not args.replace: ap.error('Baseline exists. Run report first, then start --replace for a new run.')
        if baseline.exists(): write_private(state/('baseline-'+stamp()+'.json.gz'),baseline.read_bytes())
        current=metadata(root); current['files']=working(root); current['version']=VERSION
        write_private(baseline,gzip.compress(json.dumps(current,ensure_ascii=True).encode('utf-8')))
        print(f'Baseline saved: {baseline}\nHEAD: {current["head"]}\nFiles: {len(current["files"])}'); return
    if args.max_diff_kb<0: ap.error('--max-diff-kb must be >= 0')
    if args.base:
        oid=s(git(root,'rev-parse','--verify','--end-of-options',args.base+'^{commit}')).strip()
        before={'time':s(git(root,'show','-s','--format=%cI',oid)).strip(),'head':oid,'branch':args.base,'status':'','files':tree(root,oid)}; label='Git commit '+args.base
    else:
        if not baseline.exists(): ap.error('No baseline. Use report --base HEAD (or origin/development), then start before next agent run.')
        before=json.loads(gzip.decompress(baseline.read_bytes()))
        if before.get('version')!=VERSION: ap.error('Unsupported baseline version. Use report --base HEAD or create a new baseline.')
        label='Working-tree snapshot'
    after=metadata(root); after['files']=working(root)
    result=report(root,before,after,label,args.max_diff_kb*1024)
    out=args.output.expanduser().resolve() if args.output else state/('audit-'+stamp()+'.txt')
    if out.exists(): ap.error('Output already exists; choose a new filename.')
    if out==root or root in out.parents: ap.error('Report must be outside the Git repository.')
    write_private(out,result.encode('utf-8','backslashreplace'))
    print(f'Report: {out}\nSize: {out.stat().st_size:,} bytes\nReview before uploading. Baseline was not changed.')

if __name__=='__main__':
    try: main()
    except (RuntimeError,OSError,ValueError) as e:
        print('ERROR: '+str(e),file=sys.stderr); sys.exit(1)
