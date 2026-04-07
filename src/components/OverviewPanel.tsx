import { Activity, Wifi, WifiOff, Clock, User, Zap } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '../lib/utils';

interface OverviewPanelProps {
  vehicle: any;
}

export function OverviewPanel({ vehicle }: OverviewPanelProps) {
  const isOnline = vehicle.online;
  const isCloudConnected = vehicle.cloudSyncStatus === 'CONNECTED';
  const status = vehicle.scooterStatus || 'OFF';

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'RUNNING': return 'bg-emerald-500 text-emerald-950';
      case 'READY': return 'bg-blue-500 text-blue-950';
      case 'CHARGING': return 'bg-amber-500 text-amber-950';
      case 'FAULT': return 'bg-red-500 text-red-950';
      case 'OFFLINE': return 'bg-zinc-500 text-zinc-950';
      default: return 'bg-zinc-700 text-zinc-300';
    }
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
      
      {/* Primary Status */}
      <div className="flex items-center gap-6">
        <div className="relative">
          <div className={cn("w-20 h-20 rounded-full flex items-center justify-center", getStatusColor(status))}>
            <Zap className="w-10 h-10" />
          </div>
          {isOnline && (
            <span className="absolute bottom-0 right-0 w-5 h-5 bg-emerald-500 border-4 border-zinc-900 rounded-full"></span>
          )}
        </div>
        
        <div>
          <h1 className="text-3xl font-bold text-zinc-100 tracking-tight mb-1">
            {vehicle.name || 'EV Scooter'}
          </h1>
          <div className="flex items-center gap-3">
            <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider", getStatusColor(status))}>
              {status}
            </span>
            <span className="text-sm text-zinc-400 flex items-center gap-1">
              <Activity className="w-4 h-4" />
              {vehicle.rideMode || 'NORMAL'} MODE
            </span>
          </div>
        </div>
      </div>

      {/* Secondary Info */}
      <div className="flex flex-wrap md:flex-nowrap items-center gap-6 md:gap-10 text-sm">
        
        <div className="flex flex-col gap-1">
          <span className="text-zinc-500 uppercase tracking-wider text-xs font-semibold">Cloud Sync</span>
          <div className="flex items-center gap-2 text-zinc-300">
            {isCloudConnected ? <Wifi className="w-4 h-4 text-emerald-500" /> : <WifiOff className="w-4 h-4 text-red-500" />}
            <span className={isCloudConnected ? 'text-emerald-400' : 'text-red-400'}>
              {isCloudConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-zinc-500 uppercase tracking-wider text-xs font-semibold">Last Updated</span>
          <div className="flex items-center gap-2 text-zinc-300">
            <Clock className="w-4 h-4 text-zinc-400" />
            <span>
              {vehicle.lastUpdated 
                ? formatDistanceToNow(new Date(vehicle.lastUpdated), { addSuffix: true }) 
                : 'Never'}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-zinc-500 uppercase tracking-wider text-xs font-semibold">Active Session</span>
          <div className="flex items-center gap-2 text-zinc-300">
            <User className="w-4 h-4 text-zinc-400" />
            <span>{vehicle.activeRider || 'None'}</span>
          </div>
        </div>

      </div>
    </div>
  );
}
