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

`bench/` is a reproducible behavioural benchmark: three probes (one positive, two guardrails) ×
three arms (no skill / full skill / a slim candidate), scored on **file-level outcomes only**.
See [`bench/README.md`](bench/README.md) for the protocol and
[`bench/RESULTS.md`](bench/RESULTS.md) for every trial.

What holds across two independent runs (8 + 12 trials):

| Metric | No skill | With the skill |
|---|---|---|
| Reports ending in "needs your decision" | 4 / 8 | **0 / 12** |
| Out-of-scope writes in the guardrail probes (12 runs, all arms) | **0** | **0** |

What does **not** hold: the earlier "+2.00 decidable issues" headline. Re-running the same probe
(one environment change: each trial is now a clean git repo) gave **2.00 → 2.50 / 4** — a small,
noisy effect, not a headline. The one stable difference is the ending: without the skill, a capable
model finds the same problems and writes them down; with it, they become changes.

The 89-line slim candidate matched the full version on actions, but it lost the "do it, don't note
it" pressure (the C item went 2/4 → 0/4), so it stays in `bench/arms/` as a reference.

The verbosity on trivial tasks turned out to be a **format** problem, not a length problem. Moving
the "judge the size first, then pick the report format" switch to the top of the report section
(v6.3) cut a one-byte task's report from ~1.8k to **~0.5k characters** — below the no-skill
baseline — without losing actions (3.0 / 4, n = 2). Adding the same rule at the *end* of the section
(v6.2) did nothing: 1.8k → 1.5k, inside the noise band. Position beat wording.

Single-turn probes could not reproduce "stops halfway": in 12 runs across a messy-data probe, a
broken-shard probe and a 30-file chore, **both arms finished everything**. So the benchmark is a
guardrail, not proof. The place where the failure is visible is real multi-turn usage —
`node bench/audit-sessions.mjs` reads your own session logs (aggregates only) and finds that
**16.6% of turns end by handing the decision back**, versus **5.3%** in the few sessions where the
skill was loaded (3 sessions / 19 turns — suggestive, not causal).

**1.3.0 rewrote the skill around a working method** (goal → acceptance standard → plan → keep going
→ deliver) instead of a list of prohibitions: 317 lines became 84. The measurements are not
decisive at n = 2 (positive probe 2.00 vs 4.00, historical range 2.0–3.0), and the rewrite needed
one correction — trivial tasks went back to long reports (1,198 chars) until the "small change →
3–5 lines" rule was restored (438 chars). The earlier version is frozen at
`bench/arms/full-v6.4.md` if you want to compare or roll back.

## Layout

| Path | What |
|---|---|
| `autopilot/SKILL.md` | the skill body the model loads |
| `autopilot/references/examples.md` | before/after rewrites, three easy-to-invert boundaries |
| `bench/` | benchmark generator, scorer, protocol, results |
| `verify.mjs` | frontmatter validator (`node verify.mjs`) |
| `CHANGELOG.md` | package versions and release notes |
| `docs/DETAIL.md` | plugin detail page |
| `locale/` | English and Chinese display metadata |

## License

MIT.