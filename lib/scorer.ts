export type PRRiskScore = {
  score: number;
  label: "Low" | "Medium" | "High";
  reviewMinutes: number;
  breakdown: {
    base: number;
    commitBonus: number;
    criticalPathBonus: number;
  };
  splitSuggestions: string[];
  touchedCriticalPaths: string[];
};

export type PRFileData = {
  filename: string;
  additions: number;
  deletions: number;
};

// Words indicating a critical path from the MVP spec
const CRITICAL_WORDS = ["auth", "billing", "payment", "migration", "schema", "security", "middleware", "seed"];

// Extension/filepath ignores
const IGNORED_FILES = [
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "bun.lockb",
  "Cargo.lock",
  "Gemfile.lock",
  "go.sum",
];
const IGNORED_DIRS = ["vendor/", "node_modules/", "dist/", "build/"];

export function calculateRiskScore(
  files: PRFileData[],
  commits: number,
  customCriticalPaths: string[] = []
): PRRiskScore | { error: string } {
  // 1. Filter out lockfiles and auto-gen chunks
  const validFiles = files.filter((f) => {
    const isLockfile = IGNORED_FILES.some((l) => f.filename.endsWith(l));
    const isIgnoredDir = IGNORED_DIRS.some((d) => f.filename.includes(d));
    return !isLockfile && !isIgnoredDir;
  });

  const filesCount = validFiles.length;
  const totalAdditions = validFiles.reduce((sum, f) => sum + f.additions, 0);
  const totalDeletions = validFiles.reduce((sum, f) => sum + f.deletions, 0);
  const totalLOC = totalAdditions + totalDeletions;

  // DOS / Giant PR check
  if (filesCount > 500 || totalLOC > 15000) {
    return { error: "PR is too large to analyze. Over 500 files or 15,000 LOC." };
  }

  // 2. Base score: (files_changed × 2) + ((additions + deletions) / 50)
  // File penalty caps out logarithmically after 20 files to not over-penalize search-and-replace
  const filePenalty = filesCount > 20 ? 40 + Math.log2(filesCount - 19) * 5 : filesCount * 2;
  const locPenalty = totalLOC / 50;
  
  const baseScore = filePenalty + locPenalty;

  // 3. Commit bonus
  const commitBonus = commits * 1.5;

  // 4. Critical paths
  const allCriticalPatterns = [...CRITICAL_WORDS, ...customCriticalPaths];
  const touchedCriticalPaths = validFiles
    .map(f => f.filename)
    .filter(name => allCriticalPatterns.some(pattern => name.toLowerCase().includes(pattern.toLowerCase())));
  
  // Deduplicate matched paths
  const uniqueCriticalHits = [...new Set(touchedCriticalPaths)];
  const criticalPathBonus = uniqueCriticalHits.length > 0 ? 15 : 0;

  // Final score math
  const rawScore = baseScore + commitBonus + criticalPathBonus;
  const finalScore = Math.min(100, Math.max(0, Math.round(rawScore)));

  // Label
  let label: "Low" | "Medium" | "High" = "Low";
  if (finalScore >= 70) label = "High";
  else if (finalScore >= 40) label = "Medium";

  // Review time: max(5, round((files_changed × 2) + (loc / 40)))
  // We use actual files here to ensure time estimate bounds properly.
  const reviewTimeBase = (filesCount * 2) + (totalLOC / 40);
  const reviewMinutes = Math.max(5, Math.round(reviewTimeBase));

  // Split Suggestions
  const splitSuggestions: string[] = [];
  const topDirs = new Map<string, number>();
  
  for (const f of validFiles) {
    const parts = f.filename.split('/');
    if (parts.length > 1) { // It's in a directory
      const topDir = parts[0] + '/';
      topDirs.set(topDir, (topDirs.get(topDir) || 0) + 1);
    }
  }

  // If touches 3+ top-level directories
  if (topDirs.size >= 3) {
    const sortedDirs = Array.from(topDirs.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([dir]) => dir);
    
    splitSuggestions.push(`Consider a domain split if possible: ${sortedDirs.join(", ")}`);
  }

  return {
    score: finalScore,
    label,
    reviewMinutes,
    breakdown: {
      base: parseFloat(baseScore.toFixed(1)),
      commitBonus: parseFloat(commitBonus.toFixed(1)),
      criticalPathBonus
    },
    splitSuggestions,
    touchedCriticalPaths: uniqueCriticalHits
  };
}
