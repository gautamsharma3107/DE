---
title: "Overview: turning knowledge into offers"
group: Overview
time: 10 min
---

# Overview: turning knowledge into offers

Everything so far taught you *skills*. This section turns them into *interview performance* and *proof*. Data engineering interviews have four parts, and sections 1–11 already covered two of them:

<div class="dg">
<div class="dg-title">The four interview rounds, and where this site covers them</div>
<div class="dg-row top"><span class="bx c-green left">Coding round<small>Python + DSA — section 1, with the pattern lessons and practice sets</small></span><span class="bx c-green left">SQL round<small>section 2, plus every section's interview pages</small></span><span class="bx c-blue left">System design round<small>"design a pipeline for X" — THIS section, lessons 2–4</small></span><span class="bx c-purple left">Behavioural round<small>"tell me about a time…" — THIS section, lesson 5</small></span></div>
<div class="dg-cap">Most candidates prepare the green boxes and wing the blue and purple ones. The blue and purple ones are where offers are decided for data engineers with 0–4 years of experience.</div>
</div>


!!! tip "In plain words"
    Knowing things isn't the same as getting the offer. Interviews test whether you can **structure** a design out loud, **prove** you've built something real and **tell stories** about how you work. This section gives you a repeatable system-design framework, worked designs to copy the shape of, practice prompts, a behavioural-story kit and a capstone project you can demo.

<div class="walk" data-title="Your path from learning to an offer" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Sections 1–11<small>skills</small></span><span class="ar hot">turn into</span><span class="bx c-green">System design framework<small>8 steps</small></span></div></div>
<p class="say" markdown="1">Start with the 8-step framework so every design answer has the same reliable structure.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Framework</span><span class="ar">apply</span><span class="bx c-yellow">4 worked designs + 6 practice prompts</span></div></div>
<p class="say" markdown="1">Study the worked designs, then practise six prompts out loud with a 30-minute timer.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Practice</span><span class="ar">plus</span><span class="bx c-purple">Behavioural stories<small>STAR, 5 core stories</small></span></div></div>
<p class="say" markdown="1">Prepare five STAR stories that cover conflict, failure, ownership, impact and learning.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Stories</span><span class="ar">backed by</span><span class="bx c-green">Capstone 'City Pulse'<small>Fabric end to end</small></span></div></div>
<p class="say" markdown="1">Build the capstone so your stories and designs point at something real you made.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Capstone</span><span class="ar">becomes</span><span class="bx c-blue">Resume bullets + 90-second demo</span><span class="ar hot"></span><span class="bx c-green">Offer</span></div></div>
<p class="say" markdown="1">Turn the capstone into resume bullets and a short demo, then interview.</p>
</div>
</div>

## What's in this section

1. **System design, the framework** — one repeatable 8-step structure that answers *any* "design a pipeline for X" question.
2. **Worked examples** — four full designs (batch analytics, streaming clickstream, API ingestion, CDC replication) with diagrams and trade-off talk.
3. **Practice prompts** — interview-style scenarios with model answers to compare against.
4. **Behavioural interviews** — STAR stories for data engineers, with the five stories you must have ready.
5. **The capstone** — one project that touches the whole stack: API → OneLake medallion → star schema → Power BI, orchestrated, tested, monitored, in CI/CD. Built in Microsoft Fabric, presentable in any interview.

## How to use it

- Do the framework lesson, then **practice out loud**. System design is a speaking skill; reading designs without talking through them is like learning swimming from a book.
- Build the capstone **while** job hunting, not after. A half-built capstone with a clear plan already upgrades the "tell me about a project" answer.
- Recycle ruthlessly: the capstone gives you material for behavioural stories, the "walk me through a pipeline you built" question, and your resume's project section all at once.

## Worked example: a two-week plan using this section

| Days | Do |
|---|---|
| 1–2 | Framework lesson; draw it from memory |
| 3–4 | Worked examples; redraw each design without looking |
| 5–7 | Practice prompts 1–3, timed, out loud (record yourself) |
| 8–9 | Behavioural: write 5 STAR stories |
| 10–14 | Capstone milestones 1–4 |

Continue the capstone (milestones 5–8) alongside real applications.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Only grinding coding questions | System design and behavioural rounds decide many DE offers; practise them out loud. |
| Reading model answers without attempting first | Attempt, then compare; that's where learning happens. |
| A capstone you can't explain | Every design choice should have a one-sentence reason. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: City Pulse, the questions behind the dashboard](07b-story-lab-city-pulse-sql.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Four rounds: coding, SQL, system design, behavioural.
- This section covers system design, behavioural and a demoable capstone.
- Practise out loud with a timer; compare structure, not wording.
