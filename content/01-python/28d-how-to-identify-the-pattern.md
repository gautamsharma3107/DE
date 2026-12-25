---
title: "How to Identify the Right Pattern"
group: Data Structures & Algorithms
time: 50 min
---

# How to Identify the Right Pattern

Knowing 15 patterns is only useful if you can tell **which one** a new problem needs. The good news: problems leave clues. The input type, a few keywords and the size limits almost always point to one or two patterns. This lesson turns those clues into a **decision tree** you can run in your head in under a minute.

!!! tip "In plain words"
    Problems leave clues. Ask three questions in order: **What's the input?** (array, string, tree, graph, intervals) **What's being asked?** (count, longest, shortest, all combinations, top k) **How big is n?** (n ≤ 20 means trying everything is fine; n up to 10⁵ means you need about O(n log n) or better). The answers almost always narrow it to one or two patterns.

    **Analogy:** a detective doesn't interview the whole city. Footprints, the time of the crime and the weapon narrow it down to two suspects.


<div class="dg">
<div class="dg-title">Three kinds of clues, read in this order</div>
<div class="dg-row">
<span class="bx c-blue">1. The input<small>array? linked list? grid?<br>intervals? sorted?</small></span><span class="ar"></span>
<span class="bx c-purple">2. The question<small>"longest contiguous…", "all…",<br>"minimum number of…", "k largest"</small></span><span class="ar"></span>
<span class="bx c-yellow">3. The constraints<small>n ≤ 20? n ≤ 10⁵?<br>O(1) memory?</small></span><span class="ar"></span>
<span class="bx c-green">a shortlist of<br>1–2 patterns</span>
</div>
<div class="dg-cap">The input narrows the family, the question's wording picks the pattern, and the constraints confirm it (or rule it out because it's too slow).</div>
</div>

<!-- story -->
!!! example "☕ Bean & Byte, day 42: the 30-second decision"
    In an interview you have about 30 seconds to pick an approach before the silence gets awkward. Priya's trick: read the question for **clue words** (sorted, longest stretch, every combination, fewest steps, best total, top K) and walk a short decision tree.

    Today you practise exactly that: reading a problem and naming its pattern before writing any code.
<!-- /story -->

## Step 1: what does the input look like?

<div class="dg">
<div class="dg-title">The pattern decision tree, step 1</div>
<svg viewBox="0 0 720 370" width="720"><defs><marker id="ah-pick1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="arrowhead"/></marker></defs><rect x="230" y="8" width="260" height="40" rx="10" class="f-accent"/><text x="360" y="32" text-anchor="middle" style="font-size:12px;font-weight:700">Step 1 · What does the input look like?</text><line x1="360" y1="48" x2="360" y2="66" class="ln"/><line x1="78" y1="66" x2="642" y2="66" class="ln"/><line x1="78" y1="66" x2="78" y2="84" class="ln" marker-end="url(#ah-pick1)"/><rect x="11.0" y="86" width="134" height="44" rx="10" class="f-blue"/><text x="78" y="112" text-anchor="middle" style="font-size:12px;font-weight:700">Array or string</text><line x1="219" y1="66" x2="219" y2="84" class="ln" marker-end="url(#ah-pick1)"/><rect x="152.0" y="86" width="134" height="44" rx="10" class="f-purple"/><text x="219" y="112" text-anchor="middle" style="font-size:12px;font-weight:700">Linked list</text><line x1="360" y1="66" x2="360" y2="84" class="ln" marker-end="url(#ah-pick1)"/><rect x="293.0" y="86" width="134" height="44" rx="10" class="f-purple"/><text x="360" y="104" text-anchor="middle" style="font-size:12px;font-weight:700">Tree, graph</text><text x="360" y="120" text-anchor="middle" style="font-size:12px;font-weight:700">or grid</text><line x1="501" y1="66" x2="501" y2="84" class="ln" marker-end="url(#ah-pick1)"/><rect x="434.0" y="86" width="134" height="44" rx="10" class="f-purple"/><text x="501" y="104" text-anchor="middle" style="font-size:12px;font-weight:700">[start, end]</text><text x="501" y="120" text-anchor="middle" style="font-size:12px;font-weight:700">intervals</text><line x1="642" y1="66" x2="642" y2="84" class="ln" marker-end="url(#ah-pick1)"/><rect x="575.0" y="86" width="134" height="44" rx="10" class="f-red"/><text x="642" y="104" text-anchor="middle" style="font-size:12px;font-weight:700">Asks for choices:</text><text x="642" y="120" text-anchor="middle" style="font-size:12px;font-weight:700">all / ways / best</text><line x1="78" y1="130" x2="78" y2="148" class="ln" marker-end="url(#ah-pick1)"/><rect x="11.0" y="150" width="134" height="46" rx="10" class="f-accent"/><text x="78" y="169" text-anchor="middle" style="font-size:11px">more questions</text><text x="78" y="185" text-anchor="middle" style="font-size:12px;font-weight:700">go to Step 2 ↓</text><line x1="219" y1="130" x2="219" y2="148" class="ln" marker-end="url(#ah-pick1)"/><rect x="152.0" y="150" width="134" height="46" rx="10" class="f-green"/><text x="219" y="169" text-anchor="middle" style="font-size:11px">middle or cycle?</text><text x="219" y="185" text-anchor="middle" style="font-size:12px;font-weight:700">Fast &amp; slow (5)</text><line x1="219" y1="196" x2="219" y2="210" class="ln" marker-end="url(#ah-pick1)"/><rect x="152.0" y="212" width="134" height="46" rx="10" class="f-green"/><text x="219" y="231" text-anchor="middle" style="font-size:11px">reverse / merge?</text><text x="219" y="247" text-anchor="middle" style="font-size:12px;font-weight:700">pointer rewiring</text><line x1="360" y1="130" x2="360" y2="148" class="ln" marker-end="url(#ah-pick1)"/><rect x="293.0" y="150" width="134" height="46" rx="10" class="f-green"/><text x="360" y="169" text-anchor="middle" style="font-size:11px">fewest steps?</text><text x="360" y="185" text-anchor="middle" style="font-size:12px;font-weight:700">BFS (13)</text><line x1="360" y1="196" x2="360" y2="210" class="ln" marker-end="url(#ah-pick1)"/><rect x="293.0" y="212" width="134" height="46" rx="10" class="f-green"/><text x="360" y="231" text-anchor="middle" style="font-size:11px">count regions / paths?</text><text x="360" y="247" text-anchor="middle" style="font-size:12px;font-weight:700">DFS (13)</text><line x1="360" y1="258" x2="360" y2="272" class="ln" marker-end="url(#ah-pick1)"/><rect x="293.0" y="274" width="134" height="46" rx="10" class="f-green"/><text x="360" y="293" text-anchor="middle" style="font-size:11px">dependency order?</text><text x="360" y="309" text-anchor="middle" style="font-size:12px;font-weight:700">Topological sort</text><line x1="501" y1="130" x2="501" y2="148" class="ln" marker-end="url(#ah-pick1)"/><rect x="434.0" y="150" width="134" height="46" rx="10" class="f-green"/><text x="501" y="169" text-anchor="middle" style="font-size:11px">merge / overlap?</text><text x="501" y="185" text-anchor="middle" style="font-size:12px;font-weight:700">sort by start (8)</text><line x1="501" y1="196" x2="501" y2="210" class="ln" marker-end="url(#ah-pick1)"/><rect x="434.0" y="212" width="134" height="46" rx="10" class="f-green"/><text x="501" y="231" text-anchor="middle" style="font-size:11px">most non-overlapping?</text><text x="501" y="247" text-anchor="middle" style="font-size:12px;font-weight:700">greedy by end (14)</text><line x1="501" y1="258" x2="501" y2="272" class="ln" marker-end="url(#ah-pick1)"/><rect x="434.0" y="274" width="134" height="46" rx="10" class="f-green"/><text x="501" y="293" text-anchor="middle" style="font-size:11px">rooms needed at once?</text><text x="501" y="309" text-anchor="middle" style="font-size:12px;font-weight:700">sort + heap (9)</text><line x1="642" y1="130" x2="642" y2="148" class="ln" marker-end="url(#ah-pick1)"/><rect x="575.0" y="150" width="134" height="46" rx="10" class="f-green"/><text x="642" y="169" text-anchor="middle" style="font-size:11px">list EVERY option?</text><text x="642" y="185" text-anchor="middle" style="font-size:12px;font-weight:700">Backtracking (12)</text><line x1="642" y1="196" x2="642" y2="210" class="ln" marker-end="url(#ah-pick1)"/><rect x="575.0" y="212" width="134" height="46" rx="10" class="f-green"/><text x="642" y="231" text-anchor="middle" style="font-size:11px">count ways / min / max?</text><text x="642" y="247" text-anchor="middle" style="font-size:12px;font-weight:700">DP (15)</text><line x1="642" y1="258" x2="642" y2="272" class="ln" marker-end="url(#ah-pick1)"/><rect x="575.0" y="274" width="134" height="46" rx="10" class="f-yellow"/><text x="642" y="293" text-anchor="middle" style="font-size:11px">one safe pick? test it</text><text x="642" y="309" text-anchor="middle" style="font-size:12px;font-weight:700">Greedy (14)</text><text x="360" y="362" text-anchor="middle" class="muted" style="font-size:12px">numbers in brackets = pattern number from the two pattern lessons</text></svg>
<div class="dg-cap">Linked lists, graphs and intervals each have their own small set of patterns. Arrays and strings are where most problems live, so they get their own set of questions in step 2. Whatever the input, a question asking for "all combinations" or "the number of ways" jumps straight to the red branch.</div>
</div>

## Step 2: for an array or string, ask these questions in order

<div class="dg">
<div class="dg-title">The pattern decision tree, step 2</div>
<svg viewBox="0 0 720 602" width="720"><defs><marker id="ah-pick2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="arrowhead"/></marker></defs><rect x="150" y="6" width="420" height="36" rx="10" class="f-accent"/><text x="360" y="28" text-anchor="middle" style="font-size:12px;font-weight:700">Step 2 · Array or string: ask these in order</text><line x1="250" y1="42" x2="250" y2="54" class="ln" marker-end="url(#ah-pick2)"/><rect x="10" y="56" width="480" height="38" rx="19" class="f-grey"/><text x="250" y="79" text-anchor="middle" style="font-size:12px">Sorted (or sortable) and you need a pair / triplet?</text><line x1="490" y1="75" x2="528" y2="75" class="ln" marker-end="url(#ah-pick2)"/><text x="509" y="69" text-anchor="middle" class="muted" style="font-size:11px">yes</text><rect x="530" y="58" width="180" height="34" rx="10" class="f-green"/><text x="620" y="79" text-anchor="middle" style="font-size:12px;font-weight:700">Two pointers (2)</text><line x1="250" y1="94" x2="250" y2="108" class="ln" marker-end="url(#ah-pick2)"/><text x="258" y="106" class="muted" style="font-size:11px">no</text><rect x="10" y="110" width="480" height="38" rx="19" class="f-grey"/><text x="250" y="133" text-anchor="middle" style="font-size:12px">Contiguous subarray / substring, only positives or an "at most k" rule?</text><line x1="490" y1="129" x2="528" y2="129" class="ln" marker-end="url(#ah-pick2)"/><text x="509" y="123" text-anchor="middle" class="muted" style="font-size:11px">yes</text><rect x="530" y="112" width="180" height="34" rx="10" class="f-green"/><text x="620" y="133" text-anchor="middle" style="font-size:12px;font-weight:700">Sliding window (3)</text><line x1="250" y1="148" x2="250" y2="162" class="ln" marker-end="url(#ah-pick2)"/><text x="258" y="160" class="muted" style="font-size:11px">no</text><rect x="10" y="164" width="480" height="38" rx="19" class="f-grey"/><text x="250" y="187" text-anchor="middle" style="font-size:12px">Sums of ranges, or subarray sum = k with negatives?</text><line x1="490" y1="183" x2="528" y2="183" class="ln" marker-end="url(#ah-pick2)"/><text x="509" y="177" text-anchor="middle" class="muted" style="font-size:11px">yes</text><rect x="530" y="166" width="180" height="34" rx="10" class="f-green"/><text x="620" y="187" text-anchor="middle" style="font-size:12px;font-weight:700">Prefix sums (4)</text><line x1="250" y1="202" x2="250" y2="216" class="ln" marker-end="url(#ah-pick2)"/><text x="258" y="214" class="muted" style="font-size:11px">no</text><rect x="10" y="218" width="480" height="38" rx="19" class="f-grey"/><text x="250" y="241" text-anchor="middle" style="font-size:12px">Searching sorted data, or "smallest X that still works"?</text><line x1="490" y1="237" x2="528" y2="237" class="ln" marker-end="url(#ah-pick2)"/><text x="509" y="231" text-anchor="middle" class="muted" style="font-size:11px">yes</text><rect x="530" y="220" width="180" height="34" rx="10" class="f-green"/><text x="620" y="241" text-anchor="middle" style="font-size:12px;font-weight:700">Binary search (6)</text><line x1="250" y1="256" x2="250" y2="270" class="ln" marker-end="url(#ah-pick2)"/><text x="258" y="268" class="muted" style="font-size:11px">no</text><rect x="10" y="272" width="480" height="38" rx="19" class="f-grey"/><text x="250" y="295" text-anchor="middle" style="font-size:12px">"Next greater / smaller" or "days until warmer"?</text><line x1="490" y1="291" x2="528" y2="291" class="ln" marker-end="url(#ah-pick2)"/><text x="509" y="285" text-anchor="middle" class="muted" style="font-size:11px">yes</text><rect x="530" y="274" width="180" height="34" rx="10" class="f-green"/><text x="620" y="295" text-anchor="middle" style="font-size:12px;font-weight:700">Monotonic stack (7)</text><line x1="250" y1="310" x2="250" y2="324" class="ln" marker-end="url(#ah-pick2)"/><text x="258" y="322" class="muted" style="font-size:11px">no</text><rect x="10" y="326" width="480" height="38" rx="19" class="f-grey"/><text x="250" y="349" text-anchor="middle" style="font-size:12px">"k largest / smallest / most frequent"?</text><line x1="490" y1="345" x2="528" y2="345" class="ln" marker-end="url(#ah-pick2)"/><text x="509" y="339" text-anchor="middle" class="muted" style="font-size:11px">yes</text><rect x="530" y="328" width="180" height="34" rx="10" class="f-green"/><text x="620" y="349" text-anchor="middle" style="font-size:12px;font-weight:700">Top-K heap (9)</text><line x1="250" y1="364" x2="250" y2="378" class="ln" marker-end="url(#ah-pick2)"/><text x="258" y="376" class="muted" style="font-size:11px">no</text><rect x="10" y="380" width="480" height="38" rx="19" class="f-grey"/><text x="250" y="403" text-anchor="middle" style="font-size:12px">"Seen before?", count, group or pair in UNSORTED data?</text><line x1="490" y1="399" x2="528" y2="399" class="ln" marker-end="url(#ah-pick2)"/><text x="509" y="393" text-anchor="middle" class="muted" style="font-size:11px">yes</text><rect x="530" y="382" width="180" height="34" rx="10" class="f-green"/><text x="620" y="403" text-anchor="middle" style="font-size:12px;font-weight:700">Hash map (1)</text><line x1="250" y1="418" x2="250" y2="432" class="ln" marker-end="url(#ah-pick2)"/><text x="258" y="430" class="muted" style="font-size:11px">no</text><rect x="10" y="434" width="480" height="38" rx="19" class="f-grey"/><text x="250" y="457" text-anchor="middle" style="font-size:12px">Every subset / permutation / combination?</text><line x1="490" y1="453" x2="528" y2="453" class="ln" marker-end="url(#ah-pick2)"/><text x="509" y="447" text-anchor="middle" class="muted" style="font-size:11px">yes</text><rect x="530" y="436" width="180" height="34" rx="10" class="f-purple"/><text x="620" y="457" text-anchor="middle" style="font-size:12px;font-weight:700">Backtracking (12)</text><line x1="250" y1="472" x2="250" y2="486" class="ln" marker-end="url(#ah-pick2)"/><text x="258" y="484" class="muted" style="font-size:11px">no</text><rect x="10" y="488" width="480" height="38" rx="19" class="f-grey"/><text x="250" y="511" text-anchor="middle" style="font-size:12px">Count ways, or min / max over choices?</text><line x1="490" y1="507" x2="528" y2="507" class="ln" marker-end="url(#ah-pick2)"/><text x="509" y="501" text-anchor="middle" class="muted" style="font-size:11px">yes</text><rect x="530" y="490" width="180" height="34" rx="10" class="f-purple"/><text x="620" y="511" text-anchor="middle" style="font-size:12px;font-weight:700">DP (15) or greedy (14)</text><line x1="250" y1="526" x2="250" y2="540" class="ln" marker-end="url(#ah-pick2)"/><text x="258" y="538" class="muted" style="font-size:11px">no</text><rect x="70" y="542" width="360" height="40" rx="10" class="f-yellow"/><text x="250" y="558" text-anchor="middle" style="font-size:12px">None fit? Brute force first, then remove</text><text x="250" y="574" text-anchor="middle" style="font-size:12px">Bottleneck, Unnecessary and Duplicated work</text></svg>
<div class="dg-cap">Go down the ladder and stop at the first "yes". The order matters: "sorted + pair" is checked before "hash map" because two pointers needs no extra memory. If two questions both say yes, the problem probably combines two patterns (e.g. a sliding window that uses a hash map to count letters).</div>
</div>

## Step 3: check the constraints

The size of `n` confirms or rejects your choice. (This is the same table as in [Problem-Solving Strategies](28a-problem-solving-strategies.html).)

<div class="dg">
<div class="dg-title">n tells you which branch of the tree is even allowed</div>
<div class="dg-row">
<span class="bx c-red">n ≤ 20<small>backtracking, O(2ⁿ)</small></span>
<span class="bx c-yellow">n ≤ 1,000–5,000<small>O(n²) DP, nested loops</small></span>
<span class="bx c-blue">n ≤ 10⁵–10⁶<small>O(n) or O(n log n): hash map,<br>pointers, window, sort, heap</small></span>
<span class="bx c-green">n ≥ 10⁹<small>O(log n): binary search, maths</small></span>
</div>
<div class="dg-cap">Example: "return all subsets" with n ≤ 10 confirms backtracking. "Longest increasing subsequence" with n ≤ 2,500 says an O(n²) DP is fine. "Find a pair" with n ≤ 10⁵ rules out the O(n²) brute force.</div>
</div>

Other constraints are clues too:

- **"Use O(1) extra space"** → two pointers, fast & slow, or modifying the input in place (no hash map).
- **"The array is sorted"** is almost never decoration → two pointers or binary search.
- **"Return in any order"** → you may sort or use a set.
- **"Must run in O(log n)"** → binary search.

## The keyword dictionary

Certain words in a problem are strong hints. Train yourself to spot them.

| When the problem says… | Think… |
|---|---|
| "sorted array", "find a pair / triplet that sums to" | Two pointers (2) |
| "contiguous", "subarray", "substring", "window", "consecutive" | Sliding window (3) or prefix sums (4) |
| "longest / shortest substring with at most k…", "no repeating" | Variable sliding window + hash map (3 + 1) |
| "sum of range i..j", "subarray sum equals k" | Prefix sums (4) |
| "duplicate", "seen", "frequency", "anagram", "group by" | Hash map (1) |
| "linked list", "middle", "cycle", "loop" | Fast & slow pointers (5) |
| "sorted", "O(log n)", "minimum capacity / speed / days such that…" | Binary search (6) |
| "next greater", "next smaller", "warmer", "span" | Monotonic stack (7) |
| "intervals", "meetings", "overlap", "schedule" | Merge intervals (8) / greedy (14) |
| "k largest", "k closest", "top k", "kth", "median of a stream" | Heap (9) |
| "tree", "depth", "path from root", "ancestor" | DFS / recursion (10, 13) |
| "shortest path", "minimum steps / moves", "level by level" | BFS (13) |
| "grid", "islands", "connected", "regions", "flood fill" | DFS / BFS on a grid (13) |
| "prerequisites", "dependencies", "order of tasks" | Topological sort (13) |
| "all subsets / permutations / combinations", "generate all" | Backtracking (12) |
| "number of ways", "minimum cost", "maximum profit", "can you reach / make" | DP (15), check greedy first (14) |
| "split in half", "merge", "sort" | Divide and conquer (11) |

## Watch the decision tree work

<div class="walk" data-title="Four problems, four trips through the decision tree" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">"Given an array of <b>positive</b> integers, find the <b>shortest contiguous subarray</b> with sum ≥ target. n ≤ 10⁵."</span></div></div>
<p class="say" markdown="1">**Problem 1.** Let's run the tree. Input: an array. Question: "shortest contiguous subarray". Constraint: n ≤ 10⁵, so we need O(n) or O(n log n).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">array</span><span class="ar">sorted pair? no</span><span class="bx c-yellow">contiguous + positives? <b>yes</b></span><span class="ar hot"></span><span class="bx c-green">Sliding window (3)</span></div></div>
<p class="say" markdown="1">Step 1 sends us to step 2. "Sorted pair?" no. "Contiguous, positives only?" **yes** → **variable sliding window**: grow R until the sum reaches the target, then shrink L while it still does. O(n).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">"There are n courses and a list of <b>prerequisite pairs</b>. Can you finish all courses?"</span></div></div>
<p class="say" markdown="1">**Problem 2.** Pairs like `[course, prerequisite]` are **edges**. So the input is really a graph, even though it arrives as a list.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">graph</span><span class="ar">dependency order?</span><span class="bx c-green">Topological sort (13)</span><span class="bx c-ghost">cycle → impossible</span></div></div>
<p class="say" markdown="1">Step 1: tree/graph branch → "dependency order?" → **topological sort**. If a cycle stops us from ordering every course, the answer is False. This is exactly how Airflow and Fabric pipelines decide task order.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">"Return the <b>number of distinct ways</b> to climb n stairs taking 1 or 2 steps. n ≤ 45."</span><span class="ar"></span><span class="bx c-red">choices: count ways</span><span class="ar hot"></span><span class="bx c-green">DP (15)</span></div></div>
<p class="say" markdown="1">**Problem 3.** "Number of ways" is the red branch in step 1 → **DP**. n ≤ 45 is far too big for trying all 2⁴⁵ paths, which confirms we need to cache sub-answers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">"Given an array, return the <b>k most frequent</b> elements."</span><span class="ar"></span><span class="bx c-blue">count → Hash map (1)</span><span class="ar">+</span><span class="bx c-blue">k largest counts → Heap (9)</span></div></div>
<p class="say" markdown="1">**Problem 4.** Two "yes" answers: "k most frequent" (heap) and "frequency" (hash map). Real problems often **combine two patterns**: count with a `Counter`, then pick the top k with a heap. O(n log k).</p>
</div>
</div>

## Look-alikes: when the obvious pattern is wrong

Some problems look like one pattern but need another. These are the traps interviewers love.

<div class="dg">
<div class="dg-title">Same wording, different pattern</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">looks like…</span><span class="bx c-yellow wide">Sliding window<small>"subarray sum equals k"</small></span><span class="bx c-yellow wide">Greedy<small>"fewest coins for amount"</small></span><span class="bx c-yellow wide">Two pointers<small>"two sum" on UNSORTED input,<br>return the indices</small></span><span class="bx c-yellow wide">DFS<small>"minimum moves in a maze"</small></span></div>
<div class="dg-col"><span class="dg-label">but has…</span><span class="bx c-red wide">negative numbers<small>shrinking may make the sum bigger</small></span><span class="bx c-red wide">odd coins like 1, 3, 4<small>biggest-first gives 3 coins, not 2</small></span><span class="bx c-red wide">sorting loses the<br>original indices</span><span class="bx c-red wide">"minimum"<small>DFS finds a path, not the shortest</small></span></div>
<div class="dg-col"><span class="dg-label">so use</span><span class="bx c-green wide">Prefix sums + hash map</span><span class="bx c-green wide">DP</span><span class="bx c-green wide">Hash map</span><span class="bx c-green wide">BFS</span></div>
</div>
<div class="dg-cap">Before committing to a pattern, ask: "what assumption does this pattern need?" Windows need positives, greedy needs a safe local choice, two pointers needs sorted order, and only BFS guarantees the shortest path in an unweighted graph.</div>
</div>

## Patterns that often appear together

| Combination | Example problem |
|---|---|
| Sliding window + hash map | Longest substring without repeating characters |
| Sort + two pointers | 3Sum |
| Hash map + heap | Top K frequent elements |
| Prefix sums + hash map | Subarray sum equals k |
| BFS + hash map (visited) | Word ladder, clone graph |
| DFS + backtracking | Word search on a grid |
| Binary search + greedy check | Koko eating bananas, split array largest sum |
| Sort + greedy | Non-overlapping intervals, assign cookies |

<div class="keyidea" markdown="1">
Read the **input** (which family?), then the **wording** (which pattern?), then the **constraints** (fast enough?). Check the pattern's assumption (sorted? positives? safe choice?), and expect two patterns working together on medium problems.
</div>

## Pattern detective: practice identifying

For each problem, **name the pattern before you open the answer**. Don't write code yet; this drill is only about recognition. Aim for 10 out of 12.

<div class="q" markdown="1">
#### 1. "Given a sorted array, remove the duplicates in place and return the new length."
<details class="solution" markdown="1"><summary>Show pattern</summary>
**Two pointers (same direction).** "Sorted" + "in place" + O(1) memory. A slow `write` pointer marks where the next unique value goes; a fast `read` pointer scans. [LeetCode 26](https://leetcode.com/problems/remove-duplicates-from-sorted-array/)
</details>
</div>

<div class="q" markdown="1">
#### 2. "Find the length of the longest substring that contains at most 2 distinct characters."
<details class="solution" markdown="1"><summary>Show pattern</summary>
**Variable sliding window + hash map.** "Longest substring" (contiguous) + "at most k" rule. The dict counts letters in the window; shrink from the left when it has more than 2 keys. [LeetCode 159](https://leetcode.com/problems/longest-substring-with-at-most-two-distinct-characters/)
</details>
</div>

<div class="q" markdown="1">
#### 3. "Given a list of words, group the anagrams together."
<details class="solution" markdown="1"><summary>Show pattern</summary>
**Hash map (group by key).** Anagrams share the same sorted letters, so `"".join(sorted(word))` is the dictionary key. [LeetCode 49](https://leetcode.com/problems/group-anagrams/)
</details>
</div>

<div class="q" markdown="1">
#### 4. "Return the head of the second half of a linked list."
<details class="solution" markdown="1"><summary>Show pattern</summary>
**Fast & slow pointers.** When fast reaches the end, slow is at the middle. One pass, O(1) memory. [LeetCode 876](https://leetcode.com/problems/middle-of-the-linked-list/)
</details>
</div>

<div class="q" markdown="1">
#### 5. "Packages must be shipped within D days. Find the least ship capacity that makes it possible."
<details class="solution" markdown="1"><summary>Show pattern</summary>
**Binary search on the answer.** "Least capacity such that it works" and "if capacity c works, any bigger capacity works": search the capacities between `max(weights)` and `sum(weights)` with a greedy "how many days?" check. [LeetCode 1011](https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/)
</details>
</div>

<div class="q" markdown="1">
#### 6. "For each day's stock price, find how many consecutive previous days had a price ≤ today's."
<details class="solution" markdown="1"><summary>Show pattern</summary>
**Monotonic stack.** It's a "previous greater element" question in disguise: pop every earlier day that was ≤ today and add up their spans. [LeetCode 901](https://leetcode.com/problems/online-stock-span/)
</details>
</div>

<div class="q" markdown="1">
#### 7. "Given meeting times, find the minimum number of conference rooms needed."
<details class="solution" markdown="1"><summary>Show pattern</summary>
**Intervals: sort by start + a min-heap of end times.** The heap holds the rooms in use; if the earliest-ending room is free when the next meeting starts, reuse it. Heap size at the end = rooms. [LeetCode 253](https://leetcode.com/problems/meeting-rooms-ii/)
</details>
</div>

<div class="q" markdown="1">
#### 8. "Find the kth largest element in an unsorted array."
<details class="solution" markdown="1"><summary>Show pattern</summary>
**Top-K heap.** A min-heap of size k: the top is the kth largest. O(n log k). (Sorting is O(n log n) and also accepted.) [LeetCode 215](https://leetcode.com/problems/kth-largest-element-in-an-array/)
</details>
</div>

<div class="q" markdown="1">
#### 9. "Return all possible ways to place n queens on an n×n board so none attack each other. n ≤ 9."
<details class="solution" markdown="1"><summary>Show pattern</summary>
**Backtracking with pruning.** "All possible" + tiny n. Place a queen row by row; skip any column or diagonal already under attack; undo and try the next column. [LeetCode 51](https://leetcode.com/problems/n-queens/)
</details>
</div>

<div class="q" markdown="1">
#### 10. "Given a word list, find the fewest single-letter changes to turn 'hit' into 'cog'."
<details class="solution" markdown="1"><summary>Show pattern</summary>
**BFS.** Each word is a node, words one letter apart are connected, and "fewest changes" means shortest path in an unweighted graph. [LeetCode 127](https://leetcode.com/problems/word-ladder/)
</details>
</div>

<div class="q" markdown="1">
#### 11. "Find the length of the longest subsequence common to two strings."
<details class="solution" markdown="1"><summary>Show pattern</summary>
**DP (2-D table).** "Longest subsequence" (not contiguous!) with two inputs: `dp[i][j]` = answer for the first i letters of one string and the first j of the other. [LeetCode 1143](https://leetcode.com/problems/longest-common-subsequence/)
</details>
</div>

<div class="q" markdown="1">
#### 12. "Given non-overlapping intervals sorted by start, insert a new interval and merge if needed."
<details class="solution" markdown="1"><summary>Show pattern</summary>
**Merge intervals (sweep).** Already sorted, so skip the sort: copy intervals ending before the new one, absorb the overlapping ones, then copy the rest. [LeetCode 57](https://leetcode.com/problems/insert-interval/)
</details>
</div>

## How to practise recognition

1. **Label every problem you solve** with its pattern(s) in your tracking sheet (see the [DSA Practice Roadmap](29-dsa-practice-roadmap.html)).
2. **Do "recognition-only" sessions**: read 10 problem statements and just name the pattern in 30 seconds each, without coding.
3. **Solve by pattern, then mix**: do 3–4 problems of one pattern in a row to learn it, then do random problems so you have to *identify* the pattern yourself (that's what an interview feels like).
4. **When you get one wrong**, write down which clue you missed. Next time that keyword will jump out.

<!-- selfcontained -->
## Worked example: a tiny pattern-picker you can run

The decision tree in this lesson, written as code. We feed it three problem descriptions and watch which branch each one takes. The point isn't the code; it's the **order of the questions**.

<!-- trace: Running the decision tree on three problems
def pick(kind, ask, n):
    if kind in ("tree", "graph", "grid"):
        return "BFS" if ask == "shortest" else "DFS / recursion"
    if ask in ("all combinations", "all subsets"):
        return f"backtracking (n = {n} is small enough to try everything)"
    if ask == "top k":
        return "heap"
    if ask in ("longest substring", "max window"):
        return "sliding window"
    if ask in ("count ways", "min cost"):
        return "dynamic programming"
    return "hash map, then think again"
problems = [("string", "longest substring", 100000), ("grid", "shortest", 2500), ("array", "all subsets", 15)]
for kind, ask, n in problems:
    print(ask, "->", pick(kind, ask, n))
-->
<div class="viz" data-viz="trace" data-title="Running the decision tree on three problems" data-trace="{&quot;code&quot;:[&quot;def pick(kind, ask, n):&quot;,&quot;    if kind in (\&quot;tree\&quot;, \&quot;graph\&quot;, \&quot;grid\&quot;):&quot;,&quot;        return \&quot;BFS\&quot; if ask == \&quot;shortest\&quot; else \&quot;DFS / recursion\&quot;&quot;,&quot;    if ask in (\&quot;all combinations\&quot;, \&quot;all subsets\&quot;):&quot;,&quot;        return f\&quot;backtracking (n = {n} is small enough to try everything)\&quot;&quot;,&quot;    if ask == \&quot;top k\&quot;:&quot;,&quot;        return \&quot;heap\&quot;&quot;,&quot;    if ask in (\&quot;longest substring\&quot;, \&quot;max window\&quot;):&quot;,&quot;        return \&quot;sliding window\&quot;&quot;,&quot;    if ask in (\&quot;count ways\&quot;, \&quot;min cost\&quot;):&quot;,&quot;        return \&quot;dynamic programming\&quot;&quot;,&quot;    return \&quot;hash map, then think again\&quot;&quot;,&quot;problems = [(\&quot;string\&quot;, \&quot;longest substring\&quot;, 100000), (\&quot;grid\&quot;, \&quot;shortest\&quot;, 2500), (\&quot;array\&quot;, \&quot;all subsets\&quot;, 15)]&quot;,&quot;for kind, ask, n in problems:&quot;,&quot;    print(ask, \&quot;-&gt;\&quot;, pick(kind, ask, n))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the function pick(). Nothing inside it runs yet: Python only remembers it under the name pick.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 13 ran: `problems = [(\&quot;string\&quot;, \&quot;longest substring\&quot;, 100000), (\&quot;grid\&quot;, \&quot;shortest\&quot;, 2500), (\&quot;array\&quot;, \&quot;all subsets\&quot;, 15)]`. Now problems = [(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri….&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;new&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;new&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 14: the loop takes the next item. kind = &#x27;string&#x27;, ask = &#x27;longest substring&#x27;, n = 100000.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;new&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;new&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling pick(). A new frame is created with its own variables: kind = &#x27;string&#x27;, ask = &#x27;longest substring&#x27;, n = 100000.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 checks `kind in (\&quot;tree\&quot;, \&quot;graph\&quot;, \&quot;grid\&quot;)`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `ask in (\&quot;all combinations\&quot;, \&quot;all subsets\&quot;)`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `ask == \&quot;top k\&quot;`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 checks `ask in (\&quot;longest substring\&quot;, \&quot;max window\&quot;)`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;pick() returns &#x27;sliding window&#x27; and its frame is thrown away.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;string&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;longest substring&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;100000&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;],&quot;msg&quot;:&quot;Line 15 ran: `print(ask, \&quot;-&gt;\&quot;, pick(kind, ask, n))`. It printed: longest substring -&gt; sliding window&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;grid&#x27;&quot;,&quot;changed&quot;],[&quot;ask&quot;,&quot;&#x27;shortest&#x27;&quot;,&quot;changed&quot;],[&quot;n&quot;,&quot;2500&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;],&quot;msg&quot;:&quot;Line 14: the loop takes the next item. kind = &#x27;grid&#x27;, ask = &#x27;shortest&#x27;, n = 2500.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;grid&#x27;&quot;,&quot;changed&quot;],[&quot;ask&quot;,&quot;&#x27;shortest&#x27;&quot;,&quot;changed&quot;],[&quot;n&quot;,&quot;2500&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;grid&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;shortest&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;2500&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;],&quot;msg&quot;:&quot;Calling pick(). A new frame is created with its own variables: kind = &#x27;grid&#x27;, ask = &#x27;shortest&#x27;, n = 2500.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;grid&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;shortest&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;2500&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;grid&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;shortest&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;2500&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;],&quot;msg&quot;:&quot;Line 2 checks `kind in (\&quot;tree\&quot;, \&quot;graph\&quot;, \&quot;grid\&quot;)`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;grid&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;shortest&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;2500&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;grid&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;shortest&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;2500&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;],&quot;msg&quot;:&quot;pick() returns &#x27;BFS&#x27; and its frame is thrown away.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;grid&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;shortest&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;2500&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;,&quot;shortest -&gt; BFS&quot;],&quot;msg&quot;:&quot;Line 15 ran: `print(ask, \&quot;-&gt;\&quot;, pick(kind, ask, n))`. It printed: shortest -&gt; BFS&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;array&#x27;&quot;,&quot;changed&quot;],[&quot;ask&quot;,&quot;&#x27;all subsets&#x27;&quot;,&quot;changed&quot;],[&quot;n&quot;,&quot;15&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;,&quot;shortest -&gt; BFS&quot;],&quot;msg&quot;:&quot;Line 14: the loop takes the next item. kind = &#x27;array&#x27;, ask = &#x27;all subsets&#x27;, n = 15.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;array&#x27;&quot;,&quot;changed&quot;],[&quot;ask&quot;,&quot;&#x27;all subsets&#x27;&quot;,&quot;changed&quot;],[&quot;n&quot;,&quot;15&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;array&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;all subsets&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;15&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;,&quot;shortest -&gt; BFS&quot;],&quot;msg&quot;:&quot;Calling pick(). A new frame is created with its own variables: kind = &#x27;array&#x27;, ask = &#x27;all subsets&#x27;, n = 15.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;array&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;all subsets&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;15&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;array&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;all subsets&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;15&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;,&quot;shortest -&gt; BFS&quot;],&quot;msg&quot;:&quot;Line 2 checks `kind in (\&quot;tree\&quot;, \&quot;graph\&quot;, \&quot;grid\&quot;)`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;array&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;all subsets&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;15&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;array&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;all subsets&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;15&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;,&quot;shortest -&gt; BFS&quot;],&quot;msg&quot;:&quot;Line 4 checks `ask in (\&quot;all combinations\&quot;, \&quot;all subsets\&quot;)`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;kind&quot;,&quot;&#x27;array&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;all subsets&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;15&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;array&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;all subsets&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;15&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;,&quot;shortest -&gt; BFS&quot;],&quot;msg&quot;:&quot;pick() returns &#x27;backtracking (n = 15 is small enough to try ev… and its frame is thrown away.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;array&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;all subsets&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;15&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;,&quot;shortest -&gt; BFS&quot;,&quot;all subsets -&gt; backtracking (n = 15 is small enough to try everything)&quot;],&quot;msg&quot;:&quot;Line 15 ran: `print(ask, \&quot;-&gt;\&quot;, pick(kind, ask, n))`. It printed: all subsets -&gt; backtracking (n = 15 is small enough to try everything)&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;array&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;all subsets&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;15&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;,&quot;shortest -&gt; BFS&quot;,&quot;all subsets -&gt; backtracking (n = 15 is small enough to try everything)&quot;],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;problems&quot;,&quot;[(&#x27;string&#x27;, &#x27;longest substring&#x27;, 100000), (&#x27;gri…&quot;,&quot;&quot;],[&quot;kind&quot;,&quot;&#x27;array&#x27;&quot;,&quot;&quot;],[&quot;ask&quot;,&quot;&#x27;all subsets&#x27;&quot;,&quot;&quot;],[&quot;n&quot;,&quot;15&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;longest substring -&gt; sliding window&quot;,&quot;shortest -&gt; BFS&quot;,&quot;all subsets -&gt; backtracking (n = 15 is small enough to try everything)&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

## Common mistakes (and how to fix them)

**1. Pattern-matching on one keyword.** "Subarray" doesn't always mean sliding window: with negative numbers you need prefix sums. Check every clue.

**2. Ignoring the constraints.** n ≤ 20 is a strong hint that O(2ⁿ) backtracking is expected. n = 10⁵ rules out O(n²).

**3. Forcing a pattern that doesn't fit.** If your rule breaks on a tiny example, go back to brute force and look again.

**4. Not checking "sorted?"** Sorted input (or sorting being allowed) unlocks two pointers and binary search.

**5. Practising only by topic.** If you always know the chapter, you never practise *recognising* the pattern. Mix random problems once you've learned each pattern.

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Each describes a real Bean & Byte problem. **Name the pattern and the clue words** first, then code it. Open the hint if you're stuck, and the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: "Has this coupon code been used before?" <span class="tag easy">Easy</span>

Codes arrive one by one: `["X1", "B7", "X1", "Q2"]`. For each, print `"new"` or `"reused"`. Name the pattern.

<details class="hint" markdown="1"><summary>Hint</summary>

Clue: "seen before?" → **hash set lookup**.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
seen, out = set(), []
for code in ["X1", "B7", "X1", "Q2"]:
    out.append("reused" if code in seen else "new")
    seen.add(code)
assert out == ["new", "new", "reused", "new"]
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: "The 3 most common complaints this month" <span class="tag medium">Medium</span>

`tags = ["cold", "slow", "cold", "rude", "slow", "cold", "price", "slow", "slow"]`. Return the 3 most common tags with counts. Name **two** patterns working together.

<details class="hint" markdown="1"><summary>Hint</summary>

Clues: "most common" → **counting with a hash map**; "top 3" → **top-K with a heap** (or `most_common`, which uses one).

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import heapq
from collections import Counter

tags = ["cold", "slow", "cold", "rude", "slow", "cold", "price", "slow", "slow"]
counts = Counter(tags)
top3 = heapq.nlargest(3, counts.items(), key=lambda kv: kv[1])
assert top3[0] == ("slow", 4) and top3[1] == ("cold", 3)
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: "For each day, how many days until sales beat it?" <span class="tag hard">Hard</span>

`sales = [70, 72, 68, 71, 75, 73]`. For each day, return how many days until a **higher** sales day, or 0 if none. Expected `[1, 3, 1, 1, 0, 0]`. Name the pattern and solve it in O(n).

<details class="hint" markdown="1"><summary>Hint</summary>

Clue: "next greater" → **monotonic stack**. Keep a stack of day indices still waiting for a higher day. When today beats the day on top, pop it and fill in its answer.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def days_until_higher(sales):
    answer = [0] * len(sales)
    waiting = []                                   # indices, sales decreasing
    for today, value in enumerate(sales):
        while waiting and sales[waiting[-1]] < value:
            day = waiting.pop()
            answer[day] = today - day
        waiting.append(today)
    return answer

assert days_until_higher([70, 72, 68, 71, 75, 73]) == [1, 3, 1, 1, 0, 0]
```

The brute force checks every later day for every day (O(n²)). The stack version touches each day at most twice: one push, one pop.
</details>
</div>
<!-- /missions -->

## Recap

- Read the clues in order: input type → what's asked → size of n.
- Trees, graphs and grids: BFS (shortest) or DFS (explore everything).
- "All combinations/subsets/permutations" with small n: backtracking.
- "Top k": heap. "Longest/shortest contiguous …": sliding window. "Count ways / min cost": DP.
- Constraints tell you the target complexity; sorted input unlocks two pointers and binary search.
- Label every problem you solve with its pattern and the clue that gave it away.
