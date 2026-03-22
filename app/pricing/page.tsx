import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Binary } from "lucide-react";
import Link from "next/link";

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-black text-zinc-100 font-sans antialiased">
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
            <Link href="/" className="text-zinc-500 hover:text-zinc-200 transition-colors hidden sm:block">
              Home
            </Link>
          </nav>
        </div>
      </header>

      {/* PRICING CONTENT */}
      <div className="pt-32 pb-24 px-6 max-w-7xl mx-auto">
        <div className="mb-16">
          <div className="flex items-center gap-2 mb-8">
            <span className="h-px w-8 bg-zinc-800" />
            <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase">Economic Topology</span>
          </div>
          <h1 className="text-5xl lg:text-7xl font-medium tracking-tight mb-4">Scale clarity.</h1>
          <p className="text-xl text-zinc-500 font-light max-w-2xl">Start locally for free. Upgrade protocol when bandwidth and automation require it.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-px bg-zinc-900 border border-zinc-900">
          
          {/* Free Plan */}
          <div className="bg-black p-8 flex flex-col hover:bg-zinc-950 transition-colors">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-6">Free Node</div>
            <div className="mb-2">
              <span className="text-5xl font-light text-white">$0</span>
              <span className="text-sm text-zinc-600">/mo</span>
            </div>
            <p className="text-xs text-zinc-400 mb-8 border-b border-zinc-900 pb-8">Local telemetry for casual contributors.</p>
            
            <ul className="space-y-4 flex-1">
              <Feature>5 analyses per month</Feature>
              <Feature>Web dashboard</Feature>
              <Feature>Public & Private repos</Feature>
              <Feature disabled>GitHub Action</Feature>
              <Feature disabled>Custom Configurations</Feature>
            </ul>
            
            <Link href="/dashboard" className="w-full mt-8">
              <Button className="w-full rounded-none border border-zinc-800 bg-transparent text-white hover:bg-zinc-900 hover:text-white transition-all text-xs uppercase tracking-wider h-12">
                Current Protocol
              </Button>
            </Link>
          </div>

          {/* Pro Plan */}
          <div className="bg-zinc-950 p-8 flex flex-col border-x border-zinc-800 relative shadow-2xl">
            <div className="absolute top-0 right-0 p-4">
              <span className="text-[9px] font-mono tracking-widest uppercase border border-zinc-800 bg-white text-black px-2 py-1">Optimized Path</span>
            </div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 mb-6 font-bold">Pro Protocol</div>
            <div className="mb-2">
              <span className="text-5xl font-light text-white">$7</span>
              <span className="text-sm text-zinc-600">/mo</span>
            </div>
            <p className="text-xs text-zinc-400 mb-8 border-b border-zinc-800 pb-8">Unrestricted bandwidth for daily developers.</p>
            
            <ul className="space-y-4 flex-1">
              <Feature>Unlimited analyses</Feature>
              <Feature>Web dashboard</Feature>
              <Feature>Public & Private repos</Feature>
              <Feature>GitHub Action (Personal)</Feature>
              <Feature disabled>Team Insights</Feature>
            </ul>
            
            <Button className="w-full mt-8 rounded-none border-none bg-white text-black hover:bg-zinc-200 transition-all text-xs uppercase tracking-wider h-12 font-medium">
              Initialize Dodo Payments
            </Button>
          </div>

          {/* Team Plan */}
          <div className="bg-black p-8 flex flex-col hover:bg-zinc-950 transition-colors">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-6">Org Standard</div>
            <div className="mb-2">
              <span className="text-5xl font-light text-white">$29</span>
              <span className="text-sm text-zinc-600">/mo</span>
            </div>
            <p className="text-xs text-zinc-400 mb-8 border-b border-zinc-900 pb-8">Structural enforcement for engineering leads.</p>
            
            <ul className="space-y-4 flex-1">
              <Feature>Unlimited Team usage</Feature>
              <Feature>GitHub Action (Org-wide)</Feature>
              <Feature>Custom Risk Heuristics</Feature>
              <Feature>Setup Onboarding Call</Feature>
              <Feature>Marketplace Billing</Feature>
            </ul>
            
            <Button className="w-full mt-8 rounded-none border border-zinc-800 bg-transparent text-zinc-400 hover:bg-zinc-900 hover:text-white transition-all text-xs uppercase tracking-wider h-12">
              Integrate with GitHub
            </Button>
          </div>

        </div>
      </div>
    </div>
  );
}

function Feature({ children, disabled }: { children: React.ReactNode, disabled?: boolean }) {
  return (
    <li className={`flex items-start gap-3 text-xs ${disabled ? 'text-zinc-600' : 'text-zinc-300'}`}>
      {disabled ? (
        <XCircle className="h-4 w-4 text-zinc-800 shrink-0" />
      ) : (
        <CheckCircle2 className="h-4 w-4 text-zinc-500 shrink-0" />
      )}
      <span>{children}</span>
    </li>
  );
}
