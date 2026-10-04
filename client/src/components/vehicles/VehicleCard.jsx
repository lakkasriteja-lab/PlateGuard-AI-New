import React from 'react';
import { Car, User, Phone, Building, ShieldCheck, ShieldAlert, MoreVertical } from 'lucide-react';
import GlassCard from '../ui/GlassCard';
import StatusBadge from '../ui/StatusBadge';
import Button from '../ui/Button';

/**
 * VehicleCard Component
 * Displays a summarized vehicle card for mobile and grid views.
 */
export const VehicleCard = ({
  vehicle,
  onToggleClassification,
  onEdit,
  onDelete,
}) => {
  const isBlacklisted = vehicle.classification === 'BLACKLIST';

  return (
    <GlassCard className="p-4 sm:p-5 flex flex-col justify-between gap-3 text-left">
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <span className="font-plate text-base font-extrabold text-white px-2.5 py-1 rounded-lg bg-black/40 border border-white/20 inline-block w-fit">
            {vehicle.plateNumber}
          </span>
          <span className="text-xs text-[#94A3B8] font-medium">{vehicle.vehicleType}</span>
        </div>
        <StatusBadge status={vehicle.classification} />
      </div>

      <div className="flex flex-col gap-1.5 py-2 border-y border-white/5 text-xs text-[#94A3B8]">
        <div className="flex items-center gap-2">
          <User className="w-3.5 h-3.5 text-[#20D9FF]" />
          <span className="text-[#F8FAFC] font-semibold">{vehicle.ownerName}</span>
        </div>
        <div className="flex items-center gap-2">
          <Building className="w-3.5 h-3.5 text-[#20D9FF]" />
          <span>{vehicle.department || 'General'}</span>
        </div>
        {vehicle.ownerPhone && (
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <Phone className="w-3.5 h-3.5 text-[#20D9FF]" />
            <span>{vehicle.ownerPhone}</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <Button
          size="sm"
          variant={isBlacklisted ? 'primary' : 'outline'}
          onClick={() => onToggleClassification && onToggleClassification(vehicle.id)}
          className={`text-xs w-full justify-center ${
            isBlacklisted ? 'bg-emerald-600 hover:bg-emerald-500' : 'border-rose-500/50 text-rose-400 hover:bg-rose-500/10'
          }`}
        >
          {isBlacklisted ? (
            <>
              <ShieldCheck className="w-3.5 h-3.5" /> Restore Whitelist
            </>
          ) : (
            <>
              <ShieldAlert className="w-3.5 h-3.5" /> Flag Blacklist
            </>
          )}
        </Button>
      </div>
    </GlassCard>
  );
};

export default VehicleCard;
