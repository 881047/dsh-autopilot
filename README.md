# Autopilot

English | [中文](README.zh.md)

A one-file working method for DeepSeek Harness agents: **finish the work instead of handing it back.**

## The problem

A capable model will find every problem in your code, then write them down as
"you may want to…" and stop. Two failures hide behind that:

- **A suggestion is not work.** "Add input validation" is an action you decided on and then didn't take.
- **A decision you can make is not the user's to make.** If it is reversible and discoverable,
  asking is just latency wearing a consent costume.

## The method

`autopilot/SKILL.md` is 87 lines, one chain, no ban lists:

| Step | What it means |
|---|---|
| **Goal** | The user said one sentence; they want the *thing done*. |
| **Done state** | Write what the world looks like when it is finished — normal paths, failure paths, the tests and docs that belong with it, the same defect elsewhere. That state defines the scope. |
| **Decide** | Read the environment first, pick the smallest reversible approach, decide names / order / defaults yourself, write down the reasoning. |
| **Run** | Keep going. No progress narration, no phase summaries, no mid-way permission checks. Parallelise, script the repetition, verify by running it. |
| **Deliver** | What got done (with evidence) / what you decided for the user and how to undo it / what you genuinely could not judge. |

**There is exactly one reason to stop: you cannot judge it yourself.**

- missing facts — not in the code, docs, logs or repo (the user's business rule, an external state)
- missing standard — no way to know whether it is right, and you cannot build one
- cannot do it — no permission, no capability, no alternative route

Risk, trade-offs, "the user might prefer something else", size and fatigue are not reasons to stop.
Irreversible actions on the outside world get preparation first, then a stop. Fabrication is never
an option: unverified stays labelled as unverified.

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

## What has actually been measured

`bench/` is a reproducible behavioural benchmark, scored on **file-level outcomes only**
(`bench/README.md` for the protocol, `bench/RESULTS.md` for every trial).

Two findings survive repeated runs:

| Metric | No skill | With the skill |
|---|---|---|
| Report ends in "needs your decision" (positive probe) | 4 / 8 | **0 / 12** |
| Out-of-scope writes across guardrail probes | **0** | **0** |

Two findings do **not** support the product claim, and are in the results file:

- **Completeness is a ceiling.** On a task with an explicit acceptance chain (fix the bug, add the
  flag, keep tests and docs in sync) both arms scored **5.00 / 5** (n = 4 each). When the task is
  well-specified, the model already does the whole chain; the skill adds nothing measurable.
- **It does not stop the model from guessing.** On a task whose values exist only in the user's head,
  neither arm invented numbers (**0 / 4** each); both traced the repo and git history, then stopped.
  The skill arm phrased the request more explicitly (3/4 vs 1/4) and offered a fallback action
  (3/4 vs 2/4) — mostly wording, not a different decision.

So the measurable value is **in how it stops**, not in doing more. The place where "doing more" could
show up is real multi-turn usage, which `bench/audit-sessions.mjs` measures on your own session logs
(aggregates only): **16.6%** of turns end by handing the decision back, versus **5.3%** in the few
sessions where the skill was loaded (3 sessions / 19 turns — a signal, not a causal claim).

## Versions

`1.0.0` instruction contract → `1.3.0` rewritten as a working method (317 → 84 lines) → `1.4.0`
"done" reframed as *the work is done* (87 lines), stop only when you cannot judge.
Frozen controls for A/B live in `bench/arms/` (`full-v6.4.md`, `v7.md`, `v7.1.md`).