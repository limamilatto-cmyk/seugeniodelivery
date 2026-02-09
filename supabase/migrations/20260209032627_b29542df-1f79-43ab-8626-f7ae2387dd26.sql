-- Drop the restrictive policy that hides inactive stores
DROP POLICY "Anyone can view active stores" ON public.stores;

-- Create a new policy that allows anyone to view ANY store (open or closed)
CREATE POLICY "Anyone can view any store"
ON public.stores
FOR SELECT
USING (true);