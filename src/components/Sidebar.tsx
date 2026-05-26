import { NavLink } from "react-router-dom";
import { signOut } from "firebase/auth";
import { getFirebaseAuth } from "../firebase/config";
import { signOutAdmin } from "../auth/adminAuth";

export interface SidebarUser {
  displayName: string | null;
  email: string | null;
}

interface SidebarProps {
  user: SidebarUser;
  isAdmin: boolean;
}

export function Sidebar({ user, isAdmin }: SidebarProps) {
  const label =
    user.displayName?.trim() || user.email || (isAdmin ? "Admin" : "Signed in");

  const handleSignOut = async () => {
    if (isAdmin) {
      signOutAdmin();
      return;
    }
    await signOut(getFirebaseAuth());
  };

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">L</div>
        <div className="brand-text">
          <span className="brand-name">Lepra</span>
          <span className="brand-sub">Leprasy Foot Measurement Application</span>
        </div>
      </div>

      <nav className="side-nav">
        {isAdmin ? (
          <NavLink
            to="/admin/dashboard"
            end
            className={({ isActive }) => (isActive ? "side-link active" : "side-link")}
          >
            Admin dashboard
          </NavLink>
        ) : (
          <>
            <NavLink
              to="/patient"
              end
              className={({ isActive }) => (isActive ? "side-link active" : "side-link")}
            >
              New patient
            </NavLink>
            <NavLink
              to="/dashboard"
              end
              className={({ isActive }) => (isActive ? "side-link active" : "side-link")}
            >
              Dashboard
            </NavLink>
          </>
        )}
      </nav>

      <div className="side-user">
        <div className="side-user-name" title={label}>
          {label}
          {isAdmin && <span className="side-user-badge">admin</span>}
        </div>
        <button type="button" className="btn small ghost" onClick={handleSignOut}>
          Sign out
        </button>
      </div>
    </aside>
  );
}
