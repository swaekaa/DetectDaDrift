import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Projects from './pages/Projects.jsx';
import ProjectDetails from './pages/ProjectDetails.jsx';
import Scans from './pages/Scans.jsx';
import Settings from './pages/Settings.jsx';
import NotFound from './pages/NotFound.jsx';

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <Dashboard />,
        handle: { title: 'Dashboard' },
      },
      {
        path: 'projects',
        element: <Projects />,
        handle: { title: 'Projects' },
      },
      {
        path: 'projects/:projectId',
        element: <ProjectDetails />,
        handle: { title: 'Project Details' },
      },
      {
        path: 'scans',
        element: <Scans />,
        handle: { title: 'Scans' },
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
  return <RouterProvider router={router} />;
}

