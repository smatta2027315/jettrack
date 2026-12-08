
// Purpose: Show instructors and cadet leaders their role-checked dashboard shortcuts.
import { useAuth } from '../AuthContext';
import { useNavigate } from 'react-router-dom';
import AppSidebar from '../components/AppSidebar';
import PageHeader from '../components/PageHeader';
import PageNotice from '../components/PageNotice';

export default function LeaderHome() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Configure the management tiles and their destination routes.
  const dashboardButtons = [
    {
      title: "CADET PROFILE",
      image: "/images/cadet-profile.png",
      path: "/cadet-profiles",
    },
    {
      title: "CADET RECORD & TRACKING",
      image: "/images/cadet-records.png",
      path: "/cadet-records",
    },
    {
      title: "EVENTS & SERVICE HOURS",
      image: "/images/events-service.png",
      path: "/events-service",
    },
    {
      title: "AWARDS & PROMOTIONS",
      image: "/images/awards-promotions.png",
      path: "/awards-promotions",
    },
    {
      title: "FITNESS MANAGEMENT",
      image: "/images/fitness-management.png",
      path: "/fitness-management",
    },
  ];

  // Show a loading or access message before rendering the leader dashboard.
  if (!user) {
    return <PageNotice title="DASHBOARD" message="Loading Leader Dashboard..." />;
  }

  // NEW: Only Cadet Leaders and Instructors can access this page
  if (
    user.role !== "Cadet Leader" &&
    user.role !== "Instructor"
  ) {
    return <PageNotice title="ACCESS DENIED" message="You do not have permission to view this page." />;
  }

  return (
    <div className="leader-home">

      <AppSidebar />

      {/* Present the welcome header and links to the unit-management features. */}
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

        {/* NEW: Clickable Dashboard Tiles */}
        <section className="leader-grid">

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
