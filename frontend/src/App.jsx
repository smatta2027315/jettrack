
import './App.css';
import { Routes, Route, Link } from 'react-router-dom';
import { useAuth } from './AuthContext';


import Login from './pages/Login';
import Register from './pages/Register';
import CadetHome from './pages/CadetHome';
import LeaderHome from './pages/LeaderHome';
import ProtectedRoute from './ProtectedRoute';


import CadetProfiles from './pages/CadetProfiles';
import CadetRecords from './pages/CadetRecords';
import EventsService from './pages/EventsService';
import AwardsPromotions from './pages/AwardsPromotions';
import FitnessManagement from './pages/FitnessManagement';
import CadetReport from './pages/CadetReport';
import Users from './pages/Users';
import PageNotice from './components/PageNotice';


function App() {
  const { user } = useAuth();


  return (
    <div>
      {!user && <header className="app-public-nav">
        <nav>
          <div className="app-public-links">
            <Link to="/">Home</Link>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </div>
        </nav>
      </header>}


      <main>
        <Routes>
          {/* Main Dashboard */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                {!user?.role ? (
                  <PageNotice
                    title="ACCOUNT PENDING"
                    message="Your account is awaiting role assignment by an instructor. Refresh this page after your role has been assigned."
                  />
                ) : user.role === 'Cadet' ? (
                  <CadetHome />
                ) : ['Instructor', 'Cadet Leader'].includes(user.role) ? (
                  <LeaderHome />
                ) : (
                  <PageNotice title="ACCOUNT STATUS" message={`Unregistered (role: ${user.role})`} />
                )}
              </ProtectedRoute>
            }
          />


          {/* Authentication */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />


          {/* Cadet Management */}
          <Route path="/cadet-profiles" element={<CadetProfiles />} />
          <Route path="/cadet-records" element={<CadetRecords />} />


          {/* Events and Service */}
          <Route path="/events-service" element={<EventsService />} />


          {/* Awards and Promotions */}
          <Route path="/awards-promotions" element={<AwardsPromotions />} />


          {/* Fitness Management */}
          <Route path="/fitness-management" element={<FitnessManagement />} />
          <Route path="/cadet-report" element={<CadetReport />} />
          <Route
            path="/users"
            element={
              <ProtectedRoute>
                {user?.role === 'Instructor'
                  ? <Users />
                  : <PageNotice title="ACCESS DENIED" message="You do not have permission to view this page." />}
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
    </div>
  );
}


export default App;


