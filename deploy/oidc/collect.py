"""Publish only predefined event labels and times to the portal."""
import datetime,json,os,re,subprocess
from pathlib import Path
out=Path(__file__).resolve().parent/'report'
out.mkdir(exist_ok=True)
def docker(*args):
    return subprocess.check_output(['/usr/bin/docker',*args],stderr=subprocess.STDOUT,timeout=15,text=True,errors='replace')
labels={'Invalid logins':'로그인 실패','IP blacklisted':'IP 차단','New Rauthy_admin member':'관리자 추가','Possible brute force':'반복 로그인 시도','Rauthy is unhealthy':'Rauthy 상태 이상','Suspicious API scan':'의심스러운 API 요청','Login from new location':'새 위치에서 로그인','Possible credential stuffing':'비정상 로그인 시도','Forced user logout':'강제 로그아웃','User has reset its password':'비밀번호 재설정','User revoked illegal login':'의심 세션 취소','Backchannel logout failed':'연동 로그아웃 실패'}
now=int(datetime.datetime.now().timestamp()*1000)
events=[]
for line in docker('logs','--timestamps','--since','24h','rauthy-public-rauthy-1').splitlines():
    match=re.search(r' EVENT [0-9-]+ [0-9:]+\s+[A-Z]+\s+(.+)',line)
    if not match: continue
    for key,text in labels.items():
        if match[1].startswith(key):
            stamp=datetime.datetime.fromisoformat(line[:19]).replace(tzinfo=datetime.timezone.utc)
            events.append({'at':int(stamp.timestamp()*1000),'text':text})
            break
state=out/'events.json'
if state.exists():
    events.extend(json.loads(state.read_text())['events'])
events=sorted({(e['at'],e['text']):e for e in events if e['at']>now-86400000}.values(),key=lambda e:e['at'])[-100:]
temp=out/'events.tmp'
temp.write_text(json.dumps({'at':now,'events':events}))
temp.chmod(0o644)
os.replace(temp,state)
