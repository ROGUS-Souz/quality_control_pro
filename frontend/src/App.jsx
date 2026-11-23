import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';

// Dashboards Especializados
import DashboardGestaoPage from './modules/dashboard/pages/DashboardGestaoPage';
import DashboardQualidadePage from './modules/dashboard/pages/DashboardQualidadePage';

// Módulos Oficiais de Rotinas Sanitárias
import EquipamentosChecklistPage from './modules/checklists/pages/EquipamentosChecklistPage';
import EquipamentosQuentesPage from './modules/checklists/pages/EquipamentosQuentesPage';
import OleoChecklistPage from './modules/checklists/pages/OleoChecklistPage';
import HigienizacaoHortifrutiPage from './modules/checklists/pages/HigienizacaoHortifrutiPage';
import RelatoriosPage from './modules/reports/pages/RelatoriosPage';

// Módulos de Operação e Custos
import EstoquePage from './modules/inventory/pages/EstoquePage';
import FichasTecnicasPage from './modules/recipes/pages/FichasTecnicasPage';
import DocumentosPage from './modules/documents/pages/DocumentosPage';
import DescartePage from './modules/checklists/pages/DescartePage';
import RendimentoProteinasPage from './modules/recipes/pages/RendimentoProteinasPage';
import SimuladorFiscalizacaoPage from './modules/audit/pages/SimuladorFiscalizacaoPage';
import LoginPage from './pages/LoginPage';

// Módulo Super Admin (Dono da Plataforma SaaS)
import AdminLayout from './modules/admin/components/AdminLayout';
import AdminDashboardPage from './modules/admin/pages/AdminDashboardPage';
import AdminTenantsPage from './modules/admin/pages/AdminTenantsPage';
import AdminPlansPage from './modules/admin/pages/AdminPlansPage';
import AdminInvoicesPage from './modules/admin/pages/AdminInvoicesPage';
import AdminTelemetryPage from './modules/admin/pages/AdminTelemetryPage';
import AdminAuditPage from './modules/admin/pages/AdminAuditPage';

// Componente de Tela de Carregamento da Sessão
function LoadingScreen() {
  return (
    <div className="min-h-screen bg-[#faf8f5] flex flex-col items-center justify-center p-4">
      <div className="w-12 h-12 rounded-2xl brand-gradient flex items-center justify-center text-white shadow-lg animate-pulse mb-4">
        <span className="font-extrabold text-xl">QC</span>
      </div>
      <p className="text-sm font-bold text-slate-800">QualityControl Pro</p>
      <p className="text-xs text-slate-500 mt-1">Verificando credenciais e ambiente seguro...</p>
    </div>
  );
}

// Redirecionador Inteligente baseado no Perfil Ativo
function HomeRedirect() {
  const { user, carregandoAuth } = useAuth();

  if (carregandoAuth) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role === 'super_admin') {
    return <Navigate to="/super-admin" replace />;
  }
  if (user?.role === 'manipulador') {
    return <Navigate to="/checklists/equipamentos" replace />;
  }
  if (user?.role === 'nutricionista') {
    return <Navigate to="/dashboard-qualidade" replace />;
  }
  return <Navigate to="/dashboard-gestao" replace />;
}

// Guarda de Rota Protegida (Exige Autenticação Real)
function ProtectedRoute({ children, allowedRole }) {
  const { user, roleAtiva, carregandoAuth } = useAuth();
  const location = useLocation();

  if (carregandoAuth) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRole && roleAtiva !== allowedRole) {
    if (roleAtiva === 'super_admin') {
      return <Navigate to="/super-admin" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Tela de Login 3D Independente */}
          <Route path="/login" element={<LoginPage />} />

          {/* Rotas Exclusivas do Super Admin Master (Console da Plataforma) */}
          <Route 
            path="/super-admin" 
            element={
              <ProtectedRoute allowedRole="super_admin">
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="tenants" element={<AdminTenantsPage />} />
            <Route path="planos" element={<AdminPlansPage />} />
            <Route path="faturas" element={<AdminInvoicesPage />} />
            <Route path="telemetria" element={<AdminTelemetryPage />} />
            <Route path="audit" element={<AdminAuditPage />} />
          </Route>
          
          {/* Alias /admin redireciona para /super-admin */}
          <Route path="/admin" element={<Navigate to="/super-admin" replace />} />

          {/* Rotas do Aplicativo Operacional de Restaurante */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            {/* Rota inicial com redirecionamento dinâmico conforme perfil */}
            <Route index element={<HomeRedirect />} />
            
            {/* 1. Dashboards Especializados */}
            <Route path="dashboard-gestao" element={<DashboardGestaoPage />} />
            <Route path="dashboard-qualidade" element={<DashboardQualidadePage />} />
            <Route path="simulador-fiscalizacao" element={<SimuladorFiscalizacaoPage />} />

            {/* 2. Rotinas Oficiais de Qualidade Sanitária */}
            <Route path="checklists/equipamentos" element={<EquipamentosChecklistPage />} />
            <Route path="checklists/equipamentos-quentes" element={<EquipamentosQuentesPage />} />
            <Route path="checklists/oleo" element={<OleoChecklistPage />} />
            <Route path="checklists/higienizacao" element={<HigienizacaoHortifrutiPage />} />
            <Route path="checklists/descarte" element={<DescartePage />} />
            <Route path="relatorios" element={<RelatoriosPage />} />

            {/* 3. Módulos de Operação, Custos e Dossiê */}
            <Route path="estoque" element={<EstoquePage />} />
            <Route path="fichas-tecnicas" element={<FichasTecnicasPage />} />
            <Route path="rendimento-proteinas" element={<RendimentoProteinasPage />} />
            <Route path="documentos" element={<DocumentosPage />} />

            {/* Fallback */}
            <Route path="*" element={<HomeRedirect />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
