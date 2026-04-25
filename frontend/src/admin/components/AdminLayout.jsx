import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand">
          NOVA MART ADMIN
        </Link>
        <p className="admin-user">Signed in as {user?.name}</p>

        <nav className="admin-sidebar-nav">
          <NavLink to="/admin" end>
            Products
          </NavLink>
          <NavLink to="/admin/orders">Orders</NavLink>
          <NavLink to="/admin/delivery-partners">Delivery Partners</NavLink>
          <Link to="/">Customer Website</Link>
        </nav>

        <button type="button" className="admin-logout" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <div className="admin-content-wrap">
        <header className="admin-topbar">
          <h1>Admin Website</h1>
          <p>Manage catalog, orders, and the delivery partner fleet from one place.</p>
        </header>
        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
