import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

async function test() {
    // 1. Sign up a test user
    const email = `test_${Date.now()}@example.com`
    const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password: 'password123'
    })
    console.log('Signup:', authError ? authError.message : 'Success')

    if (authError) return;

    const userId = authData.user.id

    // Give the triggers a moment
    await new Promise(r => setTimeout(r, 2000))

    // 2. Read the profile immediately
    const { data: p1, error: e1 } = await supabase.from('profiles').select('*').eq('id', userId).single()
    console.log('Initial Profile:', p1, e1?.message)

    // 3. Try to simulate a chat usage (updating messages_used)
    const { data: updateData, error: updateError } = await supabase.from('profiles').update({ messages_used: (p1?.messages_used || 0) + 1 }).eq('id', userId).select()
    console.log('Update Profile:', updateData, updateError?.message)

    // 4. Cleanup
    // We can't delete users with anon key, but that's fine.
}

test()
