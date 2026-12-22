# Fastest Phone Normalizer

Single-pass byte scanner (`x.mjs`, imported by `main.ts`) that normalizes
messy international phone numbers to E.164 or `INVALID`, following the
competition's seven steps and 46-calling-code table exactly: extension
tails, noise characters, `+`/`00`/`011` prefixes, trunk-zero dropping,
national-number lengths, Italy's kept zero and the North American
ten-digit rule.

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/viseweb3/phone-makefun-20261222/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/leaderboard)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/viseweb3/phone-makefun-20261222/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

## Run

```bash
node main.ts
```

Reads the only file in `/input` and writes answers to the matching
`/output/<id>.out`, one line per input line.
