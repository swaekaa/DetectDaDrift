import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Projects from './pages/Projects.jsx';
import ProjectDetails from './pages/ProjectDetails.jsx';
import Scans from './pages/Scans.jsx';
import ScanDetails from './pages/ScanDetails.jsx';
import AuditLogs from './pages/AuditLogs.jsx';
import Settings from './pages/Settings.jsx';
import NotFound from './pages/NotFound.jsx';

const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/register',
    element: <Register />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Dashboard />,
        handle: { title: 'Overview' },
      },
      {
        path: 'dashboard',
        element: <Navigate to="/" replace />,
      },
      {
        path: 'projects',
        element: <Projects />,
        handle: { title: 'Projects' },
      },
      {
        path: 'projects/:projectId',
        element: <ProjectDetails />,
        handle: { title: 'Project Workspace' },
      },
      {
        path: 'scans',
        element: <Scans />,
        handle: { title: 'Scans' },
      },
      {
        path: 'scans/:scanId',
        element: <ScanDetails />,
        handle: { title: 'Scan Results' },
      },
      {
        path: 'audit-logs',
        element: <AuditLogs />,
        handle: { title: 'Audit Logs' },
      },
      {
        path: 'settings',
        element: <Settings />,
        handle: { title: 'Settings' },
      },
      {
        path: '*',
        element: <NotFound />,
        handle: { title: 'Not Found' },
      },
    ],
  },
]);

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RouterProvider router={router} />
        <Analytics />
      </AuthProvider>
    </ThemeProvider>
  );
}
