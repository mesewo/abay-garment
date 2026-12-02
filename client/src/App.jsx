import { Route, Routes, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

// Layouts
import AuthLayout from "./components/auth/layout";
import AdminLayout from "./components/admin-view/layout";
import FactmanLayout from "./components/factman-view/layout";
import ShoppingLayout from "./components/shopping-view/layout";
import StoreKeeperLayout from "./components/store-keeper-view/layout";
import SellerLayout from "./components/seller-view/layout";
import AccountantLayout from "./components/accountant-view/layout";

// Auth pages
import AuthLogin from "./pages/auth/login";
import AuthRegister from "./pages/auth/register";
import ForgotPasswordPage from "@/pages/auth/forgot-password";

// Admin pages
import AdminDashboard from "./pages/admin-view/dashboard";
import AdminProducts from "./pages/admin-view/products";
import AdminOrders from "./pages/admin-view/orders";
import AdminFeatures from "./pages/admin-view/features";
import AdminFeedback from "./pages/admin-view/feedback";
import AdminReports from "./pages/admin-view/reports";
import SystemSettings from "./pages/admin-view/settings";
import AdminUsers from "./pages/admin-view/users";
import AdminAccountant from "./pages/admin-view/accountant";

// Factman pages
import FactmanProducts from "./pages/factman-view/products";
import FactmanUsers from "./pages/factman-view/users";
import FactmanOrders from "./pages/factman-view/orders";
import FactmanReports from "./pages/factman-view/reports";
import FactmanFeedback from "./pages/factman-view/feedback";
import FactmanFeatures from "./pages/factman-view/features";
import FactmanSettings from "./pages/factman-view/settings";
import FactmanDashboard from "./pages/factman-view/dashboard";

// Store Keeper pages
import StoreKeeperDashboard from "./pages/store-keeper-view/dashboard";
import StoreKeeperStore from "./pages/store-keeper-view/store";
import InventoryManagement from "./pages/store-keeper-view/inventory";
import StorekeeperProductRequests from "./pages/store-keeper-view/product-request";
import StoreKeeperReports from "./pages/store-keeper-view/reports";
import StorekeeperSettings from "./pages/store-keeper-view/settings";

// Accountant pages
import AccountantDashboard from "./pages/accountant-view/dashboard";
import AccountantTransactions from "./pages/accountant-view/transactions";
import AccountantRequests from "./pages/accountant-view/requests";
import AccountantReports from "./pages/accountant-view/reports";

// Shopping pages
import ShoppingHome from "./pages/shopping-view/home";
// import ShoppingListing from "./pages/shopping-view/listing";
import ShoppingCheckout from "./pages/shopping-view/checkout";
import ShoppingAccount from "./pages/shopping-view/account";
import PaymentSuccessPage from "./pages/shopping-view/payment-success";
import StorePage from "@/pages/shopping-view/store";
import SearchProducts from "./pages/shopping-view/search";
// import SearchProducts from "./pages/shopping-view/search";
import AboutPage from "@/pages/shopping-view/about";
import ContactPage from "@/pages/shopping-view/contact";
import BulkCheckout from "./pages/shopping-view/BulkCheckout";
import BulkRequest from "./pages/shopping-view/BulkRequestPage";

// Other components
import NotFound from "./pages/not-found";
import UnauthPage from "./pages/unauth-page";
import CheckAuth from "./components/common/check-auth";
import { Skeleton } from "@/components/ui/skeleton";

// Seller pages
import SellerProducts from "./pages/seller-view/products";
import SellerOrders from "./pages/seller-view/orders";
import SellerReports from "./pages/seller-view/reports";
import SellerDashboard from "./pages/seller-view/dashboard";
import SellerRequestProducts from "./pages/seller-view/product-request";
import SellerSettings from "./pages/seller-view/settings";

// Landing page
import LandingPage from "./pages/landing-page/LandingPage";

// Redux
import { checkAuth } from "./store/auth-slice";

// --- RootRedirect helper ---
function RootRedirect({ isAuthenticated, user }) {
  if (isAuthenticated && user) {
    if (user.role === "admin")
      return <Navigate to="/admin/dashboard" replace />;
    if (user.role === "factman")
      return <Navigate to="/factman/dashboard" replace />;
    if (user.role === "seller")
      return <Navigate to="/seller/dashboard" replace />;
    if (user.role === "store_keeper")
      return <Navigate to="/storekeeper/dashboard" replace />;
    if (user.role === "accountant")
      return <Navigate to="/accountant/dashboard" replace />;
    return <Navigate to="/shop/home" replace />;
  }
  return <LandingPage />;
}

function App() {
  const dispatch = useDispatch();
  const { user, isAuthenticated, isLoading } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  if (isLoading) return <Skeleton className="w-[800] bg-black h-[600px]" />;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      <Routes>
        {/* Root route: show landing page for unauth, redirect for roles */}
        <Route
          path="/"
          element={
            <RootRedirect isAuthenticated={isAuthenticated} user={user} />
          }
        />

        {/* Auth Pages */}
        <Route
          path="/auth"
          element={
            <CheckAuth isAuthenticated={isAuthenticated} user={user}>
              <AuthLayout />
            </CheckAuth>
          }
        >
          <Route path="login" element={<AuthLogin />} />
          <Route path="register" element={<AuthRegister />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <CheckAuth
              isAuthenticated={isAuthenticated}
              user={user}
              allowedRoles={["admin"]}
            >
              <AdminLayout />
            </CheckAuth>
          }
        >
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="features" element={<AdminFeatures />} />
          <Route path="feedback" element={<AdminFeedback />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="settings" element={<SystemSettings />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="accountant" element={<AdminAccountant />} />
        </Route>

        {/* Factman Routes */}
        <Route
          path="/factman"
          element={
            <CheckAuth
              isAuthenticated={isAuthenticated}
              user={user}
              allowedRoles={["factman"]}
            >
              <FactmanLayout />
            </CheckAuth>
          }
        >
          <Route path="products" element={<FactmanProducts />} />
          <Route path="users" element={<FactmanUsers />} />
          <Route path="orders" element={<FactmanOrders />} />
          <Route path="reports" element={<FactmanReports />} />
          <Route path="feedback" element={<FactmanFeedback />} />
          <Route path="features" element={<FactmanFeatures />} />
          <Route path="settings" element={<FactmanSettings />} />
          <Route path="dashboard" element={<FactmanDashboard />} />
        </Route>

        {/* Seller Routes */}
        <Route
          path="/seller"
          element={
            <CheckAuth
              isAuthenticated={isAuthenticated}
              user={user}
              allowedRoles={["seller"]}
            >
              <div className="p-4">
                <SellerLayout />
              </div>
            </CheckAuth>
          }
        >
          <Route path="dashboard" element={<SellerDashboard />} />
          <Route path="products" element={<SellerProducts />} />
          <Route path="request-products" element={<SellerRequestProducts />} />
          <Route path="orders" element={<SellerOrders />} />
          <Route path="reports" element={<SellerReports />} />
          <Route path="settings" element={<SellerSettings />} />
        </Route>

        {/* Store Keeper Routes */}
        <Route
          path="/storekeeper"
          element={
            <CheckAuth
              isAuthenticated={isAuthenticated}
              user={user}
              allowedRoles={["store_keeper"]}
            >
              <StoreKeeperLayout />
            </CheckAuth>
          }
        >
          <Route path="dashboard" element={<StoreKeeperDashboard />} />
          <Route path="stores" element={<StoreKeeperStore />} />
          <Route path="inventory" element={<InventoryManagement />} />
          <Route path="requests" element={<StorekeeperProductRequests />} />
          <Route path="reports" element={<StoreKeeperReports />} />
          <Route path="settings" element={<StorekeeperSettings />} />
        </Route>

        {/* Accountant Routes */}
        <Route
          path="/accountant"
          element={
            <CheckAuth
              isAuthenticated={isAuthenticated}
              user={user}
              allowedRoles={["accountant"]}
            >
              <AccountantLayout />
            </CheckAuth>
          }
        >
          <Route path="dashboard" element={<AccountantDashboard />} />
          <Route path="transactions" element={<AccountantTransactions />} />
          <Route path="requests" element={<AccountantRequests />} />
          <Route path="reports" element={<AccountantReports />} />
        </Route>

        {/* Shopping Routes (protected) */}
        <Route
          path="/shop"
          element={
            <CheckAuth isAuthenticated={isAuthenticated} user={user}>
              <ShoppingLayout />
            </CheckAuth>
          }
        >
          <Route path="home" element={<ShoppingHome />} />
          <Route path="bulk-checkout" element={<BulkCheckout />} />
          {/* <Route path="listing" element={<ShoppingListing />} /> */}
          <Route path="checkout" element={<ShoppingCheckout />} />
          <Route path="account" element={<ShoppingAccount />} />
          <Route path="payment-success" element={<PaymentSuccessPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="contact" element={<ContactPage />} />
        </Route>

        {/* Public Store Page Route */}
        <Route path="/shop/store/:storeId" element={<StorePage />} />
        <Route path="/shop/search" element={<SearchProducts />} />

        {/* Public Bulk Product Page Route */}
        <Route path="/shop/bulk-request" element={<BulkRequest />} />

        {/* Other Pages */}
        <Route path="/unauth-page" element={<UnauthPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}

export default App;
