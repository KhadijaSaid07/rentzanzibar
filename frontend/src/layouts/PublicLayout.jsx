import { Navigate, Outlet, useLocation } from "react-router-dom";
import Footer from "../components/Footer";
import Navbar, { getDashboardPathForRole } from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

export default function PublicLayout() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  // Keep authenticated users inside their dedicated dashboard instead of the public landing page
  if (isAuthenticated && user && location.pathname === "/") {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  return (
    <div className="min-h-screen flex flex-col rz-canvas-bg text-[#1C2428]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
