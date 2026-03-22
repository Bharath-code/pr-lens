type GitHubPRResponse = {
  title: string;
  state: string;
  user: { login: string };
  head: { ref: string; sha: string };
  additions: number;
  deletions: number;
  changed_files: number;
  commits: number;
  url: string;
  merged_at: string | null;
  comments: number;
  review_comments: number;
};

type GitHubFileResponse = {
  filename: string;
  additions: number;
  deletions: number;
  changes: number;
  status: string;
};

const GITHUB_PER_PAGE = 100;
const MAX_ANALYZABLE_FILES = 500;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

export async function fetchPRMetaData(
  owner: string,
  repo: string,
  pullNumber: number,
  token?: string
): Promise<{ pr: GitHubPRResponse; files: GitHubFileResponse[] } | { error: string }> {
  const headers: HeadersInit = {
    Accept: "application/vnd.github.v3+json",
  };

  // If a user-provided token (via Clerk) exists, use it.
  // Otherwise, use the fallback GITHUB_TOKEN to bypass the 60 req/hr IP limit
  const authToken = token || process.env.GITHUB_TOKEN;

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  try {
    const prRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}`, { 
      headers,
      next: { revalidate: 60 } // Cache lightly
    });

    if (prRes.status === 404) {
      return { error: "PR not found. Is it in a private repository?" };
    }
    if (prRes.status === 403 || prRes.status === 429) {
      return { error: "GitHub API rate limit exceeded." };
    }
    if (!prRes.ok) {
      return { error: `GitHub API error: ${prRes.statusText}` };
    }

    const prData = await prRes.json() as GitHubPRResponse;

    const totalPages = Math.ceil(prData.changed_files / GITHUB_PER_PAGE);
    const maxPages = Math.ceil(MAX_ANALYZABLE_FILES / GITHUB_PER_PAGE);
    const pagesToFetch = Math.min(totalPages, maxPages);
    const filesData: GitHubFileResponse[] = [];

    for (let page = 1; page <= pagesToFetch; page += 1) {
      const filesRes = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}/files?per_page=${GITHUB_PER_PAGE}&page=${page}`,
        { headers }
      );

      if (filesRes.status === 403 || filesRes.status === 429) {
        return { error: "GitHub API rate limit exceeded." };
      }

      if (!filesRes.ok) {
        return { error: `Failed to fetch PR files: ${filesRes.statusText}` };
      }

      const pageFiles = await filesRes.json() as GitHubFileResponse[];
      filesData.push(...pageFiles);

      if (pageFiles.length < GITHUB_PER_PAGE) {
        break;
      }
    }

    return {
      pr: prData,
      files: filesData
    };

  } catch (error: unknown) {
    return { error: `Failed to reach GitHub API: ${getErrorMessage(error)}` };
  }
}

export function parseGitHubUrl(url: string) {
  // Expected format: https://github.com/owner/repo/pull/123
  const regex = /github\.com\/([^\/]+)\/([^\/]+)\/pull\/(\d+)/;
  const match = url.match(regex);
  if (!match) return null;
  
  return {
    owner: match[1],
    repo: match[2],
    pullNumber: parseInt(match[3], 10)
  };
}
