import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ShieldCheck, Menu, X } from 'lucide-react';
import Button from '../ui/Button';

export const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { name: 'Overview', path: '/' },
    { name: 'Capabilities', path: '/features' },
    { name: 'Architecture', path: '/how-it-works' },
    { name: 'About', path: '/about' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E2E6EC]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[#0F766E] flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm font-semibold text-[#0F172A] tracking-tight">PlateGuard AI</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Public navigation">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  isActive ? 'bg-[#F0FDFA] text-[#0F766E] font-semibold' : 'text-[#475569] hover:text-[#0F172A]'
                }`
              }
            >
              {link.name}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <Link to="/login">
            <Button variant="secondary" size="sm">Sign In</Button>
          </Link>
          <Link to="/register">
            <Button variant="primary" size="sm">Register Organization</Button>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="md:hidden p-1.5 rounded-md border border-[#CBD5E1] text-[#334155]"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E2E6EC] bg-white px-4 py-3 flex flex-col gap-2">
          {navLinks.map((link) => (
            <Link key={link.path} to={link.path} className="text-sm text-[#334155] py-1">
              {link.name}
            </Link>
          ))}
          <div className="flex gap-2 pt-2 border-t border-[#F1F5F9]">
            <Link to="/login" className="flex-1">
              <Button variant="secondary" size="sm" className="w-full">Sign In</Button>
            </Link>
            <Link to="/register" className="flex-1">
              <Button variant="primary" size="sm" className="w-full">Register</Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
