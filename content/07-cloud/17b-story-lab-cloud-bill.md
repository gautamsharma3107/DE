---
title: "Story lab: the cloud bill that doubled"
group: Architecture & practice
time: 70 min
---

# Story lab: the cloud bill that doubled

KiranaKart's founder forwards you an email from Azure with one line added: **"Why is our cloud bill going up? And who gave the intern admin?"** You have two exports to work with: the Azure **Cost Management** export for the first two weeks of January, and the **Fabric Capacity Metrics** data for Monday 12 January (the day the dashboards were slow). Plus a list of everyone's role in the Fabric workspaces. Time to play cloud detective with SQL.

!!! tip "In plain words"
    In the cloud you pay for what you switch on, and anyone with enough permission can switch
    things on. So a data engineer has to answer three questions often: **where is the money
    going**, **is our Fabric capacity big enough (or too big)**, and **does everyone have only
    the access they need**. All three are just data. This lab answers them with SQL on exports
    you can download from Azure and Fabric.

<div class="walk" data-title="Play the flow: from a scary bill to three fixes" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Export the data</span><span class="ar"></span><span class="bx c-ghost">2. Break cost down</span><span class="ar"></span><span class="bx c-ghost">3. Find the jump</span><span class="ar"></span><span class="bx c-ghost">4. Check capacity</span><span class="ar"></span><span class="bx c-ghost">5. Review access</span></div><div class="dg-row"><span class="bx c-ghost left">Cost Management → Exports (daily CSV to a storage account), Capacity Metrics app, workspace "Manage access"</span></div></div>
<p class="say" markdown="1">Land the exports in OneLake (a shortcut to the storage account works) and query them like any table.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Export the data</span><span class="ar hot"></span><span class="bx c-yellow">2. Break cost down</span><span class="ar"></span><span class="bx c-ghost">3. Find the jump</span><span class="ar"></span><span class="bx c-ghost">4. Check capacity</span><span class="ar"></span><span class="bx c-ghost">5. Review access</span></div><div class="dg-row"><span class="bx c-ghost left">By service, by environment tag, by resource group. Untagged spend is a red flag.</span></div></div>
<p class="say" markdown="1">You can't fix what you can't attribute to someone.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Export the data</span><span class="ar"></span><span class="bx c-green">2. Break cost down</span><span class="ar hot"></span><span class="bx c-yellow">3. Find the jump</span><span class="ar"></span><span class="bx c-ghost">4. Check capacity</span><span class="ar"></span><span class="bx c-ghost">5. Review access</span></div><div class="dg-row"><span class="bx c-ghost left">Day-over-day change shows <b>when</b> it started; the breakdown that day shows <b>what</b>.</span></div></div>
<p class="say" markdown="1">A step change usually means something new was switched on.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Export the data</span><span class="ar"></span><span class="bx c-green">2. Break cost down</span><span class="ar"></span><span class="bx c-green">3. Find the jump</span><span class="ar hot"></span><span class="bx c-yellow">4. Check capacity</span><span class="ar"></span><span class="bx c-ghost">5. Review access</span></div><div class="dg-row"><span class="bx c-ghost left">F8 = 8 capacity units = 28,800 CU-seconds per hour. Over that, Fabric smooths, then throttles.</span></div></div>
<p class="say" markdown="1">Slow dashboards are often a capacity problem, not a Power BI problem.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Export the data</span><span class="ar"></span><span class="bx c-green">2. Break cost down</span><span class="ar"></span><span class="bx c-green">3. Find the jump</span><span class="ar"></span><span class="bx c-green">4. Check capacity</span><span class="ar hot"></span><span class="bx c-yellow">5. Review access</span></div><div class="dg-row"><span class="bx c-ghost left">Groups instead of people, no guest writers in prod, service principals only where automation needs them.</span></div></div>
<p class="say" markdown="1">Least privilege: everyone gets the smallest role that lets them do their job.</p>
</div>
</div>

<div class="dg">
<div class="dg-title">The three exports</div>
<div class="dg-row"><span class="bx c-yellow">cloud_costs<small>usage_date, service, resource_group, env_tag, cost_inr (made-up prices)</small></span><span class="bx c-blue">capacity_usage<small>hour_start, workspace, item_type, item_name, cu_seconds (F8)</small></span><span class="bx c-purple">role_assignments<small>principal, principal_type, role, workspace</small></span></div>
</div>

<div class="sqlplay" data-db="lab">SELECT * FROM cloud_costs WHERE usage_date = '2026-01-05';</div>

## Case 1: where does the money go?

<div class="q" markdown="1">
#### Mission 1. Cost by service <span class="tag easy">Easy</span>
Total cost per service for the two weeks, biggest first, with each service's share in percent.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT service,
       ROUND(SUM(cost_inr)) AS cost_inr,
       ROUND(100.0 * SUM(cost_inr) / SUM(SUM(cost_inr)) OVER (), 1) AS pct
FROM cloud_costs
GROUP BY service
ORDER BY cost_inr DESC;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>service</th><th>cost_inr</th><th>pct</th></tr><tr><td>Fabric capacity</td><td>53960</td><td>75.4</td></tr><tr><td>Virtual machine</td><td>9600</td><td>13.4</td></tr><tr><td>Storage (ADLS Gen2)</td><td>4896</td><td>6.8</td></tr><tr><td>Event Hubs</td><td>3052</td><td>4.3</td></tr><tr><td>Key Vault</td><td>61</td><td>0.1</td></tr></table></div><div class="dg-cap">5 rows</div></div>

Fabric capacity is about three quarters of the bill, as it is for most Fabric shops: storage is cheap, compute is not. So the biggest savings are always about **capacity size and running hours**.
</details>
</div>

<div class="q" markdown="1">
#### Mission 2. Who owns the untagged spend? <span class="tag easy">Easy</span>
KiranaKart's policy says every resource has an `env` tag. Find all spend with no tag, by resource group and service.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT resource_group, service, MIN(usage_date) AS first_seen, ROUND(SUM(cost_inr)) AS cost_inr
FROM cloud_costs
WHERE env_tag IS NULL
GROUP BY resource_group, service;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>resource_group</th><th>service</th><th>first_seen</th><th>cost_inr</th></tr><tr><td>rg-sandbox</td><td>Virtual machine</td><td>2026-01-05</td><td>9600</td></tr></table></div><div class="dg-cap">1 row</div></div>

A virtual machine in `rg-sandbox`, running since 5 January, owned by nobody. Untagged = unowned = never switched off. The fix is a guardrail, not a reminder: an **Azure Policy** that denies (or flags) resources without an `env` tag, and tags applied by Terraform:

```hcl
resource "azurerm_resource_group" "sandbox" {
  name     = "rg-sandbox"
  location = "centralindia"
  tags     = { env = "sandbox", owner = "data-team", expires = "2026-01-31" }
}
```
</details>
</div>

<div class="q" markdown="1">
#### Mission 3. Risky access, quick scan <span class="tag easy">Easy</span>
List role assignments that break KiranaKart's access rules: **individual users** with Admin, any **guest** with more than Viewer, and anyone with **Member** or **Admin** in prod who isn't a group or the CI/CD service principal.

<div class="sqlplay" data-db="lab">SELECT * FROM role_assignments ORDER BY workspace, role;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT principal, principal_type, role, workspace
FROM role_assignments
WHERE (principal_type = 'User' AND role = 'Admin')
   OR (principal_type = 'Guest user' AND role <> 'Viewer')
   OR (workspace = 'ws-kk-prod' AND role IN ('Admin', 'Member')
       AND principal_type NOT IN ('Group') AND principal <> 'spn-kk-cicd')
ORDER BY workspace, principal;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>principal</th><th>principal_type</th><th>role</th><th>workspace</th></tr><tr><td>gautam@kirana.example</td><td>User</td><td>Admin</td><td>ws-kk-prod</td></tr><tr><td>intern1@kirana.example</td><td>User</td><td>Member</td><td>ws-kk-prod</td></tr><tr><td>priya@kirana.example</td><td>User</td><td>Admin</td><td>ws-kk-prod</td></tr><tr><td>vendor@agency.example</td><td>Guest user</td><td>Contributor</td><td>ws-kk-prod</td></tr></table></div><div class="dg-cap">4 rows</div></div>

Four findings: two people are prod Admins directly, the intern is a prod Member (Members can share items and add people), and an agency guest can write to prod. Fixes: put people in Entra ID **groups** and give the group the role, keep prod Admin to a small "platform admins" group, make the intern a Contributor in **dev**, and give the vendor Viewer or a separate workspace.
</details>
</div>

## Case 2: when did it go up, and why?

<div class="q" markdown="1">
#### Mission 4. Find the step change <span class="tag medium">Medium</span>
Daily total cost, the previous day's total, and the change. Which day did cost jump, and which two days did it drop?

<details class="hint" markdown="1"><summary>Hint</summary>

Group by day first, then `LAG(total) OVER (ORDER BY usage_date)`. Show only days where the change is bigger than ₹500 either way.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH daily AS (
  SELECT usage_date, SUM(cost_inr) AS total FROM cloud_costs GROUP BY usage_date
), diffs AS (
  SELECT usage_date, total, total - LAG(total) OVER (ORDER BY usage_date) AS change
  FROM daily
)
SELECT usage_date, ROUND(total) AS total, ROUND(change) AS change
FROM diffs
WHERE ABS(change) > 500
ORDER BY usage_date;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>usage_date</th><th>total</th><th>change</th></tr><tr><td>2026-01-05</td><td>5775</td><td>966</td></tr><tr><td>2026-01-10</td><td>2975</td><td>-2830</td></tr><tr><td>2026-01-12</td><td>5813</td><td>2839</td></tr></table></div><div class="dg-cap">3 rows</div></div>

**5 Jan** up about ₹960 a day: the sandbox VM. **10 Jan** down about ₹2,840: someone paused the prod capacity on Saturday and Sunday, and **12 Jan** it came back. Pausing prod saved money but nobody told the business, and Monday's dashboards were cold. A cost change always has a story; your job is to find it before the founder does.
</details>
</div>

<div class="q" markdown="1">
#### Mission 5. What would pausing dev save? <span class="tag medium">Medium</span>
The dev capacity runs 24 hours a day, 7 days a week. The team only works 9 AM to 9 PM on weekdays. Fabric capacities bill per second while running, so a paused capacity costs nothing. Estimate the saving for these two weeks if dev ran only during working hours.

<details class="hint" markdown="1"><summary>Hint</summary>

Daily dev cost × (hours needed / 24) on weekdays, 0 on weekends. SQLite's `strftime('%w', usage_date)` gives 0 for Sunday and 6 for Saturday.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT ROUND(SUM(cost_inr)) AS dev_cost_now,
       ROUND(SUM(CASE WHEN strftime('%w', usage_date) IN ('0', '6') THEN 0
                      ELSE cost_inr * 12.0 / 24 END)) AS dev_cost_if_paused,
       ROUND(SUM(cost_inr) - SUM(CASE WHEN strftime('%w', usage_date) IN ('0', '6') THEN 0
                      ELSE cost_inr * 12.0 / 24 END)) AS saving
FROM cloud_costs
WHERE service = 'Fabric capacity' AND env_tag = 'dev';</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>dev_cost_now</th><th>dev_cost_if_paused</th><th>saving</th></tr><tr><td>19880</td><td>7100</td><td>12780</td></tr></table></div><div class="dg-cap">1 row</div></div>

About 64% of dev's cost saved. You'd automate it with an Azure Automation runbook or a Logic App calling the capacity's **suspend/resume** API on a schedule (or a Terraform-managed schedule), never with "remember to pause it". Don't do this to prod: scheduled refreshes and pipelines fail while the capacity is paused. For prod, the levers are the right SKU size and a **reservation** (a 1-year commitment is much cheaper than pay-as-you-go).
</details>
</div>

<div class="q" markdown="1">
#### Mission 6. How full was the capacity on Monday? <span class="tag medium">Medium</span>
The capacity is an **F8**: 8 CU × 3,600 s = **28,800 CU-seconds per hour**. Show each hour's total and its utilisation %, and flag hours over 80% and over 100%.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT hour_start,
       SUM(cu_seconds) AS cu_seconds,
       ROUND(100.0 * SUM(cu_seconds) / 28800) AS util_pct,
       CASE WHEN SUM(cu_seconds) > 28800 THEN 'OVER 100%'
            WHEN SUM(cu_seconds) > 0.8 * 28800 THEN 'over 80%' ELSE '' END AS flag
FROM capacity_usage
GROUP BY hour_start
HAVING SUM(cu_seconds) > 0.3 * 28800
ORDER BY hour_start;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>hour_start</th><th>cu_seconds</th><th>util_pct</th><th>flag</th></tr><tr><td>2026-01-12 08:00</td><td>10353</td><td>36</td><td></td></tr><tr><td>2026-01-12 09:00</td><td>10287</td><td>36</td><td></td></tr><tr><td>2026-01-12 10:00</td><td>31611</td><td>110</td><td>OVER 100%</td></tr><tr><td>2026-01-12 11:00</td><td>31903</td><td>111</td><td>OVER 100%</td></tr><tr><td>2026-01-12 12:00</td><td>10485</td><td>36</td><td></td></tr><tr><td>2026-01-12 13:00</td><td>10147</td><td>35</td><td></td></tr><tr><td>2026-01-12 14:00</td><td>10811</td><td>38</td><td></td></tr><tr><td>2026-01-12 15:00</td><td>10466</td><td>36</td><td></td></tr><tr><td>2026-01-12 16:00</td><td>10644</td><td>37</td><td></td></tr><tr><td>2026-01-12 17:00</td><td>10158</td><td>35</td><td></td></tr></table></div><div class="dg-cap">14 rows (first 10 shown)</div></div>

10:00 and 11:00 went over 100%. Fabric doesn't stop you at 100%; it **smooths**. Interactive work (report queries) is spread over at least 5 minutes, background work (pipelines, notebooks, refreshes) over 24 hours, and you "borrow" from future capacity. When the borrowed amount gets too big, **throttling** starts: first interactive requests are delayed (more than 10 minutes of future capacity used), then interactive requests are rejected (more than 60 minutes), then background jobs are rejected too (more than 24 hours). That's why Monday's dashboards were slow at 11 AM.
</details>
</div>

<div class="q" markdown="1">
#### Mission 7. Who used it? <span class="tag medium">Medium</span>
For the two peak hours, show each item's CU-seconds and share of the hour, biggest first.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT hour_start, item_type, item_name, cu_seconds,
       ROUND(100.0 * cu_seconds / SUM(cu_seconds) OVER (PARTITION BY hour_start)) AS pct_of_hour
FROM capacity_usage
WHERE hour_start IN ('2026-01-12 10:00', '2026-01-12 11:00')
ORDER BY hour_start, cu_seconds DESC;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>hour_start</th><th>item_type</th><th>item_name</th><th>cu_seconds</th><th>pct_of_hour</th></tr><tr><td>2026-01-12 10:00</td><td>Warehouse</td><td>wh_gold</td><td>24500</td><td>78</td></tr><tr><td>2026-01-12 10:00</td><td>Notebook</td><td>nb_silver_orders</td><td>4095</td><td>13</td></tr><tr><td>2026-01-12 10:00</td><td>Semantic model</td><td>sm_sales</td><td>2314</td><td>7</td></tr><tr><td>2026-01-12 10:00</td><td>Pipeline</td><td>pl_daily_orders</td><td>702</td><td>2</td></tr><tr><td>2026-01-12 11:00</td><td>Warehouse</td><td>wh_gold</td><td>24500</td><td>77</td></tr><tr><td>2026-01-12 11:00</td><td>Notebook</td><td>nb_silver_orders</td><td>4123</td><td>13</td></tr><tr><td>2026-01-12 11:00</td><td>Semantic model</td><td>sm_sales</td><td>2319</td><td>7</td></tr><tr><td>2026-01-12 11:00</td><td>Pipeline</td><td>pl_daily_orders</td><td>961</td><td>3</td></tr></table></div><div class="dg-cap">8 rows</div></div>

The **Warehouse** (`wh_gold`) used about three quarters of the capacity for two hours: a report query scanning the whole fact table. Before buying a bigger capacity, fix the query: in the Capacity Metrics app drill into the item, find the query in `queryinsights.exec_requests_history` in the warehouse, and add a pre-aggregated gold table, a better filter, or point the report at a Direct Lake model.
</details>
</div>

## Case 3: the hard questions

<div class="q" markdown="1">
#### Mission 8. Least-privilege review, as a report <span class="tag hard">Hard</span>
Turn Mission 3 into the report security asks for every quarter: **every** assignment, a `finding` (or `OK`), and a `recommended_role`. Rules: users and guests should never be Admin; guests get Viewer at most; in prod, only groups and service principals get roles, and Admin is only for `spn-kk-cicd`; dev is fine as long as rule 1 and 2 hold.

<details class="hint" markdown="1"><summary>Hint</summary>

One `CASE` for the finding and one for the recommendation, with the most serious rule first. Sort findings before OKs with `ORDER BY finding = 'OK'`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT principal, principal_type, workspace, role,
       CASE
         WHEN principal_type IN ('User', 'Guest user') AND role = 'Admin' THEN 'person is Admin'
         WHEN principal_type = 'Guest user' AND role <> 'Viewer' THEN 'guest can write'
         WHEN workspace = 'ws-kk-prod' AND principal_type = 'User' THEN 'direct user access in prod'
         WHEN workspace = 'ws-kk-prod' AND role = 'Admin' AND principal <> 'spn-kk-cicd' THEN 'too many prod admins'
         ELSE 'OK'
       END AS finding,
       CASE
         WHEN principal_type = 'Guest user' THEN 'Viewer'
         WHEN principal_type = 'User' THEN 'remove; add to a group'
         ELSE role
       END AS recommended_role
FROM role_assignments
ORDER BY finding = 'OK', workspace, principal;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>principal</th><th>principal_type</th><th>workspace</th><th>role</th><th>finding</th><th>recommended_role</th></tr><tr><td>gautam@kirana.example</td><td>User</td><td>ws-kk-prod</td><td>Admin</td><td>person is Admin</td><td>remove; add to a group</td></tr><tr><td>intern1@kirana.example</td><td>User</td><td>ws-kk-prod</td><td>Member</td><td>direct user access in prod</td><td>remove; add to a group</td></tr><tr><td>priya@kirana.example</td><td>User</td><td>ws-kk-prod</td><td>Admin</td><td>person is Admin</td><td>remove; add to a group</td></tr><tr><td>vendor@agency.example</td><td>Guest user</td><td>ws-kk-prod</td><td>Contributor</td><td>guest can write</td><td>Viewer</td></tr><tr><td>grp-kk-analysts</td><td>Group</td><td>ws-kk-dev</td><td>Contributor</td><td>OK</td><td>Contributor</td></tr><tr><td>grp-kk-data-engineers</td><td>Group</td><td>ws-kk-dev</td><td>Admin</td><td>OK</td><td>Admin</td></tr><tr><td>grp-kk-analysts</td><td>Group</td><td>ws-kk-prod</td><td>Viewer</td><td>OK</td><td>Viewer</td></tr><tr><td>grp-kk-data-engineers</td><td>Group</td><td>ws-kk-prod</td><td>Contributor</td><td>OK</td><td>Contributor</td></tr><tr><td>spn-kk-cicd</td><td>Service principal</td><td>ws-kk-prod</td><td>Admin</td><td>OK</td><td>Admin</td></tr><tr><td>spn-kk-report-embed</td><td>Service principal</td><td>ws-kk-prod</td><td>Viewer</td><td>OK</td><td>Viewer</td></tr></table></div><div class="dg-cap">10 rows</div></div>

Same data, but now it's an **auditable** report you can run every quarter and diff. In practice you pull assignments with the Fabric REST API (`GET /v1/workspaces/{id}/roleAssignments`) from a notebook into a lakehouse table, schedule it, and alert when a new finding appears. Combine it with **OneLake security** roles for row/folder-level access, and **Purview** for who can see sensitive data.
</details>
</div>

<div class="q" markdown="1">
#### Mission 9. Month-end forecast by environment <span class="tag hard">Hard</span>
The finance team needs a January forecast per environment tag (untagged shown as `untagged`). Use a **run-rate**: the average daily cost of the **last 7 days** in the data × 31. Compare it with what's been spent so far.

<details class="hint" markdown="1"><summary>Hint</summary>

`COALESCE(env_tag, 'untagged')`. Last 7 days: `usage_date > DATE((SELECT MAX(usage_date) FROM cloud_costs), '-7 days')`. Do it with conditional aggregation in one `GROUP BY`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH x AS (
  SELECT COALESCE(env_tag, 'untagged') AS env, usage_date, cost_inr,
         usage_date > DATE((SELECT MAX(usage_date) FROM cloud_costs), '-7 days') AS last7
  FROM cloud_costs
)
SELECT env,
       ROUND(SUM(cost_inr)) AS spent_so_far,
       ROUND(SUM(CASE WHEN last7 THEN cost_inr ELSE 0 END) / 7.0) AS daily_run_rate,
       ROUND(SUM(CASE WHEN last7 THEN cost_inr ELSE 0 END) / 7.0 * 31) AS january_forecast
FROM x
GROUP BY env
ORDER BY january_forecast DESC;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>env</th><th>spent_so_far</th><th>daily_run_rate</th><th>january_forecast</th></tr><tr><td>prod</td><td>42089</td><td>2622</td><td>81269</td></tr><tr><td>dev</td><td>19880</td><td>1420</td><td>44020</td></tr><tr><td>untagged</td><td>9600</td><td>960</td><td>29760</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Careful with run-rates: the last 7 days include the two **paused** prod days, so prod's forecast is a little low, and the sandbox VM's forecast assumes nobody deletes it. Always say what the forecast assumes. Azure **Budgets** with alerts at 80% and 100% (per resource group or tag) turn this into an email before the money is gone.
</details>
</div>

<div class="q" markdown="1">
#### Mission 10. Boss mission: could we use a smaller capacity? <span class="tag hard">Hard</span>
An F4 costs half of an F8 and gives 14,400 CU-seconds per hour. Suppose you fix the runaway warehouse query, so `wh_gold` in the two peak hours drops to its normal level (about 3,100). For each hour, compute the fixed total, then answer: how many hours would go over an **F4**, and over 80% of an F4? Would you downsize?

<details class="hint" markdown="1"><summary>Hint</summary>

`SUM(CASE WHEN item_name = 'wh_gold' AND hour_start IN (…) THEN 3100 ELSE cu_seconds END)` per hour. Then count hours with `> 14400` and `> 0.8 * 14400`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH fixed AS (
  SELECT hour_start,
         SUM(CASE WHEN item_name = 'wh_gold' AND hour_start IN ('2026-01-12 10:00', '2026-01-12 11:00')
                  THEN 3100 ELSE cu_seconds END) AS cu
  FROM capacity_usage
  GROUP BY hour_start
)
SELECT SUM(cu > 14400) AS hours_over_f4,
       SUM(cu > 0.8 * 14400) AS hours_over_80pct_f4,
       MAX(cu) AS peak_hour_cu,
       ROUND(100.0 * MAX(cu) / 14400) AS peak_pct_of_f4,
       ROUND(100.0 * AVG(cu) / 14400) AS avg_pct_of_f4
FROM fixed;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>hours_over_f4</th><th>hours_over_80pct_f4</th><th>peak_hour_cu</th><th>peak_pct_of_f4</th><th>avg_pct_of_f4</th></tr><tr><td>0</td><td>0</td><td>11399</td><td>79</td><td>55</td></tr></table></div><div class="dg-cap">1 row</div></div>

With the query fixed, the busiest hour uses under 80% of an F4 and the day averages well below it. Smoothing absorbs short peaks, so **an F4 would likely be enough**, halving the prod capacity bill. A good interview answer adds the caveats: check more than one day (month-end, Holi sales), keep headroom for growth, remember an F4 limits some features compared with F64 (for example, viewers without a Power BI Pro licence need F64 or larger), and you can scale the SKU up again in minutes if you were wrong.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Looking only at the monthly total | A step change on day 5 hides inside the sum | Plot daily cost by service and look for jumps |
| Resources without an `env` tag | Nobody owns the spend, so nobody turns it off | Require tags with Azure Policy at creation |
| Sizing the capacity on the average | Throttling at the 10–11 AM peak | Size (or reschedule jobs) for the peak hours |
| Individual users as workspace Admins | Access outlives the person; audits fail | Assign roles to groups; keep Admin small |

## Your score card

<div class="dg">
<div class="dg-title">Add up your points (Easy 1, Medium 2, Hard 3)</div>
<table class="dt">
<tr><th>Points</th><th>Level</th><th>Next step</th></tr>
<tr><td>0–6</td><td>Getting started</td><td>Re-read <a href="11-cost-monitoring.html">cost monitoring</a> and <a href="12-fabric-capacity-workspaces.html">Fabric capacity and workspaces</a>.</td></tr>
<tr><td>7–13</td><td>Can run a cost review</td><td>Redo Missions 6, 7 and 10 until you can explain smoothing and throttling without notes.</td></tr>
<tr><td>14–20</td><td class="hl-g">Interview-ready</td><td>Answer "our Fabric bill doubled, what do you do?" in 2 minutes using Cases 1 to 3.</td></tr>
</table>
</div>

## Recap

- **Export, then query**: Cost Management exports, the Capacity Metrics app and role assignments are just tables.
- Attribute every rupee: **tags** (enforced by Azure Policy and Terraform) make untagged spend visible and owned.
- Find **when** with day-over-day changes (`LAG`), **what** with the breakdown that day.
- Capacity: F-SKU × 3,600 = CU-seconds per hour. Over 100% is smoothed (5 min interactive, 24 h background) and then **throttled**. Fix runaway items before buying a bigger SKU.
- Pause **dev** outside working hours; right-size and reserve **prod**.
- Access: groups not people, no guest writers in prod, few admins, reviewed as a repeatable report.

<details markdown="1"><summary>Check yourself: dashboards were slow at 11 AM but the daily average utilisation was only about 34%. How?</summary>

Averages hide peaks. Two hours ran above 100% because one warehouse query used three quarters of the capacity. Smoothing spreads that load forward, so interactive requests were delayed. Look at the hourly (or 30-second) view, not the daily average.
</details>
