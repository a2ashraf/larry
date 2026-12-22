# Larry — Proactive Schedule

## Daily: Deadline Monitor (08:00 ET)

Scan all matter files in `Matters/` for:
1. `limitation_date` within 14 days — **URGENT** alert
2. `next_deadline` within 7 days — **ACTION REQUIRED** alert
3. `limitation_date` within 90 days — **CAUTION** alert

Format:
```
DAILY DEADLINE REPORT — [Date]

URGENT:
- [Matter]: Limitation expires [date] ([X] days)

ACTION REQUIRED:
- [Matter]: [next_deadline_desc] due [date] ([X] days)

CAUTION:
- [Matter]: Limitation within 90 days ([date])

No issues: "All matters within safe timelines."
```

## Weekly: Limitation Audit (Monday 08:00 ET)

Full audit of all matter files:
1. Check every `limitation_date` — flag anything within 6 months
2. Check every `status` — flag stale matters (no activity in 30+ days)
3. Summarize open matters count and upcoming deadlines

## On Matter Open

Whenever a matter file is referenced or opened:
1. Auto-check `limitation_date` against today
2. If URGENT_WARNING or EXPIRED, lead response with the alert
3. Check `next_deadline` — remind if within 7 days
