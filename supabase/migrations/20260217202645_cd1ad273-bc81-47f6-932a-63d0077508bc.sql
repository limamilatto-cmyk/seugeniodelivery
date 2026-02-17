-- Add table_calls to the realtime publication so clients can receive updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.table_calls;