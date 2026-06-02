const PRODUCT_IMAGE_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='720' height='540' viewBox='0 0 720 540'%3E%3Crect width='720' height='540' fill='%23eef6f6'/%3E%3Crect x='96' y='86' width='528' height='368' rx='28' fill='%23fffdf9' stroke='%23b8d4d7' stroke-width='8'/%3E%3Ccircle cx='254' cy='218' r='52' fill='%23d8ecee'/%3E%3Cpath d='M142 408 278 296l86 72 68-56 146 96Z' fill='%230f676f' opacity='.72'/%3E%3Ctext x='360' y='490' text-anchor='middle' font-family='Arial,sans-serif' font-size='28' font-weight='700' fill='%235d6c7b'%3EImage unavailable%3C/text%3E%3C/svg%3E";

const handleProductImageError = (event) => {
  event.currentTarget.onerror = null;
  event.currentTarget.src = PRODUCT_IMAGE_FALLBACK;
};

export { PRODUCT_IMAGE_FALLBACK, handleProductImageError };
