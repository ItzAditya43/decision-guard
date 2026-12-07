"""Record the demo in the bot browser with CDP screencast frames, then build an MP4 with ffmpeg."""
import base64, os, re, subprocess, sys, threading, time
sys.path.insert(0, os.path.expanduser('~/Desktop/Job Work'))
from browser import page

OUT = os.path.dirname(os.path.abspath(__file__)); FR = os.path.join(OUT, 'frames'); os.makedirs(FR, exist_ok=True)
for f in os.listdir(FR): os.remove(os.path.join(FR, f))
DIFF = open('/tmp/claude-1000/s/946917557806/scratchpad/pr.diff').read()
SITE = 'https://one-atlas-opqh.atlassian.net'
E = "[aria-label='Ask, @mention, or / for actions'],[aria-label='Describe what you want to know or do next']"
frames = []  # (timestamp, path)

CAP_JS = """t=>{let d=document.getElementById('dgcap');if(!d){d=document.createElement('div');d.id='dgcap';
d.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:rgba(11,18,32,.92);color:#fff;font:600 24px/1.4 system-ui,sans-serif;padding:16px 28px;text-align:center';document.body.appendChild(d)}
d.textContent=t;d.style.display=t?'block':'none'}"""

with page() as p:
    p.set_viewport_size({'width': 1440, 'height': 900})
    cdp = p.context.new_cdp_session(p)
    def on_frame(ev):
        path = os.path.join(FR, f'{len(frames):06d}.jpg')
        open(path, 'wb').write(base64.b64decode(ev['data']))
        frames.append((time.time(), path))
        try: cdp.send('Page.screencastFrameAck', {'sessionId': ev['sessionId']})
        except Exception: pass
    cdp.on('Page.screencastFrame', on_frame)
    def start(): cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 80, 'maxWidth': 1440, 'maxHeight': 900, 'everyNthFrame': 1})
    def cap(t):
        try: p.evaluate(CAP_JS, t)
        except Exception: pass
    def hold(sec):  # keep frames flowing on static pages with a tiny invisible repaint
        end = time.time() + sec
        while time.time() < end:
            try: p.evaluate("()=>{document.body.style.outline=document.body.style.outline?'':'0px solid transparent'}")
            except Exception: pass
            p.wait_for_timeout(250)
    def slide(name, sec, caption=''):
        p.goto(f'http://127.0.0.1:8765/slides.html?s={name}#{name}'); p.wait_for_timeout(400); cap(caption); hold(sec)

    start()
    slide('title', 6)
    slide('problem', 9)
    slide('diff', 9, 'A pull request "simplifies" compute_tax: flat 18% and rounding per line.')
    slide('comment', 14, 'CI sends the diff to Decision Guard. It finds the decisions and open bugs on compute_tax.')

    # Live Rovo chat
    p.goto(SITE + '/wiki/spaces/PAY', timeout=90000); p.wait_for_timeout(8000)
    cap('The decisions live in Confluence, in the team\'s Payments space.'); hold(5)
    if not p.locator(E).count():
        p.get_by_role('button', name=re.compile('Rovo Chat|Ask Rovo', re.I)).first.click(force=True); p.wait_for_timeout(6000)
    cap('In Rovo chat, ask the Decision Guard agent to check the same diff.')
    p.locator(E).first.click(); p.keyboard.type('@Decision', delay=80); p.wait_for_timeout(3000)
    p.locator("[role=option]:has-text('Decision Guard (Confluence)')").first.click(); p.wait_for_timeout(1500)
    p.keyboard.insert_text(' Check this diff against past decisions:\n\n' + DIFF); hold(2); p.keyboard.press('Enter')
    cap('Decision Guard calls its check-change action, then Rovo explains what it found.')
    for _ in range(40):
        hold(3); t = p.inner_text('body'); j = t.rfind('Check this diff')
        if j >= 0 and 'Good response' in t[j:]: break
    cap('It flags ADR-003 (rates by region) and ADR-007 (round only at display), with links and a fix.')
    for _ in range(6):
        p.mouse.move(1250, 500); p.mouse.wheel(0, 250); hold(2.5)
    hold(4)
    cap('Ask why code is the way it is:')
    p.locator(E).first.click(); p.keyboard.type('Why is applyCoupon in web/cart.js like this?', delay=40); p.keyboard.press('Enter')
    for _ in range(40):
        hold(3); t = p.inner_text('body'); j = t.rfind('applyCoupon in web/cart.js')
        if j >= 0 and 'Good response' in t[j:]: break
    cap('Answer comes from the team\'s decision page: coupons apply before tax (legal requirement).'); hold(10)
    cap('')
    slide('how', 14)
    slide('end', 7)
    cdp.send('Page.stopScreencast')

# Build video: each frame shown until the next one's timestamp
lst = os.path.join(OUT, 'frames.txt')
with open(lst, 'w') as f:
    for i, (ts, path) in enumerate(frames):
        dur = (frames[i + 1][0] - ts) if i + 1 < len(frames) else 1.0
        f.write(f"file '{path}'\nduration {max(dur, 0.02):.3f}\n")
    f.write(f"file '{frames[-1][1]}'\n")
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-vf',
                'scale=1440:900:force_original_aspect_ratio=decrease,pad=1440:900:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p',
                '-c:v', 'libx264', '-crf', '20', os.path.join(OUT, 'decision-guard-demo.mp4')], check=True)
print('frames', len(frames), 'seconds', round(frames[-1][0] - frames[0][0], 1))
