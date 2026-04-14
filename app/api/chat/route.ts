import { GoogleGenerativeAI } from '@google/generative-ai'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

// Fallback model chain - tries each in order
const MODEL_CHAIN = [
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
]

async function generateWithRetry(content: string, maxRetries = 2) {
    let lastError: any = null

    for (const modelName of MODEL_CHAIN) {
        const model = genAI.getGenerativeModel({ model: modelName })

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                console.log(`Trying model: ${modelName} (attempt ${attempt + 1})`)
                const result = await model.generateContent(content)
                const response = await result.response
                console.log(`Success with model: ${modelName}`)
                return { response, modelName }
            } catch (error: any) {
                lastError = error
                const status = error?.status || error?.httpStatusCode || 0
                const msg = error?.message || ''

                // 503 = overloaded, 429 = rate limit — try next model or retry
                if (status === 503 || status === 429 || msg.includes('503') || msg.includes('429')) {
                    console.warn(`Model ${modelName} returned ${status}, attempt ${attempt + 1}/${maxRetries + 1}`)

                    // If quota is 0, skip retries and go to next model immediately
                    if (msg.includes('limit: 0')) {
                        console.warn(`Model ${modelName} has zero quota, skipping to next model`)
                        break
                    }

                    // Wait before retrying (exponential backoff: 2s, 4s)
                    if (attempt < maxRetries) {
                        await new Promise(r => setTimeout(r, 2000 * (attempt + 1)))
                    }
                } else {
                    // For non-retryable errors (400, 404, etc.), skip to next model
                    console.error(`Model ${modelName} failed with non-retryable error:`, msg)
                    break
                }
            }
        }
    }

    throw lastError || new Error('All models failed. Please try again later.')
}

export async function POST(req: Request) {
    try {
        const { content, conversationId, guestId } = await req.json()
        const supabase = await createClient()

        // 1. Check User Auth
        const { data: { user } } = await supabase.auth.getUser()

        let activeConversationId = conversationId

        // 2. Enforce Freemium Limits
        if (!user) {
            if (!guestId) return NextResponse.json({ error: 'Guest ID or User Login required' }, { status: 401 })

            // Check guest usage
            const { data: guestData, error: guestErr } = await supabase
                .from('guest_usage')
                .select('messages_used')
                .eq('id', guestId)
                .single()

            let messagesUsed = guestData?.messages_used || 0
            if (messagesUsed >= 5) {
                return NextResponse.json({ error: 'LIMIT_REACHED', type: 'login_required', message: 'You have used all 5 free guest messages. Please log in to continue.' }, { status: 403 })
            }

            // Increment guest usage
            if (!guestData) {
                await supabase.from('guest_usage').insert({ id: guestId, messages_used: 1 })
            } else {
                await supabase.from('guest_usage').update({ messages_used: messagesUsed + 1 }).eq('id', guestId)
            }
        } else {
            // Check authenticated user limits
            const { data: profile } = await supabase
                .from('profiles')
                .select('plan, messages_used')
                .eq('id', user.id)
                .single()

            const messagesUsed = profile?.messages_used || 0

            if (profile?.plan !== 'pro' && messagesUsed >= 5) {
                return NextResponse.json({ error: 'LIMIT_REACHED', type: 'upgrade_required', message: 'You have used your 5 free messages. Please upgrade to Pro to continue.' }, { status: 403 })
            }

            // Increment user usage
            await supabase.from('profiles').update({ messages_used: messagesUsed + 1 }).eq('id', user.id)

            // Manage Conversation for Authenticated Users
            if (!activeConversationId) {
                const { data: newConv, error: convError } = await supabase
                    .from('conversations')
                    .insert({
                        user_id: user.id,
                        title: content.slice(0, 30) + '...',
                    })
                    .select()
                    .single()

                if (convError) throw convError
                activeConversationId = newConv.id
            }
        }

        // 3. Save User Message (only if conversationId exists, guests don't have conversations saved yet)
        if (activeConversationId) {
            const { error: userMsgError } = await supabase
                .from('messages')
                .insert({
                    conversation_id: activeConversationId,
                    role: 'user',
                    content: content,
                })
            if (userMsgError) console.error("Failed to save user message", userMsgError)
        }

        // 4. Call Google Gemini with retry + fallback
        const { response } = await generateWithRetry(content)
        const aiContent = response.text()

        // 5. Save AI Message
        if (activeConversationId) {
            const { error: aiMsgError } = await supabase
                .from('messages')
                .insert({
                    conversation_id: activeConversationId,
                    role: 'assistant',
                    content: aiContent,
                    tokens_used: response.usageMetadata?.totalTokenCount || 0
                })
            if (aiMsgError) console.error("Failed to save AI message", aiMsgError)
        }

        // 6. Log Usage (Authenticated only)
        if (user) {
            await supabase.from('usage_logs').insert({
                user_id: user.id,
                input_tokens: response.usageMetadata?.promptTokenCount || 0,
                output_tokens: response.usageMetadata?.candidatesTokenCount || 0,
            })
        }

        return NextResponse.json({
            id: activeConversationId,
            message: { role: 'assistant', content: aiContent }
        })
    } catch (error: any) {
        console.error('Chat Error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
