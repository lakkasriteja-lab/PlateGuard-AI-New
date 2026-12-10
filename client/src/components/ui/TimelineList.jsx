import React from 'react';
import { ScanLine, ShieldCheck, ArrowRightLeft, ParkingSquare, ShieldAlert } from 'lucide-react';
import StatusBadge from './StatusBadge';

const DOMAIN_META = {
  RECOGNITION: { icon: ScanLine, label: 'ANPR', color: 'text-[#0F766E] bg-[#F0FDFA] border-[#99F6E4]' },
  ACCESS: { icon: ShieldCheck, label: 'Access', color: 'text-[#334155] bg-[#F1F5F9] border-[#CBD5E1]' },
  MOVEMENT: { icon: ArrowRightLeft, label: 'Movement', color: 'text-[#0F766E] bg-[#F0FDFA] border-[#99F6E4]' },
  PARKING: { icon: ParkingSquare, label: 'Parking', color: 'text-[#334155] bg-[#F1F5F9] border-[#CBD5E1]' },
  SECURITY_ALERT: { icon: ShieldAlert, label: 'Alert', color: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]' },
};

export const TimelineList = ({ items = [], emptyMessage = 'No timeline events recorded yet.' }) => {
  if (!items || items.length === 0) {
    return <p className="text-xs text-[#64748B] py-4 text-center">{emptyMessage}</p>;
  }

  return (
    <ol className="relative border-l border-[#E2E6EC] ml-3 flex flex-col gap-4 py-1">
      {items.map((item) => {
        const meta = DOMAIN_META[item.domain] || DOMAIN_META.ACCESS;
        const IconComp = meta.icon;
        const tsText = item.timestamp ? new Date(item.timestamp).toLocaleString() : '—';
        return (
          <li key={`${item.domain}-${item.id}`} className="ml-5 relative">
            <span
              className={`absolute -left-[31px] top-0.5 w-6 h-6 rounded-md border flex items-center justify-center ${meta.color}`}
            >
              <IconComp className="w-3.5 h-3.5" />
            </span>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-[#0F172A]">{item.title}</span>
                <StatusBadge status={item.status || meta.label} size="sm" />
              </div>
              <span className="text-[11px] text-[#64748B] font-mono-num">{tsText}</span>
            </div>
            {item.detail && <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">{item.detail}</p>}
          </li>
        );
      })}
    </ol>
  );
};

export default TimelineList;
