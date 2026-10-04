import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Receipt,
  Search,
  CheckCircle2,
  QrCode,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import GlassCard from '../../components/ui/GlassCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { useVehicleData } from '../../context/VehicleDataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const BillingView = () => {
  const { activeSessions, calculateFee, checkOutVehicle } = useVehicleData();
  const { currentOrg } = useAuth();
  const { success } = useToast();

  const [searchPlate, setSearchPlate] = useState('');
  const [selectedSession, setSelectedSession] = useState(activeSessions[0] || null);
  const [paymentMode, setPaymentMode] = useState('FASTAG / UPI');
  const [receiptData, setReceiptData] = useState(null);

  // Billing calculation for selected session
  const billing = selectedSession
    ? calculateFee(selectedSession.vehicleType, selectedSession.entryTime)
    : null;

  const isFreePass = selectedSession?.classification === 'WHITELIST' || selectedSession?.classification === 'VIP';
  const subtotal = isFreePass ? 0 : (billing ? billing.totalFee : 0);
  const gst = isFreePass ? 0 : Math.round(subtotal * 0.18);
  const grandTotal = subtotal + gst;

  const handleProcessCheckout = () => {
    if (!selectedSession) return;
    const checkoutResult = checkOutVehicle(selectedSession.sessionId, paymentMode);

    if (checkoutResult) {
      const generatedReceipt = {
        txnId: 'PG-' + Date.now().toString(36).toUpperCase(),
        plateNumber: selectedSession.plateNumber,
        ownerName: selectedSession.ownerName,
        vehicleType: selectedSession.vehicleType,
        classification: selectedSession.classification,
        zone: selectedSession.zone,
        slotId: selectedSession.slotId,
        entryTime: new Date(selectedSession.entryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        exitTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        durationMinutes: billing.durationMinutes,
        subtotal,
        gst,
        grandTotal,
        paymentMode,
        organization: currentOrg.name,
        date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      };

      setReceiptData(generatedReceipt);
      success(`Checkout complete for ${selectedSession.plateNumber}! Receipt generated.`);
      setSelectedSession(null);
    }
  };

  const filteredSessions = activeSessions.filter((s) =>
    s.plateNumber.toLowerCase().includes(searchPlate.toLowerCase()) ||
    s.ownerName.toLowerCase().includes(searchPlate.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="flex flex-col gap-8 pb-10">
        {/* =========================================================
            HEADER
        ========================================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="cyan" className="text-[10px] uppercase font-bold">
                Automated Settlement Terminal
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">
              Gate Checkout & Automated Billing
            </h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              Lookup parked vehicles, compute duration tariffs with GST, and issue digital QR parking receipts.
            </p>
          </div>

          <Link to="/app/reports">
            <Button variant="secondary" size="md" className="font-semibold">
              <Receipt className="w-4 h-4 text-[#20D9FF]" />
              View Billing Logs
            </Button>
          </Link>
        </div>

        {/* =========================================================
            MAIN BILLING WORKSPACE
        ========================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Active Parked Vehicles Selector */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <GlassCard className="p-6 border-white/10 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC]">
                  Currently Parked Vehicles ({activeSessions.length})
                </h3>
                <span className="text-[10px] text-[#20D9FF] font-semibold">
                  Click to Calculate Exit Fee
                </span>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B]" />
                <input
                  type="text"
                  placeholder="Filter by plate number or owner..."
                  value={searchPlate}
                  onChange={(e) => setSearchPlate(e.target.value)}
                  className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#07152B] border border-white/10 text-xs text-white placeholder-[#64748B] outline-none focus:border-[#20D9FF]"
                />
              </div>

              {/* List */}
              <div className="flex flex-col gap-2.5 max-h-[460px] overflow-y-auto pr-1">
                {filteredSessions.length === 0 ? (
                  <div className="text-xs text-[#94A3B8] text-center py-8">
                    No active sessions found.
                  </div>
                ) : (
                  filteredSessions.map((session) => {
                    const isSelected = selectedSession?.sessionId === session.sessionId;
                    const sessionBilling = calculateFee(session.vehicleType, session.entryTime);

                    return (
                      <button
                        key={session.sessionId}
                        type="button"
                        onClick={() => setSelectedSession(session)}
                        className={`p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between group ${
                          isSelected
                            ? 'bg-[#146CFF]/20 border-[#20D9FF] shadow-lg shadow-[#146CFF]/20'
                            : 'bg-[#07152B] border-white/5 hover:border-white/20'
                        }`}
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <span className="font-plate text-xs text-white font-bold">
                              {session.plateNumber}
                            </span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-[#94A3B8]">
                              Slot {session.slotId}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#94A3B8]">{session.ownerName}</span>
                        </div>

                        <div className="flex flex-col items-end gap-0.5">
                          <span className="text-xs font-extrabold text-emerald-400 font-mono">
                            {session.classification === 'WHITELIST' || session.classification === 'VIP'
                              ? '₹0 (Pass)'
                              : `₹${sessionBilling.totalFee}`}
                          </span>
                          <span className="text-[10px] text-[#94A3B8] font-mono">
                            {sessionBilling.durationHours} hrs inside
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </GlassCard>
          </div>

          {/* Right Column: Checkout Calculation & Receipt Form */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            {selectedSession && billing ? (
              <GlassCard className="p-6 sm:p-8 border-[#20D9FF]/40 bg-[#0D1D36]/90 shadow-2xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
                    <div>
                      <h3 className="text-base font-bold uppercase tracking-wider text-[#F8FAFC]">
                        Automated Fee Calculation
                      </h3>
                      <p className="text-xs text-[#94A3B8]">
                        Gate Alpha Terminal • Exit Calculation
                      </p>
                    </div>
                    <Badge variant="cyan" className="font-mono text-xs">
                      {selectedSession.slotId}
                    </Badge>
                  </div>

                  {/* Vehicle Information Snapshot */}
                  <div className="p-4 rounded-2xl bg-[#07152B] border border-white/10 mb-6 space-y-2.5 text-xs">
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-[#94A3B8]">Vehicle Plate:</span>
                      <span className="font-plate text-white font-bold text-sm">
                        {selectedSession.plateNumber}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-[#94A3B8]">Owner:</span>
                      <span className="text-[#F8FAFC] font-semibold">{selectedSession.ownerName}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-[#94A3B8]">Vehicle Type:</span>
                      <span className="text-[#F8FAFC]">{selectedSession.vehicleType}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#94A3B8]">Entry Time:</span>
                      <span className="text-[#F8FAFC] font-mono">
                        {new Date(selectedSession.entryTime).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Itemized Calculation */}
                  <div className="space-y-2 text-xs border-b border-white/10 pb-4 mb-4">
                    <div className="flex justify-between text-[#94A3B8]">
                      <span>Elapsed Duration:</span>
                      <span className="text-white font-mono font-bold">
                        {Math.floor(billing.durationMinutes / 60)}h {billing.durationMinutes % 60}m
                      </span>
                    </div>
                    <div className="flex justify-between text-[#94A3B8]">
                      <span>Base Parking Fee (First 2h):</span>
                      <span className="text-white font-mono">
                        {isFreePass ? '₹0.00' : `₹${billing.baseFee}.00`}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#94A3B8]">
                      <span>Additional Hourly Charge:</span>
                      <span className="text-white font-mono">
                        {isFreePass ? '₹0.00' : `₹${Math.max(0, subtotal - billing.baseFee)}.00`}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#94A3B8]">
                      <span>GST (18%):</span>
                      <span className="text-white font-mono">₹{gst}.00</span>
                    </div>
                    {isFreePass && (
                      <div className="flex justify-between text-emerald-400 font-semibold">
                        <span>Staff / VIP Pass Discount:</span>
                        <span>-100% (Waiver)</span>
                      </div>
                    )}
                  </div>

                  {/* Grand Total */}
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-[#146CFF]/20 to-[#20D9FF]/10 border border-[#20D9FF]/30 mb-6">
                    <span className="text-sm font-bold uppercase tracking-wider text-white">
                      Grand Total Payable
                    </span>
                    <span className="text-2xl sm:text-3xl font-extrabold text-emerald-400 font-mono">
                      ₹{grandTotal}.00
                    </span>
                  </div>

                  {/* Payment Method Selector */}
                  <div className="mb-6">
                    <label className="block text-xs font-semibold text-[#F8FAFC] mb-2">
                      Payment Mode
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      {['FASTAG / UPI', 'Card', 'Cash', 'Corporate Pass'].map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setPaymentMode(mode)}
                          className={`p-2.5 rounded-xl border text-center font-semibold transition-all ${
                            paymentMode === mode
                              ? 'bg-[#146CFF] text-white border-[#20D9FF] shadow-md shadow-[#146CFF]/30'
                              : 'bg-[#07152B] border-white/10 text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Settle Button */}
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleProcessCheckout}
                  className="w-full justify-center shadow-xl shadow-emerald-500/20 font-bold"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                  Collect Payment & Open Exit Barrier
                </Button>
              </GlassCard>
            ) : (
              <GlassCard className="p-12 border-white/10 text-center flex flex-col items-center justify-center gap-4 min-h-[460px]">
                <div className="w-16 h-16 rounded-2xl bg-[#146CFF]/20 border border-[#20D9FF]/40 flex items-center justify-center text-[#20D9FF]">
                  <Receipt className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-[#F8FAFC]">No Vehicle Selected</h3>
                <p className="text-xs text-[#94A3B8] max-w-sm">
                  Please select any currently parked vehicle on the left or enter a license plate to compute elapsed duration and itemized charges.
                </p>
              </GlassCard>
            )}
          </div>
        </div>

        {/* =========================================================
            DIGITAL PARKING RECEIPT MODAL
        ========================================================== */}
        {receiptData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
            <div className="bg-[#0D1D36] border border-[#20D9FF]/40 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative">
              <button
                type="button"
                onClick={() => setReceiptData(null)}
                className="absolute top-6 right-6 text-[#94A3B8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Receipt Printable Slip Header */}
              <div className="text-center border-b border-dashed border-white/20 pb-4 mb-4">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <ShieldCheck className="w-5 h-5 text-[#20D9FF]" />
                  <span className="font-extrabold text-base tracking-tight text-white">
                    PlateGuard <span className="text-[#20D9FF]">AI</span>
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] font-semibold">{receiptData.organization}</p>
                <p className="text-[10px] text-[#64748B]">Digital Parking Invoice & Gate Pass</p>
              </div>

              {/* Receipt Body */}
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between text-[11px] text-[#94A3B8]">
                  <span>Receipt No:</span>
                  <span className="font-mono text-white font-bold">{receiptData.txnId}</span>
                </div>
                <div className="flex justify-between text-[11px] text-[#94A3B8]">
                  <span>Date:</span>
                  <span className="text-white">{receiptData.date}</span>
                </div>

                <div className="my-3 p-3 rounded-xl bg-[#07152B] border border-white/10 flex items-center justify-between">
                  <span className="font-plate text-base text-white font-bold">
                    {receiptData.plateNumber}
                  </span>
                  <span className="text-xs font-semibold text-emerald-400 font-mono">PAID</span>
                </div>

                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-[#94A3B8]">Entry Time:</span>
                  <span className="text-white font-mono">{receiptData.entryTime}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-[#94A3B8]">Exit Time:</span>
                  <span className="text-white font-mono">{receiptData.exitTime}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-[#94A3B8]">Duration:</span>
                  <span className="text-white font-mono">
                    {Math.floor(receiptData.durationMinutes / 60)}h {receiptData.durationMinutes % 60}m
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-[#94A3B8]">Payment Mode:</span>
                  <span className="text-white">{receiptData.paymentMode}</span>
                </div>

                <div className="flex justify-between pt-2 text-sm font-bold">
                  <span className="text-white">Total Amount Paid:</span>
                  <span className="text-emerald-400 font-mono text-base">
                    ₹{receiptData.grandTotal}.00
                  </span>
                </div>
              </div>

              {/* QR Verification */}
              <div className="mt-6 pt-4 border-t border-dashed border-white/20 flex flex-col items-center gap-3 text-center">
                <div className="p-3 bg-white rounded-xl shadow-inner">
                  <QrCode className="w-20 h-20 text-[#07152B]" />
                </div>
                <p className="text-[10px] text-[#94A3B8]">
                  Scan at Exit Barrier to verify payment & raise gate
                </p>

                <div className="w-full grid grid-cols-2 gap-2 mt-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      window.print();
                    }}
                    className="w-full justify-center text-xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Receipt
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setReceiptData(null)}
                    className="w-full justify-center text-xs"
                  >
                    Done
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default BillingView;
