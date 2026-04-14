import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'dummy_key', {
    apiVersion: '2023-10-16' as any,
})

// Webhooks run outside user sessions, so we initialize a basic client
// and use the secure RPC function we created in schema_update.sql to bypass RLS.
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder_anon_key'
)

export async function POST(req: Request) {
    let event: Stripe.Event;

    try {
        const body = await req.text()
        const signature = req.headers.get('stripe-signature') as string

        try {
            const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
            if (webhookSecret) {
                event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
            } else {
                // Fallback for local testing if webhook secret not set
                event = JSON.parse(body)
            }
        } catch (err: any) {
            console.error(`Webhook signature verification failed.`, err.message)
            return NextResponse.json({ error: err.message }, { status: 400 })
        }

        if (event.type === 'checkout.session.completed') {
            const session = event.data.object as Stripe.Checkout.Session

            if (session.client_reference_id && session.subscription) {
                // Securely upgrade user plan bypassing RLS via RPC
                const { error } = await supabase.rpc('upgrade_user_plan', {
                    user_id: session.client_reference_id,
                    params_stripe_sub_id: session.subscription as string
                })

                if (error) {
                    console.error('Error upgrading plan via RPC:', error)
                    return NextResponse.json({ error: 'Failed to upgrade plan' }, { status: 500 })
                }
                console.log(`Successfully upgraded user ${session.client_reference_id}`)
            }
        }

        return NextResponse.json({ received: true })
    } catch (error: any) {
        console.error('Webhook error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
