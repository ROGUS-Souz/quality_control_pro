import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout() {
  // Estado que controla se o menu lateral está expandido ou fechado/recolhido
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-[100dvh] max-h-[100dvh] w-full bg-[#faf8f5] font-sans text-slate-800 antialiased overflow-hidden overscroll-none">
      {/* Sidebar deslizante/retrátil */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Área Principal de Conteúdo (ocupa 100% da largura quando a sidebar está recolhida) */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Header onToggleSidebar={() => setSidebarOpen((prev) => !prev)} sidebarOpen={sidebarOpen} />
        
        <main className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-6 lg:p-10 pb-24 sm:pb-12">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
