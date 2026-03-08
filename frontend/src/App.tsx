import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import CitizenDashboard from './pages/CitizenDashboard';
import AdminDashboard from './pages/AdminDashboard';
import ContractorDashboard from './pages/ContractorDashboard';
import SubmitComplaint from './pages/SubmitComplaint';

const queryClient = new QueryClient();

const Navbar = () => {
  const { user, logout } = useAuth();
  return (
    <nav className="bg-white shadow-sm p-4 mb-6">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="text-xl font-bold text-blue-600">Community Issue Prioritization</Link>
        <div className="flex gap-4 items-center">
          {user ? (
            <>
              <span className="text-gray-600">Hi, {user.full_name} ({user.role})</span>
              <Link to="/dashboard" className="text-blue-600 hover:text-blue-800">Dashboard</Link>
              <button onClick={logout} className="text-red-500 hover:text-red-700">Logout</button>
            </>
          ) : (
            <Link to="/login" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Login</Link>
          )}
        </div>
      </div>
    </nav>
  );
};

const RoleBasedDashboard = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  
  switch (user.role) {
    case 'authority':
      return <AdminDashboard />;
    case 'contractor':
      return <ContractorDashboard />;
    default:
      return <CitizenDashboard />;
  }
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <div className="min-h-screen bg-gray-50">
            <Navbar />
            <main className="container mx-auto p-4">
              <Routes>
                <Route path="/" element={
                  <div className="text-center py-20">
                    <h2 className="text-3xl font-semibold">Welcome to the Platform</h2>
                    <p className="mt-4 text-gray-600 mb-8">Report issues and help improve your community.</p>
                    <Link to="/login" className="bg-blue-600 text-white px-8 py-3 rounded-lg text-lg font-medium hover:bg-blue-700 transition">Get Started</Link>
                  </div>
                } />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/dashboard" element={<RoleBasedDashboard />} />
                <Route path="/submit" element={<SubmitComplaint />} />
              </Routes>
            </main>
          </div>
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
