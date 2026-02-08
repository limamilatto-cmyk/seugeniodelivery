INSERT INTO public.user_roles (user_id, role)
VALUES ('7494ed7d-7433-46f4-ad94-14189c19ac88', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;