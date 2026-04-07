import { Cloud, Server, AlertCircle, RefreshCw } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '../lib/utils';

interface ConnectivityPanelProps {
  vehicle: any;
}

export function ConnectivityPanel({ vehicle }: ConnectivityPanelProps) {
  const isCloudConnected = vehicle.cloudSyncStatus === 'CONNECTED';
  const isBikeOnline = vehicle.online;
  const twinSource = vehicle.twinStateSource || 'CLOUD';
  
  // Calculate if data is stale (e.g., older than 30 seconds)
  const lastUpdated = vehicle.lastUpdated ? new Date(vehicle.lastUpdated) : null;
  const isStale = lastUpdated ? (new Date().getTime() - lastUpdated.getTime()) > 30000 : true;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl overflow-hidden">
      <div className="p-4 border-b border-zinc-800 bg-zinc-900/80 flex items-center gap-2">
        <Server className="w-5 h-5 text-zinc-400" />
        <h2 className="text-lg font-semibold text-zinc-100">Connectivity & Sync</h2>
      </div>
      
      <div className="p-6 space-y-6">
        
        {/* Status Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-zinc-800/50 rounded-xl p-4 border border-zinc-700/50">
            <div className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-2">Cloud Status</div>
            <div className="flex items-center gap-2">
              <div className={cn("w-2.5 h-2.5 rounded-full", isCloudConnected ? "bg-emerald-500" : "bg-red-500")} />
              <span className={cn("font-medium", isCloudConnected ? "text-emerald-400" : "text-red-400")}>
                {isCloudConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          </div>

          <div className="bg-zinc-800/50 rounded-xl p-4 border border-zinc-700/50">
            <div className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-2">Bike Status</div>
            <div className="flex items-center gap-2">
              <div className={cn("w-2.5 h-2.5 rounded-full", isBikeOnline ? "bg-emerald-500" : "bg-red-500")} />
              <span className={cn("font-medium", isBikeOnline ? "text-emerald-400" : "text-red-400")}>
                {isBikeOnline ? 'Online' : 'Offline'}
              </span>
            </div>
          </div>
        </div>

        {/* Twin State Source */}
        <div className="bg-zinc-800/30 rounded-xl p-4 border border-zinc-700/30 flex items-center justify-between">
          <div>
            <div className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-1">Twin State Source</div>
            <div className="flex items-center gap-2 text-zinc-300 font-medium">
              <Cloud className="w-4 h-4 text-blue-400" />
              {twinSource} TWIN
            </div>
          </div>
          {isStale && (
            <div className="flex items-center gap-1.5 text-amber-500 bg-amber-500/10 px-2.5 py-1 rounded-full text-xs font-medium border border-amber-500/20">
              <AlertCircle className="w-3.5 h-3.5" />
              STALE CACHE
            </div>
          )}
        </div>

        {/* Last Sync */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-zinc-500">Last Sync</span>
          <div className="flex items-center gap-2 text-zinc-300">
            <RefreshCw className={cn("w-3.5 h-3.5 text-zinc-400", !isStale && isBikeOnline && "animate-spin-slow")} />
            {lastUpdated ? formatDistanceToNow(lastUpdated, { addSuffix: true }) : 'Never'}
          </div>
        </div>

      </div>
    </div>
  );
}
