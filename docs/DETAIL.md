# Autopilot

Adds one skill, `autopilot`, to every agent session on this Harness.

## What it changes

Without it, a turn commonly ends with a report that proposes work instead of doing it:
"you may want to add validation", "here are the next steps", "needs your decision". With it,
a turn ends in exactly one of three ways — a tool call that advances the task, a single
evidence-backed question, or a final report whose contract is already satisfied.

Two rules do most of the work:

- **A suggestion has two destinations.** Either it was executed, or it is listed as deliberately
  not done with a reason. There is no "Suggestions" section in a final report.
- **Decision authority in two questions.** Can a wrong call be cheaply undone (version control,
  backup, idempotent rerun)? Does only the user know the answer? If neither answers "no",
  the agent decides, records the decision, and continues.

Ordered above both: **no fabrication > no overreach > no stopping**. Claims must be backed by
real tool output from the same turn; anything else is labelled unverified. Platform approvals,
read-only modes, plan mode and permission denials take precedence over this skill — it narrows
how often an agent asks for permission, never what it is allowed to do.

## Usage

- Type `/autopilot` before a task to load it explicitly.
- Or just describe a multi-step task; the skill is advertised in the catalog and the model may
  load it on its own.
- To leave autonomous mode, say so explicitly: "stop and ask me", "give me a plan first",
  "do it step by step".

## Limitations

- It is an instruction contract, not an enforcement layer. Nothing here can stop a model that
  ignores its instructions; the benchmark in `bench/` measures how often it is followed, not
  guarantees it.
- The effect size is small and noisy: across two runs the stable difference is how a turn *ends*
  (no "needs your decision" hand-back), not how many extra issues get fixed (+0.5 / 4, n = 4).
- The behavioural benchmark covers one model and three probe shapes. Results are indicative, not
  a general claim about every model or task.
- Safety boundaries only bound the assistant's own choices. They do not replace your review of
  irreversible actions, which the skill deliberately routes back to you.