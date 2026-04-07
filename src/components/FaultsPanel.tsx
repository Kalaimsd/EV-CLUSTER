import { AlertTriangle, CheckCircle2, WifiOff, Clock } from 'lucide-react';

export function FaultsPanel({ vehicle }: { vehicle: any }) {
  const activeFaults = vehicle?.faults || [];
  const isOffline = vehicle?.online === false;
  
  const lastUpdated = vehicle?.lastUpdated ? new Date(vehicle.lastUpdated) : null;
  const isStale = lastUpdated ? (new Date().getTime() - lastUpdated.getTime()) > 30000 : true;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl flex flex-col gap-4">
      <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
        <AlertTriangle className="w-5 h-5 text-amber-500" />
        System Diagnostics
      </h2>

      <div className="space-y-3">
        {isOffline && (
          <div className="bg-zinc-800/80 border border-zinc-700 rounded-lg p-3 flex items-start gap-3">
            <WifiOff className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-zinc-300 font-semibold text-sm">Vehicle Offline</div>
              <div className="text-zinc-500 text-xs mt-0.5">Cannot reach vehicle telemetry</div>
            </div>
          </div>
        )}

        {isStale && !isOffline && (
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 flex items-start gap-3">
            <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-amber-400 font-semibold text-sm">Stale Data Warning</div>
              <div className="text-amber-500/70 text-xs mt-0.5">Data is older than 30 seconds</div>
            </div>
          </div>
        )}

        {activeFaults.map((fault: string, idx: number) => (
          <div key={idx} className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-red-400 font-mono text-sm font-bold">{fault}</div>
              <div className="text-red-500/70 text-xs mt-0.5">Requires immediate attention</div>
            </div>
          </div>
        ))}

        {activeFaults.length === 0 && !isOffline && !isStale && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-6 flex flex-col items-center justify-center text-center gap-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-500" />
            <div>
              <div className="text-emerald-400 font-semibold">System Normal</div>
              <div className="text-emerald-500/70 text-sm">No active faults detected</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
