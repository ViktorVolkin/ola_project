"""Own direct Next process lifecycle; only localhost:3001 is authorized."""
import json
from pathlib import Path
import signal
import socket
import subprocess
import sys
import time
ROOT=Path('/root/deliverables/ola-sanity-attribute-optimization-002-pilot')
PHASE=sys.argv[1]
RUN=sys.argv[2] if len(sys.argv)>2 else 'initial'
if not __import__('re').fullmatch('[a-z0-9-]+',RUN): raise SystemExit('safe run label required')
if PHASE not in ('before','after'): raise SystemExit('phase required')
work=ROOT/'source-exports'/(PHASE+'-ui')

def bind_free():
    for family,address in [(socket.AF_INET,('127.0.0.1',3001)),(socket.AF_INET6,('::1',3001))]:
        with socket.socket(family) as sock:
            sock.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
            sock.bind(address)
bind_free()
env={'PATH':'/usr/local/bin:/usr/bin:/bin','HOME':str(ROOT/'local-browser-home'),'SWC_NATIVE_BINDING_CACHE':'/ola-native-cache','NEXT_TELEMETRY_DISABLED':'1','PLAYWRIGHT_BROWSERS_PATH':'/workspace/.local-tools/ola-qa/browsers'}
(ROOT/'local-browser-home').mkdir(exist_ok=True)
log=(ROOT/('next-'+PHASE+'-'+RUN+'.log')).open('x')
proc=subprocess.Popen(['node','/workspace/node_modules/next/dist/bin/next','dev','--webpack','--hostname','localhost','--port','3001'],cwd=work,env=env,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
code=None
try:
    for _ in range(120):
        if proc.poll() is not None: raise RuntimeError('Owned Next exited before readiness')
        try:
            with socket.create_connection(('localhost',3001),timeout=1): break
        except OSError: time.sleep(0.25)
    else: raise RuntimeError('Owned Next not ready')
    with (ROOT/('browser-'+PHASE+'-'+RUN+'.log')).open('x') as evidence:
        code=subprocess.run(['node','/workspace/scripts/sanity-attribute-pilot/browser-check.mjs',PHASE,RUN],cwd='/workspace',env=env,stdout=evidence,stderr=subprocess.STDOUT,timeout=420).returncode
finally:
    # This process group was created above; no foreign process is selected/killed.
    try: __import__('os').killpg(proc.pid,signal.SIGTERM)
    except ProcessLookupError: pass
    try: proc.wait(timeout=20)
    except subprocess.TimeoutExpired:
        __import__('os').killpg(proc.pid,signal.SIGKILL);proc.wait(timeout=10)
    log.close()
    for _ in range(80):
        try: bind_free(); break
        except OSError: time.sleep(0.25)
    else: raise RuntimeError('Port 3001 not rebindable after own cleanup')
    with (ROOT/('server-'+PHASE+'-'+RUN+'-lifecycle.json')).open('x') as output:
        json.dump({'phase':PHASE,'run':RUN,'directNextPid':proc.pid,'browserExit':code,'serverExit':proc.returncode,'ownProcessGroupOnly':True,'port3001Rebound':True,'port3000Touched':False},output,indent=2)
print('browser',PHASE,'exit',code,'3001 rebind verified')
sys.exit(code if code is not None else 2)
