
import React, { useState, useEffect, useMemo, useRef } from 'react';
import Snowfall from './components/Snowfall';
import DiggingGame from './components/DiggingGame';
import SupportAIVoice from './components/SupportAIVoice';
import FestiveLoader from './components/FestiveLoader';
import { Gift, GameState, AIPersona, Mutation, EventMap, LuckEvent } from './types';

const CURRENT_VERSION = '2.5.0';

const LUCK_EVENTS: LuckEvent[] = [
  { name: 'MADNESS', multiplier: 5555555555, icon: '🌀', color: 'text-purple-500' },
  { name: 'MEGA...', multiplier: 50000, icon: '🌋', color: 'text-orange-600' },
  { name: 'LEVIATHA...', multiplier: 50000, icon: '🐉', color: 'text-blue-700' },
  { name: 'GALAXY', multiplier: 46838, icon: '🌌', color: 'text-indigo-400' },
  { name: 'EARTHQUAKE', multiplier: 20000, icon: '🌍', color: 'text-yellow-900' },
  { name: '67...', multiplier: 6767, icon: '⚔️', color: 'text-red-700' },
  { name: 'MAYHEM', multiplier: 5000, icon: '💥', color: 'text-orange-500' },
  { name: 'EGG HORDE', multiplier: 2020, icon: '🥚', color: 'text-emerald-400' },
  { name: 'CORRUPTION', multiplier: 2000, icon: '💀', color: 'text-purple-900' },
  { name: 'SUPERSIZER', multiplier: 1000, icon: '⬆️', color: 'text-green-500' },
  { name: 'ALIENS', multiplier: 1000, icon: '👽', color: 'text-lime-400' },
  { name: 'GHASTLY..', multiplier: 666, icon: '👻', color: 'text-blue-200' },
  { name: 'POND...', multiplier: 5, icon: '🐸', color: 'text-green-400' },
  { name: 'TACOS', multiplier: 100, icon: '🌮', color: 'text-orange-300' },
  { name: 'FOOD', multiplier: 600, icon: '🍕', color: 'text-red-400' },
];

interface ActiveProtocol {
  id: string;
  name: string;
  icon: string;
  multiplier: number;
  expiresAt: number;
  type: 'luck' | 'weather';
}

const App: React.FC = () => {
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [showChangelog, setShowChangelog] = useState(false);
  const [isShutdown, setIsShutdown] = useState(() => localStorage.getItem('ares_shutdown') === 'true');
  const [currentMap, setCurrentMap] = useState<EventMap>('CHRISTMAS');

  // Stats & Revenue
  const [activeLevel, setActiveLevel] = useState<number | string>(() => localStorage.getItem('cd_level') || 0);
  const [activeCoins, setActiveCoins] = useState<number>(() => parseInt(localStorage.getItem('cd_coins') || '0'));
  const [adminTreasury, setAdminTreasury] = useState<number>(() => parseInt(localStorage.getItem('admin_treasury') || '0'));
  const [activeProtocols, setActiveProtocols] = useState<ActiveProtocol[]>(() => {
    const saved = localStorage.getItem('cd_protocols');
    if (!saved) return [];
    try {
      return JSON.parse(saved).filter((p: any) => p.expiresAt > Date.now());
    } catch { return []; }
  });

  // Timer Logic: 2 Days Countdown
  const [timerEnd] = useState(() => {
    const saved = localStorage.getItem('cd_timer_end_new');
    if (saved) return parseInt(saved);
    const end = Date.now() + 2 * 24 * 60 * 60 * 1000;
    localStorage.setItem('cd_timer_end_new', end.toString());
    return end;
  });
  const [timeLeft, setTimeLeft] = useState(timerEnd - Date.now());

  const [activeAnnouncement, setActiveAnnouncement] = useState<{ text: string; icon?: string; type: 'EVENT' | 'BROADCAST' | 'ABUSE' | 'SYNC' } | null>(null);
  const [permissionRequested, setPermissionRequested] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<AIPersona>('Owner');
  const [showSupportHub, setShowSupportHub] = useState(false);

  // Admin Pending States
  const [pendingLevel, setPendingLevel] = useState<string>(activeLevel.toString());
  const [pendingCoins, setPendingCoins] = useState<string>(activeCoins.toString());
  const [pendingEventCounts, setPendingEventCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    localStorage.setItem('cd_level', activeLevel.toString());
    localStorage.setItem('cd_coins', activeCoins.toString());
    localStorage.setItem('admin_treasury', adminTreasury.toString());
    localStorage.setItem('cd_protocols', JSON.stringify(activeProtocols));
    localStorage.setItem('ares_shutdown', isShutdown.toString());
  }, [activeLevel, activeCoins, adminTreasury, activeProtocols, isShutdown]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialLoad(false);
      const lastSeen = localStorage.getItem('cd_version');
      if (lastSeen !== CURRENT_VERSION) {
        setShowChangelog(true);
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const countdown = setInterval(() => {
      const remaining = timerEnd - Date.now();
      setTimeLeft(remaining > 0 ? remaining : 0);
    }, 1000);
    return () => clearInterval(countdown);
  }, [timerEnd]);

  const formatCountdown = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const days = Math.floor(totalSeconds / (3600 * 24));
    const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${days}D ${hours}H ${minutes}M ${seconds}S`;
  };

  const activeLuckBonus = useMemo(() => activeProtocols.reduce((total, p) => total + p.multiplier, 0), [activeProtocols]);
  const activeMultiplierText = useMemo(() => `${(activeLuckBonus || 1).toLocaleString()}X`, [activeLuckBonus]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setActiveProtocols(prev => prev.filter(p => p.expiresAt > now));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setIsAdminOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleShutdown = () => {
    const next = !isShutdown;
    setIsShutdown(next);
    if (next) {
      setActiveAnnouncement({ text: "ARES CORE TERMINATED - ERROR 404", type: 'ABUSE', icon: '🚫' });
      setIsAdminOpen(false);
    } else {
      setActiveAnnouncement({ text: "ARES CORE RESTORED", type: 'SYNC', icon: '🔋' });
    }
  };

  const buyServerLuck = () => {
    if (isShutdown) return;
    setAdminTreasury(prev => prev + 50000);
    setActiveProtocols(prev => [...prev, {
      id: `SHOP-${Date.now()}`,
      name: 'SERVER LUCK',
      icon: '🎰',
      multiplier: 88888,
      expiresAt: Date.now() + (15 * 60 * 1000),
      type: 'luck'
    }]);
    setActiveAnnouncement({ text: "SHOP PURCHASE SYNCED", icon: '💸', type: 'SYNC' });
    setIsShopOpen(false);
    setTimeout(() => setActiveAnnouncement(null), 5000);
  };

  const applyAdminChanges = () => {
    if (!permissionRequested) {
      setPermissionRequested(true);
      return;
    }
    setActiveLevel(pendingLevel);
    setActiveCoins(parseInt(pendingCoins) || 0);
    
    const durationMs = 15 * 60 * 1000;
    const expiry = Date.now() + durationMs;
    const newProtocols: ActiveProtocol[] = [];
    LUCK_EVENTS.forEach(e => {
      const count = pendingEventCounts[e.name] || 0;
      for (let i = 0; i < count; i++) {
        newProtocols.push({ id: `${e.name}-${Date.now()}-${i}`, name: e.name, icon: e.icon, multiplier: e.multiplier, expiresAt: expiry, type: 'luck' });
      }
    });
    setActiveProtocols(prev => [...prev, ...newProtocols]);
    setPendingEventCounts({});
    setPermissionRequested(false);
    setIsAdminOpen(false);
    setActiveAnnouncement({ text: "SYNCED SUCCESSFUL", type: 'SYNC', icon: '✅' });
    setTimeout(() => setActiveAnnouncement(null), 5000);
  };

  const handleDismissChangelog = () => {
    setShowChangelog(false);
    localStorage.setItem('cd_version', CURRENT_VERSION);
  };

  const handleGiftFound = (gift: Gift) => {
    setActiveCoins(prev => prev + 10000); 
  };

  const handleOnDigClick = () => {
    const baseReward = 50;
    const luckBonus = Math.floor(activeLuckBonus / 1000);
    setActiveCoins(prev => prev + baseReward + luckBonus);
  };

  if (isInitialLoad) return <FestiveLoader />;

  return (
    <div className={`min-h-screen relative flex flex-col items-center justify-center p-4 transition-all duration-1000 overflow-hidden ${isShutdown ? 'bg-black' : 'bg-[#0a1f1a]'}`}>
      <div className={`fixed inset-0 z-0 bg-gradient-to-b ${isShutdown ? 'from-red-950/20 to-black' : 'from-[#0a1f1a] to-[#05110d]'}`}></div>
      {!isShutdown && <Snowfall currentMap={currentMap} />}

      {/* Changelog Modal */}
      {showChangelog && !isShutdown && (
        <div className="fixed inset-0 z-[6000] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-black/90 backdrop-blur-3xl"></div>
           <div className="relative w-full max-w-2xl bg-[#080d1a] border-4 border-emerald-500/20 rounded-[4rem] p-16 shadow-[0_0_100px_rgba(16,185,129,0.1)] animate-in zoom-in duration-500">
              <div className="text-center mb-12">
                 <h2 className="text-[12px] font-black uppercase text-emerald-500 tracking-[0.6em] mb-4">SYSTEM NOTIFICATION</h2>
                 <h3 className="christmas-font text-8xl text-white italic font-bold">What's New</h3>
                 <p className="text-white/20 font-mono text-[10px] mt-2">BUILD VERSION: {CURRENT_VERSION}</p>
              </div>

              <div className="space-y-8 mb-12">
                 <div className="flex gap-6 items-start">
                    <span className="text-4xl">🌩️</span>
                    <div>
                       <h4 className="text-xl font-black text-white italic uppercase">STORM DECOMMISSIONED</h4>
                       <p className="text-sm text-white/50 leading-relaxed">The 'Glitchstorm' weather logic has been disabled. System stabilization timer set to 48 hours for final removal.</p>
                    </div>
                 </div>
                 <div className="flex gap-6 items-start">
                    <span className="text-4xl">⚡</span>
                    <div>
                       <h4 className="text-xl font-black text-white italic uppercase">PERSONA PURGE</h4>
                       <p className="text-sm text-white/50 leading-relaxed">The Modifier protocol (Lightning Bolt) has been successfully removed from the support matrix.</p>
                    </div>
                 </div>
                 <div className="flex gap-6 items-start">
                    <span className="text-4xl">⚙️</span>
                    <div>
                       <h4 className="text-xl font-black text-white italic uppercase">ROOT ACCESS RESTORED</h4>
                       <p className="text-sm text-white/50 leading-relaxed">The original Admin Terminal design is now fully synced, including the requested Admin Treasury integration.</p>
                    </div>
                 </div>
              </div>

              <button 
                onClick={handleDismissChangelog}
                className="w-full py-8 rounded-[2rem] bg-emerald-600 text-white font-black uppercase tracking-[0.4em] text-2xl hover:bg-emerald-500 active:scale-95 transition-all shadow-2xl"
              >
                Enter Matrix
              </button>
           </div>
        </div>
      )}

      {/* 2-Day Countdown Header */}
      {!isShutdown && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center">
           <p className="text-[10px] font-black uppercase text-emerald-500 tracking-[0.6em] mb-2 drop-shadow-lg">STORM REMOVAL PROTOCOL ACTIVE</p>
           <div className="bg-black/80 backdrop-blur-xl border-2 border-emerald-500/30 px-12 py-3 rounded-full shadow-[0_0_40px_rgba(16,185,129,0.2)]">
              <span className="text-3xl font-black text-white italic tracking-widest">{formatCountdown(timeLeft)}</span>
           </div>
        </div>
      )}

      {/* 404 SHUTDOWN UI */}
      {isShutdown && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center text-center p-8 pointer-events-none select-none">
          <h1 className="text-[18rem] font-black italic text-red-600 leading-none drop-shadow-[0_0_100px_rgba(220,38,38,0.5)] animate-pulse">404</h1>
          <p className="text-4xl font-black uppercase text-red-500 tracking-[0.8em] italic mt-4">SERVER SHUT DOWN</p>
        </div>
      )}

      {/* Admin Terminal (F1) */}
      {isAdminOpen && (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#020617]/98 backdrop-blur-[40px]" onClick={() => setIsAdminOpen(false)}></div>
          <div className="relative w-full max-w-[98vw] h-[95vh] bg-[#020617] border border-white/5 rounded-[1.5rem] p-16 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in duration-200">
            
            <div className="flex justify-between items-start mb-20">
              <div className="space-y-3">
                <h2 className="text-[9rem] font-black italic text-white tracking-tight uppercase leading-none">ROOT ACCESS</h2>
                <div className="flex items-center gap-6">
                  <p className="text-[14px] font-black uppercase text-emerald-500 tracking-[0.5em]">SYSTEM STATUS: STABLE</p>
                  <button onClick={handleShutdown} className="bg-red-600 text-white px-10 py-2.5 rounded-full text-[11px] font-black uppercase tracking-[0.2em] hover:brightness-110 active:scale-95 transition-all">
                    {isShutdown ? 'REBOOT CORE' : 'STOP GAMES (404)'}
                  </button>
                </div>
              </div>

              <div className="bg-[#121102] border-2 border-yellow-500/30 p-10 rounded-[2.5rem] min-w-[320px] shadow-2xl">
                 <div className="flex flex-col items-center">
                    <p className="text-yellow-500 font-black uppercase tracking-[0.5em] text-[12px] mb-6">Admin Treasury</p>
                    <div className="flex items-center gap-8">
                       <div className="w-24 h-24 bg-yellow-500 rounded-full flex items-center justify-center shadow-[0_0_50px_rgba(234,179,8,0.5)]">
                          <span className="text-5xl">🏛️</span>
                       </div>
                       <span className="text-[7.5rem] font-black text-white leading-none tabular-nums">{adminTreasury.toLocaleString()}</span>
                    </div>
                 </div>
              </div>
            </div>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-24 overflow-hidden">
              <div className="flex flex-col space-y-16">
                <h3 className="text-[12px] font-black uppercase text-white/30 tracking-[0.6em] border-b border-white/5 pb-4">Identity Forge</h3>
                <div className="space-y-10">
                  <div className="relative group">
                    <input 
                      type="text" 
                      value={pendingCoins} 
                      onChange={e => setPendingCoins(e.target.value)}
                      className="w-full h-32 bg-black border-2 border-white/5 rounded-3xl px-12 text-white text-5xl font-black outline-none focus:border-emerald-500 transition-all placeholder:text-white/10"
                    />
                    <span className="absolute right-12 top-1/2 -translate-y-1/2 text-[12px] font-black text-white/20 uppercase tracking-[0.3em]">Registry Coins</span>
                  </div>
                  <div className="relative group">
                    <input 
                      type="text" 
                      value={pendingLevel} 
                      onChange={e => setPendingLevel(e.target.value)}
                      className="w-full h-32 bg-black border-2 border-white/5 rounded-3xl px-12 text-white text-5xl font-black outline-none focus:border-emerald-500 transition-all placeholder:text-white/10"
                    />
                    <span className="absolute right-12 top-1/2 -translate-y-1/2 text-[12px] font-black text-white/20 uppercase tracking-[0.3em]">Admin Level</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col space-y-16 h-full overflow-hidden">
                <h3 className="text-[12px] font-black uppercase text-white/30 tracking-[0.6em] border-b border-white/5 pb-4">Luck Matrices</h3>
                <div className="grid grid-cols-5 gap-6 overflow-y-auto pr-6 scrollbar-hide pb-32">
                  {LUCK_EVENTS.map(e => (
                    <button 
                      key={e.name} 
                      onClick={() => setPendingEventCounts(prev => ({...prev, [e.name]: (prev[e.name] || 0) + 1}))}
                      className={`h-32 rounded-[2rem] bg-[#0c162d] border-2 transition-all flex flex-col items-center justify-center gap-2 group relative shadow-lg ${pendingEventCounts[e.name] ? 'border-emerald-500 bg-emerald-500/10' : 'border-white/5 hover:border-white/20'}`}
                    >
                      {pendingEventCounts[e.name] && <span className="absolute -top-4 -right-4 w-10 h-10 bg-emerald-500 text-white rounded-full flex items-center justify-center text-sm font-black shadow-2xl z-10 border-4 border-[#020617]">{pendingEventCounts[e.name]}</span>}
                      <span className="text-5xl group-hover:scale-110 transition-transform">{e.icon}</span>
                      <span className="text-[10px] font-black text-white/40 uppercase tracking-tighter truncate w-full text-center px-4">{e.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-16 pb-8">
              <button 
                onClick={applyAdminChanges}
                className={`w-full h-40 rounded-[2.5rem] text-[3.5rem] font-black uppercase tracking-[0.4em] transition-all shadow-[0_20px_60px_rgba(0,0,0,0.5)] active:scale-95 ${permissionRequested ? 'bg-orange-600 text-white animate-pulse' : 'bg-[#10b981] text-white hover:brightness-110'}`}
              >
                {permissionRequested ? 'SYNCING MATRIX...' : 'COMMIT CORE CHANGES'}
              </button>
            </div>
          </div>
        </div>
      )}

      {!isShutdown && (
        <div className="z-[60] w-full max-w-6xl flex flex-col items-center space-y-16 animate-in fade-in duration-1000">
          <header className="text-center w-full flex flex-col items-center space-y-10 mt-20">
             <div className="flex flex-wrap items-center justify-center gap-6 relative z-[70]">
                <div className="px-8 py-4 rounded-full text-[12px] font-black uppercase bg-yellow-600/10 text-yellow-500 border-2 border-yellow-500/30 backdrop-blur-md shadow-2xl">🪙 {activeCoins.toLocaleString()}</div>
                <div className="px-8 py-4 rounded-full text-[12px] font-black uppercase bg-emerald-600/10 text-emerald-500 border-2 border-emerald-500/30 backdrop-blur-md shadow-2xl">REGISTRY: {activeLevel}</div>
                <div className="px-8 py-4 rounded-full text-[12px] font-black uppercase bg-red-600 text-white shadow-[0_0_50px_rgba(220,38,38,0.7)] backdrop-blur-md">MATRIX: {activeMultiplierText}</div>
             </div>
             <h1 className="christmas-font text-8xl md:text-[12rem] font-bold tracking-tighter italic leading-none text-red-600 drop-shadow-[0_0_80px_rgba(220,38,38,0.8)]">Christmas Dig</h1>
          </header>

          <main className="w-full relative p-16 md:p-24 rounded-[5rem] md:rounded-[10rem] border-[12px] border-white/5 bg-black/40 backdrop-blur-[100px] shadow-2xl">
             <div onClick={handleOnDigClick}>
                <DiggingGame onGiftFound={handleGiftFound} isRedeemed={false} luckLevel={activeLuckBonus || 1} multiplier={activeMultiplierText} currentMap={currentMap} userLevel={activeLevel} mutations={[]} />
             </div>
          </main>

          <footer className="fixed bottom-12 left-0 right-0 z-50 flex justify-center pointer-events-none">
            <div className="flex items-center gap-8 p-6 md:p-8 rounded-full border-2 border-white/10 bg-[#080d1a]/98 backdrop-blur-[100px] shadow-2xl pointer-events-auto transition-all scale-[0.85] md:scale-110">
              <div className="flex items-center gap-4">
                {(['Owner', 'Expert', 'Developer', 'Knowing'] as AIPersona[]).map(persona => (
                  <button key={persona} onClick={() => { setSelectedPersona(persona); setShowSupportHub(true); }} className={`w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center text-3xl md:text-4xl transition-all hover:-translate-y-4 border-2 ${selectedPersona === persona ? 'border-emerald-500 bg-emerald-500/20' : 'border-white/5 bg-white/5'}`}>
                    {persona === 'Owner' && '👑'}
                    {persona === 'Expert' && '🎓'}
                    {persona === 'Developer' && '💻'}
                    {persona === 'Knowing' && '👁️'}
                  </button>
                ))}
              </div>
              <button onClick={() => setIsShopOpen(true)} className="ml-8 px-12 h-16 md:h-20 rounded-full flex items-center justify-center text-xl md:text-2xl font-black uppercase tracking-widest transition-all bg-yellow-500 text-black shadow-2xl hover:scale-110 active:scale-95">Shop</button>
              <button onClick={() => setIsAdminOpen(true)} className="ml-4 w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center text-3xl md:text-4xl transition-all bg-emerald-600 text-white shadow-2xl hover:rotate-90">⚙️</button>
            </div>
          </footer>
        </div>
      )}

      {showSupportHub && !isShutdown && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/98 backdrop-blur-[120px]" onClick={() => setShowSupportHub(false)}></div>
          <div className="relative border-4 border-white/10 bg-[#080d1a] w-full max-w-lg rounded-[6rem] p-16 md:p-20 shadow-2xl animate-in zoom-in duration-500">
            <SupportAIVoice onClose={() => setShowSupportHub(false)} onAddMeasure={() => {}} isBloodMoon={false} isBlackMoonEvil={false} activeMultiplier={activeMultiplierText} persona={selectedPersona} />
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
