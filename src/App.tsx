import React from 'react';
import { ToastContainer } from './components/common/ToastBanner';
import { AppProvider, useAppContext } from './context/AppContext';
import { CoordinatorPortal } from './pages/Coordinator/CoordinatorPortal';
import { LoginPage } from './pages/Login/LoginPage';
import { StudentPortal } from './pages/Student/StudentPortal';

const RootRouter: React.FC = () => {
  const { session } = useAppContext();

  if (!session) {
    return <LoginPage />;
  }

  if (session.user.role === 'student') {
    return <StudentPortal />;
  }

  if (session.user.role === 'coordinator') {
    return <CoordinatorPortal />;
  }

  // Fallback unauthorized guard
  return <LoginPage />;
};

export const App: React.FC = () => (
  <AppProvider>
    <RootRouter />
    <ToastContainer />
  </AppProvider>
);

export default App;
