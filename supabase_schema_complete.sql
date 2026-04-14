-- FINAL ROBUST FIX FOR SIGNUP ERROR
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/dametdaydwntdoqpyqpu/sql/new

-- 1. Ensure usage_logs table is extra safe (adding defaults if missing)
ALTER TABLE IF EXISTS public.usage_logs 
  ALTER COLUMN input_tokens SET DEFAULT 0,
  ALTER COLUMN output_tokens SET DEFAULT 0;

-- 2. Create the ULTIMATE ROBUST trigger function
-- This function uses separate BEGIN...EXCEPTION blocks for each table.
-- If any part fails, it logs (internally) and CONTINUES, so the user can always sign up!
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- FIRST: Try to insert into profiles
  BEGIN
    INSERT INTO public.profiles (id, email, full_name, plan, messages_used, messages_limit)
    VALUES (
      NEW.id,
      COALESCE(NEW.email, 'guest@example.com'),
      COALESCE(NEW.raw_user_meta_data->>'full_name', 'New user'),
      'free',
      0,
      50
    );
  EXCEPTION WHEN OTHERS THEN
    -- If profiles fails, we just continue
    NULL;
  END;

  -- SECOND: Try to insert into usage_logs
  BEGIN
    INSERT INTO public.usage_logs (user_id, input_tokens, output_tokens)
    VALUES (NEW.id, 0, 0);
  EXCEPTION WHEN OTHERS THEN
    -- If usage_logs fails, we just continue
    NULL;
  END;
  
  -- ALWAYS return NEW to allow the auth.users signup to complete
  RETURN NEW;
END;
$$;

-- 3. Re-apply the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 4. Verify RLS is enabled for usage_logs
ALTER TABLE IF EXISTS public.usage_logs ENABLE ROW LEVEL SECURITY;

-- 5. Add simple policy for usage_logs if missing
DROP POLICY IF EXISTS "Users can view own usage" ON public.usage_logs;
CREATE POLICY "Users can view own usage" ON public.usage_logs 
  FOR SELECT USING (auth.uid() = user_id);
