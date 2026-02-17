
-- Create "Pizza Salgada" category
INSERT INTO store_categories (store_id, name, allow_half, sort_order, is_active)
VALUES ('7f0e2f48-2fdb-4c34-af9b-aab8e24e64a9', 'Pizza Salgada', true, 10, true);

-- Create "Pizza Doce" category
INSERT INTO store_categories (store_id, name, allow_half, sort_order, is_active)
VALUES ('7f0e2f48-2fdb-4c34-af9b-aab8e24e64a9', 'Pizza Doce', true, 11, true);

-- Move savory pizzas to "Pizza Salgada"
UPDATE store_products
SET category_id = (SELECT id FROM store_categories WHERE store_id = '7f0e2f48-2fdb-4c34-af9b-aab8e24e64a9' AND name = 'Pizza Salgada' LIMIT 1)
WHERE id IN (
  'dd0353b3-ce7b-40e4-b22a-784842632d2e', -- Bacon
  'f8ba3469-8865-4f62-9af1-6689706cab1d', -- Calabresa
  '1a8ddb5d-0c36-4939-a6b7-bc1b410c2c84', -- Frango com Catupiry
  'e4559e96-8047-427f-b07a-ab3f82fb598e', -- Margherita
  'f4cd0553-078b-438f-846a-38f79f73fdce', -- Mussarela
  '6dcf0b7e-1279-42af-b09b-320e2fab9189', -- Napolitana
  '42859df3-6411-4c68-be5a-42930a4441d1', -- Pepperoni
  '793a2677-6f66-4f53-aa06-aa6521beec7f', -- Portuguesa
  '92513f20-1430-4955-a508-388b88c41dda'  -- Quatro Queijos
);

-- Move sweet pizza to "Pizza Doce"
UPDATE store_products
SET category_id = (SELECT id FROM store_categories WHERE store_id = '7f0e2f48-2fdb-4c34-af9b-aab8e24e64a9' AND name = 'Pizza Doce' LIMIT 1)
WHERE id = '18bafa0f-7e5d-43e7-a8f2-4c0288761082'; -- Chocolate

-- Deactivate old "Pizza" category
UPDATE store_categories
SET is_active = false
WHERE id = 'd1fe6b08-15fc-495a-8b3c-e94cc7f8e62f';
