


import { useAuth } from '../AuthContext';
import { useNavigate } from 'react-router-dom';
import AppSidebar from '../components/AppSidebar';
import PageHeader from '../components/PageHeader';
import PageNotice from '../components/PageNotice';

export default function CadetHome() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Cadet Dashboard Buttons
  const dashboardButtons = [
    {
      title: "CADET PROFILE",
      image: "/images/cadet-profile.png",
      path: "/cadet-profiles",
    },
    {
      title: "CADET RECORD",
      image: "/images/cadet-records.png",
      path: "/cadet-records",
    },
  ];

  // Display loading message if user information is unavailable
  if (!user) {
    return <PageNotice title="DASHBOARD" message="Loading Cadet Dashboard..." />;
  }

  // Only Cadets can access this dashboard
  if (user.role !== "Cadet") {
    return <PageNotice title="ACCESS DENIED" message="You do not have permission to view this page." />;
  }

  return (
    <div className="leader-home">

      <AppSidebar />

      {/* Main Dashboard */}
      <main className="leader-main">

        {/* Welcome Header */}
        <PageHeader
          title="DASHBOARD"
          rightContent={<p className="leader-tagline">INTEGRITY - SERVICE - EXCELLENCE</p>}
        />

        {/* Welcome Message */}
        <div className="leader-welcome">

          <p>
            Welcome back, {user.first_name}!
          </p>

          <span>{user.role}</span>

        </div>

        {/* Two Cadet Dashboard Buttons */}
        <section className="cadet-grid">

          {dashboardButtons.map((item) => (

            <button
              className="leader-card"
              key={item.path}
              onClick={() => navigate(item.path)}
            >

              <img
                src={item.image}
                alt={item.title}
                className="leader-card-image"
              />

              <span className="leader-card-title">
                {item.title}
              </span>

            </button>

          ))}

        </section>

      </main>
    </div>
  );
}
