# AI Poker

Private Texas Hold'em practice table built for solo GTO-style training.

Live: https://private-holdem-gto-20260713-soccz.ether9073.chatgpt.site/?key=9963

Project page: https://soccz.github.io/projects/ai-poker/

## Screenshot

![AI Poker table screenshot](assets/ai-poker-table.png)

## What It Does

- 8-seat Texas Hold'em table with one human player and seven AI opponents.
- Korean UI with table talk, hand logs, loss analysis, replay review, and opponent reports.
- Twice-daily bankroll grant challenge flow, so losing the bankroll forces a wait.
- Pro/GTO-style AI pressure using position, hand strength, equity, pot pressure, and exploitable player stats.
- Server-session ledger hardening with signed ledger tokens and transition checks.

## Run Locally

Open `index.html` directly in a browser, or build the bundled Sites output:

```bash
npm run build
```

The generated runtime output lives in `dist/`. It is intentionally ignored by Git because it is rebuilt from the source files.

## Verify

```bash
npm run verify
```

## Limits

This is a solo AI practice table, not real-money gambling and not a multiplayer poker server. The live version uses app-level access key gating and server-session ledger protection, but a full server-authoritative multiplayer table would be a separate system. The access key is a convenience gate, not a secret security boundary.
