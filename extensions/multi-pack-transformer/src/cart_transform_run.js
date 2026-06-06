// @ts-check

/**
 * @typedef {import("../generated/api").RunInput} RunInput
 * @typedef {import("../generated/api").FunctionRunResult} FunctionRunResult
 * @typedef {import("../generated/api").ProductVariant} ProductVariant
 */

/**
 * @param {RunInput} input
 * @returns {FunctionRunResult}
 */
export function cartTransformRun(input) {
  const linesToTransform = input.cart.lines.filter(line => {
    if (line.merchandise.__typename !== "ProductVariant") return false;
    const hasComponent = line.merchandise.component?.value;
    // We allow bundleQty to be optional now (default to 1 if missing for lists)
    return !!hasComponent;
  });

  if (linesToTransform.length === 0) {
    return { operations: [] };
  }

  const operations = linesToTransform.map(line => {
    const variant = line.merchandise;
    if (variant.__typename !== "ProductVariant") return null;

    const componentValue = variant.component?.value;
    if (!componentValue) return null;

    // --- LOGIC SPLIT: IS IT A LIST OR A SINGLE ITEM? ---
    let componentIds = [];
    
    if (componentValue.startsWith("[")) {
      // It is a JSON list (e.g. Sweet Collection)
      try {
        componentIds = JSON.parse(componentValue);
      } catch (e) {
        console.error("Failed to parse component list", e);
        return null;
      }
    } else {
      // It is a single ID (e.g. Test Roast)
      componentIds = [componentValue];
    }

    // Determine how many of each component we need
    // For lists, we usually want 1 of each ID in the list.
    // For single items, we look at bundleQty (e.g. 3).
    let qtyPerComponent = 1;
    if (componentIds.length === 1 && variant.bundleQty?.value) {
      qtyPerComponent = parseInt(variant.bundleQty.value);
    }

    // --- PRICE CALCULATION ---
    const bundlePrice = parseFloat(line.cost.amountPerQuantity.amount);
    
    // Total items in this bundle
    const totalItemsCount = componentIds.length * qtyPerComponent;

    // Convert to cents
    const totalCents = Math.round(bundlePrice * 100);
    const baseCents = Math.floor(totalCents / totalItemsCount);
    const remainder = totalCents - (baseCents * totalItemsCount);

    const expandedItems = [];
    let remainderTracker = remainder;

    // Loop through every component ID we found
    for (const id of componentIds) {
        // If it's a "3 x Same Thing" bundle, this loop runs once, but we add 'qtyPerComponent' items.
        // If it's a "Mixed Collection" bundle, this loop runs 3 times (once per ID).
        
        // We might need to split this specific component into "Expensive" (remainder) and "Cheap" (base) groups
        // if the quantity is > 1 (like the 3x bundle).
        // For Mixed bundles (qty=1), it just adds one line per ID.

        // We distribute the remainder pennies one by one to the items as we generate them.
        for (let i = 0; i < qtyPerComponent; i++) {
            const priceCents = (remainderTracker > 0) ? baseCents + 1 : baseCents;
            if (remainderTracker > 0) remainderTracker--;

            // Check if we already have an entry for this specific ID and Price to merge them (cleaner cart)
            // or just push a new one. Pushing a new one is safer for logic.
            expandedItems.push({
                merchandiseId: id,
                quantity: 1,
                price: {
                    adjustment: {
                        fixedPricePerUnit: {
                            amount: (priceCents / 100).toFixed(2)
                        }
                    }
                }
            });
        }
    }

    return {
      lineExpand: {
        cartLineId: line.id,
        expandedCartItems: expandedItems
      }
    };
  }).filter(Boolean);

  // @ts-ignore
  return { operations };
}