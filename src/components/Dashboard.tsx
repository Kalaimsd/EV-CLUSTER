import { useEffect, useState, useRef } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { BatteryPanel } from './BatteryPanel';
import { PowertrainPanel } from './PowertrainPanel';
import { FaultsPanel } from './FaultsPanel';
import { Controls } from './Controls';
import { CommandHistory } from './CommandHistory';
import { OverviewPanel } from './OverviewPanel';
import { ConnectivityPanel } from './ConnectivityPanel';
import { Loader2, AlertTriangle, Settings2, Activity } from 'lucide-react';
import { User } from 'firebase/auth';

interface DashboardProps {
  user: User;
  userRole: string | null;
}

const VEHICLE_ID = 'proto-vehicle-01';

export function Dashboard({ user, userRole }: DashboardProps) {
  const [vehicle, setVehicle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMockTools, setShowMockTools] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const vehicleRefObj = useRef<any>(null);

  // Keep a ref of the latest vehicle state for the simulator
  useEffect(() => {
    vehicleRefObj.current = vehicle;
  }, [vehicle]);

  useEffect(() => {
    if (!userRole) return;

    const vehicleRef = doc(db, 'vehicles', VEHICLE_ID);
    
    // Initialize dummy vehicle if admin
    if (userRole === 'admin') {
      setDoc(vehicleRef, {
        name: 'Prototype E-Bike',
        online: true,
        ignition: false,
        running: false,
        batteryVoltage: 48.2,
        brakePressed: true,
        sideStandDown: true,
        lastUpdated: new Date().toISOString(),
        lastCommandResult: 'System initialized',
        soc: 85,
        batteryCurrent: 2.1,
        batteryTemp: 32.5,
        cellVoltages: [3.65, 3.64, 3.65, 3.66, 3.65, 3.64, 3.65, 3.65, 3.64, 3.65, 3.66, 3.65, 3.64, 3.65, 3.65, 3.64],
        speed: 0,
        motorTemp: 38,
        indicators: { left: false, right: false, headlight: true, highBeam: false },
        faults: [],
        scooterStatus: 'READY',
        chargeState: 'IDLE',
        throttle: 0,
        rideMode: 'NORMAL',
        lockState: 'UNLOCKED',
        cloudSyncStatus: 'CONNECTED',
        twinStateSource: 'CLOUD'
      }, { merge: true }).catch(e => {
        console.error("Failed to initialize vehicle:", e);
      });
    }

    const unsubscribe = onSnapshot(
      vehicleRef,
      (docSnap) => {
        if (docSnap.exists()) {
          setVehicle({ id: docSnap.id, ...docSnap.data() });
        } else {
          setError('Vehicle not found in database.');
        }
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        try {
          handleFirestoreError(err, OperationType.GET, `vehicles/${VEHICLE_ID}`);
        } catch (e) {
          setError(e instanceof Error ? e.message : String(e));
        }
      }
    );

    return () => unsubscribe();
  }, [userRole]);

  // Live Simulation Effect
  useEffect(() => {
    if (!isSimulating) return;

    const interval = setInterval(async () => {
      const current = vehicleRefObj.current;
      if (!current) return;

      const isRunning = current.running;
      
      // Random walk for speed and throttle if running
      let newSpeed = current.speed;
      let newThrottle = current.throttle;
      let newCurrent = current.batteryCurrent;
      let newSoc = current.soc;
      let newVoltage = current.batteryVoltage;

      if (isRunning) {
        newThrottle = Math.max(0, Math.min(100, current.throttle + (Math.random() * 20 - 10)));
        newSpeed = Math.max(0, Math.min(80, current.speed + (newThrottle > 50 ? Math.random() * 5 : -Math.random() * 5)));
        newCurrent = -(newThrottle * 0.5 + Math.random() * 2); // Discharging
        newSoc = Math.max(0, current.soc - 0.01); // Slowly drain battery
        newVoltage = 42 + (newSoc / 100) * 12 - (newCurrent * -0.05); // Voltage sag
      } else {
        newSpeed = Math.max(0, current.speed - 5);
        newThrottle = 0;
        newCurrent = current.chargeState === 'CHARGING' ? 10 + Math.random() : 0;
        newVoltage = 42 + (newSoc / 100) * 12 + (newCurrent * 0.05);
      }

      // Jitter cell voltages slightly
      const newCells = current.cellVoltages.map((v: number) => 
        Math.max(3.0, Math.min(4.2, v + (Math.random() * 0.02 - 0.01)))
      );

      const updates = {
        lastUpdated: new Date().toISOString(),
        speed: Math.round(newSpeed),
        throttle: Math.round(newThrottle),
        batteryCurrent: Number(newCurrent.toFixed(1)),
        soc: Number(newSoc.toFixed(2)),
        batteryVoltage: Number(newVoltage.toFixed(1)),
        cellVoltages: newCells,
        motorTemp: isRunning ? Math.min(90, current.motorTemp + Math.random() * 0.5) : Math.max(30, current.motorTemp - 0.5),
        batteryTemp: isRunning ? Math.min(60, current.batteryTemp + Math.random() * 0.2) : Math.max(25, current.batteryTemp - 0.2),
      };

      try {
        await setDoc(doc(db, 'vehicles', VEHICLE_ID), updates, { merge: true });
      } catch (e) {
        console.error("Simulation update failed", e);
      }
    }, 2000); // Update every 2 seconds

    return () => clearInterval(interval);
  }, [isSimulating]);

  const applyMockState = async (stateName: string) => {
    const vehicleRef = doc(db, 'vehicles', VEHICLE_ID);
    const now = new Date().toISOString();
    let updates: any = { lastUpdated: now };

    switch (stateName) {
      case 'OFF':
        updates = { ...updates, scooterStatus: 'OFF', ignition: false, running: false, speed: 0, throttle: 0, chargeState: 'IDLE' };
        break;
      case 'READY':
        updates = { ...updates, scooterStatus: 'READY', ignition: true, running: false, speed: 0, throttle: 0, chargeState: 'IDLE', faults: [] };
        break;
      case 'RUNNING':
        updates = { ...updates, scooterStatus: 'RUNNING', ignition: true, running: true, speed: 45, throttle: 60, chargeState: 'DISCHARGING', batteryCurrent: -15.5, faults: [] };
        break;
      case 'CHARGING':
        updates = { ...updates, scooterStatus: 'CHARGING', ignition: false, running: false, speed: 0, throttle: 0, chargeState: 'CHARGING', batteryCurrent: 10.2, faults: [] };
        break;
      case 'LOW_BATTERY':
        updates = { ...updates, soc: 15, batteryVoltage: 41.5, faults: ['LOW_BATTERY_WARNING'] };
        break;
      case 'BATTERY_FAULT':
        updates = { ...updates, scooterStatus: 'FAULT', faults: ['BMS_COMM_ERROR', 'CELL_IMBALANCE'], cellVoltages: [3.65, 3.64, 3.65, 3.66, 3.65, 3.64, 3.65, 3.65, 3.64, 3.65, 3.66, 3.65, 3.64, 3.65, 3.65, 3.10] };
        break;
      case 'CONTROLLER_FAULT':
        updates = { ...updates, scooterStatus: 'FAULT', faults: ['MOTOR_OVERTEMP', 'THROTTLE_FAULT'], motorTemp: 110 };
        break;
      case 'BIKE_OFFLINE':
        updates = { ...updates, scooterStatus: 'OFFLINE', online: false, twinStateSource: 'STALE' };
        break;
      case 'CLOUD_DISCONNECTED':
        updates = { ...updates, cloudSyncStatus: 'DISCONNECTED', twinStateSource: 'LOCAL' };
        break;
      case 'NORMAL_ONLINE':
        updates = { ...updates, online: true, cloudSyncStatus: 'CONNECTED', twinStateSource: 'CLOUD', faults: [], scooterStatus: 'READY', cellVoltages: [3.65, 3.64, 3.65, 3.66, 3.65, 3.64, 3.65, 3.65, 3.64, 3.65, 3.66, 3.65, 3.64, 3.65, 3.65, 3.64] };
        break;
    }

    try {
      await setDoc(vehicleRef, updates, { merge: true });
    } catch (e) {
      console.error("Failed to apply mock state", e);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-emerald-500" />
        <p>Connecting to vehicle telemetry...</p>
      </div>
    );
  }

  if (error || !vehicle) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 flex items-start gap-4 text-red-400">
        <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" />
        <div>
          <h3 className="font-semibold text-lg mb-1">Connection Error</h3>
          <p className="text-red-400/80">{error || 'Unknown error occurred.'}</p>
        </div>
      </div>
    );
  }

  const canControl = userRole === 'admin' || userRole === 'operator';

  return (
    <div className="flex flex-col gap-6 pb-10">
      
      {/* Mock Tools Toggle */}
      {userRole === 'admin' && (
        <div className="flex justify-end">
          <button 
            onClick={() => setShowMockTools(!showMockTools)}
            className="flex items-center gap-2 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded-lg transition-colors"
          >
            <Settings2 className="w-4 h-4" />
            {showMockTools ? 'Hide Test Tools' : 'Show Test Tools'}
          </button>
        </div>
      )}

      {/* Mock Data Tools */}
      {showMockTools && userRole === 'admin' && (
        <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-4 shadow-lg animate-in fade-in slide-in-from-top-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-300 uppercase tracking-wider">Test Scenarios</h3>
            <button
              onClick={() => setIsSimulating(!isSimulating)}
              className={`flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded transition-colors ${
                isSimulating 
                  ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30' 
                  : 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30'
              }`}
            >
              <Activity className={`w-4 h-4 ${isSimulating ? 'animate-pulse' : ''}`} />
              {isSimulating ? 'Stop Live Simulation' : 'Start Live Simulation'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {['NORMAL_ONLINE', 'OFF', 'READY', 'RUNNING', 'CHARGING', 'LOW_BATTERY', 'BATTERY_FAULT', 'CONTROLLER_FAULT', 'BIKE_OFFLINE', 'CLOUD_DISCONNECTED'].map(state => (
              <button
                key={state}
                onClick={() => applyMockState(state)}
                className="text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded border border-zinc-700 transition-colors"
              >
                {state.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      )}

      <OverviewPanel vehicle={vehicle} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Battery & Faults */}
        <div className="lg:col-span-4 space-y-6">
          <BatteryPanel vehicle={vehicle} />
          <FaultsPanel vehicle={vehicle} />
        </div>

        {/* Center Column: Powertrain & Controls */}
        <div className="lg:col-span-4 space-y-6">
          <PowertrainPanel vehicle={vehicle} />
          <Controls 
            vehicle={vehicle} 
            userId={user.uid} 
            canControl={canControl} 
          />
        </div>

        {/* Right Column: Connectivity & Logs */}
        <div className="lg:col-span-4 space-y-6">
          <ConnectivityPanel vehicle={vehicle} />
          <CommandHistory vehicleId={vehicle.id} />
        </div>
      </div>
    </div>
  );
}
