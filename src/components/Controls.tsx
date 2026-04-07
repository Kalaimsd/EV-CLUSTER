import { useState, useEffect } from 'react';
import { collection, doc, setDoc, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { Power, Square, Loader2, AlertTriangle, Info, Lock, Unlock } from 'lucide-react';
import { cn } from '../lib/utils';

interface ControlsProps {
  vehicle: any;
  userId: string;
  canControl: boolean;
}

export function Controls({ vehicle, userId, canControl }: ControlsProps) {
  const [isRequesting, setIsRequesting] = useState(false);
  const [currentCommand, setCurrentCommand] = useState<any>(null);
  const [snapshotError, setSnapshotError] = useState<Error | null>(null);

  if (snapshotError) {
    throw snapshotError;
  }

  // Listen to the most recent command to show its status
  useEffect(() => {
    if (!vehicle?.id) return;

    const q = query(
      collection(db, `vehicles/${vehicle.id}/commands`),
      orderBy('requestedAt', 'desc'),
      limit(1)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        setCurrentCommand({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
      }
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, `vehicles/${vehicle.id}/commands`);
      } catch (e) {
        setSnapshotError(e instanceof Error ? e : new Error(String(e)));
      }
    });

    return () => unsubscribe();
  }, [vehicle?.id]);

  const handleCommand = async (type: 'START' | 'STOP' | 'LOCK' | 'UNLOCK') => {
    if (!canControl || isRequesting || !vehicle?.id) return;
    
    setIsRequesting(true);
    
    try {
      const commandId = `cmd_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      const commandRef = doc(db, `vehicles/${vehicle.id}/commands`, commandId);
      
      const now = new Date().toISOString();
      
      await setDoc(commandRef, {
        type,
        status: 'QUEUED',
        requestedBy: userId,
        requestedAt: now,
        updatedAt: now
      });
      
      // Also log the request
      const logId = `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      await setDoc(doc(db, `vehicles/${vehicle.id}/logs`, logId), {
        type: 'COMMAND',
        message: `User requested ${type} command`,
        timestamp: now,
        userId: userId
      });

    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `vehicles/${vehicle.id}/commands`);
    } finally {
      // Small delay to prevent double clicks and let UI catch up
      setTimeout(() => setIsRequesting(false), 500);
    }
  };

  const isOnline = vehicle?.online;
  const isRunning = vehicle?.running;
  const isLocked = vehicle?.lockState === 'LOCKED';
  
  // Safety checks (client-side warnings, actual enforcement is ESP32's job)
  const safetyWarnings = [];
  if (!isOnline) safetyWarnings.push("Vehicle is offline. Commands may not be received.");
  if (vehicle?.sideStandDown) safetyWarnings.push("Side stand is down.");
  if (!vehicle?.brakePressed && !isRunning) safetyWarnings.push("Brake must be pressed to start safely.");
  if (vehicle?.batteryVoltage < 42) safetyWarnings.push("Battery voltage is critically low.");
  if (isLocked && !isRunning) safetyWarnings.push("Vehicle is locked. Unlock before starting.");

  const isCommandPending = currentCommand && ['QUEUED', 'SENT', 'ACCEPTED'].includes(currentCommand.status);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
          Vehicle Control
        </h2>
        {!canControl && (
          <span className="text-xs font-medium bg-zinc-800 text-zinc-400 px-2.5 py-1 rounded-full">
            View Only
          </span>
        )}
      </div>

      {safetyWarnings.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex gap-3 text-amber-400">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <div className="text-sm">
            <p className="font-semibold mb-1">Safety Warnings</p>
            <ul className="list-disc list-inside space-y-0.5 text-amber-400/80">
              {safetyWarnings.map((w, i) => <li key={i}>{w}</li>)}
            </ul>
          </div>
        </div>
      )}

      {/* Primary Controls (Start/Stop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => handleCommand('START')}
          disabled={!canControl || isRequesting || isCommandPending || isRunning || isLocked}
          className={cn(
            "relative overflow-hidden group flex flex-col items-center justify-center gap-3 py-8 rounded-xl border-2 transition-all",
            isRunning || isLocked
              ? "bg-zinc-900 border-zinc-800 opacity-50 cursor-not-allowed" 
              : "bg-emerald-500/10 border-emerald-500/30 hover:bg-emerald-500/20 hover:border-emerald-500/50 text-emerald-400",
            (!canControl || isRequesting || isCommandPending) && "opacity-50 cursor-not-allowed hover:bg-emerald-500/10 hover:border-emerald-500/30"
          )}
        >
          <Power className={cn("w-10 h-10", isRunning || isLocked ? "text-zinc-600" : "text-emerald-500")} />
          <span className="font-bold tracking-widest uppercase">Start / Enable</span>
          
          {isRequesting && currentCommand?.type === 'START' && (
            <div className="absolute inset-0 bg-zinc-950/80 flex items-center justify-center backdrop-blur-sm">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
            </div>
          )}
        </button>

        <button
          onClick={() => handleCommand('STOP')}
          disabled={!canControl || isRequesting || isCommandPending || !isRunning}
          className={cn(
            "relative overflow-hidden group flex flex-col items-center justify-center gap-3 py-8 rounded-xl border-2 transition-all",
            !isRunning 
              ? "bg-zinc-900 border-zinc-800 opacity-50 cursor-not-allowed" 
              : "bg-red-500/10 border-red-500/30 hover:bg-red-500/20 hover:border-red-500/50 text-red-400",
            (!canControl || isRequesting || isCommandPending) && "opacity-50 cursor-not-allowed hover:bg-red-500/10 hover:border-red-500/30"
          )}
        >
          <Square className={cn("w-10 h-10", !isRunning ? "text-zinc-600" : "text-red-500")} fill="currentColor" />
          <span className="font-bold tracking-widest uppercase">Stop / Disable</span>
          
          {isRequesting && currentCommand?.type === 'STOP' && (
            <div className="absolute inset-0 bg-zinc-950/80 flex items-center justify-center backdrop-blur-sm">
              <Loader2 className="w-8 h-8 animate-spin text-red-500" />
            </div>
          )}
        </button>
      </div>

      {/* Secondary Controls (Lock/Unlock) */}
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => handleCommand('LOCK')}
          disabled={!canControl || isRequesting || isCommandPending || isLocked || isRunning}
          className={cn(
            "flex items-center justify-center gap-2 py-3 rounded-lg border transition-all",
            isLocked || isRunning
              ? "bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed"
              : "bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-300",
            (!canControl || isRequesting || isCommandPending) && "opacity-50 cursor-not-allowed"
          )}
        >
          <Lock className="w-4 h-4" />
          <span className="text-sm font-semibold uppercase tracking-wider">Lock</span>
        </button>
        
        <button
          onClick={() => handleCommand('UNLOCK')}
          disabled={!canControl || isRequesting || isCommandPending || !isLocked}
          className={cn(
            "flex items-center justify-center gap-2 py-3 rounded-lg border transition-all",
            !isLocked
              ? "bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed"
              : "bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-300",
            (!canControl || isRequesting || isCommandPending) && "opacity-50 cursor-not-allowed"
          )}
        >
          <Unlock className="w-4 h-4" />
          <span className="text-sm font-semibold uppercase tracking-wider">Unlock</span>
        </button>
      </div>

      {/* Command Status Indicator */}
      {currentCommand && (
        <div className={cn(
          "rounded-xl p-4 border flex items-start gap-3 transition-colors",
          currentCommand.status === 'EXECUTED' ? "bg-emerald-500/10 border-emerald-500/20" :
          ['REJECTED', 'FAILED'].includes(currentCommand.status) ? "bg-red-500/10 border-red-500/20" :
          "bg-blue-500/10 border-blue-500/20"
        )}>
          <Info className={cn(
            "w-5 h-5 shrink-0 mt-0.5",
            currentCommand.status === 'EXECUTED' ? "text-emerald-400" :
            ['REJECTED', 'FAILED'].includes(currentCommand.status) ? "text-red-400" :
            "text-blue-400"
          )} />
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium text-zinc-200">
                Command: {currentCommand.type}
              </span>
              <span className={cn(
                "text-xs font-bold px-2 py-0.5 rounded uppercase tracking-wider",
                currentCommand.status === 'EXECUTED' ? "bg-emerald-500/20 text-emerald-400" :
                ['REJECTED', 'FAILED'].includes(currentCommand.status) ? "bg-red-500/20 text-red-400" :
                "bg-blue-500/20 text-blue-400 animate-pulse"
              )}>
                {currentCommand.status}
              </span>
            </div>
            {currentCommand.reason && (
              <p className="text-xs text-red-400 mt-1 font-medium">Reason: {currentCommand.reason}</p>
            )}
            <p className="text-[10px] text-zinc-500 mt-2 font-mono">
              ID: {currentCommand.id} | {new Date(currentCommand.updatedAt).toLocaleTimeString()}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
