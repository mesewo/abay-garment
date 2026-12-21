import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import ShoppingProductTile from "./product-tile";

function StoreSection({ 
  storeName,
  storeId,
  bgImageUrl, 
  products = [], 
  handleGetProductDetails, 
  handleAddToCart 
}) {
  const navigate = useNavigate();

  if (!products.length) return null;

  return (
    <div className="mb-16 rounded-xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div
        className="relative mb-8 h-48 w-full overflow-hidden rounded-lg shadow-md sm:h-64"
        style={{
          backgroundImage: `linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.3)), url('${bgImageUrl}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <h3 className="text-4xl font-bold text-white capitalize drop-shadow-lg">
            {storeName}
          </h3>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {products.slice(0, 4).map((productItem) => (
          <ShoppingProductTile
            key={productItem._id}
            handleGetProductDetails={handleGetProductDetails}
            product={productItem}
            handleAddToCart={handleAddToCart}
          />
        ))}
      </div>
      {products.length > 4 && (
        <div className="mt-8 text-center">
          <Button 
            variant="outline"
            className="border-primary text-primary hover:bg-primary/10"
            onClick={() => navigate(`/shop/store/${storeId || storeName}`)}
          >
            View All {storeName} Products
          </Button>
        </div>
      )}
    </div>
  );
}

export default StoreSection;