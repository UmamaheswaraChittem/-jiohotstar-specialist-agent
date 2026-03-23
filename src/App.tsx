import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Activity, Globe, MessageSquare, ShieldCheck, Terminal, Copy, CheckCircle2, Tv, Play, Info } from 'lucide-react';

export default function App() {
  const [status, setStatus] = useState<any>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/status')
      .then(res => res.json())
      .then(data => setStatus(data))
      .catch(err => console.error('Failed to fetch status:', err));
  }, []);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  const appUrl = window.location.origin;

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-blue-500/30 overflow-x-hidden">
      {/* Cinematic Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-blue-600/10 blur-[150px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-orange-600/10 blur-[150px] rounded-full animate-pulse" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
      </div>

      <main className="relative z-10 max-w-6xl mx-auto px-6 py-12 lg:py-24">
        {/* Hero Section */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-20 text-center lg:text-left"
        >
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 mb-6">
            <div className="px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-[10px] font-bold uppercase tracking-[0.2em]">
              Entertainment Concierge
            </div>
            <div className="flex items-center gap-2 text-zinc-500 text-[10px] font-bold uppercase tracking-[0.2em]">
              <Activity size={14} className="text-orange-500 animate-pulse" />
              Expert System Active
            </div>
          </div>
          
          <h1 className="text-6xl lg:text-8xl font-black tracking-tighter mb-8 leading-[0.9]">
            JioHotstar <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 via-white to-orange-500">
              Specialist Agent
            </span>
          </h1>
          
          <p className="text-zinc-400 text-xl max-w-3xl leading-relaxed mx-auto lg:mx-0">
            Your cinematic concierge for the JioHotstar merger. Expert guidance on mobile-to-TV linking, 
            plan eligibility, and seamless entertainment transitions.
          </p>
        </motion.div>

        {/* Integration Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-12">
          {/* Discovery Card */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2 p-10 rounded-[2.5rem] bg-zinc-900/40 border border-white/5 backdrop-blur-3xl relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
              <Globe size={120} />
            </div>
            
            <h2 className="text-2xl font-bold flex items-center gap-3 mb-8">
              <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400">
                <Globe size={24} />
              </div>
              Orchestration Discovery
            </h2>
            
            <p className="text-zinc-400 mb-8 max-w-md">
              Connect this agent to the Kore.ai Adaptive Network using the discovery endpoint below.
            </p>
            
            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] mb-3 block">Discovery Endpoint</label>
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-black/60 border border-white/10 group/code">
                  <code className="text-sm text-blue-400 truncate flex-1 font-mono">{appUrl}/.well-known/agent.json</code>
                  <button 
                    onClick={() => copyToClipboard(`${appUrl}/.well-known/agent.json`, 'discovery')}
                    className="p-3 hover:bg-white/10 rounded-xl transition-all text-zinc-500 hover:text-white active:scale-95"
                  >
                    {copied === 'discovery' ? <CheckCircle2 size={20} className="text-blue-500" /> : <Copy size={20} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-10 flex items-start gap-4 p-5 rounded-2xl bg-blue-500/5 border border-blue-500/10">
              <Info className="text-blue-400 shrink-0 mt-0.5" size={18} />
              <p className="text-sm text-zinc-500 leading-relaxed">
                Ensure you have set the <code className="text-blue-300">OPENAI_API_KEY</code> in your environment settings for the AI brain to function.
              </p>
            </div>
          </motion.div>

          {/* Quick Stats Card */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="p-10 rounded-[2.5rem] bg-gradient-to-br from-zinc-900/60 to-black border border-white/5 backdrop-blur-3xl flex flex-col justify-between"
          >
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-3 mb-8">
                <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400">
                  <Terminal size={24} />
                </div>
                Protocol
              </h2>
              
              <div className="space-y-5">
                <div className="flex justify-between items-center pb-4 border-b border-white/5">
                  <span className="text-zinc-500 text-sm">A2A Version</span>
                  <span className="font-bold text-blue-400">2.0.0</span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b border-white/5">
                  <span className="text-zinc-500 text-sm">Model</span>
                  <span className="font-bold text-orange-400">{status?.model || '4.1'}</span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b border-white/5">
                  <span className="text-zinc-500 text-sm">Status</span>
                  <span className="flex items-center gap-2 text-emerald-400 font-bold">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-8 border-t border-white/5">
              <div className="flex items-center gap-3 text-zinc-400 text-sm">
                <ShieldCheck size={18} className="text-blue-500" />
                Compliance Verified
              </div>
            </div>
          </motion.div>
        </div>

        {/* Features Section */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8 p-12 rounded-[3rem] bg-zinc-900/20 border border-white/5"
        >
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400">
              <Tv size={24} />
            </div>
            <h4 className="text-lg font-bold">TV Linking</h4>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Step-by-step guidance for linking mobile subscriptions to Smart TVs and streaming devices.
            </p>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center text-orange-400">
              <Play size={24} />
            </div>
            <h4 className="text-lg font-bold">Plan Eligibility</h4>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Instant verification of OTT plan benefits and premium content access across the new merger.
            </p>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center text-purple-400">
              <MessageSquare size={24} />
            </div>
            <h4 className="text-lg font-bold">Cinematic AI</h4>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Powered by {status?.model || '4.1'} with a specialized cinematic persona for an immersive support experience.
            </p>
          </div>
        </motion.div>

        {/* Footer */}
        <footer className="mt-24 pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-orange-600" />
            <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-zinc-500">
              Jio Entertainment AI
            </span>
          </div>
          <p className="text-zinc-600 text-[10px] font-bold uppercase tracking-[0.2em]">
            Built for Kore.ai Adaptive Network Orchestration
          </p>
        </footer>
      </main>
    </div>
  );
}
