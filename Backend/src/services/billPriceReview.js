import { ApiError } from "../utils/ApiError.js";
import { toPaise } from "../utils/money.js";

// The caller locks the catalog rows before checking prices and keeps the locks until commit.
export function reviewBillPrices(lines, products, review, mode) {
  const isPurchase = mode === "purchase";
  if (!review) return new Set(isPurchase ? lines.map((line) => line.productId) : []);

  const approved = new Map(review.prices.map((price) => [price.productId, price]));
  const updates = new Set();
  const differences = [];
  let needsReview = false;

  for (const { productId, unitPrice } of lines) {
    const product = products.get(productId);
    const catalogPrice = isPurchase ? product.costPrice : product.sellingPrice;
    if (catalogPrice === null) {
      updates.add(productId);
      continue;
    }
    if (toPaise(catalogPrice) === toPaise(unitPrice)) continue;

    differences.push({ productId, productName: product.name, catalogPrice, unitPrice });
    const decision = approved.get(productId);
    if (!decision || toPaise(decision.catalogPrice) !== toPaise(catalogPrice)) {
      needsReview = true;
    } else if ((decision.action ?? review.action) === "update") {
      updates.add(productId);
    }
  }

  if (needsReview) {
    const code = isPurchase ? "PURCHASE_PRICE_REVIEW_REQUIRED" : "SALE_PRICE_REVIEW_REQUIRED";
    throw new ApiError(409, "Review the prices that differ from Inventory", differences, code);
  }
  return updates;
}
