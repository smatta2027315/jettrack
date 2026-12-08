

// Purpose: Show cadets their role-checked dashboard and shortcuts to profile and record tracking.
import { useAuth } from '../AuthContext';
import { useNavigate } from 'react-router-dom';
import AppSidebar from '../components/AppSidebar';
import PageHeader from '../components/PageHeader';
import PageNotice from '../components/PageNotice';

export default function CadetHome() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Configure the image tiles and routes available on the cadet dashboard.
  const dashboardButtons = [
    {
      title: "CADET PROFILES",
      image: "/images/cadet-profile.png",
      path: "/cadet-profiles",
    },
    {
      title: "CADET RECORD TRACKING",
      image: "/images/cadet-records.png",
      path: "/cadet-records",
    },
  ];

  // Show a loading or access message before rendering the cadet-only dashboard.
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

      {/* Present the welcome header and the two image-based cadet shortcuts. */}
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
              aria-label={item.title}
              onClick={() => navigate(item.path)}
            >

              <img
                src={item.image}
                alt=""
                className="leader-card-image"
              />
            </button>

          ))}

        </section>

      </main>
    </div>
  );
}
