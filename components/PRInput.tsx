"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowRight } from "lucide-react";
import { ScoreCard } from "@/components/ScoreCard";
import type { PRRiskScore } from "@/lib/scorer";
import { cn } from "@/lib/utils";

type PRInputProps = {
  className?: string;
  formClassName?: string;
  inputClassName?: string;
  buttonClassName?: string;
};

export function PRInput({
  className,
  formClassName,
  inputClassName,
  buttonClassName,
}: PRInputProps = {}) {
  const [prUrl, setPrUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ score: PRRiskScore } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const analyzePR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prUrl) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prUrl }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to analyze PR");
      }

      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to analyze PR");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn("mx-auto flex w-full max-w-3xl flex-col items-center space-y-8", className)}>
      <form
        onSubmit={analyzePR}
        className={cn(
          "flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:gap-2",
          formClassName
        )}
      >
        <Input
          type="url"
          placeholder="https://github.com/owner/repo/pull/123"
          value={prUrl}
          onChange={(e) => setPrUrl(e.target.value)}
          className={cn("h-14 text-base shadow-sm sm:text-lg", inputClassName)}
          required
        />
        <Button
          type="submit"
          disabled={loading}
          className={cn(
            "h-14 px-6 text-base font-semibold transition-all sm:px-8 sm:text-lg",
            buttonClassName
          )}
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Analyzing
            </>
          ) : (
            <>
              Analyze PR <ArrowRight className="ml-2 h-5 w-5" />
            </>
          )}
        </Button>
      </form>

      {error && (
        <div className="w-full rounded-lg bg-red-100 p-4 text-center font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </div>
      )}

      {result && result.score && (
        <div className="flex w-full justify-center animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
          <ScoreCard scoreData={result.score} />
        </div>
      )}
    </div>
  );
}
