import { Route, Routes, Navigate, Outlet } from "react-router-dom";
import { Suspense, lazy, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

// Layouts (eager)
import AuthLayout from "./components/auth/layout";
import AdminLayout from "./components/admin-view/layout";
import FactmanLayout from "./components/factman-view/layout";
import ShoppingLayout from "./components/shopping-view/layout";
import StoreKeeperLayout from "./components/store-keeper-view/layout";
import SellerLayout from "./components/seller-view/layout";
import AccountantLayout from "./components/accountant-view/layout";

// Common components (eager)
import CheckAuth from "./components/common/check-auth";
import { Skeleton } from "@/components/ui/skeleton";

// Redux
import { checkAuth } from "./store/auth-slice";
import PageLoader from "@/components/common/page-loader";
import DarkModeToggle from "./components/shopping-view/DarkModeToggle";

// Auth pages
const AuthLogin = lazy(() => import("./pages/auth/login"));
const AuthRegister = lazy(() => import("./pages/auth/register"));
const ForgotPasswordPage = lazy(() => import("@/pages/auth/forgot-password"));
const ResetPasswordPage = lazy(() => import("@/pages/auth/ResetPassword"));

// Admin pages
const AdminDashboard = lazy(() => import("./pages/admin-view/dashboard"));
const AdminProducts = lazy(() => import("./pages/admin-view/products"));
const AdminOrders = lazy(() => import("./pages/admin-view/orders"));
const AdminFeatures = lazy(() => import("./pages/admin-view/features"));
const AdminFeedback = lazy(() => import("./pages/admin-view/feedback"));
const ContactMessagesPage = lazy(() => import("./components/common/ContactMessagesPage"));
const AdminReports = lazy(() => import("./pages/admin-view/reports"));
const SystemSettings = lazy(() => import("./pages/admin-view/settings"));
const AdminUsers = lazy(() => import("./pages/admin-view/users"));
const AdminAccountant = lazy(() => import("./pages/admin-view/accountant"));

// Factman pages
const FactmanProducts = lazy(() => import("./pages/factman-view/products"));
const FactmanUsers = lazy(() => import("./pages/factman-view/users"));
const FactmanOrders = lazy(() => import("./pages/factman-view/orders"));
const FactmanReports = lazy(() => import("./pages/factman-view/reports"));
const FactmanFeedback = lazy(() => import("./pages/factman-view/feedback"));
const FactmanFeatures = lazy(() => import("./pages/factman-view/features"));
const FactmanSettings = lazy(() => import("./pages/factman-view/settings"));
const FactmanDashboard = lazy(() => import("./pages/factman-view/dashboard"));

// Store Keeper pages
const StoreKeeperDashboard = lazy(() => import("./pages/store-keeper-view/dashboard"));
const StoreKeeperStore = lazy(() => import("./pages/store-keeper-view/store"));
const InventoryManagement = lazy(() => import("./pages/store-keeper-view/inventory"));
const StorekeeperProductRequests = lazy(() => import("./pages/store-keeper-view/product-request"));
const StoreKeeperReports = lazy(() => import("./pages/store-keeper-view/reports"));
const StorekeeperSettings = lazy(() => import("./pages/store-keeper-view/settings"));

// Accountant pages
const AccountantDashboard = lazy(() => import("./pages/accountant-view/dashboard"));
const AccountantTransactions = lazy(() => import("./pages/accountant-view/transactions"));
const AccountantRequests = lazy(() => import("./pages/accountant-view/requests"));
const AccountantRefunds = lazy(() => import("./pages/accountant-view/refunds"));
const AccountantReports = lazy(() => import("./pages/accountant-view/reports"));

// Shopping pages
const ShoppingHome = lazy(() => import("./pages/shopping-view/home"));
const ShoppingCheckout = lazy(() => import("./pages/shopping-view/checkout"));
const ShoppingAccount = lazy(() => import("./pages/shopping-view/account"));
const PaymentSuccessPage = lazy(() => import("./pages/shopping-view/payment-success"));
const StorePage = lazy(() => import("@/pages/shopping-view/store"));
const SearchProducts = lazy(() => import("./pages/shopping-view/search"));
const AboutPage = lazy(() => import("@/pages/shopping-view/about"));
const ContactPage = lazy(() => import("@/pages/shopping-view/contact"));
const BulkCheckout = lazy(() => import("./pages/shopping-view/BulkCheckout"));
const BulkRequest = lazy(() => import("./pages/shopping-view/BulkRequestPage"));

// Seller pages
const SellerProducts = lazy(() => import("./pages/seller-view/products"));
const SellerOrders = lazy(() => import("./pages/seller-view/orders"));
const SellerReports = lazy(() => import("./pages/seller-view/reports"));
const SellerDashboard = lazy(() => import("./pages/seller-view/dashboard"));
const SellerRequestProducts = lazy(() => import("./pages/seller-view/product-request"));
const SellerSettings = lazy(() => import("./pages/seller-view/settings"));

// Public & fallback pages
const LandingPage = lazy(() => import("./pages/landing-page/LandingPage"));
const NotFound = lazy(() => import("./pages/not-found"));
const UnauthPage = lazy(() => import("./pages/unauth-page"));

function RouteLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center p-6">
      <Skeleton className="h-[300px] w-full max-w-3xl" />
    </div>
  );
}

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
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  // Only the first auth check blocks the screen; login/register/logout keep their own pages mounted.
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    Promise.resolve(dispatch(checkAuth())).finally(() => setBooting(false));
  }, [dispatch]);

  if (booting) return <PageLoader />;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {isAuthenticated && user && <DarkModeToggle />}
      <Routes>
        {/* Root route: show landing page for unauth, redirect for roles */}
        <Route
          path="/"
          element={
            <Suspense fallback={<RouteLoader />}>
              <RootRedirect isAuthenticated={isAuthenticated} user={user} />
            </Suspense>
          }
        />

        {/* Auth Pages */}
        <Route
          path="/auth"
          element={
            <CheckAuth isAuthenticated={isAuthenticated} user={user}>
              <Suspense fallback={<RouteLoader />}>
                <AuthLayout />
              </Suspense>
            </CheckAuth>
          }
        >
          <Route path="login" element={<AuthLogin />} />
          <Route path="register" element={<AuthRegister />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password/:token" element={<ResetPasswordPage />} />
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
              <Suspense fallback={<RouteLoader />}>
                <AdminLayout />
              </Suspense>
            </CheckAuth>
          }
        >
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="features" element={<AdminFeatures />} />
          <Route path="feedback" element={<AdminFeedback />} />
          <Route path="contact-messages" element={<ContactMessagesPage />} />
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
              <Suspense fallback={<RouteLoader />}>
                <FactmanLayout />
              </Suspense>
            </CheckAuth>
          }
        >
          <Route path="products" element={<FactmanProducts />} />
          <Route path="users" element={<FactmanUsers />} />
          <Route path="orders" element={<FactmanOrders />} />
          <Route path="reports" element={<FactmanReports />} />
          <Route path="feedback" element={<FactmanFeedback />} />
          <Route path="contact-messages" element={<ContactMessagesPage />} />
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
              <Suspense fallback={<RouteLoader />}>
                <div className="p-4">
                  <SellerLayout />
                </div>
              </Suspense>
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
              <Suspense fallback={<RouteLoader />}>
                <StoreKeeperLayout />
              </Suspense>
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
              <Suspense fallback={<RouteLoader />}>
                <AccountantLayout />
              </Suspense>
            </CheckAuth>
          }
        >
          <Route path="dashboard" element={<AccountantDashboard />} />
          <Route path="transactions" element={<AccountantTransactions />} />
          <Route path="requests" element={<AccountantRequests />} />
          <Route path="refunds" element={<AccountantRefunds />} />
          <Route path="reports" element={<AccountantReports />} />
        </Route>

        {/* Shopping Routes (single Suspense boundary for the shopping role group) */}
        <Route
          element={
            <Suspense fallback={<RouteLoader />}>
              <Outlet />
            </Suspense>
          }
        >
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
            <Route path="checkout" element={<ShoppingCheckout />} />
            <Route path="account" element={<ShoppingAccount />} />
            <Route path="payment-success" element={<PaymentSuccessPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
          </Route>

          <Route path="/shop/store/:storeId" element={<StorePage />} />
          <Route path="/shop/search" element={<SearchProducts />} />
          <Route path="/shop/bulk-request" element={<BulkRequest />} />
        </Route>

        {/* Other Pages */}
        <Route
          path="/unauth-page"
          element={
            <Suspense fallback={<RouteLoader />}>
              <UnauthPage />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <Suspense fallback={<RouteLoader />}>
              <NotFound />
            </Suspense>
          }
        />
      </Routes>
    </div>
  );
}

export default App;
