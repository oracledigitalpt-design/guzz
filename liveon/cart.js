import { collection, sizes } from '../catalog.js?v=1';

const storageKey = 'guzz-cart-v1';
export const maxQuantity = 99;
const variantKey = (colorId, size) => colorId + ':' + size;

export function createCart() {
  let stored;
  try { stored = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  const quantities = new Map();
  for (const product of collection) {
    for (const size of sizes) {
      const key = variantKey(product.id, size);
      const quantity = stored?.[key];
      if (Number.isInteger(quantity) && quantity > 0) quantities.set(key, Math.min(maxQuantity, quantity));
    }
  }

  return {
    items() {
      return Array.from(quantities, ([key, quantity]) => {
        const [id, size] = key.split(':');
        const product = collection.find((item) => item.id === id);
        return { ...product, key, size, quantity, subtotal: product.unitCents * quantity };
      });
    },
    change(id, size, delta) {
      if (!collection.some((item) => item.id === id) || !sizes.includes(size)) return false;
      const key = variantKey(id, size);
      const previous = quantities.get(key) || 0;
      const next = Math.max(0, Math.min(maxQuantity, previous + delta));
      if (next === previous) return false;
      if (next === 0) quantities.delete(key);
      else quantities.set(key, next);
      try { localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(quantities))); } catch {}
      return true;
    }
  };
}
