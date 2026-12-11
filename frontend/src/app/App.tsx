import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth';
import { PublicPortal } from '../pages/public/PublicPortal';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { CabinetApp } from '../pages/cabinet/CabinetApp';
import { InternalApp } from '../pages/internal/InternalApp';

function Loading() {
  return <div className="page-loading">Загрузка…</div>;
}

function Protected({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role) && user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<PublicPortal />} />
      <Route path="/login" element={<LoginPage mode="external" />} />
      <Route path="/login/internal" element={<LoginPage mode="internal" />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/cabinet/*"
        element={
          <Protected roles={['HR_PLANT', 'SPO', 'SELF_EMPLOYED']}>
            <CabinetApp />
          </Protected>
        }
      />
      <Route
        path="/internal/*"
        element={
          <Protected roles={['MPIN_SPECIALIST', 'MPIN_MANAGER', 'JURY', 'UGS', 'ADMIN']}>
            <InternalApp />
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
