import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

function Navbar() {
  const { user, logout } = useAuth();
  const { items } = useCart();
  const navigate = useNavigate();
  const [cartBump, setCartBump] = useState(false);
  const previousCartCount = useRef(0);

  const isAdmin = user?.role === "admin";
  const isDeliveryPartner = user?.role === "delivery_partner";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const cartCount = items.reduce((acc, item) => acc + item.qty, 0);

  useEffect(() => {
    if (isAdmin || isDeliveryPartner) {
      return undefined;
    }

    if (previousCartCount.current !== cartCount) {
      setCartBump(true);
      const timeoutId = setTimeout(() => setCartBump(false), 400);
      previousCartCount.current = cartCount;
      return () => clearTimeout(timeoutId);
    }

    return undefined;
  }, [cartCount, isAdmin, isDeliveryPartner]);

  return (
    <header className="header">
      <div className="container nav-wrap">
        <Link to="/" className="brand" aria-label="Nova Mart home">
          <span className="brand-mark">NOVA MART</span>
          <span className="brand-sub">Find what you need in minutes</span>
        </Link>
        <nav className="nav-links">
          <NavLink to="/">Products</NavLink>
          {!isAdmin && !isDeliveryPartner && (
            <NavLink to="/cart" className="cart-link">
              <span>Cart</span>
              <span className={cartBump ? "cart-count cart-count-bump" : "cart-count"}>{cartCount}</span>
            </NavLink>
          )}
          {isAdmin && <NavLink to="/admin">Admin Panel</NavLink>}
          {isDeliveryPartner && <NavLink to="/delivery">Delivery Hub</NavLink>}
          {user ? (
            <>
              {!isAdmin && !isDeliveryPartner && <NavLink to="/orders">My Orders</NavLink>}
              <span className="user-label">{isAdmin ? "Admin" : isDeliveryPartner ? "Rider" : "Customer"}: {user.name}</span>
              <button className="link-button" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink to="/register">Register</NavLink>
              <NavLink to="/delivery/login">Rider App</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
