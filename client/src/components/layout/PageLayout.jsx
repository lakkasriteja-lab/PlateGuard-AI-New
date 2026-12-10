import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';

export const PageLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F172A] flex flex-col">
      <Navbar />
      <main className="flex-1 w-full">{children}</main>
      <Footer />
    </div>
  );
};

export default PageLayout;
