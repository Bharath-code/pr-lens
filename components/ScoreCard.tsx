"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PRRiskScore } from "@/lib/scorer";
import { CheckCircle2, AlertTriangle, AlertCircle, FileCode, GitCommit, GitPullRequest } from "lucide-react";

export function ScoreCard({ scoreData }: { scoreData: PRRiskScore }) {
  const { score, label, reviewMinutes, breakdown, splitSuggestions, touchedCriticalPaths } = scoreData;

  const getColor = (s: number) => {
    if (s >= 70) return "text-red-500 bg-red-100 dark:bg-red-900/20";
    if (s >= 40) return "text-amber-500 bg-amber-100 dark:bg-amber-900/20";
    return "text-green-500 bg-green-100 dark:bg-green-900/20";
  };
  
  const getBadgeColor = (l: string) => {
    if (l === "High") return "destructive";
    if (l === "Medium") return "default"; // or secondary with custom styles
    return "secondary";
  };

  const Icon = label === "High" ? AlertCircle : label === "Medium" ? AlertTriangle : CheckCircle2;

  return (
    <Card className="max-w-2xl w-full border-2 shadow-lg">
      <CardHeader className={`flex flex-row items-center justify-between pb-2 ${getColor(score).split(' ')[1]}`}>
        <div className="space-y-1">
          <CardTitle className="text-2xl font-bold flex items-center gap-2">
            <Icon className={`h-6 w-6 ${getColor(score).split(' ')[0]}`} />
            Risk Score: {score}/100
          </CardTitle>
          <CardDescription className="text-neutral-700 dark:text-neutral-300 font-medium">
            Estimated Review Time: ~{reviewMinutes} minutes
          </CardDescription>
        </div>
        <Badge variant={getBadgeColor(label)} className="text-lg px-4 py-1 uppercase tracking-wider">
          {label} RISK
        </Badge>
      </CardHeader>

      <CardContent className="pt-6 space-y-6">
        <div>
          <h3 className="font-semibold text-lg mb-3">Score Breakdown</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col p-3 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
              <span className="text-sm text-neutral-500 flex items-center gap-1"><FileCode className="h-4 w-4" /> Size & Volume</span>
              <span className="text-xl font-bold">+{breakdown.base} pts</span>
            </div>
            <div className="flex flex-col p-3 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
              <span className="text-sm text-neutral-500 flex items-center gap-1"><GitCommit className="h-4 w-4" /> Commits</span>
              <span className="text-xl font-bold">+{breakdown.commitBonus} pts</span>
            </div>
            <div className="flex flex-col p-3 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
               <span className="text-sm text-neutral-500 flex items-center gap-1"><GitPullRequest className="h-4 w-4" /> Critical Path</span>
              <span className="text-xl font-bold">+{breakdown.criticalPathBonus} pts</span>
            </div>
          </div>
        </div>

        {touchedCriticalPaths.length > 0 && (
          <div className="bg-red-50 dark:bg-red-950/30 p-4 rounded-lg border border-red-200 dark:border-red-900">
            <h4 className="font-semibold text-red-800 dark:text-red-400 mb-2 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> Critical Paths Detected
            </h4>
            <ul className="list-disc pl-5 text-sm text-red-700 dark:text-red-300">
              {touchedCriticalPaths.map(path => (
                <li key={path} className="font-mono text-xs">{path}</li>
              ))}
            </ul>
          </div>
        )}

        {splitSuggestions.length > 0 && (
          <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg border border-blue-200 dark:border-blue-900">
            <h4 className="font-semibold text-blue-800 dark:text-blue-400 mb-2 flex items-center gap-2">
              💡 Split Suggestions
            </h4>
            <ul className="space-y-2 text-sm text-blue-700 dark:text-blue-300">
              {splitSuggestions.map((suggestion, idx) => (
                <li key={idx}>{suggestion}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
