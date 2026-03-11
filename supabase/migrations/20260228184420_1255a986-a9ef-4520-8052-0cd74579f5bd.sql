-- Sync customer stats with real order data for this store
UPDATE customers c SET 
  total_orders = sub.real_orders,
  total_spent = sub.real_spent,
  updated_at = now()
FROM (
  SELECT c2.id, 
    COALESCE((SELECT count(*) FROM orders o WHERE o.store_id = c2.store_id AND o.customer_phone = c2.phone), 0)::integer as real_orders,
    COALESCE((SELECT sum(o.total) FROM orders o WHERE o.store_id = c2.store_id AND o.customer_phone = c2.phone), 0)::numeric as real_spent
  FROM customers c2
) sub
WHERE c.id = sub.id;
