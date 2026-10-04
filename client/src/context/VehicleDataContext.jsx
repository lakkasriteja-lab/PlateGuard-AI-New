import React, { createContext, useContext, useState, useEffect } from 'react';

const VehicleDataContext = createContext(null);



const INITIAL_SESSIONS = [
  {
    sessionId: 'sess_101',
    plateNumber: 'TS 09 AB 4821',
    ownerName: 'Dr. Suresh Varma',
    vehicleType: 'Car',
    classification: 'WHITELIST',
    zone: 'Zone B',
    slotId: 'B-14',
    entryTime: new Date(Date.now() - 3.5 * 3600 * 1000).toISOString(),
    entryGate: 'Gate Alpha (North)',
    status: 'ACTIVE',
  },
  {
    sessionId: 'sess_102',
    plateNumber: 'KA 05 EV 2024',
    ownerName: 'Karthik Ramanujan',
    vehicleType: 'EV',
    classification: 'VIP',
    zone: 'Zone C (EV)',
    slotId: 'C-04',
    entryTime: new Date(Date.now() - 1.8 * 3600 * 1000).toISOString(),
    entryGate: 'Gate Beta (East)',
    status: 'ACTIVE',
  },
  {
    sessionId: 'sess_103',
    plateNumber: 'TS 08 CD 2190',
    ownerName: 'Aditya Roy',
    vehicleType: 'Bike',
    classification: 'WHITELIST',
    zone: 'Zone A',
    slotId: 'A-22',
    entryTime: new Date(Date.now() - 5.2 * 3600 * 1000).toISOString(),
    entryGate: 'Gate Alpha (North)',
    status: 'ACTIVE',
  },
  {
    sessionId: 'sess_104',
    plateNumber: 'MH 12 PK 3456',
    ownerName: 'Meera Iyer',
    vehicleType: 'SUV',
    classification: 'VISITOR',
    zone: 'Zone B',
    slotId: 'B-28',
    entryTime: new Date(Date.now() - 2.1 * 3600 * 1000).toISOString(),
    entryGate: 'Gate Alpha (North)',
    status: 'ACTIVE',
  },
];

const INITIAL_LOGS = [
  {
    id: 'log_01',
    plateNumber: 'TS 09 AB 4821',
    timestamp: '10:42 AM',
    fullTime: '2026-08-22 10:42:15',
    gate: 'Gate Alpha',
    vehicleType: 'Car',
    classification: 'WHITELIST',
    event: 'ENTRY',
    confidence: 99.4,
    status: 'ACCESS GRANTED',
    feeCollected: 0,
    operator: 'ANPR Autonomous',
  },
  {
    id: 'log_02',
    plateNumber: 'DL 01 CZ 9999',
    timestamp: '10:35 AM',
    fullTime: '2026-08-22 10:35:48',
    gate: 'Gate Alpha',
    vehicleType: 'SUV',
    classification: 'BLACKLIST',
    event: 'DENIED',
    confidence: 98.9,
    status: 'ACCESS BLOCKED (ALARM)',
    feeCollected: 0,
    operator: 'ANPR Barrier Lockout',
  },
  {
    id: 'log_03',
    plateNumber: 'KA 05 EV 2024',
    timestamp: '09:50 AM',
    fullTime: '2026-08-22 09:50:22',
    gate: 'Gate Beta',
    vehicleType: 'EV',
    classification: 'VIP',
    event: 'ENTRY',
    confidence: 99.7,
    status: 'ACCESS GRANTED (VIP BAY)',
    feeCollected: 0,
    operator: 'ANPR Autonomous',
  },
  {
    id: 'log_04',
    plateNumber: 'TS 11 JK 3847',
    timestamp: '09:15 AM',
    fullTime: '2026-08-22 09:15:10',
    gate: 'Gate Alpha',
    vehicleType: 'Bike',
    classification: 'WHITELIST',
    event: 'EXIT',
    confidence: 98.2,
    status: 'COMPLETED',
    feeCollected: 30,
    operator: 'Rajesh Kumar (Staff)',
  },
  {
    id: 'log_05',
    plateNumber: 'MH 12 PK 3456',
    timestamp: '08:40 AM',
    fullTime: '2026-08-22 08:40:05',
    gate: 'Gate Alpha',
    vehicleType: 'SUV',
    classification: 'VISITOR',
    event: 'ENTRY',
    confidence: 97.8,
    status: 'PASS ISSUED',
    feeCollected: 0,
    operator: 'Rajesh Kumar (Staff)',
  },
];

export const PRESET_SCENARIOS = [
  {
    id: 'scen_01',
    title: 'Staff Executive Car',
    plateNumber: 'TS 09 AB 4821',
    vehicleType: 'Car',
    owner: 'Dr. Suresh Varma',
    department: 'Software Architecture',
    classification: 'WHITELIST',
    confidence: 99.4,
    decision: 'AUTHORIZED',
    actionText: 'Barrier Opening Automatically',
    colorVariant: 'emerald',
    imagePlaceholder: 'sedan',
  },
  {
    id: 'scen_02',
    title: 'Flagged Stolen Vehicle Alert',
    plateNumber: 'DL 01 CZ 9999',
    vehicleType: 'SUV',
    owner: 'Blacklisted in Police DB',
    department: 'Crime Investigation Dept',
    classification: 'BLACKLIST',
    confidence: 98.9,
    decision: 'ACCESS DENIED',
    actionText: 'Barrier Locked & Security Alarm Dispatched',
    colorVariant: 'rose',
    imagePlaceholder: 'suv_black',
  },
  {
    id: 'scen_03',
    title: 'Corporate Client Visitor',
    plateNumber: 'MH 12 PK 3456',
    vehicleType: 'SUV',
    owner: 'Meera Iyer (Cognizant)',
    department: 'Client Visitor / Meeting 3',
    classification: 'VISITOR',
    confidence: 97.8,
    decision: 'VISITOR ENTRY',
    actionText: 'Issue Digital Visitor Ticket & Assign Slot',
    colorVariant: 'amber',
    imagePlaceholder: 'suv_white',
  },
  {
    id: 'scen_04',
    title: 'Executive EV with Priority Charging',
    plateNumber: 'KA 05 EV 2024',
    vehicleType: 'EV',
    owner: 'Karthik Ramanujan',
    department: 'R&D Labs',
    classification: 'VIP',
    confidence: 99.7,
    decision: 'AUTHORIZED (VIP)',
    actionText: 'Barrier Open • Fast Charger Reserved in Bay C-04',
    colorVariant: 'cyan',
    imagePlaceholder: 'ev_car',
  },
  {
    id: 'scen_05',
    title: 'Managing Director Luxury Sedan',
    plateNumber: 'AP 28 TX 1122',
    vehicleType: 'Car',
    owner: 'Pooja Reddy (MD)',
    department: 'Executive Office',
    classification: 'VIP',
    confidence: 99.8,
    decision: 'AUTHORIZED (VIP)',
    actionText: 'Barrier Open • Reserved Bay A-01 Active',
    colorVariant: 'cyan',
    imagePlaceholder: 'sedan_vip',
  },
  {
    id: 'scen_06',
    title: 'Express Delivery Logistics Van',
    plateNumber: 'TN 07 BQ 5544',
    vehicleType: 'Van',
    owner: 'BlueDart Logistics',
    department: 'Material Logistics',
    classification: 'VISITOR',
    confidence: 96.5,
    decision: 'TEMPORARY PASS',
    actionText: '30-Minute Loading Dock Pass Allocated',
    colorVariant: 'amber',
    imagePlaceholder: 'van',
  },
];

import vehiclesService from '../services/vehicles';

export const VehicleDataProvider = ({ children }) => {
  const [vehicles, setVehicles] = useState(() => {
    const saved = localStorage.getItem('plateguard_vehicles');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // fallback
      }
    }
    return [];
  });

  // Synchronize on initial mount from vehiclesService
  useEffect(() => {
    const syncVehicles = async () => {
      const data = await vehiclesService.getVehicles();
      setVehicles(data);
    };
    syncVehicles();
  }, []);

  const [activeSessions, setActiveSessions] = useState(() => {
    const saved = localStorage.getItem('plateguard_sessions');
    return saved ? JSON.parse(saved) : INITIAL_SESSIONS;
  });

  const [accessLogs, setAccessLogs] = useState(() => {
    const saved = localStorage.getItem('plateguard_logs');
    return saved ? JSON.parse(saved) : INITIAL_LOGS;
  });

  const [tariffs, setTariffs] = useState({
    Car: { baseFee: 40, baseHours: 2, hourlyFee: 20, graceMinutes: 15 },
    SUV: { baseFee: 50, baseHours: 2, hourlyFee: 25, graceMinutes: 15 },
    Bike: { baseFee: 20, baseHours: 2, hourlyFee: 10, graceMinutes: 15 },
    EV: { baseFee: 30, baseHours: 2, hourlyFee: 15, graceMinutes: 30 },
    Van: { baseFee: 60, baseHours: 1, hourlyFee: 30, graceMinutes: 15 },
  });

  const [parkingCapacity, setParkingCapacity] = useState({
    totalSlots: 450,
    zones: [
      { id: 'zone_a', name: 'Zone A (Two-Wheelers)', total: 100, occupied: 42, icon: 'bike' },
      { id: 'zone_b', name: 'Zone B (Four-Wheelers & SUVs)', total: 280, occupied: 178, icon: 'car' },
      { id: 'zone_c', name: 'Zone C (EV Charging & VIP)', total: 70, occupied: 34, icon: 'ev' },
    ],
  });

  useEffect(() => {
    if (vehicles.length > 0) {
      localStorage.setItem('plateguard_vehicles', JSON.stringify(vehicles));
    }
  }, [vehicles]);

  useEffect(() => {
    localStorage.setItem('plateguard_sessions', JSON.stringify(activeSessions));
  }, [activeSessions]);

  useEffect(() => {
    localStorage.setItem('plateguard_logs', JSON.stringify(accessLogs));
  }, [accessLogs]);

  // CRUD for vehicles
  const addVehicle = async (newVehicle, orgId) => {
    const created = await vehiclesService.createVehicle(newVehicle, orgId);
    setVehicles((prev) => [created, ...prev]);
    return created;
  };

  const updateVehicle = async (id, updatedFields, orgId) => {
    const updated = await vehiclesService.updateVehicle(id, updatedFields, orgId);
    setVehicles((prev) =>
      prev.map((v) => (v.id === id ? { ...v, ...updated } : v))
    );
    return updated;
  };

  const deleteVehicle = async (id, orgId) => {
    await vehiclesService.deleteVehicle(id, orgId);
    const refreshed = await vehiclesService.getVehicles();
    setVehicles(refreshed);
  };

  const toggleBlacklist = async (id) => {
    const target = vehicles.find((v) => v.id === id);
    if (!target) return;
    const nextStatus = target.accessStatus === 'RESTRICTED' ? 'ACTIVE' : 'RESTRICTED';
    await vehiclesService.setAccessStatus(id, nextStatus, target.organizationId);
    const refreshed = await vehiclesService.getVehicles();
    setVehicles(refreshed);
  };

  // Reload vehicles from service
  const refreshVehicles = async (params) => {
    const data = await vehiclesService.getVehicles(params);
    setVehicles(data);
    return data;
  };

  // Find vehicle by plate
  const findVehicleByPlate = (plate) => {
    const clean = plate.replace(/\s+/g, '').toUpperCase();
    return vehicles.find(
      (v) => v.plateNumber.replace(/\s+/g, '').toUpperCase() === clean
    );
  };

  // Calculate Parking Fee
  const calculateFee = (vehicleType, entryIsoString, exitIsoString = new Date().toISOString()) => {
    const tariff = tariffs[vehicleType] || tariffs.Car;
    const entryTime = new Date(entryIsoString).getTime();
    const exitTime = new Date(exitIsoString).getTime();
    const durationMinutes = Math.max(1, Math.round((exitTime - entryTime) / (60 * 1000)));

    if (durationMinutes <= tariff.graceMinutes) {
      return { durationMinutes, durationHours: (durationMinutes / 60).toFixed(1), totalFee: 0, isGrace: true };
    }

    const durationHours = Math.ceil(durationMinutes / 60);
    let totalFee = tariff.baseFee;

    if (durationHours > tariff.baseHours) {
      const extraHours = durationHours - tariff.baseHours;
      totalFee += extraHours * tariff.hourlyFee;
    }

    return {
      durationMinutes,
      durationHours,
      totalFee,
      baseFee: tariff.baseFee,
      hourlyFee: tariff.hourlyFee,
      isGrace: false,
    };
  };

  // Check In vehicle
  const checkInVehicle = (plateNumber, slotId = 'B-18', vehicleType = 'Car', classification = 'VISITOR', gate = 'Gate Alpha') => {
    const existing = findVehicleByPlate(plateNumber);
    const resolvedType = existing ? existing.vehicleType : vehicleType;
    const resolvedClass = existing ? existing.classification : classification;
    const resolvedOwner = existing ? existing.ownerName : 'Guest / Visitor';

    const newSession = {
      sessionId: 'sess_' + Date.now().toString(36),
      plateNumber: plateNumber.toUpperCase(),
      ownerName: resolvedOwner,
      vehicleType: resolvedType,
      classification: resolvedClass,
      zone: slotId.startsWith('A') ? 'Zone A' : slotId.startsWith('C') ? 'Zone C' : 'Zone B',
      slotId,
      entryTime: new Date().toISOString(),
      entryGate: gate,
      status: 'ACTIVE',
    };

    setActiveSessions((prev) => [newSession, ...prev]);

    // Record entry log
    const now = new Date();
    const logEntry = {
      id: 'log_' + Date.now(),
      plateNumber: plateNumber.toUpperCase(),
      timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      fullTime: now.toISOString().replace('T', ' ').substring(0, 19),
      gate,
      vehicleType: resolvedType,
      classification: resolvedClass,
      event: 'ENTRY',
      confidence: 99.1,
      status: resolvedClass === 'BLACKLIST' ? 'DENIED / ALERT' : 'ACCESS GRANTED',
      feeCollected: 0,
      operator: 'Gate Operator',
    };
    setAccessLogs((prev) => [logEntry, ...prev]);

    return newSession;
  };

  // Check out vehicle
  const checkOutVehicle = (sessionId, paymentMethod = 'UPI / Fastag', gate = 'Gate Alpha') => {
    const session = activeSessions.find((s) => s.sessionId === sessionId);
    if (!session) return null;

    const billing = calculateFee(session.vehicleType, session.entryTime);

    // Remove from active
    setActiveSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));

    // Record exit log
    const now = new Date();
    const exitLog = {
      id: 'log_' + Date.now(),
      plateNumber: session.plateNumber,
      timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      fullTime: now.toISOString().replace('T', ' ').substring(0, 19),
      gate,
      vehicleType: session.vehicleType,
      classification: session.classification,
      event: 'EXIT',
      confidence: 99.4,
      status: 'PAID & EXITED',
      feeCollected: session.classification === 'WHITELIST' || session.classification === 'VIP' ? 0 : billing.totalFee,
      operator: 'Gate Operator',
      paymentMethod,
    };
    setAccessLogs((prev) => [exitLog, ...prev]);

    return {
      session,
      billing,
      exitLog,
      exitTime: now.toISOString(),
    };
  };

  // Record scan from ANPR Live Scanner
  const recordScanLog = (scanData) => {
    const now = new Date();
    const newLog = {
      id: 'log_' + Date.now(),
      plateNumber: scanData.plateNumber.toUpperCase(),
      timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      fullTime: now.toISOString().replace('T', ' ').substring(0, 19),
      gate: scanData.gate || 'Gate Alpha',
      vehicleType: scanData.vehicleType || 'Car',
      classification: scanData.classification || 'VISITOR',
      event: scanData.event || (scanData.classification === 'BLACKLIST' ? 'DENIED' : 'ENTRY'),
      confidence: scanData.confidence || 99.0,
      status: scanData.decision || (scanData.classification === 'BLACKLIST' ? 'ACCESS DENIED' : 'ACCESS GRANTED'),
      feeCollected: 0,
      operator: 'ANPR Engine v2.4',
    };
    setAccessLogs((prev) => [newLog, ...prev]);
    return newLog;
  };

  const updateTariff = (vType, newRates) => {
    setTariffs((prev) => ({
      ...prev,
      [vType]: { ...prev[vType], ...newRates },
    }));
  };

  const value = {
    vehicles,
    activeSessions,
    accessLogs,
    tariffs,
    parkingCapacity,
    presetScenarios: PRESET_SCENARIOS,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    toggleBlacklist,
    refreshVehicles,
    findVehicleByPlate,
    calculateFee,
    checkInVehicle,
    checkOutVehicle,
    recordScanLog,
    updateTariff,
  };

  return (
    <VehicleDataContext.Provider value={value}>
      {children}
    </VehicleDataContext.Provider>
  );
};

export const useVehicleData = () => {
  const context = useContext(VehicleDataContext);
  if (!context) {
    throw new Error('useVehicleData must be used within a VehicleDataProvider');
  }
  return context;
};

export default VehicleDataContext;
