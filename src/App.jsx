import { Navigate, Route, Routes } from 'react-router-dom';
import AuthProvider from './context/AuthProvider';
import SyncProvider from './context/SyncProvider';
import Layout from './layouts/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Sales from './pages/Sales';
import Reports from './pages/Reports';
import ProtectedRoute from './components/ProtectedRoute';

export default function App() {
  return (
    <AuthProvider>
      <SyncProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Login />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/productos" element={<Products />} />
              <Route path="/ventas" element={<Sales />} />
              <Route path="/reportes" element={<Reports />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </SyncProvider>
    </AuthProvider>
  );
}
