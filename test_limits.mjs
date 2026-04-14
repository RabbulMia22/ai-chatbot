import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

async function testLimits() {
    // 1. Sign up a test user
    const email = `test_${Date.now()}@example.com`
    const { data: authData } = await supabase.auth.signUp({
        email,
        password: 'password123'
    })

    const userId = authData.user.id
    const token = authData.session.access_token

    // Give triggers time
    await new Promise(r => setTimeout(r, 2000))

    console.log("Simulating 6 prompts...")

    for (let i = 1; i <= 6; i++) {
        const response = await fetch('http://localhost:3000/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` // Next.js Auth might not pick this up?
                // Actually the API route uses Supabase auth cookies via `createClient`,
                // which relies on cookies.
            },
            body: JSON.stringify({ content: `message ${i}` })
        })

        const data = await response.json()
        console.log(`Prompt ${i} Response Status: ${response.status}`)
        if (response.status === 403) {
            console.log("Got 403:", data)
        }
    }
}

testLimits()
