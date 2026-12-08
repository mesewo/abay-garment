import { Navigate, useLocation } from "react-router-dom";

const AUTH_ROUTES = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/forgot-password",
]);

const PUBLIC_SHOP_ROUTES = new Set([
  "/shop/home",
  "/shop/listing",
  "/shop/about",
  "/shop/contact",
  "/shop/search",
  "/shop/bulk-request",
]);

function getDashboardPath(role) {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "factman":
      return "/factman/dashboard";
    case "buyer":
      return "/shop/home";
    case "seller":
      return "/seller/dashboard";
    case "accountant":
      return "/accountant/dashboard";
    case "store_keeper":
      return "/storekeeper/dashboard";
    default:
      return "/shop/home";
  }
}

function CheckAuth({ isAuthenticated, user, allowedRoles, children }) {
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, "") || "/";
  const isAuthRoute = AUTH_ROUTES.has(pathname) || pathname.startsWith("/auth/reset-password/");
  const isPublicShopBrowseRoute =
    PUBLIC_SHOP_ROUTES.has(pathname) || pathname.startsWith("/shop/store/");

  // Redirect root path to role-specific dashboard
  if (pathname === "/") {
    if (!isAuthenticated) {
      return <Navigate to="/auth/login" replace />;
    }
    return <Navigate to={getDashboardPath(user?.role)} replace />;
  }

  // Allow unauthenticated users on auth pages and read-only shop browsing routes
  if (!isAuthenticated && !isAuthRoute && !isPublicShopBrowseRoute) {
    return <Navigate to="/auth/login" replace state={{ from: location }} />;
  }

  // Authenticated and trying to access login/register/forgot-password
  if (isAuthenticated && isAuthRoute) {
    return <Navigate to={getDashboardPath(user?.role)} replace />;
  }

  // Enforce explicit allowedRoles when provided
  if (
    isAuthenticated &&
    Array.isArray(allowedRoles) &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user?.role)
  ) {
    return <Navigate to="/unauth-page" replace />;
  }

  // Prevent users from accessing unauthorized dashboards
  const dashboardPaths = {
    admin: "/admin",
    factman: "/factman",
    seller: "/seller",
    accountant: "/accountant",
    store_keeper: "/storekeeper",
    buyer: "/shop",
  };

  for (const [role, path] of Object.entries(dashboardPaths)) {
    if (
      isAuthenticated &&
      pathname.startsWith(path) &&
      user?.role !== role
    ) {
      return <Navigate to="/unauth-page" replace />;
    }
  }

  return <>{children}</>;
}

export default CheckAuth;
