import React from 'react';
import { Car, Zap, ShieldCheck } from 'lucide-react';

/**
 * SlotCard Component
 * Displays a 2D Parking Bay status with live occupancy and interactive click.
 */
export const SlotCard = ({
  slot,
  onClick,
}) => {
  const isOccupied = slot.status === 'occupied';
  const isVip = slot.type === 'VIP' || slot.type === 'EV';

  return (
    <button
      type="button"
      onClick={() => onClick && onClick(slot)}
      className={`p-3 rounded-xl border flex flex-col items-center justify-between text-center transition-all duration-200 aspect-square select-none focus:outline-none focus:ring-2 focus:ring-[#20D9FF] ${
        isOccupied
          ? 'bg-rose-500/10 border-rose-500/30 hover:border-rose-500 hover:bg-rose-500/20'
          : isVip
          ? 'bg-[#20D9FF]/10 border-[#20D9FF]/30 hover:border-[#20D9FF] hover:bg-[#20D9FF]/20'
          : 'bg-emerald-500/10 border-emerald-500/30 hover:border-emerald-500 hover:bg-emerald-500/20'
      }`}
    >
      <div className="flex items-center justify-between w-full">
        <span className="font-mono text-xs font-bold text-[#F8FAFC]">
          {slot.id}
        </span>
        {isVip && <Zap className="w-3.5 h-3.5 text-[#20D9FF]" />}
      </div>

      <div className="my-auto">
        {isOccupied ? (
          <Car className="w-5 h-5 text-rose-400" />
        ) : (
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
        )}
      </div>

      <div className="w-full">
        {isOccupied ? (
          <span className="font-plate text-[10px] text-rose-300 font-bold truncate block">
            {slot.plateNumber}
          </span>
        ) : (
          <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
            VACANT
          </span>
        )}
      </div>
    </button>
  );
};

export default SlotCard;
