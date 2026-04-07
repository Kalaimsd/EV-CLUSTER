import { Gauge, ArrowLeft, ArrowRight, Lightbulb, Zap } from 'lucide-react';
import { cn } from '../lib/utils';

export function PowertrainPanel({ vehicle }: { vehicle: any }) {
  const speed = vehicle.speed ?? 0;
  const motorTemp = vehicle.motorTemp ?? 0;
  const throttle = vehicle.throttle ?? 0;
  const rideMode = vehicle.rideMode || 'NORMAL';
  const ind = vehicle.indicators ?? { left: false, right: false, headlight: false, highBeam: false };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
          <Gauge className="w-5 h-5 text-blue-500" />
          Powertrain
        </h2>
        <div className="flex items-center gap-4 bg-zinc-950/50 px-4 py-2 rounded-full border border-zinc-800/50">
          <ArrowLeft className={cn("w-5 h-5 transition-colors", ind.left ? "text-amber-500 animate-pulse" : "text-zinc-700")} />
          <Lightbulb className={cn("w-5 h-5 transition-colors", ind.headlight ? (ind.highBeam ? "text-blue-400" : "text-emerald-400") : "text-zinc-700")} />
          <ArrowRight className={cn("w-5 h-5 transition-colors", ind.right ? "text-amber-500 animate-pulse" : "text-zinc-700")} />
        </div>
      </div>

      <div className="flex flex-col items-center justify-center py-10 bg-zinc-950/50 rounded-xl border border-zinc-800/50 relative overflow-hidden">
        <div className="text-[6rem] leading-none font-bold font-mono text-zinc-100 tracking-tighter relative z-10">
          {speed}
        </div>
        <div className="text-zinc-500 font-medium tracking-widest uppercase mt-2 relative z-10">km/h</div>
        
        {/* Speed ring decoration */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="1" className="text-blue-500/20" />
          <circle 
            cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="3" 
            className="text-blue-500 transition-all duration-500 ease-out" 
            strokeDasharray={`${(speed / 120) * 283} 283`} 
            strokeDashoffset="0" 
            transform="rotate(-90 50 50)" 
          />
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex items-center justify-between bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
          <span className="text-xs text-zinc-500 uppercase tracking-wider">Throttle</span>
          <span className="font-mono text-sm text-zinc-200">{throttle}%</span>
        </div>
        <div className="flex items-center justify-between bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
          <span className="text-xs text-zinc-500 uppercase tracking-wider">Ride Mode</span>
          <span className={cn("font-mono text-sm font-bold", rideMode === 'SPORT' ? "text-red-400" : rideMode === 'ECO' ? "text-emerald-400" : "text-blue-400")}>
            {rideMode}
          </span>
        </div>
        <div className="flex items-center justify-between bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
          <span className="text-xs text-zinc-500 uppercase tracking-wider">Motor Temp</span>
          <span className="font-mono text-sm text-zinc-200">{motorTemp}°C</span>
        </div>
        <div className="flex items-center justify-between bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
          <span className="text-xs text-zinc-500 uppercase tracking-wider">Ignition</span>
          <span className={cn("font-mono text-sm font-bold", vehicle.ignition ? "text-blue-400" : "text-zinc-600")}>
            {vehicle.ignition ? 'ON' : 'OFF'}
          </span>
        </div>
        <div className="flex items-center justify-between bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
          <span className="text-xs text-zinc-500 uppercase tracking-wider">Engine</span>
          <span className={cn("font-mono text-sm font-bold", vehicle.running ? "text-emerald-400" : "text-zinc-600")}>
            {vehicle.running ? 'RUN' : 'STOP'}
          </span>
        </div>
        <div className="flex items-center justify-between bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
          <span className="text-xs text-zinc-500 uppercase tracking-wider">Interlocks</span>
          <span className={cn("font-mono text-sm font-bold", (vehicle.sideStandDown || vehicle.brakePressed) ? "text-amber-400" : "text-emerald-400")}>
            {vehicle.sideStandDown ? 'STAND' : (vehicle.brakePressed ? 'BRAKE' : 'CLEAR')}
          </span>
        </div>
      </div>
    </div>
  );
}
