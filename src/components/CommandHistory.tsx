import { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { Terminal, Activity, AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '../lib/utils';

interface CommandHistoryProps {
  vehicleId: string;
}

export function CommandHistory({ vehicleId }: CommandHistoryProps) {
  const [logs, setLogs] = useState<any[]>([]);
  const [commands, setCommands] = useState<any[]>([]);
  const [snapshotError, setSnapshotError] = useState<Error | null>(null);

  if (snapshotError) {
    throw snapshotError;
  }

  useEffect(() => {
    if (!vehicleId) return;

    // Listen to logs
    const logsQuery = query(
      collection(db, `vehicles/${vehicleId}/logs`),
      orderBy('timestamp', 'desc'),
      limit(20)
    );

    const unsubLogs = onSnapshot(logsQuery, (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, `vehicles/${vehicleId}/logs`);
      } catch (e) {
        setSnapshotError(e instanceof Error ? e : new Error(String(e)));
      }
    });

    // Listen to commands
    const cmdsQuery = query(
      collection(db, `vehicles/${vehicleId}/commands`),
      orderBy('requestedAt', 'desc'),
      limit(10)
    );

    const unsubCmds = onSnapshot(cmdsQuery, (snapshot) => {
      setCommands(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, `vehicles/${vehicleId}/commands`);
      } catch (e) {
        setSnapshotError(e instanceof Error ? e : new Error(String(e)));
      }
    });

    return () => {
      unsubLogs();
      unsubCmds();
    };
  }, [vehicleId]);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl overflow-hidden flex flex-col h-full min-h-[600px] max-h-[850px]">
      <div className="p-4 border-b border-zinc-800 bg-zinc-900/80 flex items-center gap-2">
        <Terminal className="w-5 h-5 text-zinc-400" />
        <h2 className="text-lg font-semibold text-zinc-100">System Logs</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        
        {/* Commands Section */}
        <div>
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Recent Commands</h3>
          <div className="space-y-2">
            {commands.length === 0 ? (
              <p className="text-sm text-zinc-600 italic">No recent commands</p>
            ) : (
              commands.map(cmd => (
                <div key={cmd.id} className="bg-zinc-950 border border-zinc-800/50 rounded-lg p-3 text-sm">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-zinc-300">{cmd.type}</span>
                    <span className={cn(
                      "text-[10px] font-bold px-1.5 py-0.5 rounded uppercase",
                      cmd.status === 'EXECUTED' ? "bg-emerald-500/10 text-emerald-400" :
                      ['REJECTED', 'FAILED'].includes(cmd.status) ? "bg-red-500/10 text-red-400" :
                      "bg-blue-500/10 text-blue-400"
                    )}>
                      {cmd.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>{formatDistanceToNow(new Date(cmd.requestedAt), { addSuffix: true })}</span>
                    <span className="font-mono truncate max-w-[100px]" title={cmd.requestedBy}>{cmd.requestedBy.substring(0, 8)}...</span>
                  </div>
                  {cmd.reason && (
                    <div className="mt-2 text-xs text-red-400/80 bg-red-500/5 p-1.5 rounded border border-red-500/10">
                      {cmd.reason}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Event Logs Section */}
        <div>
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Event Stream</h3>
          <div className="space-y-3 relative before:absolute before:inset-0 before:ml-2 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-zinc-800 before:to-transparent">
            {logs.length === 0 ? (
              <p className="text-sm text-zinc-600 italic pl-6">No recent events</p>
            ) : (
              logs.map(log => (
                <div key={log.id} className="relative flex items-start justify-between gap-4 pl-6 md:pl-0">
                  {/* Timeline dot */}
                  <div className="absolute left-0 md:left-1/2 md:-translate-x-1/2 mt-1.5 w-4 h-4 rounded-full bg-zinc-900 border-2 border-zinc-800 flex items-center justify-center">
                    <div className={cn(
                      "w-1.5 h-1.5 rounded-full",
                      log.type === 'ERROR' ? "bg-red-500" :
                      log.type === 'WARNING' ? "bg-amber-500" :
                      log.type === 'COMMAND' ? "bg-blue-500" :
                      "bg-zinc-500"
                    )} />
                  </div>
                  
                  <div className="flex-1 md:w-1/2 md:pr-8 md:text-right">
                    <div className="text-xs text-zinc-500 mb-0.5">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                  
                  <div className="flex-1 md:w-1/2 md:pl-8 pb-4">
                    <div className="bg-zinc-950 border border-zinc-800/50 rounded-lg p-3">
                      <div className="flex items-start gap-2">
                        {log.type === 'ERROR' ? <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" /> :
                         log.type === 'WARNING' ? <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" /> :
                         log.type === 'COMMAND' ? <Activity className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" /> :
                         <Info className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />}
                        <p className="text-sm text-zinc-300 leading-snug">{log.message}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}


