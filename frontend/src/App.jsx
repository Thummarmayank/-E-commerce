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
import AdminDeliveryPartnersPage from "./admin/pages/AdminDeliveryPartnersPage";
import AdminLoginPage from "./admin/pages/AdminLoginPage";
import DeliveryLayout from "./delivery/components/DeliveryLayout";
import DeliveryLoginPage from "./delivery/pages/DeliveryLoginPage";
import DeliveryOrdersPage from "./delivery/pages/DeliveryOrdersPage";
import DeliveryRegisterPage from "./delivery/pages/DeliveryRegisterPage";
import StoreLayout from "./customer/components/StoreLayout";
import AdminLayout from "./admin/components/AdminLayout";
import { useAuth } from "./context/AuthContext";

const getRedirectPathForRole = (role) => {
  if (role === "admin") {
    return "/admin";
  }

  if (role === "delivery_partner") {
    return "/delivery";
  }

  return "/";
};

function CustomerOnlyRoute({ children }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return user.role === "customer" ? children : <Navigate to={getRedirectPathForRole(user.role)} replace />;
}

function NonAdminRoute({ children }) {
  const { user } = useAuth();

  if (user && user.role !== "customer") {
    return <Navigate to={getRedirectPathForRole(user.role)} replace />;
  }

  return children;
}

function PublicOnlyRoute({ children }) {
  const { user } = useAuth();

  if (user) {
    return <Navigate to={getRedirectPathForRole(user.role)} replace />;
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

function DeliveryRoute({ children }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/delivery/login" replace />;
  }

  return user.role === "delivery_partner" ? children : <Navigate to={getRedirectPathForRole(user.role)} replace />;
}

function App() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/product/:id" element={<ProductDetailsPage />} />
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <RegisterPage />
            </PublicOnlyRoute>
          }
        />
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

      <Route
        path="/admin/login"
        element={
          <PublicOnlyRoute>
            <AdminLoginPage />
          </PublicOnlyRoute>
        }
      />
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
        <Route path="delivery-partners" element={<AdminDeliveryPartnersPage />} />
      </Route>

      <Route
        path="/delivery/login"
        element={
          <PublicOnlyRoute>
            <DeliveryLoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/delivery/register"
        element={
          <PublicOnlyRoute>
            <DeliveryRegisterPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/delivery"
        element={
          <DeliveryRoute>
            <DeliveryLayout />
          </DeliveryRoute>
        }
      >
        <Route index element={<DeliveryOrdersPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
