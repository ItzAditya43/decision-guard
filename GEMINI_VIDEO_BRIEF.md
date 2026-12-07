# Brief for Gemini: Decision Guard demo video (Codegeist 2026)

Paste everything below the line into Gemini (Veo / Gemini video). Attach these files so it uses REAL footage:
- `decision-guard/video/decision-guard-demo.mp4` (2:16 screen recording of the real app: slides + live Rovo chat)
- Screenshot of the real PR comment: https://github.com/ItzAditya43/decision-guard-demo/pull/1

Hard rules for the video: under 3 minutes (Devpost limit is 5), 1920x1080 or 1440x900, English voice-over, captions on.
Every product screen must be the real footage from the attached recording or the PR page. Do NOT generate fake
Jira/Confluence/GitHub screens. Generated visuals are only for the intro and outro.

---------------------------------------------------------------------------------------------------

Make a 2:30 product demo video for "Decision Guard", an Atlassian Forge app entered in Codegeist 2026
(category: Apps for Software Teams; bonus: Best Rovo Agent). Calm, clear, developer-focused tone. No hype words.
Use the attached screen recording for all product footage. Add a natural male voice-over (Indian English is fine),
captions, light background music at low volume, and simple zoom-ins on the important text.

SCENE 1 (0:00-0:15) Intro. Generated visual: a pull request on a screen, a faint red warning sign appears.
VO: "Your team decided something months ago. A pull request is about to undo it, and nobody remembers why.
This is Decision Guard."
Title card: "Decision Guard - context at the moment of change".

SCENE 2 (0:15-0:35) Problem. Use recording 0:06-0:15 (problem slide).
VO: "Teams record decisions in Confluence: architecture decision records, design notes. Then they forget them.
Months later someone simplifies the code back into the exact bug that decision was written to prevent,
and the reviewer doesn't remember either."

SCENE 3 (0:35-0:55) The pull request. Use recording 0:15-0:24 (diff slide). Zoom on `0.18` and `round(...)`.
VO: "Here's a real example. A developer simplifies compute_tax to a flat eighteen percent and rounds every line.
It looks like a harmless cleanup."

SCENE 4 (0:55-1:20) The automatic PR comment. Use recording 0:24-0:38 (comment slide), then the GitHub PR page
screenshot. Zoom on ADR-003 and ADR-007.
VO: "Decision Guard runs in CI. It reads the diff, works out which functions changed, here compute_tax, and
searches the team's Confluence decision pages and open Jira issues. It posts one comment: ADR-003 says tax rates
must come from the region table after two EU invoice incidents. ADR-007 says round only at display time.
And two open bugs already touch this code. If nothing relevant is found, it stays silent."

SCENE 5 (1:20-2:00) Rovo agent. Use recording 0:38-1:50 (live Rovo chat, speed up waiting parts 2-3x).
VO: "The same context is available in Rovo. I ask the Decision Guard agent to check the diff. It calls the
app's check-change action and explains which decisions the change breaks, with links and a safer version of
the code. I can also ask why code is the way it is: for applyCoupon, it finds the decision that coupons apply
before tax, a legal requirement agreed with Finance, plus an open bug about coupon stacking."

SCENE 6 (2:00-2:20) How it's built. Use recording 1:55-2:09 (how-it-works slide).
VO: "It's a Forge app with a Rovo agent, two Rovo actions, and a web trigger for GitHub Actions or Bitbucket
Pipelines. In chat it runs with the user's own permissions, so people only see what they already can.
It stores nothing."

SCENE 7 (2:20-2:30) Outro. Recording end card, or a generated clean card.
VO: "Decision Guard. Install it on Jira and Confluence, label your decision pages, add one CI step.
Your team's decisions show up exactly when they matter."
On screen: "github.com/ItzAditya43/decision-guard"

Export as MP4, H.264, 1080p, under 3 minutes.
