-- Revoke public execute on ALL security definer functions in public schema
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.update_table_status_on_order_change() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.seed_default_payment_methods() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.set_daily_order_number() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.is_store_owner(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM public, anon;

-- Re-grant to authenticated only where necessary
GRANT EXECUTE ON FUNCTION public.is_store_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
