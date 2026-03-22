import * as core from '@actions/core';
import * as github from '@actions/github';

async function run(): Promise<void> {
  try {
    const apiUrl = core.getInput('api-url') || 'https://staging.pr-analyzer.com';
    const token = core.getInput('github-token');
    const apiToken = core.getInput('api-token');

    if (!token) {
      core.setFailed("github-token is required");
      return;
    }

    if (!apiToken) {
      core.setFailed("api-token is required");
      return;
    }

    const { context } = github;

    if (context.eventName !== 'pull_request') {
      core.info("Not a pull request event. Skipping.");
      return;
    }

    const prNumber = context.payload.pull_request?.number;
    const owner = context.repo.owner;
    const repo = context.repo.repo;

    if (!prNumber) {
        core.setFailed("Could not get PR number from context");
        return;
    }

    const prUrl = `https://github.com/${owner}/${repo}/pull/${prNumber}`;
    core.info(`Analyzing PR: ${prUrl}`);

    // Call our own Next.js API
    const res = await fetch(`${apiUrl}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-PR-Analyzer-Action-Token': apiToken,
      },
      body: JSON.stringify({ prUrl })
    });

    if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        core.setFailed(`API returned ${res.status}: ${errData.error || 'Unknown error'}`);
        return;
    }

    const data = await res.json();
    const { score, label, reviewMinutes, breakdown, splitSuggestions, touchedCriticalPaths } = data.score;

    // Build comment body
    let body = `### 🛡️ PR Risk Analyzer Report

**Risk Score: ${score}/100** (${label} Risk)
**Estimated Review Time: ~${reviewMinutes} min**

#### Breakdown:
- **Base Size/Volume**: +${breakdown.base} pts
- **Commits Penalty**: +${breakdown.commitBonus} pts
- **Critical Path Modifier**: +${breakdown.criticalPathBonus} pts
`;

    if (touchedCriticalPaths.length > 0) {
        body += `\n**⚠️ Critical Paths Touched:**\n${touchedCriticalPaths.map((p: string) => `- \`${p}\``).join('\n')}\n`;
    }

    if (splitSuggestions.length > 0) {
        body += `\n**💡 Split Suggestions:**\n${splitSuggestions.map((s: string) => `- ${s}`).join('\n')}\n`;
    }

    body += `\n---\n- [ ] **Re-analyze PR** (check this box to trigger a new analysis)`;

    const octokit = github.getOctokit(token);

    // Find previous comment
    const comments = await octokit.rest.issues.listComments({
      owner,
      repo,
      issue_number: prNumber
    });

    const previousComment = comments.data.find(c => c.body?.includes('### 🛡️ PR Risk Analyzer Report'));

    if (previousComment && previousComment.id) {
        core.info(`Updating previous comment: ${previousComment.id}`);
        await octokit.rest.issues.updateComment({
            owner,
            repo,
            comment_id: previousComment.id,
            body
        });
    } else {
        core.info(`Creating new comment`);
        await octokit.rest.issues.createComment({
            owner,
            repo,
            issue_number: prNumber,
            body
        });
    }

  } catch (error) {
    if (error instanceof Error) core.setFailed(error.message);
  }
}

run();
