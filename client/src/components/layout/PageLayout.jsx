import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import AnimatedBackground from '../background/AnimatedBackground';

/**
 * PageLayout Component
 * Wraps pages with the global AnimatedBackground, sticky Navbar, and Footer layout.
 */
export const PageLayout = ({ children }) => {
  return (
    <div className="relative min-h-screen bg-[#07152B] text-[#F8FAFC] flex flex-col font-sans selection:bg-[#146CFF] selection:text-white">
      {/* Background Effect Layer */}
      <AnimatedBackground />

      {/* Sticky Header Layer */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1 relative z-10 w-full">
        {children}
      </main>

      {/* Footer Layer */}
      <Footer />
    </div>
  );
};

export default PageLayout;
