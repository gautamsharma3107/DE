---
title: "Azure DevOps pipelines and Fabric deployment (Dev → Test → Prod)"
group: CI/CD and testing
time: 85 min
---

# Azure DevOps pipelines and Fabric deployment (Dev → Test → Prod)

Many companies that use Microsoft Fabric also use **Azure DevOps**: *Azure Repos* for Git, *Azure Boards* for tickets, and *Azure Pipelines* for CI/CD. This lesson shows how to move Fabric items safely from **Dev → Test → Prod**, using:

1. **Fabric deployment pipelines**: Fabric's built-in, click-based promotion between workspaces.
2. **Azure Pipelines** (YAML): code-first CI/CD, often running the **fabric-cicd** library.
3. **Variable libraries / parameter files / deployment rules**: so each environment points at *its own* lakehouse, database and settings.


!!! tip "In plain words"
    Real teams keep at least three Fabric workspaces: **Dev** for building, **Test** for checking and **Prod** for users. Moving changes between them is called deployment. You can use Fabric's built-in **deployment pipelines** (click-based, with rules for connections) or a **Git-based** approach with Azure Pipelines or GitHub Actions using `fabric-cicd`. Either way, nobody edits Prod by hand.

## Why separate environments?

<div class="dg">
<div class="dg-title">Three workspaces, three purposes</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-yellow">sales-dev<small>engineers build and break things<br>sample or masked data</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">sales-test<small>same code, realistic data<br>testers &amp; business users validate</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">sales-prod<small>real users, real reports<br>nobody edits directly</small></span></div>
</div>
<div class="dg-cap">The same item definitions move left to right. Only configuration (which lakehouse, which source server, which schedule) differs per environment.</div>
</div>

## Option 1: Fabric deployment pipelines

A **deployment pipeline** is a Fabric item that links workspaces as **stages** (2 to 10 stages, default 3: Development, Test, Production). You **compare** stages, select items, and click **Deploy**.

<div class="walk" data-title="Promoting a notebook change with a deployment pipeline" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Development<small>sales-dev</small><br>nb_silver ✎ changed</span><span class="ar">≠ different</span><span class="bx c-purple">Test<small>sales-test</small></span><span class="ar">=</span><span class="bx c-green">Production<small>sales-prod</small></span></div></div>
<p class="say" markdown="1">You merged a PR, and the Dev workspace (connected to `main`) was updated from Git. The pipeline view shows Dev and Test are **different**: it lists `nb_silver` as changed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue left">Compare Dev ↔ Test<small>nb_silver: modified<br>pl_nightly: same<br>lh_sales: same</small></span></div></div>
<p class="say" markdown="1">**Compare** shows which items are new, modified or missing, and you can open a line-by-line diff of the definition. Select just `nb_silver` (selective deploy) or everything.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Development</span><span class="ar hot">Deploy</span><span class="bx c-purple">Test<small>rule: default lakehouse = lh_sales_test</small></span></div></div>
<p class="say" markdown="1">**Deploy** copies the definition into the paired item in Test. A **deployment rule** on the Test stage swaps the notebook's default lakehouse to `lh_sales_test`, so Test never writes into Dev's data.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Test ✓ validated</span><span class="ar hot">Deploy<br>(only release managers)</span><span class="bx c-green">Production<small>rule: lh_sales_prod</small></span></div></div>
<p class="say" markdown="1">After testing, someone with rights on the Prod workspace deploys Test → Production. Deployment history records who deployed what and when.</p>
</div>
</div>

**Things to know:**

- Items are **paired** by name and type (and folder) across stages. Deploying overwrites the paired item; items that don't exist in the source stage are left alone.
- **Deployment rules** (set on the *target* stage) change configuration during deployment: **data source rules** and **parameter rules** for semantic models and Dataflow Gen1, **default lakehouse rules** for notebooks, data source rules for paginated reports and mirrored databases.
- **Data is never copied**, only definitions. Prod's lakehouse keeps its own data.
- Deployment pipelines can be automated with the **REST API** (e.g. from Azure Pipelines) and you can control order with a **deployment plan** (preview).
- Permissions: limit who is admin/contributor on the Prod workspace, which is effectively who can deploy to Prod.

## Option 2: Git-based deployment with Azure Pipelines

The code-first approach treats Git as the single source of truth and **builds each environment from a branch** using fabric-cicd (or the Fabric REST APIs).

<div class="dg">
<div class="dg-title">Git-based CI/CD for Fabric</div>
<div class="dg-row"><span class="bx c-yellow">feature workspace<small>branch: feature/*</small></span><span class="ar">PR</span><span class="bx c-blue">main<small>CI: lint, tests</small></span><span class="ar">merge</span><span class="bx c-grey">Azure Pipeline<small>fabric-cicd</small></span></div>
<div class="dg-row"><span class="bx c-grey">Azure Pipeline</span><span class="ar">auto</span><span class="bx c-yellow">Dev</span><span class="ar">approval</span><span class="bx c-purple">Test</span><span class="ar">approval</span><span class="bx c-green">Prod</span></div>
<div class="dg-cap">The pipeline reads item folders from the repo and publishes them to each workspace, replacing environment-specific IDs from parameter.yml.</div>
</div>

### The pipeline YAML

```yaml
# azure-pipelines.yml
trigger:
  branches:
    include: [main]
  paths:
    include: [workspace/*, deploy/*]

pr:
  branches:
    include: [main]

pool:
  vmImage: ubuntu-latest

variables:
  - group: fabric-deploy-secrets        # variable group linked to Azure Key Vault

stages:
  - stage: CI
    jobs:
      - job: test
        steps:
          - task: UsePythonVersion@0
            inputs:
              versionSpec: "3.12"
          - script: |
              pip install -r requirements-dev.txt
              ruff check . && ruff format --check .
              pytest -q --junitxml=test-results.xml
            displayName: Lint and unit tests
          - task: PublishTestResults@2
            condition: always()
            inputs:
              testResultsFiles: test-results.xml

  - stage: DeployTest
    dependsOn: CI
    condition: and(succeeded(), eq(variables['Build.SourceBranch'], 'refs/heads/main'))
    jobs:
      - deployment: deploy_test
        environment: fabric-test          # approvals configured on this environment
        strategy:
          runOnce:
            deploy:
              steps:
                - checkout: self
                - task: UsePythonVersion@0
                  inputs:
                    versionSpec: "3.12"
                - script: pip install fabric-cicd azure-identity
                  displayName: Install fabric-cicd
                - script: >
                    python deploy/deploy.py
                    --workspace-id $(TEST_WORKSPACE_ID)
                    --environment test
                  displayName: Publish items to sales-test
                  env:
                    AZURE_TENANT_ID: $(aztenantid)
                    AZURE_CLIENT_ID: $(azclientid)
                    AZURE_CLIENT_SECRET: $(azspsecret)

  - stage: DeployProd
    dependsOn: DeployTest
    jobs:
      - deployment: deploy_prod
        environment: fabric-prod          # e.g. 2 approvers + business-hours check
        strategy:
          runOnce:
            deploy:
              steps:
                - checkout: self
                - task: UsePythonVersion@0
                  inputs:
                    versionSpec: "3.12"
                - script: pip install fabric-cicd azure-identity
                - script: python deploy/deploy.py --workspace-id $(PROD_WORKSPACE_ID) --environment prod
                  env:
                    AZURE_TENANT_ID: $(aztenantid)
                    AZURE_CLIENT_ID: $(azclientid)
                    AZURE_CLIENT_SECRET: $(azspsecret)
```

Key Azure Pipelines ideas:

| Element | Meaning |
|---|---|
| `trigger` / `pr` | Run on pushes to main / on PRs into main |
| `stages → jobs → steps` | Stages run in order (`dependsOn`); jobs inside a stage can run in parallel |
| `deployment:` + `environment:` | A deployment job targets an **Environment**, where you configure **approvals and checks**; the run pauses until approved, and history is recorded per environment |
| `variables: - group:` | A **variable group**, which can be linked to **Azure Key Vault**; secret values are masked as `***` in logs |
| `condition:` | Only deploy from `main`, only if earlier stages succeeded |

### Authentication: a service principal

Pipelines can't click "sign in". Create a **service principal** (an app registration in Microsoft Entra ID), allow service principals to use Fabric APIs in the tenant admin settings, and add the service principal as **Contributor/Admin** of the target workspaces. Store its tenant ID, client ID and secret in Key Vault, linked to the variable group. (Workload identity federation, which needs no secret, is even better where available.)

### parameter.yml: same code, different IDs

Notebooks committed from Dev contain Dev's lakehouse and workspace IDs. fabric-cicd replaces them per environment:

```yaml
# workspace/parameter.yml
find_replace:
  # Dev lakehouse ID as it appears in the committed notebook → per-environment value
  - find_value: "11111111-aaaa-bbbb-cccc-000000000001"
    replace_value:
      test: "$items.Lakehouse.lh_sales.$id"     # resolved to the TEST workspace's lh_sales
      prod: "$items.Lakehouse.lh_sales.$id"
  # Dev workspace ID
  - find_value: "22222222-aaaa-bbbb-cccc-000000000002"
    replace_value:
      test: "$workspace.$id"
      prod: "$workspace.$id"
```

## Configuration per environment: three tools

| Tool | What it does | Good for |
|---|---|---|
| **Deployment rules** | Override data source / parameters / default lakehouse when deploying through a deployment pipeline | Semantic models, notebooks' default lakehouse |
| **Variable libraries** | A Fabric item holding named variables with a value set per stage (Dev/Test/Prod); pipelines, notebooks and other items read the *active* value | Connection names, source server names, feature flags, schedules |
| **parameter.yml (fabric-cicd)** | Find-and-replace in item definitions at deploy time | GUIDs and strings inside notebooks/pipelines in Git-based deployment |

Also design for it in code: read environment-specific values from a config/variable library rather than hard-coding them.

```python
# In a notebook: read config instead of hard-coding
import notebookutils
cfg = notebookutils.variableLibrary.getLibrary("vl_sales_config")
source_server = cfg.source_server      # e.g. sql-dev… in Dev, sql-prod… in Prod
```

## Choosing an approach

| | Fabric deployment pipelines | Git + Azure Pipelines / GitHub Actions + fabric-cicd |
|---|---|---|
| Setup effort | Low: a few clicks | Higher: YAML, service principal, scripts |
| Skills needed | Fabric UI | Git, YAML, Python |
| Automated tests before promotion | Via REST API from a CI pipeline | Built in: tests are pipeline stages |
| Source of truth | The workspaces (Dev workspace usually Git-connected) | The Git repo |
| Best for | BI-heavy teams, getting started | Engineering teams, many workspaces, strict audit |

Many teams **combine** them: Git integration on Dev, CI tests on every PR, then deployment pipelines (triggered via API after tests pass) for Test and Prod.

## Releasing safely

- **Smoke test** after each deployment: run the pipeline for one small date range in Test and check row counts and data-quality results.
- **Schedules:** deploy pipelines with schedules disabled in Dev/Test, enabled only in Prod (or control them via variable library values).
- **Rollback plan:** with Git-based deployment, re-run the deploy for the previous tag/commit. With deployment pipelines, redeploy the previous version from Git into Dev and promote again, or revert the commit.
- **Never edit Prod directly.** A hotfix goes through a `hotfix/*` branch and a fast-track PR, so Prod and Git never drift apart.

## Worked example: promoting a notebook change

1. Developer merges a PR into `main`; Fabric Git integration syncs the **Dev** workspace.
2. In the **deployment pipeline**, click *Deploy* Dev → Test. **Deployment rules** switch the lakehouse binding to the Test lakehouse.
3. Run the Test pipeline; data-quality checks pass.
4. A release manager approves Test → Prod.
5. If something breaks, redeploy the previous version from Git, which is the rollback plan.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Hard-coding workspace or lakehouse IDs in notebooks | Use deployment rules, parameters or `fabric-cicd` find-and-replace. |
| Testing only in Dev | Test against Test-environment data and capacity before Prod. |
| No rollback plan | Keep releases tagged in Git so you can redeploy the last good version. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Change failure rate per environment <span class="tag medium">Medium</span>

From `deployments`, return each `env` with the number of deployments and how many did **not** succeed (`failed` or `rolled_back`), in the order dev, test, prod.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGVudiwgQ09VTlQoKikgQVMgZGVwbG95bWVudHMsCiAgICAgICBTVU0oc3RhdHVzIDw+ICdzdWNjZWVkZWQnKSBBUyBub3Rfb2sKRlJPTSBkZXBsb3ltZW50cwpHUk9VUCBCWSBlbnYKT1JERVIgQlkgQ0FTRSBlbnYgV0hFTiAnZGV2JyBUSEVOIDEgV0hFTiAndGVzdCcgVEhFTiAyIEVMU0UgMyBFTkQ7" data-id="lab-11-azure-devops-fabric-deployment/1" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT env, COUNT(*) AS deployments,
       SUM(status <> 'succeeded') AS not_ok
FROM deployments
GROUP BY env
ORDER BY CASE env WHEN 'dev' THEN 1 WHEN 'test' THEN 2 ELSE 3 END;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>env</th><th>deployments</th><th>not_ok</th></tr><tr><td>dev</td><td>4</td><td>0</td></tr><tr><td>test</td><td>5</td><td>1</td></tr><tr><td>prod</td><td>5</td><td>1</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Test caught one bad release (1.5.0) before prod: that's the point of a stage. Prod still had one rollback (1.6.0), fixed by 1.6.1 the next day. "Change failure rate" is one of the four DORA metrics.

</details>
</div>

<div class="q" markdown="1">
#### 2. Did every prod release pass test first? <span class="tag hard">Hard</span>

Return the `version`s that were deployed to **prod** without a **succeeded** deployment of the same version to **test**.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHZlcnNpb24sIGRlcGxveWVkX2F0CkZST00gZGVwbG95bWVudHMKV0hFUkUgZW52ID0gJ3Byb2QnCiAgQU5EIHZlcnNpb24gTk9UIElOIChTRUxFQ1QgdmVyc2lvbiBGUk9NIGRlcGxveW1lbnRzIFdIRVJFIGVudiA9ICd0ZXN0JyBBTkQgc3RhdHVzID0gJ3N1Y2NlZWRlZCcpOw==" data-id="lab-11-azure-devops-fabric-deployment/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`WHERE env = 'prod' AND version NOT IN (SELECT version FROM deployments WHERE env = 'test' AND status = 'succeeded')`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT version, deployed_at
FROM deployments
WHERE env = 'prod'
  AND version NOT IN (SELECT version FROM deployments WHERE env = 'test' AND status = 'succeeded');
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>version</th><th>deployed_at</th></tr><tr><td>1.6.1</td><td>2026-01-13 09:00:00</td></tr></table></div><div class="dg-cap">1 row</div></div>

1.6.1 went straight to prod as a hotfix after the 1.6.0 rollback. Sometimes that's the right call, but it should be a visible, deliberate exception. A deployment pipeline with a required approval on prod makes this query return nothing.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Dev → Test → Prod workspaces, each on suitable capacity.
- Deployment pipelines: built-in, with deployment rules.
- Git-based: Azure Pipelines/GitHub Actions + `fabric-cicd`.
- Parameterise environment differences; approvals before Prod.

## Practice

<div class="q" markdown="1">
#### 1. Rules <span class="tag easy">Easy</span>
After deploying a notebook from Test to Prod with a deployment pipeline, it still reads from `lh_sales_test`. What's missing?

<details class="solution" markdown="1"><summary>Show solution</summary>

A **default lakehouse deployment rule** on the Production stage for that notebook pointing at `lh_sales_prod` (then redeploy). Better still, avoid hard-coded lakehouse references in code: use the default lakehouse or values from a variable library.
</details>
</div>

<div class="q" markdown="1">
#### 2. Read the YAML <span class="tag medium">Medium</span>
In the Azure Pipelines example, what happens on a PR into main? On a merge to main? Where does it wait for a human?

<details class="solution" markdown="1"><summary>Show solution</summary>

PR: only the CI stage (DeployTest's condition requires the source branch to be `refs/heads/main`, and DeployProd depends on it). Merge to main: CI → DeployTest → DeployProd. It waits for humans at the `fabric-test` and `fabric-prod` **environments** if approvals are configured there.
</details>
</div>

<div class="q" markdown="1">
#### 3. Secrets <span class="tag medium">Medium</span>
A colleague puts the service principal secret in `deploy.py` "temporarily". Explain the risk and the correct setup.

<details class="solution" markdown="1"><summary>Show solution</summary>

It's now in Git history for anyone with repo access (and every clone, fork and CI log), and it grants write access to production workspaces. Rotate the secret immediately. Correct setup: secret in Azure Key Vault → variable group linked to the vault → mapped into the step as an environment variable; the script reads `os.environ`. Prefer federated credentials with no secret at all.
</details>
</div>

<div class="q" markdown="1">
#### 4. Design <span class="tag hard">Hard</span>
Design the Dev → Test → Prod process for a team of 5 engineers and 2 BI developers working on notebooks, pipelines and a semantic model. Cover branching, CI, promotion, configuration and approvals.

<details class="solution" markdown="1"><summary>Show solution</summary>

Branching: GitHub Flow with feature workspaces (branch out) and PRs into `main`; branch protection with review + required CI. CI: ruff, pytest for shared Python modules, data tests on sample data; PR review from CODEOWNERS (engineers for notebooks/pipelines, BI for the semantic model). Promotion: Dev workspace syncs from `main`; a pipeline triggers the deployment pipelines API Dev → Test after CI, and Test → Prod after approval. Configuration: variable library for source servers and flags; deployment rules for the semantic model data source and notebooks' default lakehouse. Approvals: Test needs one approver, Prod needs a release manager, and only release managers are contributors in the Prod workspace. Smoke tests and data-quality checks after each promotion; tag each Prod release.
</details>
</div>

**Official docs:** [Introduction to deployment pipelines](https://learn.microsoft.com/fabric/cicd/deployment-pipelines/intro-to-deployment-pipelines) · [Deployment rules](https://learn.microsoft.com/fabric/cicd/deployment-pipelines/create-rules) · [Tutorial: fabric-cicd with Azure DevOps](https://learn.microsoft.com/fabric/cicd/tutorial-fabric-cicd-azure-devops) · [Variable libraries](https://learn.microsoft.com/fabric/cicd/variable-library/variable-library-overview) · [Azure Pipelines YAML](https://learn.microsoft.com/azure/devops/pipelines/yaml-schema/)
