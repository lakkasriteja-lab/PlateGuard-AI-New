import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-white border-t border-[#E2E6EC] py-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748B]">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-[#0F766E] flex items-center justify-center">
            <ShieldCheck className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-semibold text-[#0F172A]">PlateGuard AI</span>
          <span>· Vehicle-Centric Access & Parking Operations</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/privacy" className="hover:text-[#0F172A]">Privacy</Link>
          <Link to="/terms" className="hover:text-[#0F172A]">Terms</Link>
          <Link to="/login" className="text-[#0F766E] font-medium hover:underline">Console Login</Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
