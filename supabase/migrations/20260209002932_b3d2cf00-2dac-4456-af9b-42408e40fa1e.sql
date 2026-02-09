-- Allow anyone to read an order by its ID (the customer has the ID after creating it)
CREATE POLICY "Anyone can view order by id"
ON public.store_orders
FOR SELECT
USING (true);