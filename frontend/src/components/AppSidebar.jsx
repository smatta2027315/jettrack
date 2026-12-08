// Purpose: Render the shared navigation sidebar and handle sign-out for authenticated pages.
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import "./AppSidebar.css";

const navigationItems = [
  { label: "Home", to: "/", icon: "home" },
  { label: "Cadet Profiles", to: "/cadet-profiles", icon: "profile" },
  { label: "Cadet Records", to: "/cadet-records", icon: "records" },
  { label: "Events and Service Hours", to: "/events-service", icon: "events" },
  { label: "Awards and Promotions", to: "/awards-promotions", icon: "awards" },
  { label: "Fitness Management", to: "/fitness-management", icon: "fitness" },
  { label: "Generate Report", to: "/cadet-report", icon: "report" },
];

// Map each navigation key to its inline SVG icon.
function SidebarIcon({ name }) {
  const paths = {
    home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
    profile: <><circle cx="12" cy="8" r="3.5" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    records: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 12h7M9 16h7" /></>,
    events: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18M8 14h3M8 17h6" /></>,
    awards: <><path d="m12 3 2.4 5 5.5.8-4 3.9.9 5.5-4.8-2.6-4.8 2.6.9-5.5-4-3.9 5.5-.8z" /><path d="m8 17-1 4 5-2 5 2-1-4" /></>,
    fitness: <><path d="M4 10v4M7 7v10M17 7v10M20 10v4M7 12h10" /></>,
    report: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 12h7M9 16h7" /></>,
    users: <><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
  };

  return (
    <svg
      aria-hidden="true"
      className="app-sidebar-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

export default function AppSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = user?.role === "Instructor"
    ? [...navigationItems, { label: "Users", to: "/users", icon: "users" }]
    : navigationItems;

  // End the session and return the user to the sign-in page.
  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  // Display role-appropriate navigation links and the shared logout action.
  return (
    <aside className="app-sidebar">
      <Link className="app-sidebar-brand" to="/" aria-label="JET TRACK home">
        JT
      </Link>

      <nav className="app-sidebar-nav" aria-label="Main navigation">
        {items.map((item) => (
          <Link
            className="app-sidebar-link"
            key={item.to}
            to={item.to}
            title={item.label}
            aria-label={item.label}
          >
            <SidebarIcon name={item.icon} />
          </Link>
        ))}
      </nav>

      <button
        className="app-sidebar-link app-sidebar-logout"
        type="button"
        title="Log out"
        aria-label="Log out"
        onClick={handleLogout}
      >
        <SidebarIcon name="logout" />
      </button>
    </aside>
  );
}
