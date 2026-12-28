import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Login from './pages/Login';
import ScanPage from './pages/ScanPage';
import Participants from './pages/Participants';

// These pages load the map and the QR scanner, which are large.
const FarmerDashboard = lazy(() => import('./pages/FarmerDashboard'));
const BuyerDashboard = lazy(() => import('./pages/BuyerDashboard'));
const ConsumerView = lazy(() => import('./pages/ConsumerView'));

function App() {
  return (
    <AuthProvider>
      <Router>
        <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6' }}>
          <Navbar />
          <main>
            <Suspense>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/farmer-dashboard" element={<FarmerDashboard />} />
              <Route path="/trader-dashboard" element={<BuyerDashboard key="trader" role="trader" title="Trader Dashboard" />} />
              <Route path="/retailer-dashboard" element={<BuyerDashboard key="retailer" role="retailer" title="Retailer Dashboard" />} />
              <Route path="/consumer/:batchId?" element={<ConsumerView />} />
              <Route path="/scan" element={<ScanPage />} />
              <Route path="/participants" element={<Participants />} />
            </Routes>
            </Suspense>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
