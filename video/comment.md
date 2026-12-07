**Decision Guard**: this PR touches `compute_tax`.

**Past decisions about this code**
- [ADR-003: Tax rates come from the region table, never hard-coded](https://one-atlas-opqh.atlassian.net/wiki/spaces/PAY/pages/3178497/ADR-003+Tax+rates+come+from+the+region+table+never+hard-coded) (2026-12-07): mentions compute_tax, invoice, billing
- [ADR-007: Round totals only at display time](https://one-atlas-opqh.atlassian.net/wiki/spaces/PAY/pages/3276801/ADR-007+Round+totals+only+at+display+time) (2026-12-07): mentions invoice

**Open issues on this code**
- [PAY-1](https://one-atlas-opqh.atlassian.net/browse/PAY-1) compute_tax returns wrong amount for EU reverse-charge invoices (Backlog)
- [PAY-2](https://one-atlas-opqh.atlassian.net/browse/PAY-2) Settlement file mismatch of 1 paisa on multi-line invoices (Backlog)

_Ask the Decision Guard agent in Rovo "why is this code like this?" for details._
