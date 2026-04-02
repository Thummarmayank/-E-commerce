import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

function CartPage() {
  const { user } = useAuth();
  const { items, removeFromCart, updateQty, subtotal } = useCart();

  const freeShippingThreshold = 100;
  const shipping = subtotal >= freeShippingThreshold ? 0 : 8;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;
  const totalItems = items.reduce((acc, item) => acc + item.qty, 0);
  const amountToFreeShipping = Math.max(freeShippingThreshold - subtotal, 0);
  const progress = Math.min((subtotal / freeShippingThreshold) * 100, 100);

  if (items.length === 0) {
    return (
      <section>
        <h1 className="page-title">Your Cart</h1>
        <p>
          Cart is empty. <Link to="/">Go shopping</Link>
        </p>
      </section>
    );
  }

  return (
    <section>
      <h1 className="page-title">Your Cart</h1>
      <div className="cart-layout">
        <div className="cart-list">
          <article className="shipping-progress-card">
            <div className="shipping-progress-header">
              <p>Free shipping progress</p>
              <strong>{amountToFreeShipping > 0 ? `$${amountToFreeShipping.toFixed(2)} to go` : "Unlocked"}</strong>
            </div>
            <div className="shipping-progress-track" role="progressbar" aria-valuenow={Math.round(progress)}>
              <div className="shipping-progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <p className="status-text">
              {amountToFreeShipping > 0
                ? "Add one more item to skip shipping fees."
                : "Great choice. Your order qualifies for free shipping."}
            </p>
          </article>

          {items.map((item) => {
            const stockLimit = Number.isFinite(Number(item.countInStock)) ? Number(item.countInStock) : null;
            const atStockLimit = stockLimit !== null && stockLimit > 0 && item.qty >= stockLimit;

            return (
              <article key={item.product} className="cart-item">
                <img src={item.image} alt={item.title} />
                <div className="cart-item-info">
                  <h3>{item.title}</h3>
                  <p>${item.price.toFixed(2)}</p>
                  {stockLimit !== null && stockLimit > 0 && <p className="status-text">In stock: {stockLimit}</p>}
                </div>
                <div className="qty-stepper cart-stepper">
                  <button type="button" onClick={() => updateQty(item.product, item.qty - 1, stockLimit)} disabled={item.qty <= 1}>
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    size={3}
                    max={stockLimit !== null && stockLimit > 0 ? stockLimit : undefined}
                    value={item.qty}
                    onChange={(event) => updateQty(item.product, event.target.value, stockLimit)}
                  />
                  <button type="button" onClick={() => updateQty(item.product, item.qty + 1, stockLimit)} disabled={atStockLimit}>
                    +
                  </button>
                </div>
                <button className="danger" onClick={() => removeFromCart(item.product)}>
                  Remove
                </button>
              </article>
            );
          })}
        </div>

        <aside className="summary-card">
          <h3>Order Summary</h3>
          <p>
            <span>Items</span>
            <strong>{totalItems}</strong>
          </p>
          <p>
            <span>Subtotal</span>
            <strong>${subtotal.toFixed(2)}</strong>
          </p>
          <p>
            <span>Shipping</span>
            <strong>{shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}</strong>
          </p>
          <p>
            <span>Tax (8%)</span>
            <strong>${tax.toFixed(2)}</strong>
          </p>
          <p className="summary-total">
            <span>Total</span>
            <strong>${total.toFixed(2)}</strong>
          </p>

          {user ? (
            <Link className="button-link" to="/checkout">
              Proceed to Checkout
            </Link>
          ) : (
            <Link className="button-link" to="/login">
              Login to Checkout
            </Link>
          )}
        </aside>
      </div>
    </section>
  );
}

export default CartPage;
