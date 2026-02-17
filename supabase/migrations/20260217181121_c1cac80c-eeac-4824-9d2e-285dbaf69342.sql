
-- Allow affiliates to view profiles of users they referred
CREATE POLICY "Affiliates can view referred user profiles"
ON public.profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.referrals r
    JOIN public.affiliates a ON a.id = r.affiliate_id
    WHERE r.referred_user_id = profiles.user_id
      AND a.user_id = auth.uid()
  )
);
