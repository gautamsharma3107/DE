---
title: Problem-Solving Strategies (how to approach any problem)
group: Data Structures & Algorithms
time: 45 min
---

# Problem-Solving Strategies

You now know the data structures and the main algorithms. The next skill is the one interviews actually test: **sitting in front of a problem you have never seen and finding a way in.** This lesson gives you a repeatable method, so you never stare at a blank editor again.

!!! tip "In plain words"
    When you face a new problem, don't start typing code. Follow the same six steps every time: **U**nderstand it (restate, try small examples), **M**atch it to a pattern you know, **P**lan in plain words, **I**mplement, **R**eview by tracing your code on an example, **E**valuate the time and space cost. Most "I froze in the interview" moments come from skipping the first and fifth steps.

    **Analogy:** a doctor doesn't operate first and ask questions later. Listen (understand), diagnose (match), plan treatment, operate (code), check the patient (review), and note the cost (Big-O).


The next two lessons give you the **patterns** (the tools), and the one after that teaches you **how to pick the right pattern** for a problem.

<div class="dg">
<div class="dg-title">Where this fits: strategy → patterns → choosing a pattern</div>
<div class="dg-row">
<span class="bx c-blue">1. Strategy<small>this lesson<br>how to attack any problem</small></span><span class="ar"></span>
<span class="bx c-purple">2. Patterns<small>next 2 lessons<br>the 15 reusable tricks</small></span><span class="ar"></span>
<span class="bx c-green">3. Pattern picker<small>after that<br>which trick fits this problem?</small></span>
</div>
<div class="dg-cap">Beginners jump straight to code. Strong problem solvers spend the first third of their time understanding and planning, and the code then almost writes itself.</div>
</div>

<!-- story -->
!!! example "☕ Bean & Byte, day 39: staring at a blank editor"
    Bean & Byte is hiring a second data engineer, and Arjun asks you to sit in on the coding interviews. The candidate who got the offer wasn't the fastest typist. She **restated the problem**, tried a tiny example by hand, said the slow solution out loud first, and only then improved it.

    Priya: "That's a method, and you can learn it." Today: a repeatable way to attack any problem you've never seen, from understanding it to testing your answer.
<!-- /story -->

## The 6-step method (U-M-P-I-R-E)

Use the same six steps for every problem: LeetCode, HackerRank, an interview, or a real pipeline bug at work.

<div class="dg">
<div class="dg-title">U-M-P-I-R-E: the loop you run for every problem</div>
<svg viewBox="0 0 700 250" width="700">
<defs><marker id="ah-umpire" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="arrowhead"/></marker></defs>
<rect x="10" y="20" width="100" height="70" rx="12" class="f-blue"/><text x="60" y="48" text-anchor="middle" style="font-weight:700">U</text><text x="60" y="68" text-anchor="middle" style="font-size:12px">Understand</text>
<rect x="125" y="20" width="100" height="70" rx="12" class="f-purple"/><text x="175" y="48" text-anchor="middle" style="font-weight:700">M</text><text x="175" y="68" text-anchor="middle" style="font-size:12px">Match</text>
<rect x="240" y="20" width="100" height="70" rx="12" class="f-yellow"/><text x="290" y="48" text-anchor="middle" style="font-weight:700">P</text><text x="290" y="68" text-anchor="middle" style="font-size:12px">Plan</text>
<rect x="355" y="20" width="100" height="70" rx="12" class="f-green"/><text x="405" y="48" text-anchor="middle" style="font-weight:700">I</text><text x="405" y="68" text-anchor="middle" style="font-size:12px">Implement</text>
<rect x="470" y="20" width="100" height="70" rx="12" class="f-red"/><text x="520" y="48" text-anchor="middle" style="font-weight:700">R</text><text x="520" y="68" text-anchor="middle" style="font-size:12px">Review</text>
<rect x="585" y="20" width="100" height="70" rx="12" class="f-grey"/><text x="635" y="48" text-anchor="middle" style="font-weight:700">E</text><text x="635" y="68" text-anchor="middle" style="font-size:12px">Evaluate</text>
<line x1="110" y1="55" x2="123" y2="55" class="ln" marker-end="url(#ah-umpire)"/><line x1="225" y1="55" x2="238" y2="55" class="ln" marker-end="url(#ah-umpire)"/><line x1="340" y1="55" x2="353" y2="55" class="ln" marker-end="url(#ah-umpire)"/><line x1="455" y1="55" x2="468" y2="55" class="ln" marker-end="url(#ah-umpire)"/><line x1="570" y1="55" x2="583" y2="55" class="ln" marker-end="url(#ah-umpire)"/>
<path d="M520,92 C520,160 290,160 290,94" class="ln hot" marker-end="url(#ah-umpire)"/><text x="405" y="150" text-anchor="middle" class="muted" style="font-size:12px">a test fails → go back and fix the plan</text>
<path d="M635,92 C635,215 175,215 175,94" class="ln" marker-end="url(#ah-umpire)"/><text x="405" y="210" text-anchor="middle" class="muted" style="font-size:12px">too slow → match a better pattern</text>
</svg>
<div class="dg-cap">The steps are a loop, not a line. Reviewing finds bugs (back to Plan), and evaluating the Big-O often tells you to try a faster pattern (back to Match).</div>
</div>

| Step | What you do | Questions to ask yourself |
|---|---|---|
| **U**nderstand | Restate the problem in your own words. Work 2–3 examples **by hand**. | What exactly is the input? The output? What are the constraints (size of n, negatives, duplicates, empty input)? |
| **M**atch | Compare it with problems and patterns you know. | Have I seen something like this? Is the input sorted? Am I asked for a pair, a subarray, all combinations, the minimum? |
| **P**lan | Write the steps in plain English or comments. **No code yet.** | Can I explain the solution in 3–5 sentences? Does it work on my hand examples? |
| **I**mplement | Turn the plan into code, one comment at a time. | Am I using clear names? Am I writing small helper functions? |
| **R**eview | Trace your code with a small example, line by line. Then try edge cases. | Does it handle `[]`, one item, all duplicates, negatives, the largest n? |
| **E**valuate | State the time and space Big-O. Ask whether it can be faster. | Is there repeated work I can cache? A loop I can replace with a hash map or a pointer? |

!!! tip "In an interview, talk through every step"
    The interviewer is grading your **process** as much as your final code. Saying "Let me first make sure I understand… my brute force would be O(n²)… I think a hash map gets this to O(n)" earns marks even before the code works.

## Step 1 in detail: Understand

Most wrong answers come from solving the wrong problem. Before anything else:

1. **Restate it.** "So I get a list of integers and a target, and I must return the *indices* (not the values) of two numbers that add up to the target."
2. **Ask about the input.** Can it be empty? Sorted? Can numbers be negative? Are there duplicates? How big can it get?
3. **Ask about the output.** Return or print? Indices or values? Any order? What if there's no answer?
4. **Work examples by hand.** One normal example, one tiny example, one tricky example.

<div class="dg">
<div class="dg-title">Three examples you should always write down</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">normal</span><span class="bx c-blue"><code>[2, 7, 11, 15]</code>, target 9<small>→ [0, 1]</small></span><small>shows the happy path</small></div>
<div class="dg-col"><span class="dg-label">tiny</span><span class="bx c-yellow"><code>[3, 3]</code>, target 6<small>→ [0, 1]</small></span><small>duplicates! can't use the same index twice</small></div>
<div class="dg-col"><span class="dg-label">tricky</span><span class="bx c-red"><code>[-1, 4, 5]</code>, target 3<small>→ [0, 1]</small></span><small>negatives, answer not next to each other</small></div>
</div>
<div class="dg-cap">The tiny and tricky examples are where bugs hide. Writing them before coding means your code is designed to handle them, instead of patched afterwards.</div>
</div>

### Constraints tell you the target Big-O

The size limits in a problem statement are a huge hint. Platforms allow roughly **10⁸ simple operations per second**, so the size of `n` tells you how fast your solution must be:

| If n is up to… | You can afford… | Typical patterns |
|---|---|---|
| 10 | O(n!) | try every permutation (backtracking) |
| 20 | O(2ⁿ) | try every subset (backtracking, bitmasks) |
| 500 | O(n³) | three nested loops, interval DP |
| 5,000 | O(n²) | two nested loops, 2-D DP |
| 10⁵ – 10⁶ | O(n log n) or O(n) | sorting, heap, two pointers, sliding window, hash map, binary search |
| 10⁹ or more | O(log n) or O(1) | binary search, maths formula |

<div class="dg">
<div class="dg-title">Read the constraint, pick the speed limit</div>
<div class="dg-row">
<span class="bx c-red">n ≤ 20<small>exponential is OK</small></span><span class="ar"></span>
<span class="bx c-yellow">n ≤ 5,000<small>O(n²) is OK</small></span><span class="ar"></span>
<span class="bx c-blue">n ≤ 10⁵<small>need O(n log n)</small></span><span class="ar"></span>
<span class="bx c-green">n ≤ 10⁹<small>need O(log n)</small></span>
</div>
<div class="dg-cap">The bigger n gets, the cleverer the solution must be. If n is only 20, don't waste time optimising: brute force is the intended answer.</div>
</div>

## Step 2 & 3: Start with brute force, then optimise

Always find **a** correct solution first, even if it's slow. A slow correct answer beats a fast wrong one, and the brute force often shows you where the waste is.

Then look for waste using **B-U-D**:

- **B**ottleneck: which step dominates the running time?
- **U**nnecessary work: are you computing something you never use?
- **D**uplicated work: are you computing the same thing again and again?

<div class="walk" data-title="Two Sum: from brute force to optimal, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Brute force<small>check every pair (i, j)</small></span><span class="ar"></span><span class="bx c-red">O(n²)<small>10⁵ items → 10¹⁰ checks: too slow</small></span></div></div>
<p class="say" markdown="1">Start with the obvious: two loops, test every pair. It's correct, so now we have something to improve.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">for i…</span><span class="ar hot">bottleneck</span><span class="bx c-red">for j… "is target − nums[i] somewhere?"</span></div></div>
<p class="say" markdown="1">**B**ottleneck: the inner loop. For each number it scans the whole list asking one question: *"have I got the partner `target − x`?"*</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">scan a list<small>O(n) per question</small></span><span class="ar hot">swap the data structure</span><span class="bx c-green">look up in a dict<small>O(1) per question</small></span></div></div>
<p class="say" markdown="1">"Is X in here?" is exactly what a **hash map** answers in O(1). Swapping the data structure removes the inner loop.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">x = 7</span><span class="ar">need 9 − 7 = 2</span><span class="bx c-green">seen = {2: 0}<small>found it at index 0</small></span><span class="ar"></span><span class="bx c-green">[0, 1]</span></div></div>
<p class="say" markdown="1">Walk the list once. For each `x`, check whether its partner is already in `seen`; if not, store `x`. One pass: **O(n) time, O(n) space**.</p>
</div>
</div>

```python
# Brute force: O(n²) time, O(1) space
def two_sum_slow(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []

# Optimised: O(n) time, O(n) space
def two_sum(nums, target):
    seen = {}                       # value -> index
    for i, x in enumerate(nums):
        need = target - x
        if need in seen:
            return [seen[need], i]
        seen[x] = i
    return []
```

!!! note "The four classic optimisation moves"
    1. **Trade space for time**: store things in a set/dict so lookups are O(1).
    2. **Sort first**: sorting (O(n log n)) unlocks two pointers, binary search and greedy.
    3. **Don't recompute**: keep a running total (prefix sum, sliding window) or cache results (memoisation, DP).
    4. **Throw away half**: if you can discard half the options each step, you get O(log n) (binary search).

## Step 4: Implement cleanly

Write the plan as comments first, then fill each one in:

```python
def solve(nums):
    # 1. handle empty input
    # 2. sort the numbers
    # 3. walk with two pointers, keeping the best answer
    # 4. return the best answer
    ...
```

Good habits that save you from bugs:

- **Meaningful names**: `left`, `right`, `window_sum`, not `a`, `b`, `x2`.
- **Small helpers**: `def is_valid(r, c):` beats a 4-condition `if` repeated three times.
- **Return early** for edge cases (`if not nums: return 0`).
- **Don't optimise while writing**: get it correct, then improve.

## Step 5: Review with a dry run and edge cases

Trace your code on paper with a small input, writing down each variable after each line, exactly like the step-through diagrams on this site. Then run through this checklist:

<div class="dg">
<div class="dg-title">Edge-case checklist (try every one that applies)</div>
<div class="dg-row">
<span class="bx c-red">empty<small>[] or ""</small></span>
<span class="bx c-red">one item<small>[5]</small></span>
<span class="bx c-yellow">all the same<small>[2, 2, 2]</small></span>
<span class="bx c-yellow">negatives / zero<small>[-3, 0, 4]</small></span>
<span class="bx c-blue">already sorted / reverse sorted</span>
<span class="bx c-blue">no valid answer</span>
<span class="bx c-purple">very large n<small>will it time out?</small></span>
<span class="bx c-purple">off-by-one<small>first and last index</small></span>
</div>
<div class="dg-cap">Most "wrong answer" submissions fail on the red and yellow ones. Most "time limit exceeded" ones fail on the purple one.</div>
</div>

## Step 6: Evaluate (Big-O and "can it be better?")

State the time and space complexity out loud. Then compare with the speed limit from the constraints table. If you're above it, go back to **Match** and look for a faster pattern. A useful rule of thumb:

- O(n²) with a "search inside a loop" → try a **hash map** or **sorting + two pointers**.
- Recomputing sums of ranges → try **prefix sums** or a **sliding window**.
- Recursion that solves the same sub-problem repeatedly → add **memoisation** (that's DP).
- Searching a sorted range or a "yes/no flips once" answer → **binary search**.

## When you're stuck: the unstuck playbook

<div class="dg">
<div class="dg-title">Stuck? Try these in order</div>
<div class="dg-col">
<span class="bx c-blue wide">1. Solve a smaller version<small>n = 1, 2, 3 by hand. What do you notice?</small></span><span class="ar ar-down"></span>
<span class="bx c-blue wide">2. Simplify, then generalise<small>no duplicates? only positives? solve that first</small></span><span class="ar ar-down"></span>
<span class="bx c-purple wide">3. Draw it<small>array cells, pointers, a tree, a grid</small></span><span class="ar ar-down"></span>
<span class="bx c-purple wide">4. Think backwards<small>start from the answer: what must be true just before it?</small></span><span class="ar ar-down"></span>
<span class="bx c-yellow wide">5. Run through the pattern list<small>"could a hash map / two pointers / heap… help?"</small></span><span class="ar ar-down"></span>
<span class="bx c-green wide">6. Ask for (or read) a hint<small>then close it and solve it yourself</small></span>
</div>
<div class="dg-cap">Step 5 is the topic of the next three lessons. Most "aha" moments come from steps 1 and 3: actually writing examples down and drawing them.</div>
</div>

## A full worked example

**Problem:** *Given a list of daily sales, return the largest total from any 3 consecutive days.* (n up to 10⁵.)

<div class="walk" data-title="Applying U-M-P-I-R-E to 'best 3-day sales'" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">U</span><div class="cells"><span data-i="0">2</span><span data-i="1">1</span><span data-i="2">5</span><span data-i="3">1</span><span data-i="4">3</span><span data-i="5">2</span></div><span class="ar"></span><span class="bx c-grey">answer 9 (5+1+3)</span></div></div>
<p class="say" markdown="1">**Understand.** Input: a list of numbers. Output: one number. "Consecutive" means a contiguous block. By hand: 2+1+5=8, 1+5+1=7, 5+1+3=**9**, 1+3+2=6. Edge case: fewer than 3 days?</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">M</span><span class="bx c-ghost">"contiguous block" + "fixed size k"</span><span class="ar hot">matches</span><span class="bx c-green">sliding window</span></div></div>
<p class="say" markdown="1">**Match.** Keywords *contiguous* and *fixed length 3* point straight to the **sliding window** pattern. n = 10⁵ means we need about O(n).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col left"><span class="bx c-yellow wide">1. sum the first 3 days</span><span class="bx c-yellow wide">2. slide: add the new day, drop the oldest</span><span class="bx c-yellow wide">3. keep the best sum</span></div></div>
<p class="say" markdown="1">**Plan** in plain English before any code. Check it on the hand example: 8 → 7 → 9 → 6, best 9. ✔</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">I</span><span class="bx c-red">R: [] → crash?</span><span class="ar"></span><span class="bx c-green">add <code>if len(sales) &lt; k</code></span><span class="bx c-grey">E: O(n) time, O(1) space</span></div></div>
<p class="say" markdown="1">**Implement, Review, Evaluate.** The dry run passes, the empty-list edge case needs a guard, and O(n) fits n = 10⁵ easily. Done.</p>
</div>
</div>

```python
def best_k_day_sales(sales: list[int], k: int = 3) -> int:
    if len(sales) < k:                 # edge case found during Review
        return sum(sales)
    window = sum(sales[:k])            # step 1
    best = window
    for i in range(k, len(sales)):     # step 2: slide
        window += sales[i] - sales[i - k]
        best = max(best, window)       # step 3
    return best

best_k_day_sales([2, 1, 5, 1, 3, 2])   # 9
```

<div class="viz" data-viz="sliding-window"></div>

<div class="keyidea" markdown="1">
Understand → Match → Plan → Implement → Review → Evaluate. Write examples by hand, let the **constraints** tell you the target Big-O, get a **brute force** first, then remove the Bottleneck, Unnecessary and Duplicated work.
</div>

<!-- selfcontained -->
## Worked example: step 5 (Review) is a dry run

The most skipped step is **R**eview: tracing your code by hand on a small input *before* saying "done". This player is exactly that dry run. Problem: *return the length of the longest run of equal consecutive characters* (`"aabbbc"` → 3). Our first draft has a classic bug. Step through and spot where `best` goes wrong.

<!-- trace: Dry-running a first draft (it has a bug!)
def longest_run(s):
    best, cur = 0, 1
    for i in range(1, len(s)):
        if s[i] == s[i - 1]:
            cur += 1                       #> Same as the previous character: run length cur = {cur}.
        else:
            best = max(best, cur)          #> The run ended, so record it: best = {best}.
            cur = 1
    return best                            #> BUG: the last run is never recorded if the string ends inside it.
print(longest_run("abccc"))                #> Expected 3 ("ccc"), but the draft returned 1. The dry run caught it.
-->
<div class="viz" data-viz="trace" data-title="Dry-running a first draft (it has a bug!)" data-trace="{&quot;code&quot;:[&quot;def longest_run(s):&quot;,&quot;    best, cur = 0, 1&quot;,&quot;    for i in range(1, len(s)):&quot;,&quot;        if s[i] == s[i - 1]:&quot;,&quot;            cur += 1&quot;,&quot;        else:&quot;,&quot;            best = max(best, cur)&quot;,&quot;            cur = 1&quot;,&quot;    return best&quot;,&quot;print(longest_run(\&quot;abccc\&quot;))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;longest_run&quot;,&quot;function longest_run()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the function longest_run(). Nothing inside it runs yet: Python only remembers it under the name longest_run.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling longest_run(). A new frame is created with its own variables: s = &#x27;abccc&#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;new&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `best, cur = 0, 1`. Now best = 0, cur = 1.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. i = 1.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `s[i] == s[i - 1]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The run ended, so record it: best = 1.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 ran: `cur = 1`.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. i = 2.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `s[i] == s[i - 1]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The run ended, so record it: best = 1.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 ran: `cur = 1`.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. i = 3.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `s[i] == s[i - 1]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Same as the previous character: run length cur = 2.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;2&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. i = 4.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;2&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `s[i] == s[i - 1]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Same as the previous character: run length cur = 3.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;3&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;3&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;BUG: the last run is never recorded if the string ends inside it.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;3&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;longest_run() returns 1 and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;longest_run&quot;,&quot;function longest_run()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;1&quot;],&quot;msg&quot;:&quot;Expected 3 (\&quot;ccc\&quot;), but the draft returned 1. The dry run caught it. It printed: 1&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;longest_run&quot;,&quot;function longest_run()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;1&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

The fix is one line: `return max(best, cur)`, plus a check for the empty string. Edge cases to always dry-run: **empty input, one item, all items equal, the answer at the very end, the answer at the very start.**

<!-- trace: The fixed version, checked on the edge case that broke it
def longest_run(s):
    if not s:
        return 0
    best, cur = 0, 1
    for i in range(1, len(s)):
        if s[i] == s[i - 1]:
            cur += 1
        else:
            best = max(best, cur)
            cur = 1
    return max(best, cur)                  #> Record the final run too: max({best}, {cur}).
print(longest_run("abccc"), longest_run(""), longest_run("z"))
-->
<div class="viz" data-viz="trace" data-title="The fixed version, checked on the edge case that broke it" data-trace="{&quot;code&quot;:[&quot;def longest_run(s):&quot;,&quot;    if not s:&quot;,&quot;        return 0&quot;,&quot;    best, cur = 0, 1&quot;,&quot;    for i in range(1, len(s)):&quot;,&quot;        if s[i] == s[i - 1]:&quot;,&quot;            cur += 1&quot;,&quot;        else:&quot;,&quot;            best = max(best, cur)&quot;,&quot;            cur = 1&quot;,&quot;    return max(best, cur)&quot;,&quot;print(longest_run(\&quot;abccc\&quot;), longest_run(\&quot;\&quot;), longest_run(\&quot;z\&quot;))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;longest_run&quot;,&quot;function longest_run()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the function longest_run(). Nothing inside it runs yet: Python only remembers it under the name longest_run.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling longest_run(). A new frame is created with its own variables: s = &#x27;abccc&#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 checks `not s`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;new&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `best, cur = 0, 1`. Now best = 0, cur = 1.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. i = 1.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `s[i] == s[i - 1]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `best = max(best, cur)`. Now best = 1.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 ran: `cur = 1`.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. i = 2.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `s[i] == s[i - 1]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `best = max(best, cur)`.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 ran: `cur = 1`.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. i = 3.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `s[i] == s[i - 1]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `cur += 1`. Now cur = 2.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;2&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. i = 4.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;2&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `s[i] == s[i - 1]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `cur += 1`. Now cur = 3.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;3&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;3&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Record the final run too: max(1, 3).&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abccc&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;3&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;longest_run() returns 3 and its frame is thrown away.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling longest_run(). A new frame is created with its own variables: s = &#x27;&#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 checks `not s`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;longest_run() returns 0 and its frame is thrown away.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;z&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling longest_run(). A new frame is created with its own variables: s = &#x27;z&#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;z&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 checks `not s`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;z&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;changed&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `best, cur = 0, 1`. Now best = 0, cur = 1.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;z&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;z&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Record the final run too: max(0, 1).&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;z&#x27;&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;longest_run()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;longest_run() returns 1 and its frame is thrown away.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;longest_run&quot;,&quot;function longest_run()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;3 0 1&quot;],&quot;msg&quot;:&quot;Line 12 ran: `print(longest_run(\&quot;abccc\&quot;), longest_run(\&quot;\&quot;), longest_run(\&quot;z\&quot;))`. It printed: 3 0 1&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;longest_run&quot;,&quot;function longest_run()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;3 0 1&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

## Common mistakes (and how to fix them)

**1. Coding before understanding.** Restate the problem in your own words and solve 2 examples by hand first. Ask about input size, empty input, duplicates, negatives.

**2. Jumping to the clever solution.** Say the brute force first (and its Big-O). It proves you understand the problem and gives you something to optimise.

**3. Silent coding.** In interviews, talk: "I'll use a dict from value to index because lookups are O(1)."

**4. Not dry-running.** Trace your code on a tiny input, line by line, like the player above. It catches off-by-one and "forgot the last item" bugs.

**5. Forgetting edge cases.** Empty, single item, all same, very large values, the answer at the start or end.

**6. Not stating complexity.** Always finish with "O(n) time, O(n) extra space because of the dict."

## Practice

Use the full U-M-P-I-R-E method on each one: write your examples and plan *before* coding.

<div class="q" markdown="1">
#### 1. Contains Duplicate <span class="tag easy">Easy</span>
[LeetCode 217](https://leetcode.com/problems/contains-duplicate/). Start with the O(n²) brute force, then remove the bottleneck.

<details class="solution" markdown="1"><summary>Show solution</summary>

Brute force compares every pair (O(n²)). The bottleneck is "have I seen this before?", which a set answers in O(1).

```python
def contains_duplicate(nums: list[int]) -> bool:
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False
```

O(n) time, O(n) space. (One-liner: `len(set(nums)) != len(nums)`.)
</details>
</div>

<div class="q" markdown="1">
#### 2. Missing Number <span class="tag easy">Easy</span>
[LeetCode 268](https://leetcode.com/problems/missing-number/). Try the "simplify" trick: what would the sum be if nothing were missing?

<details class="solution" markdown="1"><summary>Show solution</summary>

The numbers 0..n add up to `n * (n + 1) // 2`. Whatever is missing is the difference.

```python
def missing_number(nums: list[int]) -> int:
    n = len(nums)
    return n * (n + 1) // 2 - sum(nums)
```

O(n) time, O(1) space. A good example of "think about the answer, not the search".
</details>
</div>

<div class="q" markdown="1">
#### 3. Best Time to Buy and Sell Stock <span class="tag easy">Easy</span>
[LeetCode 121](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/). Brute force tries every (buy, sell) pair. What is the duplicated work?

<details class="solution" markdown="1"><summary>Show solution</summary>

For each sell day, the brute force rescans all earlier days to find the cheapest buy. Instead, **remember the cheapest price so far**.

```python
def max_profit(prices: list[int]) -> int:
    cheapest, best = float("inf"), 0
    for p in prices:
        cheapest = min(cheapest, p)
        best = max(best, p - cheapest)
    return best
```

O(n) time, O(1) space.
</details>
</div>

<div class="q" markdown="1">
#### 4. Product of Array Except Self <span class="tag medium">Medium</span>
[LeetCode 238](https://leetcode.com/problems/product-of-array-except-self/). No division allowed. Draw the array and ask what's on the left and right of each item.

<details class="solution" markdown="1"><summary>Show solution</summary>

Drawing it shows the answer at `i` = (product of everything left of `i`) × (product of everything right of `i`). Two passes build both.

```python
def product_except_self(nums: list[int]) -> list[int]:
    n = len(nums)
    out = [1] * n
    left = 1
    for i in range(n):              # products of everything to the left
        out[i] = left
        left *= nums[i]
    right = 1
    for i in range(n - 1, -1, -1):  # times products of everything to the right
        out[i] *= right
        right *= nums[i]
    return out
```

O(n) time, O(1) extra space (the output doesn't count).
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. For each one, **write the steps down first** (restate, example, brute force, improve, test), then code. Open the hint if you're stuck, and the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Restate, then solve <span class="tag easy">Easy</span>

Meera asks: "Which day this week had sales closest to our ₹50,000 target?" `week = {"Mon": 41000, "Tue": 52500, "Wed": 49000, "Thu": 61000, "Fri": 47500}`. Restate it as a precise question, then solve it. Ties go to the earlier day.

<details class="hint" markdown="1"><summary>Hint</summary>

Restated: "return the key whose value has the smallest **absolute difference** from 50,000". `min(..., key=...)` keeps the first item among ties.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
week = {"Mon": 41000, "Tue": 52500, "Wed": 49000, "Thu": 61000, "Fri": 47500}
closest = min(week, key=lambda day: abs(week[day] - 50000))
assert closest == "Wed"
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Brute force first, then improve <span class="tag medium">Medium</span>

"Find the longest run of consecutive days where sales went **up** every day." `sales = [5, 6, 3, 4, 7, 9, 2, 8]` → the run `3, 4, 7, 9` has length 4. Write the O(n²) brute force (try every start), then an O(n) version, and check they agree on random data.

<details class="hint" markdown="1"><summary>Hint</summary>

Brute force: for each start, walk forward while it keeps rising. Improvement: one pass with a counter that grows while `sales[i] > sales[i-1]` and resets to 1 otherwise.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import random

def longest_rise_brute(s):
    best = 0
    for i in range(len(s)):
        j = i
        while j + 1 < len(s) and s[j + 1] > s[j]:
            j += 1
        best = max(best, j - i + 1)
    return best

def longest_rise(s):
    if not s:
        return 0
    best = run = 1
    for i in range(1, len(s)):
        run = run + 1 if s[i] > s[i - 1] else 1
        best = max(best, run)
    return best

assert longest_rise([5, 6, 3, 4, 7, 9, 2, 8]) == 4
for _ in range(200):                                   # test against the brute force
    data = [random.randint(0, 9) for _ in range(random.randint(0, 15))]
    assert longest_rise(data) == longest_rise_brute(data)
```

Keeping the brute force around as a **checker** for the fast version is one of the most useful habits you can build.
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Edge cases first <span class="tag hard">Hard</span>

Write `split_bill(total, people)` that splits a bill in **paise** so the shares differ by at most 1 paisa and add up exactly to the total (e.g. ₹100.00 among 3 → `[3334, 3333, 3333]`). Before coding, list the edge cases: 0 people, 1 person, total of 0, total smaller than people.

<details class="hint" markdown="1"><summary>Hint</summary>

Work in integers (paise) to avoid float rounding. `base, extra = divmod(total, people)`: the first `extra` people pay `base + 1`. Decide what 0 people should do: raising `ValueError` is clearer than returning `[]`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def split_bill(total_paise: int, people: int) -> list[int]:
    if people <= 0:
        raise ValueError("need at least one person")
    base, extra = divmod(total_paise, people)
    return [base + 1] * extra + [base] * (people - extra)

assert split_bill(10000, 3) == [3334, 3333, 3333]
assert split_bill(10000, 1) == [10000]
assert split_bill(0, 4) == [0, 0, 0, 0]
assert split_bill(2, 3) == [1, 1, 0]
assert sum(split_bill(99999, 7)) == 99999
try:
    split_bill(100, 0); assert False
except ValueError:
    pass
```
</details>
</div>
<!-- /missions -->

## Recap

- Use the same six steps on every problem: **U**nderstand, **M**atch, **P**lan, **I**mplement, **R**eview, **E**valuate.
- Solve two small examples by hand before you write any code.
- Say the brute force and its Big-O first, then improve it.
- Dry-run your code line by line on tiny inputs and edge cases (empty, one item, the answer at the very end).
- Finish every answer with its time and space complexity.
