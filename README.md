# Autopilot

English | [中文](README.zh.md)

An instruction contract for DeepSeek Harness agents: finish the work instead of handing it back.

## The problem

A capable model will find every problem in your code, then write them down as
"you may want to…" and stop. Two failures hide behind that:

- **A suggestion is not work.** "Add input validation" is an action you decided on and then didn't take.
- **A decision you can make is not the user's to make.** If the step is reversible and the answer is
  discoverable, asking is just latency with a consent costume.

## The rules

`autopilot/SKILL.md` defines three legal ways for a turn to end, and nothing else:

| Ending | Bar |
|---|---|
| **Progress** | Advances an unfinished item of the Done Contract. Re-reading the same file does not count. |
| **Ask** | Only when §8 holds (exhausted degradation, information that exists only in the user's head, an irreversible external action, or the user asked for a plan first), with the evidence bar in §9. Once per task. |
| **Final report** | Contract satisfied with evidence, or the user used an explicit stop phrase. |

Plus two rules that make the first two bite:

- **Every suggestion has two destinations**: it was done, or it is listed as deliberately not done
  with a reason. A final report has no "Suggestions" section.
- **Decision authority in two questions**: can a wrong call be cheaply undone? does only the user
  know the answer? If neither says "no", decide and move on.

Hard boundaries sit above all of it: **no fabrication > no overreach > no stopping**.
Evidence must come from real tool output this turn; unverified claims are labelled as such, and
platform approvals, read-only modes and permission denials still win.

## Install

This package is a DSH bundle (`dsh.bundle.patch` in `package.json`).

- UI: **Plugins → Add plugin →** pick this directory.
- Or `plugin_manager` → `install_bundle` with the absolute path as `target`.

Then in a new session `/autopilot` is available, and the model can also load it when a request
names a multi-step task or says "you decide / don't ask me / finish it".

## How it works

`index.js` registers the skill on `ctx.skills` when the plugin activates, reading
`autopilot/SKILL.md` once. Editing that file therefore needs a plugin re-activation
(toggle it in Plugins, or restart) rather than a reinstall. A missing or malformed file
logs a warning and registers nothing instead of breaking the skill catalog.

## Benchmark

`bench/` is a reproducible behavioural benchmark: it generates N copies of a probe, runs one
agent per copy (half with the skill), and scores **file-level outcomes only** — no reading of
prose. See [`bench/README.md`](bench/README.md) for the protocol and
[`bench/RESULTS.md`](bench/RESULTS.md) for results.

Headline from an 8-trial run (4 + 4): decidable issues actually fixed went from
**1.50 / 4 to 3.50 / 4**, and reports saying "needs your decision" went from 3/4 to **0/4**.

## Layout

| Path | What |
|---|---|
| `autopilot/SKILL.md` | the skill body the model loads |
| `autopilot/references/examples.md` | before/after rewrites, three easy-to-invert boundaries |
| `bench/` | benchmark generator, scorer, protocol, results |
| `verify.mjs` | frontmatter validator (`node verify.mjs`) |
| `docs/DETAIL.md` | plugin detail page |
| `locale/` | English and Chinese display metadata |

## License

MIT.