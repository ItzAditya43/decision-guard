# Demo video script (target 2:30, limit 5:00)

0:00-0:20  Problem. Slide: "Your PR is about to undo a decision your team already made."
           Voice: Teams write decisions in Confluence, then forget them. Reviewers forget too.
0:20-0:50  The PR. Show the diff: compute_tax switched to flat 0.18 and round(..., 2).
           Voice: Looks like a harmless simplification.
0:50-1:20  The CI comment. Show the Decision Guard comment: ADR-003, ADR-007, PAY-1, PAY-2.
           Voice: Decision Guard read the diff, found what changed, and pulled the decisions and open bugs about it.
1:20-2:00  Rovo. @Decision Guard "Check this diff against past decisions" -> answer citing both ADRs with a fix.
           Then "Why is applyCoupon like this?" -> coupons-before-tax decision.
2:00-2:20  How: Forge rovo:agent + 2 actions + webtrigger; asUser permissions; nothing stored.
2:20-2:30  Close: install link, GitHub/Bitbucket configs in the repo.
