import { PRInput } from "@/components/PRInput";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BadgeCheck,
  Binary,
  Clock3,
  GitBranchPlus,
  GitPullRequestArrow,
  Radar,
  ShieldAlert,
  SplitSquareHorizontal,
  Workflow,
  CheckCircle2,
} from "lucide-react";
import { isClerkEnabled } from "@/lib/auth-config";
import { getAuthState } from "@/lib/auth-server";
import Link from "next/link";

export default async function Home() {
  const clerkEnabled = isClerkEnabled();
  const { userId } = await getAuthState();

  return (
    <main className="min-h-screen bg-black text-zinc-100 selection:bg-zinc-800 selection:text-white font-sans antialiased">
      {/* HEADER */}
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

          <nav className="flex items-center gap-4 text-sm">
            <Link href="/pricing" className="text-zinc-500 hover:text-zinc-200 transition-colors hidden sm:block">
              Pricing
            </Link>
            {userId ? (
              <Link href="/dashboard">
                <Button variant="outline" className="h-8 rounded-none border-zinc-800 bg-transparent text-xs hover:bg-zinc-900 hover:text-white">
                  Dashboard
                </Button>
              </Link>
            ) : clerkEnabled ? (
              <ClerkSignInButton className="h-8 rounded-none border-zinc-800 bg-white text-black text-xs hover:bg-zinc-200" />
            ) : (
              <Button disabled variant="outline" className="h-8 rounded-none border-zinc-800 bg-transparent text-xs opacity-50">
                Local Dev
              </Button>
            )}
          </nav>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative px-6 pt-32 pb-20 md:pt-48 md:pb-32 border-b border-zinc-900">
        <div className="mx-auto max-w-7xl">
          <div className="grid md:grid-cols-2 gap-16 md:gap-8 items-start">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 mb-8">
                <span className="h-px w-8 bg-zinc-800" />
                <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase">Objective Risk Intelligence</span>
              </div>
              <h1 className="text-5xl md:text-7xl font-medium tracking-tight text-white leading-[1.1]">
                Stop guessing if <br />
                <span className="text-zinc-500">your PR is too big.</span>
              </h1>
              <p className="mt-8 max-w-xl text-base text-zinc-400 leading-relaxed font-light">
                The bottleneck is human review, not code generation. Generate an objective risk score, estimated human review time, and structural split heuristics in 2 seconds. No AI hallucinations.
              </p>
              
              <div className="mt-12 p-1 border border-zinc-900 bg-zinc-950/50">
                <PRInput
                  className="w-full"
                  inputClassName="h-14 rounded-none border-none bg-transparent px-4 text-sm text-white placeholder:text-zinc-600 focus-visible:ring-0 focus-visible:ring-offset-0"
                  buttonClassName="h-12 rounded-none bg-white text-black hover:bg-zinc-200 px-8 text-xs font-medium uppercase tracking-wider"
                />
              </div>
              <div className="mt-4 flex items-center gap-4 text-[11px] text-zinc-600 font-mono uppercase tracking-wider">
                <span>No signup for public repos</span>
                <span>•</span>
                <span>Instant evaluation</span>
              </div>
            </div>

            {/* MINIMALIST METRICS PREVIEW */}
            <div className="relative w-full aspect-square md:aspect-auto md:h-full border border-zinc-900 bg-zinc-950 p-8 flex flex-col justify-between group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-100 transition-opacity">
                <Binary className="h-16 w-16" />
              </div>
              <div>
                <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-2 border-b border-zinc-900 pb-2">Analysis Preview</div>
                <div className="text-sm font-medium text-white mb-8">PR #28941 · Fix Hydration Error</div>
                
                <div className="grid grid-cols-2 gap-4 border-l border-zinc-900 pl-4">
                  <div>
                    <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Risk Factor</div>
                    <div className="text-4xl font-light text-white">72<span className="text-sm text-zinc-600">/100</span></div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Review Time</div>
                    <div className="text-4xl font-light text-white">45<span className="text-sm text-zinc-600">m</span></div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 mt-12 border-t border-zinc-900 pt-8">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="h-4 w-4 text-zinc-400 mt-0.5" />
                  <div>
                    <div className="text-xs font-medium text-white">Critical Path Detected (+15 pts)</div>
                    <div className="text-[11px] text-zinc-500 mt-1">Changes detected in auth/ and schemas/</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <SplitSquareHorizontal className="h-4 w-4 text-zinc-400 mt-0.5" />
                  <div>
                    <div className="text-xs font-medium text-white">Domain Split Suggested</div>
                    <div className="text-[11px] text-zinc-500 mt-1">Isolate react-dom/ updates from react-reconciler/</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE VALUE GRID */}
      <section className="border-b border-zinc-900 bg-black">
        <div className="mx-auto max-w-7xl px-6 py-24 md:py-32">
          <div className="mb-16">
            <h2 className="text-3xl font-medium tracking-tight text-white mb-4">Objective meta-data. Not code review.</h2>
            <p className="text-zinc-500 text-sm max-w-md">Stop generating noise. Know exactly how risky your pull request is to review right now.</p>
          </div>

          <div className="grid md:grid-cols-4 gap-px bg-zinc-900 border border-zinc-900">
            {[
              { icon: Clock3, title: "Time Estimation", desc: "Calculate actual human review burden based on file count, LOC, and commit density." },
              { icon: ShieldAlert, title: "Critical Path Alerts", desc: "Automatically flag high-risk structural changes like billing, migrations, or auth schemas." },
              { icon: SplitSquareHorizontal, title: "Split Heuristics", desc: "Get explicit directory-level suggestions on how to split monolithic PRs into reviewable chunks." },
              { icon: GitBranchPlus, title: "Zero Hallucination", desc: "Pure algorithmic risk scoring. We do not re-review your code or generate false-positive comments." }
            ].map((prop, i) => (
              <div key={i} className="bg-black p-8 hover:bg-zinc-950 transition-colors">
                <prop.icon className="h-5 w-5 text-zinc-600 mb-6" />
                <h3 className="text-sm font-medium text-white mb-2">{prop.title}</h3>
                <p className="text-xs text-zinc-500 font-light leading-relaxed">{prop.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PROOF SECTION */}
      <section className="border-b border-zinc-900">
        <div className="mx-auto max-w-7xl px-6 py-24 md:py-32 grid md:grid-cols-2 gap-16">
          <div>
            <h2 className="text-3xl font-medium tracking-tight text-white mb-8">The Scoring Protocol.</h2>
            <div className="space-y-px bg-zinc-900 border border-zinc-900">
              {[
                { label: "Base Complexity (Files + LOC)", desc: "Excludes auto-generated lockfiles. Measures true churn vs structural volume.", icon: Workflow },
                { label: "Commit Penalty", desc: "Detects logical entanglement. Messy commit shapes imply bundled concerns.", icon: GitPullRequestArrow },
                { label: "Critical Path Bonuses", desc: "Direct multipliers for touching distance to critical failure domains.", icon: Radar }
              ].map((sig, i) => (
                <div key={i} className="bg-black p-6 flex flex-col gap-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-white">{sig.label}</span>
                    <sig.icon className="h-4 w-4 text-zinc-700" />
                  </div>
                  <p className="text-xs text-zinc-500">{sig.desc}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="border border-zinc-900 bg-zinc-950 p-8">
            <div className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase mb-8 pb-4 border-b border-zinc-800">Risk Output Anatomy</div>
            
            <div className="space-y-8">
              {[
                { label: "Volumetric Base", val: "+44", width: "68%" },
                { label: "Commit Bonus", val: "+9", width: "18%" },
                { label: "Path Criticality", val: "+15", width: "42%" }
              ].map((bar, i) => (
                <div key={i}>
                  <div className="flex justify-between text-xs text-zinc-400 mb-2">
                    <span>{bar.label}</span>
                    <span className="font-mono">{bar.val}</span>
                  </div>
                  <div className="h-px w-full bg-zinc-800">
                    <div className="h-full bg-zinc-400" style={{ width: bar.width }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-12 pt-8 border-t border-zinc-800 grid grid-cols-2 gap-4">
              <div className="p-4 border border-zinc-800">
                <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Final Score</div>
                <div className="text-sm text-white">68 (Medium Risk)</div>
              </div>
              <div className="p-4 border border-zinc-800">
                <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">CI Outcome</div>
                <div className="text-sm text-white">Merge Approvoable</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section className="bg-black border-t border-zinc-900">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 border border-zinc-900 bg-zinc-950 p-8 md:p-12 hover:bg-zinc-900 transition-colors">
            <div>
              <div className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase mb-4">Deployment Tiers</div>
              <h2 className="text-3xl font-medium tracking-tight text-white mb-2">Scale clarity.</h2>
              <p className="text-zinc-500 text-sm max-w-md">Start free as an Individual Contributor. Scale to an organizational standard to eliminate team review friction completely.</p>
            </div>
            <Link href="/pricing" className="shrink-0 flex items-center justify-center h-12 px-8 bg-white text-black font-medium text-xs uppercase tracking-wider hover:bg-zinc-200 transition-all">
              Initialize Protocol
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-zinc-900 py-12">
        <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Binary className="h-4 w-4 text-zinc-600" />
            <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase">
              PR Analyzer © {new Date().getFullYear()}
            </span>
          </div>
          <div className="flex items-center gap-6 text-xs text-zinc-600">
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">GitHub</a>
          </div>
        </div>
      </footer>
    </main>
  );
}

async function ClerkSignInButton({ className }: { className: string }) {
  // @ts-ignore - Assuming @clerk/nextjs is available but avoiding hard errors if not resolved
  const { SignInButton } = await import("@clerk/nextjs");

  return (
    <SignInButton mode="modal">
      <Button className={className}>Authentication</Button>
    </SignInButton>
  );
}
