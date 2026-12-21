import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Heart,
  LogOut,
  Menu,
  ShoppingBasket,
  ShoppingCart,
  UserCog,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../ui/sheet";
import { Button } from "../ui/button";
import { useDispatch, useSelector } from "react-redux";
import { shoppingViewHeaderMenuItems } from "@/config";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Separator } from "../ui/separator";
import { logoutUser } from "@/store/auth-slice";
import BulkCartWrapper from "./bulk-cart-wrapper";
import { fetchBulkCartItems } from "@/store/shop/bulkcart-slice";
import UserCartWrapper from "./cart-wrapper";
import { fetchCartItems } from "@/store/shop/cart-slice";
import { useToast } from "../ui/use-toast";
import { fetchCurrentUser } from "@/store/shop/user-slice";
import { fetchWishlist } from "@/store/shop/wishlist-slice";
import { cn } from "@/lib/utils";

const iconButtonClass =
  "relative h-10 w-10 rounded-full border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:bg-blue-50 hover:text-blue-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-blue-300";

const countBadgeClass =
  "absolute -right-1.5 -top-1.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1 text-[11px] font-bold leading-none text-white shadow-sm";

function MenuItems({ mobile = false, onNavigate }) {
  const location = useLocation();

  function isActive(path) {
    if (path === "/") {
      return location.pathname === "/" || location.pathname === "/shop/home";
    }
    return (
      location.pathname === path || location.pathname.startsWith(`${path}/`)
    );
  }

  return (
    <nav
      aria-label="Main navigation"
      className={cn(
        mobile ? "flex flex-col gap-1" : "flex items-center gap-1"
      )}
    >
      {shoppingViewHeaderMenuItems.map((menuItem) => {
        const active = isActive(menuItem.path);
        return (
          <Link
            key={menuItem.id}
            to={menuItem.path}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              active
                ? "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                : "text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-white",
              mobile && "block w-full px-4 py-2.5 text-base"
            )}
          >
            {menuItem.label}
          </Link>
        );
      })}
    </nav>
  );
}

function HeaderRightContent({ mobile = false, onNavigate }) {
  const { user } = useSelector((state) => state.auth); // for cart logic
  const profileUser = useSelector((state) => state.user.user); // for avatar & username
  const { cartItems } = useSelector((state) => state.shopCart);
  const { bulkCartItems } = useSelector((state) => state.bulkCart);
  const wishlistCount = useSelector(
    (state) => state.wishlist?.products?.length || 0
  );
  const [openCartSheet, setOpenCartSheet] = useState(false);
  const [openBulkCartSheet, setOpenBulkCartSheet] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { toast } = useToast();

  const profileMatchesUser =
    profileUser &&
    String(profileUser._id || profileUser.id) === String(user?.id);
  const avatarUrl = profileMatchesUser
    ? profileUser.profile?.avatar
    : user?.profile?.avatar;
  const displayName = profileMatchesUser
    ? profileUser.userName || user?.userName
    : user?.userName;

  const cartCount =
    cartItems?.items?.reduce((sum, item) => sum + (item?.quantity || 0), 0) || 0;
  const bulkCartCount = bulkCartItems?.length || 0;

  function handleLogout() {
    dispatch(logoutUser());
    onNavigate?.();
    navigate("/"); // Redirect to landing page after logout
  }

  function goToWishlist() {
    onNavigate?.();
    navigate("/shop/account?section=wishlist");
  }

  useEffect(() => {
    if (user?.id) {
      dispatch(fetchCartItems(user.id)).then((result) => {
        if (
          result.meta.requestStatus === "rejected" &&
          result.payload?.status !== 404
        ) {
          toast({
            title: "Could not refresh your cart",
            description: result.payload?.message,
            variant: "destructive",
          });
        }
      });
      dispatch(fetchBulkCartItems(user.id));
    }
  }, [dispatch, toast, user?.id, user?.role]);

  return (
    <div
      className={cn(
        mobile ? "flex flex-col gap-4" : "flex items-center gap-2"
      )}
    >
      <div className="flex items-center gap-2">
        <Sheet open={openCartSheet} onOpenChange={setOpenCartSheet}>
          <Button
            onClick={() => setOpenCartSheet(true)}
            variant="outline"
            size="icon"
            className={iconButtonClass}
            aria-label={`Open shopping cart${
              cartCount > 0 ? `, ${cartCount} item${cartCount > 1 ? "s" : ""}` : ""
            }`}
            title="Shopping cart"
          >
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            {cartCount > 0 && (
              <span className={cn(countBadgeClass, "bg-blue-600")}>
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Button>
          <UserCartWrapper
            setOpenCartSheet={setOpenCartSheet}
            cartItems={
              cartItems && cartItems.items && cartItems.items.length > 0
                ? cartItems.items
                : []
            }
          />
        </Sheet>

        <Button
          variant="outline"
          size="icon"
          className={iconButtonClass}
          aria-label={`Open wishlist${
            wishlistCount > 0 ? `, ${wishlistCount} saved item${wishlistCount > 1 ? "s" : ""}` : ""
          }`}
          title="Wishlist"
          onClick={goToWishlist}
        >
          <Heart className="h-5 w-5" aria-hidden="true" />
          {wishlistCount > 0 && (
            <span className={cn(countBadgeClass, "bg-rose-500")}>
              {wishlistCount > 99 ? "99+" : wishlistCount}
            </span>
          )}
        </Button>

        <Sheet open={openBulkCartSheet} onOpenChange={setOpenBulkCartSheet}>
          <Button
            onClick={() => setOpenBulkCartSheet(true)}
            variant="outline"
            size="icon"
            className={iconButtonClass}
            aria-label={`Open bulk cart${bulkCartCount > 0 ? `, ${bulkCartCount} item${bulkCartCount > 1 ? "s" : ""}` : ""}`}
            title="Bulk cart"
          >
            <ShoppingBasket className="h-5 w-5" aria-hidden="true" />
            {bulkCartCount > 0 && (
              <span className={cn(countBadgeClass, "bg-indigo-600")}>
                {bulkCartCount > 99 ? "99+" : bulkCartCount}
              </span>
            )}
          </Button>
          <BulkCartWrapper
            setOpenBulkCartSheet={setOpenBulkCartSheet}
            bulkCartItems={bulkCartItems}
          />
        </Sheet>
      </div>

      {/* Show profile only if logged in, otherwise show Sign In/Up */}
      {!user?.id ? (
        <div className={cn("flex gap-2", mobile && "w-full")}>
          <Button
            asChild
            className={cn(
              "bg-blue-600 font-semibold text-white hover:bg-blue-700 dark:bg-blue-600 dark:text-white dark:hover:bg-blue-700",
              mobile && "flex-1"
            )}
          >
            <Link to="/auth/login" onClick={onNavigate}>
              Sign In
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className={cn(
              "border-blue-600 font-semibold text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:border-blue-400 dark:text-blue-300 dark:hover:bg-blue-950 dark:hover:text-blue-200",
              mobile && "flex-1"
            )}
          >
            <Link to="/auth/register" onClick={onNavigate}>
              Sign Up
            </Link>
          </Button>
        </div>
      ) : mobile ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 bg-blue-600 text-white">
              {avatarUrl && (
                <AvatarImage
                  src={avatarUrl}
                  alt={
                    displayName
                      ? `${displayName}'s profile picture`
                      : "User avatar"
                  }
                />
              )}
              <AvatarFallback className="bg-blue-600 font-semibold text-white">
                {displayName?.[0]?.toUpperCase() || "?"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                {displayName || "My account"}
              </p>
              {user?.email && (
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline" className="flex-1">
              <Link to="/shop/account" onClick={onNavigate}>
                <UserCog className="mr-2 h-4 w-4" aria-hidden="true" />
                Account
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
              Logout
            </Button>
          </div>
        </div>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Open account menu"
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <Avatar className="h-10 w-10 bg-blue-600 text-white">
                {avatarUrl && (
                  <AvatarImage
                    src={avatarUrl}
                    alt={
                      displayName
                        ? `${displayName}'s profile picture`
                        : "User avatar"
                    }
                  />
                )}
                <AvatarFallback className="bg-blue-600 font-semibold text-white">
                  {displayName?.[0]?.toUpperCase() || "?"}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="truncate">
              Logged in as {displayName}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                onNavigate?.();
                navigate("/shop/account");
              }}
            >
              <UserCog className="mr-2 h-4 w-4" aria-hidden="true" />
              Account
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

function ShoppingHeader() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { toast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    dispatch(fetchCurrentUser()).then((result) => {
      if (result.meta.requestStatus === "rejected") {
        toast({
          title: "Could not load your profile",
          description: result.payload?.message || result.error.message,
          variant: "destructive",
        });
      }
    });
    if (user?.role === "buyer") dispatch(fetchWishlist());
  }, [dispatch, toast, user?.id, user?.role]);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-blue-100 bg-white/90 backdrop-blur-md transition-colors dark:border-gray-800 dark:bg-gray-950/90">
      <div className="container mx-auto flex h-16 items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-2">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-6 w-6" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-[19rem] max-w-[85vw] overflow-y-auto sm:max-w-xs"
            >
              <SheetHeader className="text-left">
                <SheetTitle>Menu</SheetTitle>
                <SheetDescription className="sr-only">
                  Browse Abay Garment pages, cart, wishlist and account actions.
                </SheetDescription>
              </SheetHeader>
              <div className="mt-6 flex flex-col gap-5">
                <MenuItems mobile onNavigate={() => setMobileMenuOpen(false)} />
                <Separator />
                <HeaderRightContent
                  mobile
                  onNavigate={() => setMobileMenuOpen(false)}
                />
              </div>
            </SheetContent>
          </Sheet>

          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-sm font-extrabold text-white shadow-sm"
            >
              AG
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-base font-extrabold tracking-tight text-gray-900 dark:text-white">
                Abay Garment
              </span>
              <span className="mt-0.5 hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:block">
                Shop online
              </span>
            </span>
          </Link>
        </div>

        <div className="hidden lg:block">
          <MenuItems />
        </div>

        <div className="hidden lg:block">
          <HeaderRightContent />
        </div>
      </div>
    </header>
  );
}

export default ShoppingHeader;
