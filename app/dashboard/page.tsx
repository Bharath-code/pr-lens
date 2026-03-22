"use client";

import { useEffect, useState } from "react";
import { PRInput } from "@/components/PRInput";
import { useUser, UserButton } from "@clerk/nextjs";
import { ArrowRight, Loader2, History, Binary } from "lucide-react";
import { isClerkEnabled } from "@/lib/auth-config";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type HistoryItem = {
  id: string;
  repo: string;
  title: string;
  score: number;
  label: string;
  createdAt: string;
};

const clerkEnabled = isClerkEnabled();

export default function Dashboard() {
  if (!clerkEnabled) {
    return <DashboardUI user={{ firstName: "Local" }} history={[]} loading={false} isLocal={true} />;
  }

  return <AuthedDashboard />;
}

function AuthedDashboard() {
  const { user, isLoaded } = useUser();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHistory() {
      try {
        const res = await fetch("/api/history");
        if (res.ok) {
          const data = await res.json();
          setHistory(data.analyses || []);
        }
      } catch {
        console.error("Failed to fetch history");
      } finally {
        setLoading(false);
      }
    }

    if (isLoaded && user) {
      fetchHistory();
    }
  }, [isLoaded, user]);

  return <DashboardUI user={user} history={history} loading={!isLoaded || loading} isLocal={false} />;
}

function DashboardUI({ user, history, loading, isLocal }: any) {
  return (
    <main className="min-h-screen bg-black text-zinc-100 font-sans antialiased">
      <header className="fixed top-0 z-50 w-full border-b border-zinc-900 bg-black/50 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-6 w-6 items-center justify-center rounded-sm border border-zinc-800 bg-zinc-900 transition-colors group-hover:border-zinc-500">
              <Binary className="h-3 w-3 text-zinc-300" />
            </div>
            <span className="text-[11px] font-medium tracking-widest text-zinc-400 uppercase">
              PR Analyzer
            </span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/pricing" className="text-zinc-500 hover:text-zinc-200 transition-colors hidden sm:block uppercase tracking-wider text-[10px] font-mono">
              Topology
            </Link>
            {!isLocal ? (
              <UserButton />
            ) : (
              <div className="h-6 w-6 rounded-sm bg-zinc-800 border border-zinc-700 hidden sm:block"></div>
            )}
          </div>
        </div>
      </header>

      <div className="pt-32 pb-24 px-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
        <div className="space-y-12">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="h-px w-8 bg-zinc-800" />
              <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase">
                {isLocal ? "Local Environment Active" : "Authorized Session"}
              </span>
            </div>
            <h1 className="text-4xl lg:text-5xl font-medium tracking-tight mb-4">
              Welcome, {user?.firstName || "Operator"}.
            </h1>
            <p className="text-zinc-500 font-light max-w-md text-sm">
              Initiate a new PR analysis sequence below.
            </p>
          </div>

          <div className="border border-zinc-900 bg-zinc-950 p-8 hover:bg-zinc-900 transition-colors">
            <div className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase mb-8 pb-4 border-b border-zinc-800">
              Telemetry Input
            </div>
            <PRInput
              className="w-full"
              inputClassName="h-14 rounded-none border border-zinc-800 bg-black px-4 text-sm text-white placeholder:text-zinc-600 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-zinc-500 transition-colors"
              buttonClassName="h-14 mt-4 lg:mt-0 lg:ml-4 rounded-none border-none bg-white text-black hover:bg-zinc-200 px-8 text-xs font-medium uppercase tracking-wider transition-all w-full md:w-auto"
            />
          </div>
        </div>

        <div className="flex flex-col border border-zinc-900 bg-zinc-950 p-8 h-full min-h-[400px]">
          <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-6 pb-2 border-b border-zinc-900 flex justify-between items-center">
            <span>Recent Logs</span>
            <History className="h-3 w-3" />
          </div>
          
          <div className="flex-1">
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-zinc-600" />
              </div>
            ) : history.length === 0 ? (
              <div className="py-12 text-center text-xs text-zinc-600 font-mono uppercase tracking-wider">
                No telemetry recorded
              </div>
            ) : (
              <div className="space-y-6">
                {history.map((h: any) => (
                  <div key={h.id} className="flex flex-col border-b border-zinc-900 pb-4 last:border-0 last:pb-0">
                    <div className="mb-2 flex items-start justify-between">
                      <span className="max-w-[180px] truncate text-xs text-zinc-300" title={h.title}>
                        {h.title}
                      </span>
                      <span className={`text-[10px] font-mono uppercase px-2 py-0.5 border ${
                        h.label === "High" ? "border-red-900 text-red-500 bg-red-950/30" :
                        h.label === "Medium" ? "border-amber-900 text-amber-500 bg-amber-950/30" :
                        "border-zinc-800 text-zinc-400"
                      }`}>
                        {h.score} {h.label}
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-600 font-mono tracking-widest uppercase">
                      {h.repo} • {new Date(h.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
