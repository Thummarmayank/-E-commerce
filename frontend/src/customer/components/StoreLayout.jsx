import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ProductAssistant from "./ProductAssistant";

function StoreLayout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="container main-content">
        <Outlet />
      </main>
      <Footer />
      <ProductAssistant />
    </div>
  );
}

export default StoreLayout;
