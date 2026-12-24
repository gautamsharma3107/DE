---
title: "Behavioural interviews for data engineers"
group: Interview Prep
time: 50 min
---

# Behavioural interviews for data engineers

"Tell me about a time…" questions feel unfair to prepare for — they aren't. Behavioural rounds are a **storytelling format with a rubric**, and data engineering has a predictable set of questions. Five prepared stories cover nearly all of them.

!!! note "In plain words"
    Behavioural questions ("Tell me about a time…") check how you work with people and problems. Answer with **STAR**: the **Situation**, your **Task**, the **Actions** *you* took and the **Result**, ideally with a number. Prepare five strong stories in advance and you can adapt them to almost any question.

<div class="walk" data-title="Building one STAR answer" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Question<small>'Tell me about a time you fixed a data problem'</small></span><span class="ar hot">pick</span><span class="bx c-green">One of your 5 prepared stories</span></div></div>
<p class="say" markdown="1">Map the question to one of your five prepared stories rather than inventing one on the spot.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">S — Situation<small>1–2 sentences of context</small></span><span class="ar"></span><span class="bx c-green">T — Task<small>what YOU were responsible for</small></span></div></div>
<p class="say" markdown="1">Set the scene quickly, then say what you personally had to achieve.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">A — Action<small>3–4 concrete steps, 'I…'</small></span></div></div>
<p class="say" markdown="1">Spend most of the time on actions: what you did, in order, and why.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">R — Result<small>number or clear outcome</small></span><span class="ar">+</span><span class="bx c-ghost">Lesson learned</span></div></div>
<p class="say" markdown="1">Close with a measurable result and one sentence on what you learned.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">~2 minutes</span><span class="ar hot">stop</span><span class="bx c-blue">Invite follow-ups</span></div></div>
<p class="say" markdown="1">Stop at about two minutes and let the interviewer dig in.</p>
</div>
</div>


## STAR, tuned for engineers

<div class="dg">
<div class="dg-title">STAR, with the weighting interviewers actually use</div>
<div class="dg-row nowrap"><span class="bx c-ghost">S — Situation<small>2 sentences max</small></span><span class="ar"></span><span class="bx c-ghost">T — Task<small>1 sentence: YOUR job in it</small></span><span class="ar"></span><span class="bx c-blue">A — Action<small>60% of the time: what YOU did, decisions + why</small></span><span class="ar"></span><span class="bx c-green">R — Result<small>numbers + what you'd do differently</small></span></div>
<div class="dg-cap">The classic failure is 80% Situation. Compress the setup ruthlessly; spend the words on decisions.</div>
</div>

Engineer-specific tuning:

- **Say "I", not "we"** for the actions that were yours. "We fixed it" tells the interviewer nothing about you.
- **Quantify the result**: minutes of pipeline runtime, % fewer failures, hours saved per week, rows reconciled. Estimates are fine; say they're estimates.
- **End with a lesson**: "since then I always add a volume check on new feeds" turns an incident story into a maturity signal.

## The five stories to prepare

Write these out before your first interview. Each should have a 90-second version and a 3-minute version.

1. **The production incident** — something broke (bad data shipped, pipeline down, wrong numbers in a dashboard). Covers: "a time you failed", "a difficult bug", "pressure", "ownership". The rubric wants: calm triage, communication to affected users *early*, root cause (not blame), and the prevention you added.
2. **The project you drove** — ideally your capstone (lessons 6–8) or a real build. Covers: "a project you're proud of", "walk me through something you built", "initiative". Rubric: scope, your decisions and trade-offs, measurable outcome.
3. **The disagreement** — you and a colleague/stakeholder wanted different approaches. Covers: "conflict", "influencing", "disagree and commit". Rubric: you argued with evidence (a spike, numbers, a prototype), listened, and committed to the outcome even if it wasn't yours. Never a story where the other person was simply an idiot.
4. **The ambiguous request** — "make the data better", a vague stakeholder ask you turned into requirements. Covers: "ambiguity", "working with non-technical stakeholders", "prioritisation". Rubric: you asked questions, wrote down the agreed definition, delivered incrementally.
5. **The learning sprint** — you had to learn a technology fast (say, Fabric or Spark) to deliver. Covers: "learning agility", "a time you were out of your depth". Rubric: deliberate strategy (docs → small prototype → ship), honest about what you didn't know.

!!! tip "No work experience yet?"
    The rubric doesn't require a salary. The capstone is story 2; a study-group debate over modelling choices is story 3; this curriculum itself, planned and executed, is story 5. Fabricate nothing — interviewers probe details, and one invented answer poisons the whole interview.

## The questions behind the questions

| They ask | They're scoring |
|---|---|
| "Tell me about yourself" | Can you be relevant in 90 seconds? (Present → past → why this role.) |
| "A time you failed" | Ownership without self-flagellation; the prevention you built |
| "Conflict with a coworker" | Evidence over ego; commitment after the decision |
| "Why data engineering?" / "Why us?" | Genuine motivation; did you research the company's stack/product |
| "Weakness?" | Self-awareness + an active fix, not a humble-brag |
| "Questions for us?" | Did you think about *their* problems (always have 3 ready) |

Good closing questions to ask them: "What does the on-call/incident load look like for the data team?" · "What's the messiest data problem you have right now?" · "How does the team decide between building in Fabric/Spark vs buying a tool?" — each shows you've internalised the job, not just the title.

## Worked example: turning a weak answer into STAR

Weak: *"Once a pipeline failed and I fixed it."*

STAR:

- **Situation**: Our nightly sales pipeline started loading duplicates after a source change; finance reports were 8% too high.
- **Task**: As the pipeline owner, I had to fix the data before month-end close in 2 days.
- **Action**: I traced lineage to a retry that appended twice, changed the load to MERGE on order_id, backfilled 10 days and added a uniqueness check that blocks Gold.
- **Result**: Reports matched finance's ledger the next morning; no duplicate incidents in the 4 months since.

Specific, owned by "I", with a measurable result.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Saying 'we' for everything | Say what **you** did; mention the team for context. |
| No result or number | End with a measurable outcome or what you learned. |
| Stories that are too long | Aim for about 2 minutes; let them ask follow-ups. |

## Practice

<div class="q" markdown="1">
#### 1. Compress this answer <span class="tag easy">Easy</span>
A candidate spends 4 minutes on company background, team structure and why the legacy system existed, then says "so I rewrote the job in Spark and it was faster." Rewrite the skeleton as it should have been told.

<details class="solution" markdown="1"><summary>Show solution</summary>

S: "Our nightly sales load took 6 hours and regularly missed the 8 am SLA." T: "I owned fixing it." A (the bulk): "I profiled it and found one stored proc doing row-by-row updates; I rewrote that step as a set-based MERGE, partitioned the biggest table by date, and added a runtime alert so regressions get caught. I considered a full Spark rewrite but rejected it — one step was 90% of the time, so the small fix was lower-risk." R: "Runtime dropped to 70 minutes, zero SLA misses in the following quarter, and the alert caught a regression two months later. Lesson: measure before rewriting."
</details>
</div>

<div class="q" markdown="1">
#### 2. The failure question <span class="tag medium">Medium</span>
Draft YOUR "time you shipped something wrong" story (use the capstone or any real moment — even a bug in practice work). What are the three beats it must hit?

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) **Detection & communication**: how you found out and who you told immediately — hiding it is the disqualifier the question hunts for. (2) **Root cause, mechanically**: "my MERGE key missed a column, so re-runs duplicated rows" beats "I was careless". (3) **The prevention**: a test, a check, a review-step that makes the same mistake impossible now. The actual mistake matters far less than the shape of your response to it.
</details>
</div>

<div class="q" markdown="1">
#### 3. Rehearsal protocol <span class="tag medium">Medium</span>
Design your own prep plan for the week before a behavioural round.

<details class="solution" markdown="1"><summary>Show solution</summary>

Day 1–2: write the five stories (bullets, not scripts — scripts sound dead); attach a number to every Result. Day 3: map them to the question list above — every question should route to one of the five. Day 4–5: say them out loud, timed (90 s short / 3 min long), ideally recorded once — you'll hear the Situation bloat immediately. Day 6: research the company (product, stack, recent news) and write your three closing questions. Day 7: one mock with a friend or the /de mock-interview drill, then rest. Out loud is non-negotiable: behavioural interviews are a speaking format.
</details>
</div>

## Recap

- STAR with Action ≈ 60% and a quantified Result + lesson.
- Five stories cover the whole round: incident, project (capstone!), disagreement, ambiguity, fast learning.
- "I" not "we", numbers not adjectives, lessons not excuses — and never fabricate.
