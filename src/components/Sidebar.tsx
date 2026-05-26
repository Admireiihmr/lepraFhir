import { NavLink } from "react-router-dom";

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">L</div>
        <div className="brand-text">
          <span className="brand-name">Lepra</span>
          <span className="brand-sub">FHIR Intake</span>
        </div>
      </div>

      <nav className="side-nav">
        <NavLink
          to="/"
          end
          className={({ isActive }) => (isActive ? "side-link active" : "side-link")}
        >
          New patient
        </NavLink>
      </nav>
    </aside>
  );
}
