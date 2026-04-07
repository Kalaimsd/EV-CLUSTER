import { Battery, BatteryCharging, BatteryWarning, Zap, Thermometer, Activity } from 'lucide-react';
import { cn } from '../lib/utils';

export function BatteryPanel({ vehicle }: { vehicle: any }) {
  const soc = vehicle.soc ?? 0;
  const current = vehicle.batteryCurrent ?? 0;
  const voltage = vehicle.batteryVoltage ?? 0;
  const temp = vehicle.batteryTemp ?? 0;
  const cells = vehicle.cellVoltages ?? [];
  const chargeState = vehicle.chargeState || 'IDLE';
  
  const isCharging = chargeState === 'CHARGING';
  const isDischarging = chargeState === 'DISCHARGING';
  const hasFault = vehicle.faults?.some((f: string) => f.includes('BATTERY') || f.includes('BMS') || f.includes('CELL'));

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
          {hasFault ? (
            <BatteryWarning className="w-5 h-5 text-red-500" />
          ) : isCharging ? (
            <BatteryCharging className="w-5 h-5 text-emerald-500" />
          ) : (
            <Battery className="w-5 h-5 text-emerald-500" />
          )}
          Battery System
        </h2>
        <div className="flex items-center gap-3">
          <div className={cn(
            "px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
            isCharging ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
            isDischarging ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" :
            "bg-zinc-800 text-zinc-400 border border-zinc-700"
          )}>
            {chargeState}
          </div>
          <span className={cn("text-3xl font-bold font-mono tracking-tighter", soc > 20 ? "text-emerald-400" : "text-red-400")}>
            {soc}%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-zinc-950/50 rounded-xl p-4 border border-zinc-800/50">
          <div className="text-zinc-500 text-xs font-medium mb-1 flex items-center gap-1.5 uppercase tracking-wider"><Zap className="w-3.5 h-3.5"/> Voltage</div>
          <div className="text-2xl font-mono text-zinc-200">{voltage.toFixed(1)} <span className="text-sm text-zinc-500">V</span></div>
        </div>
        <div className="bg-zinc-950/50 rounded-xl p-4 border border-zinc-800/50">
          <div className="text-zinc-500 text-xs font-medium mb-1 flex items-center gap-1.5 uppercase tracking-wider"><Activity className="w-3.5 h-3.5"/> Current</div>
          <div className={cn("text-2xl font-mono", current > 0 ? "text-emerald-400" : current < 0 ? "text-amber-400" : "text-zinc-200")}>
            {current > 0 ? '+' : ''}{current.toFixed(1)} <span className="text-sm text-zinc-500">A</span>
          </div>
        </div>
        <div className="bg-zinc-950/50 rounded-xl p-4 border border-zinc-800/50 col-span-2">
          <div className="text-zinc-500 text-xs font-medium mb-1 flex items-center gap-1.5 uppercase tracking-wider"><Thermometer className="w-3.5 h-3.5"/> Temperature</div>
          <div className={cn("text-2xl font-mono", temp > 45 ? "text-red-400" : "text-zinc-200")}>
            {temp.toFixed(1)} <span className="text-sm text-zinc-500">°C</span>
          </div>
        </div>
      </div>

      <div>
        <div className="text-zinc-500 text-xs font-medium mb-3 uppercase tracking-wider flex justify-between">
          <span>Individual Cell Voltages</span>
          {cells.length > 0 && (
            <span className="font-mono">Avg: {(cells.reduce((a:number,b:number)=>a+b,0)/cells.length).toFixed(3)}V</span>
          )}
        </div>
        <div className="flex items-end gap-1 h-32 bg-zinc-950/50 p-3 rounded-xl border border-zinc-800/50">
          {cells.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-xs text-zinc-600 font-mono">NO CELL DATA</div>
          ) : (
            cells.map((v: number, i: number) => {
              const minV = 3.0;
              const maxV = 4.2;
              const heightPct = Math.max(5, Math.min(100, ((v - minV) / (maxV - minV)) * 100));
              const avg = cells.reduce((a:number,b:number)=>a+b,0)/cells.length;
              const isImbalanced = Math.abs(v - avg) > 0.05;
              
              return (
                <div key={i} className="flex-1 flex flex-col justify-end group relative h-full">
                  <div 
                    className={cn("w-full rounded-t-sm transition-all", isImbalanced ? "bg-amber-400" : "bg-emerald-500")}
                    style={{ height: `${heightPct}%` }}
                  />
                  <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 bg-zinc-800 text-[10px] px-2 py-1 rounded text-zinc-200 pointer-events-none z-10 whitespace-nowrap font-mono shadow-lg border border-zinc-700">
                    Cell {i+1}: {v.toFixed(3)}V
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
