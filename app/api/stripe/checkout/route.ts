import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@/lib/supabase/server'

// Safely initialize stripe without crashing if key is missing (for initial load)
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'dummy_key', {
    apiVersion: '2023-10-16' as any,
})

export async function POST(req: Request) {
    try {
        if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY === 'add_your_stripe_secret_key_here') {
            return NextResponse.json({ error: 'Stripe is not configured yet. Please add your STRIPE_SECRET_KEY to .env.local' }, { status: 500 })
        }

        const supabase = await createClient()
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { data: profile } = await supabase
            .from('profiles')
            .select('stripe_customer_id, email')
            .eq('id', user.id)
            .single()

        let customerId = profile?.stripe_customer_id

        if (!customerId) {
            const customer = await stripe.customers.create({
                email: user.email || profile?.email || '',
                metadata: {
                    supabase_user_id: user.id
                }
            })
            customerId = customer.id
            await supabase.from('profiles').update({ stripe_customer_id: customerId }).eq('id', user.id)
        }

        // Base URL logic - handles localhost and vercel deployments
        const host = req.headers.get('host')
        const protocol = host?.includes('localhost') ? 'http' : 'https'
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || `${protocol}://${host}`

        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'usd',
                        product_data: {
                            name: 'AI Chatbot Pro Plan',
                            description: 'Unlimited AI Chat messages',
                        },
                        unit_amount: 999, // $9.99/mo
                        recurring: {
                            interval: 'month'
                        }
                    },
                    quantity: 1,
                },
            ],
            mode: 'subscription',
            success_url: `${appUrl}/?success=true`,
            cancel_url: `${appUrl}/?canceled=true`,
            client_reference_id: user.id,
        })

        return NextResponse.json({ url: session.url })
    } catch (error: any) {
        console.error('Stripe error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
