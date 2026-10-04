import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Menu, X, Sparkles, LayoutDashboard, ScanLine } from 'lucide-react';
import Button from '../ui/Button';

export const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Features', path: '/features' },
    { name: 'Solutions', path: '/solutions' },
    { name: 'How It Works', path: '/how-it-works' },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'border-b border-[#20D9FF]/20 bg-[#07152B]/95 py-3 shadow-lg shadow-[#07152B]/80 backdrop-blur-lg'
          : 'border-b border-white/10 bg-[#07152B]/75 py-4 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Brand Logo */}
          <Link
            to="/"
            className="group flex items-center gap-2.5 rounded-lg p-1 text-left focus:outline-none focus:ring-2 focus:ring-[#20D9FF]"
            aria-label="PlateGuard AI Home"
          >
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#20D9FF]/40 bg-gradient-to-br from-[#146CFF] to-[#0D1D36] shadow-md shadow-[#146CFF]/20 transition-all duration-300 group-hover:border-[#20D9FF] group-hover:scale-105">
              <ShieldCheck className="h-5 w-5 text-[#20D9FF]" />
              <div className="absolute -top-1 -right-1 h-2.5 w-2.5 animate-pulse rounded-full bg-[#20D9FF]" />
            </div>

            <div className="flex flex-col">
              <span className="flex items-center gap-1 text-lg font-extrabold tracking-tight text-[#F8FAFC]">
                PlateGuard <span className="text-[#20D9FF]">AI</span>
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-widest text-[#94A3B8]">
                Enterprise Mobility
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav
            className="hidden items-center gap-1 md:flex lg:gap-2"
            aria-label="Main navigation"
          >
            {navLinks.map((link) => (
              <NavLink
                key={link.name}
                to={link.path}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#20D9FF]/50 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#146CFF]/20 to-[#20D9FF]/10 text-[#20D9FF] border border-[#20D9FF]/30 font-semibold'
                      : 'text-[#94A3B8] hover:bg-white/5 hover:text-[#F8FAFC]'
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}
          </nav>

          {/* Desktop Action Buttons */}
          <div className="hidden items-center gap-3 md:flex">
            <Link to="/login">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs uppercase font-bold tracking-wider"
              >
                Sign In
              </Button>
            </Link>

            <Link to="/app/dashboard">
              <Button
                variant="primary"
                size="sm"
                className="shadow-lg shadow-[#146CFF]/25 font-semibold text-xs tracking-wider"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-[#20D9FF]" />
                Launch Console
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 md:hidden">
            <Link to="/app/dashboard">
              <Button
                variant="primary"
                size="sm"
                className="text-xs px-2.5 py-1.5"
              >
                <ScanLine className="h-3.5 w-3.5 text-[#20D9FF]" />
                Console
              </Button>
            </Link>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((previous) => !previous)}
              className="rounded-lg p-2 text-[#94A3B8] transition-colors hover:bg-white/10 hover:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#20D9FF]"
              aria-label="Toggle navigation menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6 text-[#20D9FF]" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="mt-3 flex flex-col gap-2 rounded-2xl border border-[#20D9FF]/20 bg-[#0D1D36]/98 p-4 pt-4 pb-6 shadow-2xl backdrop-blur-2xl animate-in fade-in">
            {navLinks.map((link) => (
              <NavLink
                key={link.name}
                to={link.path}
                className={({ isActive }) =>
                  `rounded-xl px-4 py-2.5 text-left text-base font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-[#146CFF]/20 text-[#20D9FF] font-semibold border border-[#20D9FF]/30'
                      : 'text-[#94A3B8] hover:bg-white/5 hover:text-[#F8FAFC]'
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}

            <div className="mt-3 flex flex-col gap-2.5 border-t border-white/10 pt-4">
              <Link to="/login" className="w-full">
                <Button
                  variant="secondary"
                  size="md"
                  className="w-full justify-center text-sm font-semibold"
                >
                  Sign In to Account
                </Button>
              </Link>

              <Link to="/app/dashboard" className="w-full">
                <Button
                  variant="primary"
                  size="md"
                  className="w-full justify-center text-sm font-semibold shadow-lg shadow-[#146CFF]/30"
                >
                  <LayoutDashboard className="h-4 w-4 text-[#20D9FF]" />
                  Launch Enterprise Console
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;