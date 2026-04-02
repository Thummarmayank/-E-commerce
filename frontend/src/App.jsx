import { Navigate, Route, Routes } from "react-router-dom";
import HomePage from "./customer/pages/HomePage";
import LoginPage from "./customer/pages/LoginPage";
import RegisterPage from "./customer/pages/RegisterPage";
import CartPage from "./customer/pages/CartPage";
import CheckoutPage from "./customer/pages/CheckoutPage";
import ProductDetailsPage from "./customer/pages/ProductDetailsPage";
import OrdersPage from "./customer/pages/OrdersPage";
import AdminPage from "./admin/pages/AdminPage";
import AdminOrdersPage from "./admin/pages/AdminOrdersPage";
import AdminLoginPage from "./admin/pages/AdminLoginPage";
import StoreLayout from "./customer/components/StoreLayout";
import AdminLayout from "./admin/components/AdminLayout";
import { useAuth } from "./context/AuthContext";

function CustomerOnlyRoute({ children }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return user.role === "admin" ? <Navigate to="/admin" replace /> : children;
}

function NonAdminRoute({ children }) {
  const { user } = useAuth();

  if (user?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return children;
}

function AdminRoute({ children }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  return user.role === "admin" ? children : <Navigate to="/" replace />;
}

function App() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/product/:id" element={<ProductDetailsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/cart"
          element={
            <NonAdminRoute>
              <CartPage />
            </NonAdminRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <CustomerOnlyRoute>
              <OrdersPage />
            </CustomerOnlyRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <CustomerOnlyRoute>
              <CheckoutPage />
            </CustomerOnlyRoute>
          }
        />
      </Route>

      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<AdminPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

