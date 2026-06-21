import React, { useState, useEffect, useRef } from 'react';
import { ToastContainer, toast } from 'react-toastify';

// Configuration for each session mode
const MODES = {
  WORK: {
    id: 'WORK',
    label: 'Focus Session',
    minutes: 25,
    bgGradient: 'from-neutral-950 via-neutral-900 to-rose-950/40',
    accentColor: 'text-rose-500',
    accentBg: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
    buttonBg: 'bg-rose-600 hover:bg-rose-500 focus:ring-rose-500/50',
    borderColor: 'stroke-rose-500'
  },
  SHORT_BREAK: {
    id: 'SHORT_BREAK',
    label: 'Short Break',
    minutes: 5,
    bgGradient: 'from-neutral-950 via-neutral-900 to-emerald-950/40',
    accentColor: 'text-emerald-500',
    accentBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-500 focus:ring-emerald-500/50',
    borderColor: 'stroke-emerald-500'
  },
  LONG_BREAK: {
    id: 'LONG_BREAK',
    label: 'Long Break',
    minutes: 15,
    bgGradient: 'from-neutral-950 via-neutral-900 to-sky-950/40',
    accentColor: 'text-sky-500',
    accentBg: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
    buttonBg: 'bg-sky-600 hover:bg-sky-500 focus:ring-sky-500/50',
    borderColor: 'stroke-sky-500'
  }
};

const INTRO_SLIDES = [
  { title: "Welcome to Deep Focus", desc: "Your minimal, high-performance companion engineered to eliminate distractions and supercharge deep workflow segments." },
  { title: "The Pomodoro Technique", desc: "Work intensely for 25 minutes (Focus Session), then take a brief 5-minute breather (Short Break) to rest your mind." },
  { title: "Stay Accountable", desc: "Keep track of your consecutive cycles. Complete 4 focus sessions to unlock a well-deserved 15-minute Long Break." },
  { title: "Personalized Settings", desc: "Use the new sidebar configuration panel to change timer durations, toggle auto-transitions, and custom sound profiles." },
  { title: "Immersive Audio", desc: "Built-in browser audio synthesizers alert you dynamically without bloated third-party audio asset downloads." }
];

export default function App() {
  const [currentMode, setCurrentMode] = useState(MODES.WORK);
  const [timeLeft, setTimeLeft] = useState(MODES.WORK.minutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);

  // Custom Settings & Sidebar States
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [durations, setDurations] = useState({ WORK: 25, SHORT_BREAK: 5, LONG_BREAK: 15 });
  const [autoStartNext, setAutoStartNext] = useState(false);
  const [soundVolume, setSoundVolume] = useState(30);

  // Intro Slideshow States
  const [showIntro, setShowIntro] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);

  const timerRef = useRef(null);
  const totalSeconds = durations[currentMode.id] * 60;

  // Initialize custom configurations on mount
  useEffect(() => {
    const hasSeenIntro = localStorage.getItem('hasSeenFocusIntro');
    if (hasSeenIntro) {
      setShowIntro(false);
    }
    setTimeLeft(durations[currentMode.id] * 60);
  }, []);

  // Sync manual settings changes back to active timer if paused
  useEffect(() => {
    if (!isRunning) {
      setTimeLeft(durations[currentMode.id] * 60);
    }
  }, [durations, currentMode]);

  // Handles countdown logic
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [isRunning, currentMode, autoStartNext, durations]);

  // Synchronizes browser tab title with current timer state
  useEffect(() => {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const formattedTime = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    document.title = isRunning ? `(${formattedTime}) Focus` : 'Pomodoro Timer';
  }, [timeLeft, isRunning]);

  // Safely trigger Completion Actions
  const handleTimerComplete = () => {
    setIsRunning(false);
    setIsFlashing(true);

    playSynthesizerNotification();

    toast.success(`🎉 ${currentMode.label} Finished! Time to transition.`, {
      position: "top-center",
      autoClose: 5000,
      theme: "dark",
    });

    setTimeout(() => setIsFlashing(false), 4000);

    // Auto-transition feature logic
    if (autoStartNext) {
      setTimeout(() => {
        if (currentMode.id === 'WORK') {
          switchMode(MODES.SHORT_BREAK);
          setIsRunning(true);
        } else {
          switchMode(MODES.WORK);
          setIsRunning(true);
        }
      }, 1000);
    }
  };

  // Audio Synthesizer relying on local configurations
  const playSynthesizerNotification = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5 note
      osc.frequency.setValueAtTime(880.00, ctx.currentTime + 0.15); // A5 note

      const targetVolume = soundVolume / 100;
      gain.gain.setValueAtTime(targetVolume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch (e) {
      console.warn("Audio Context blocked or unsupported.", e);
    }
  };

  const switchMode = (mode) => {
    setIsRunning(false);
    setIsFlashing(false);
    setCurrentMode(mode);
    setTimeLeft(durations[mode.id] * 60);
  };

  const toggleTimer = () => setIsRunning(!isRunning);

  const resetTimer = () => {
    setIsRunning(false);
    setIsFlashing(false);
    setTimeLeft(durations[currentMode.id] * 60);
  };

  const closeIntro = () => {
    localStorage.setItem('hasSeenFocusIntro', 'true');
    setShowIntro(false);
  };

  const nextSlide = () => {
    if (currentSlide < INTRO_SLIDES.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      closeIntro();
    }
  };

  // Compute Time Strings
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const displaySeconds = seconds < 10 ? `0${seconds}` : seconds;

  // Calculate SVG circular dash offsets
  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = totalSeconds > 0
    ? circumference - (timeLeft / totalSeconds) * circumference
    : circumference;

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center transition-all duration-1000 ease-in-out bg-gradient-to-tr ${isFlashing ? 'bg-red-950/80 animate-pulse' : currentMode.bgGradient} text-neutral-100 font-sans antialiased select-none`}>

      {/* --- SIDEBAR FOR CONFIGURATION --- */}
      <div className={`fixed top-0 left-0 h-full w-80 bg-neutral-900/95 backdrop-blur-2xl border-r border-neutral-800 z-40 transform transition-transform duration-500 ease-out p-6 flex flex-col justify-between shadow-2xl ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div>
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-lg font-semibold tracking-wide text-white">Engine Configuration</h2>
            <button onClick={() => setIsSidebarOpen(false)} className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          <div className="space-y-6">
            {/* Timer Duration Configurations */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-3">Custom Intervals (Min)</label>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-neutral-300">Focus Session</span>
                  <input type="number" min="1" max="180" value={durations.WORK} onChange={(e) => setDurations({ ...durations, WORK: parseInt(e.target.value) || 1 })} className="w-16 bg-neutral-950 border border-neutral-800 rounded-lg px-2 py-1 text-center text-sm font-medium focus:border-rose-500 outline-none" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-neutral-300">Short Break</span>
                  <input type="number" min="1" max="60" value={durations.SHORT_BREAK} onChange={(e) => setDurations({ ...durations, SHORT_BREAK: parseInt(e.target.value) || 1 })} className="w-16 bg-neutral-950 border border-neutral-800 rounded-lg px-2 py-1 text-center text-sm font-medium focus:border-emerald-500 outline-none" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-neutral-300">Long Break</span>
                  <input type="number" min="1" max="120" value={durations.LONG_BREAK} onChange={(e) => setDurations({ ...durations, LONG_BREAK: parseInt(e.target.value) || 1 })} className="w-16 bg-neutral-950 border border-neutral-800 rounded-lg px-2 py-1 text-center text-sm font-medium focus:border-sky-500 outline-none" />
                </div>
              </div>
            </div>

            <hr className="border-neutral-800/60" />

            {/* Workflow Automations */}
            <div className="space-y-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">Automation Settings</label>
              <div className="flex items-center justify-between">
                <span className="text-sm text-neutral-300">Auto-start Breaks & Shifts</span>
                <input type="checkbox" checked={autoStartNext} onChange={(e) => setAutoStartNext(e.target.checked)} className="w-4 h-4 rounded accent-rose-500 bg-neutral-950 border-neutral-800" />
              </div>
            </div>

            <hr className="border-neutral-800/60" />

            {/* Sound Level Adjustments */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Synth Alert Volume</label>
                <span className="text-xs text-neutral-400 font-mono">{soundVolume}%</span>
              </div>
              <input type="range" min="0" max="100" value={soundVolume} onChange={(e) => setSoundVolume(parseInt(e.target.value))} className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-200" />
            </div>
          </div>
        </div>

        <button onClick={() => setShowIntro(true)} className="w-full py-2.5 text-xs font-medium text-neutral-400 hover:text-neutral-200 border border-neutral-800 hover:bg-neutral-800/30 rounded-xl transition-all">
          Replay Welcome Tour
        </button>
      </div>

      {/* --- 5-SLIDE APP INTRO ONBOARDING MODAL --- */}
      {showIntro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl p-6 relative flex flex-col justify-between min-h-[280px]">
            <div>
              <div className="flex justify-between items-center mb-6">
                <div className="flex gap-1.5">
                  {INTRO_SLIDES.map((_, idx) => (
                    <div key={idx} className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentSlide ? 'w-6 bg-neutral-200' : 'w-2 bg-neutral-700'}`} />
                  ))}
                </div>
                <button onClick={closeIntro} className="text-xs font-medium text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer">
                  Skip
                </button>
              </div>

              <h3 className="text-xl font-medium tracking-tight text-white mb-2 transition-all">
                {INTRO_SLIDES[currentSlide].title}
              </h3>
              <p className="text-sm text-neutral-400 leading-relaxed">
                {INTRO_SLIDES[currentSlide].desc}
              </p>
            </div>

            <div className="mt-8 flex justify-end">
              <button onClick={nextSlide} className="px-5 py-2 text-sm font-medium bg-neutral-100 hover:bg-white text-neutral-950 rounded-xl transition-all shadow-sm cursor-pointer">
                {currentSlide === INTRO_SLIDES.length - 1 ? 'Get Started' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MAIN INTERFACE DISPLAY --- */}
      <main className="w-full max-w-md p-6 flex flex-col items-center relative">
        {/* Top Floating Sidebar Toggle Activation Trigger */}
        <button onClick={() => setIsSidebarOpen(true)} className="absolute top-4 left-4 p-2 text-neutral-400 hover:text-white bg-neutral-900/40 rounded-xl border border-neutral-800/30 hover:bg-neutral-800/50 transition-all cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>

        <div className="flex items-center gap-2 mb-8 opacity-80 tracking-wide text-xs uppercase font-semibold text-neutral-400">
          <span className={`w-2 h-2 rounded-full ${isRunning ? 'animate-ping bg-emerald-400' : 'bg-neutral-500'}`}></span>
          Deep Focus Engine
        </div>

        {/* Mode Selector Panel */}
        <div className="flex p-1.5 bg-neutral-900/60 backdrop-blur-xl rounded-2xl border border-neutral-800/50 shadow-2xl mb-12 w-full justify-between">
          {Object.values(MODES).map((mode) => {
            const isActive = currentMode.id === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => switchMode(mode)}
                className={`flex-1 text-sm py-2.5 px-3 rounded-xl font-medium transition-all duration-300 ease-out cursor-pointer ${isActive
                  ? `${mode.accentBg} shadow-sm backdrop-blur-sm transform scale-[1.02]`
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/30'
                  }`}
              >
                {mode.id === 'WORK' ? 'Work' : mode.id === 'SHORT_BREAK' ? 'Short' : 'Long'}
              </button>
            );
          })}
        </div>

        {/* Core Deck Ring Graph */}
        <div className="relative w-72 h-72 flex items-center justify-center mb-12 group">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 280 280">
            <circle cx="140" cy="140" r={radius} className="stroke-neutral-800/40 fill-none" strokeWidth="6" />
            <circle
              cx="140"
              cy="140"
              r={radius}
              className={`fill-none transition-all duration-300 ${currentMode.borderColor}`}
              strokeWidth="6"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          </svg>

          <div className="absolute flex flex-col items-center justify-center text-center">
            <span className="text-6xl font-extralight tracking-tighter tabular-nums text-white">
              {minutes}:{displaySeconds}
            </span>
            <span className={`text-xs mt-2 tracking-widest uppercase font-medium transition-colors duration-500 ${currentMode.accentColor}`}>
              {isRunning ? 'Stay Immersed' : 'Paused'}
            </span>
          </div>
        </div>

        {/* Main Controls Hub */}
        <div className="flex items-center gap-6 w-full justify-center">
          <button onClick={resetTimer} title="Reset Timer" className="p-4 rounded-2xl bg-neutral-900/60 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 border border-neutral-800/40 active:scale-95 transition-all cursor-pointer shadow-lg">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.253 8H18" /></svg>
          </button>

          <button onClick={toggleTimer} className={`px-10 py-4 rounded-2xl text-white font-medium tracking-wide shadow-xl active:scale-[0.98] transition-all duration-300 ease-out flex items-center gap-3 cursor-pointer focus:outline-none focus:ring-4 ${currentMode.buttonBg}`}>
            {isRunning ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M6.75 5.25a.75.75 0 0 1 .75-.75H9a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H7.5a.75.75 0 0 1-.75-.75V5.25Zm7.5 0a.75.75 0 0 1 .75-.75h1.5a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75h-1.5a.75.75 0 0 1-.75-.75V5.25Z" clipRule="evenodd" /></svg>
                Pause
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clipRule="evenodd" /></svg>
                Focus
              </>
            )}
          </button>
        </div>
      </main>

      <ToastContainer />
    </div>
  );
}