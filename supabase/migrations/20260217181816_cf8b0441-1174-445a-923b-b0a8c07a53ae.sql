-- Approve existing pending referrals and set commission
UPDATE public.referrals 
SET status = 'approved', commission_amount = 150 
WHERE status = 'pending';

-- Update affiliate totals based on approved referrals
UPDATE public.affiliates a
SET 
  total_referrals = sub.cnt,
  total_earnings = sub.cnt * 150
FROM (
  SELECT affiliate_id, COUNT(*) as cnt 
  FROM public.referrals 
  WHERE status = 'approved' 
  GROUP BY affiliate_id
) sub
WHERE a.id = sub.affiliate_id;