-- SCHEMA UPDATE FOR STRIPE & GUEST LIMITS
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/dametdaydwntdoqpyqpu/sql/new

-- 1. Create Guest Usage Table
CREATE TABLE IF NOT EXISTS public.guest_usage (
    id TEXT PRIMARY KEY,
    messages_used INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enable RLS for guests (server-only access)
ALTER TABLE IF EXISTS public.guest_usage ENABLE ROW LEVEL SECURITY;

-- 2. Add Stripe columns to profiles
ALTER TABLE IF EXISTS public.profiles 
  ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;

-- 3. Ensure messages_limit reflects the new freemium limits.
-- Since previous default was 50, let's update handles_new_user to make the default 5 for testing.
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
      5 -- Set freemium limit to 5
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

-- 4. Create RPC function for stripe webhook to upgrade plan securely without service role key
CREATE OR REPLACE FUNCTION public.upgrade_user_plan(user_id UUID, params_stripe_sub_id TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles 
  SET plan = 'pro', stripe_subscription_id = params_stripe_sub_id 
  WHERE id = user_id;
END;
$$;
