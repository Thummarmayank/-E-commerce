import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatCurrency } from "../../utils/currency";
import { handleProductImageError } from "../../utils/images";

function ProductCard({ product, inCartQty = 0, onAddToCart, isAdmin = false }) {
  const [justAdded, setJustAdded] = useState(false);
  const totalStock = Math.max(Number(product.countInStock) || 0, 0);
  const remainingStock = Math.max(totalStock - inCartQty, 0);
  const hasRemainingStock = remainingStock > 0;

  const reviewText = useMemo(() => {
    if (!product.numReviews) {
      return "No reviews yet";
    }

    return `${product.rating.toFixed(1)} (${product.numReviews} reviews)`;
  }, [product.numReviews, product.rating]);

  const handleAdd = () => {
    if (isAdmin || !hasRemainingStock) {
      return;
    }

    onAddToCart(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1100);
  };

  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <img src={product.image} alt={product.title} className="product-image" onError={handleProductImageError} />
        <span className={`stock-badge ${hasRemainingStock ? "in" : "out"}`}>
          {hasRemainingStock ? `${remainingStock} remaining` : "Out of stock"}
        </span>
      </div>
      <div className="product-content">
        <p className="product-category">{product.category}</p>
        <h3>{product.title}</h3>
        <p className="product-description">{product.description}</p>
        <p className="rating-text" aria-label={reviewText}>
          {reviewText}
        </p>
        {inCartQty > 0 && !isAdmin && <p className="status-text">In your cart: {inCartQty}</p>}
        {isAdmin && <p className="status-text">Admin view only: ordering is disabled.</p>}
        <div className="product-footer">
          <span className="price">{formatCurrency(product.price)}</span>
        </div>
        <div className="product-actions">
          <Link className="button-link secondary" to={`/product/${product._id}`}>
            Details
          </Link>
          <button
            onClick={handleAdd}
            disabled={isAdmin || !hasRemainingStock}
            className={justAdded ? "success-action" : ""}
            aria-label={isAdmin ? "Admin view only" : `Add ${product.title} to cart`}
          >
            {isAdmin ? "View only" : justAdded ? "Added" : "Add to cart"}
          </button>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
