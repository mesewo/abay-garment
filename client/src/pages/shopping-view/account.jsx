import ProfileSection from "@/components/shopping-view/ProfileSection";
import SecuritySection from "@/components/shopping-view/SecuritySection";
import SettingsSection from "@/components/shopping-view/SettingsSection";
import ShoppingOrders from "@/components/shopping-view/orders";
import Address from "@/components/shopping-view/address";
import MyReviews from "@/components/shopping-view/MyReviewsSection";
import WishlistSection from "@/components/shopping-view/WishlistSection";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { fetchCurrentUser } from "@/store/shop/user-slice";
import { useSearchParams } from "react-router-dom";

const sections = [
  { key: "orders", label: "Orders" },
  { key: "address", label: "Address" },
  { key: "reviews", label: "My Reviews" },
  { key: "wishlist", label: "Wishlist" },
  { key: "profile", label: "Edit Profile" },
  { key: "security", label: "Security" },
  { key: "settings", label: "Settings" },
];

export default function ShoppingAccount() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSection = searchParams.get("section");
  const selectedSection = sections.some((s) => s.key === requestedSection)
    ? requestedSection
    : null;
  const activeSection = selectedSection || "orders";
  const activeSectionLabel =
    sections.find((s) => s.key === activeSection)?.label || "Orders";

  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  function handleSelectSection(sectionKey) {
    setSearchParams({ section: sectionKey });
  }

  // Mobile: show sidebar if no section selected, show main if selected
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-950">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col gap-8 md:flex-row">
          {/* Sidebar */}
          <div
            className={`
              flex w-full flex-col gap-6 md:w-80
              ${selectedSection ? "hidden" : "flex"}
              md:flex
            `}
          >
            <ProfileSection />
            <nav aria-label="Account sections" className="flex flex-col gap-1">
              {sections.map((section) => (
                <button
                  key={section.key}
                  type="button"
                  onClick={() => handleSelectSection(section.key)}
                  aria-current={activeSection === section.key ? "page" : undefined}
                  className={`rounded-lg px-4 py-2.5 text-left text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
                    ${
                      activeSection === section.key
                        ? "bg-blue-600 text-white shadow"
                        : "bg-white text-gray-700 hover:bg-blue-50 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
                    }`}
                >
                  {section.label}
                </button>
              ))}
            </nav>
          </div>
          {/* Main Content */}
          <div
            className={`
              min-h-[500px] flex-1 rounded-xl bg-white p-4 shadow dark:bg-gray-900 sm:p-6
              ${selectedSection ? "block" : "hidden"}
              md:block
            `}
          >
            {/* Mobile: show back button */}
            <div className="mb-4 md:hidden">
              <button
                type="button"
                className="text-sm font-semibold text-blue-600 hover:underline dark:text-blue-300"
                onClick={() => setSearchParams({})}
              >
                &larr; Back to account menu
              </button>
            </div>
            <h2 className="mb-4 text-2xl font-bold text-gray-900 dark:text-white">
              {activeSectionLabel}
            </h2>
            {activeSection === "orders" && <ShoppingOrders />}
            {activeSection === "address" && <Address />}
            {activeSection === "reviews" && <MyReviews />}
            {activeSection === "wishlist" && <WishlistSection />}
            {activeSection === "profile" && <ProfileSection editable />}
            {activeSection === "security" && <SecuritySection />}
            {activeSection === "settings" && <SettingsSection />}
          </div>
        </div>
      </div>
    </div>
  );
}
