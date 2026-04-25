import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function DeliveryLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/delivery/login", { replace: true });
  };

  const approvalStatus = user?.deliveryProfile?.approvalStatus || "pending";

  return (
    <div className="delivery-shell">
      <aside className="delivery-sidebar">
        <NavLink to="/delivery" className="delivery-brand">
          NOVA MART RIDER
        </NavLink>
        <p className="delivery-user">{user?.name || "Delivery Partner"}</p>
        <p className={`delivery-status-pill ${approvalStatus}`}>{approvalStatus.replace("_", " ")}</p>

        <nav className="delivery-sidebar-nav">
          <NavLink to="/delivery" end>
            Assigned Orders
          </NavLink>
          <NavLink to="/">Customer Website</NavLink>
        </nav>

        <button type="button" className="delivery-logout" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <div className="delivery-content-wrap">
        <header className="delivery-topbar">
          <h1>Delivery Hub</h1>
          <p>Track assigned orders, respond to dispatches, and update delivery progress.</p>
        </header>
        <main className="delivery-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DeliveryLayout;
