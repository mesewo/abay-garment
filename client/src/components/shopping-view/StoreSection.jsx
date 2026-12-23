import { Link } from "react-router-dom";
import ShoppingProductTile from "./product-tile";

function StoreSection({ 
  storeName,
  storeId,
  products = [], 
  handleGetProductDetails, 
  handleAddToCart 
}) {
  if (!products.length) return null;

  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-4 border-b border-border pb-3">
        <h3 className="font-display text-2xl capitalize text-primary md:text-3xl">
          {storeName}
        </h3>
        {products.length > 4 && (
          <Link
            to={`/shop/store/${storeId || storeName}`}
            className="text-sm font-semibold text-nile underline-offset-4 hover:underline"
          >
            View all {products.length} products
          </Link>
        )}
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {products.slice(0, 4).map((productItem) => (
          <ShoppingProductTile
            key={productItem._id}
            handleGetProductDetails={handleGetProductDetails}
            product={productItem}
            handleAddToCart={handleAddToCart}
          />
        ))}
      </div>
    </div>
  );
}

export default StoreSection;