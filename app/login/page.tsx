'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { getAuthRedirectUrl } from '@/lib/auth/getAuthRedirectUrl'
import Link from 'next/link'
import { Bot, Mail, Lock, Loader2, LogIn } from 'lucide-react'

export default function LoginPage() {
    return (
        <Suspense fallback={<LoginPageSkeleton />}>
            <LoginContent />
        </Suspense>
    )
}

function LoginPageSkeleton() {
    return (
        <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-2xl p-8 shadow-2xl" />
        </div>
    )
}

function LoginContent() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [resending, setResending] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [resendMessage, setResendMessage] = useState<string | null>(null)
    const router = useRouter()
    const searchParams = useSearchParams()
    const message = searchParams.get('message')
    const supabase = createClient()
    const authRedirectUrl = getAuthRedirectUrl()

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        })

        if (error) {
            if (error.message === 'Email not confirmed') {
                setError('Your email is not confirmed in Supabase Auth. Please check your inbox or go to Supabase Dashboard > Authentication > Users to confirm it manually. (Tip: You can also disable "Confirm Email" in Authentication > Settings for easier testing).')
            } else {
                setError(error.message)
            }
            setLoading(false)
        } else {
            router.push('/')
            router.refresh()
        }
    }

    const handleResendConfirmation = async () => {
        if (!email) {
            setError('Please enter your email address first.')
            return
        }

        setResending(true)
        setError(null)
        setResendMessage(null)

        const { error } = await supabase.auth.resend({
            type: 'signup',
            email: email,
            options: {
                emailRedirectTo: authRedirectUrl,
            },
        })

        if (error) {
            const msg = error.message.toLowerCase()
            if (msg.includes('rate limit')) {
                setError('Rate limit reached. Please wait a few minutes before trying to resend.')
            } else if (msg.includes('error sending confirmation email')) {
                setError('Error sending confirmation email. Your Supabase SMTP settings might be misconfigured. (Tip: If using Resend, ensure your sender email is verified and use Port 587 in the Supabase Dashboard).')
            } else {
                setError(error.message)
            }
        } else {
        }
        setResending(false)
    }

    const handleGoogleLogin = async () => {
        setLoading(true)
        setError(null)
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: authRedirectUrl,
            },
        })
        if (error) {
            setError(error.message)
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-2xl p-8 shadow-2xl">
                <div className="flex flex-col items-center mb-8">
                    <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center mb-4 border border-white/5">
                        <Bot className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-white mb-2">Welcome Back</h1>
                    <p className="text-neutral-400 text-sm text-center">Log in to your AI Chatbot account</p>
                </div>

                {(message || resendMessage) && (
                    <div className="mb-6 bg-blue-500/10 border border-blue-500/20 text-blue-500 text-sm rounded-lg p-3">
                        {message || resendMessage}
                    </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-neutral-300 ml-1">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                            <input
                                type="email"
                                placeholder="name@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-2.5 pl-10 pr-4 text-white placeholder:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-white/10 focus:border-neutral-600 transition-all"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-neutral-300 ml-1">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                            <input
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-2.5 pl-10 pr-4 text-white placeholder:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-white/10 focus:border-neutral-600 transition-all"
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="space-y-3">
                            <div className={`border rounded-lg p-3 text-sm animate-in fade-in slide-in-from-top-1 duration-200 ${error.includes('confirmed') || error.toLowerCase().includes('limit')
                                ? 'bg-amber-500/10 border-amber-500/20 text-amber-500'
                                : 'bg-red-500/10 border-red-500/20 text-red-500'
                                }`}>
                                {error}
                            </div>
                            {error.includes('confirmed') && (
                                <button
                                    type="button"
                                    onClick={handleResendConfirmation}
                                    disabled={resending}
                                    className="w-full bg-amber-500/10 text-amber-500 border border-amber-500/20 font-medium rounded-xl py-2.5 hover:bg-amber-500/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2 text-sm"
                                >
                                    {resending ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                        <>
                                            <Mail className="w-3.5 h-3.5" />
                                            Resend Confirmation Email
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-white text-black font-semibold rounded-xl py-3 hover:bg-neutral-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <>
                                <LogIn className="w-4 h-4" />
                                Log In
                            </>
                        )}
                    </button>
                </form>

                <div className="mt-6 flex items-center gap-4">
                    <div className="flex-1 h-px bg-neutral-800"></div>
                    <span className="text-sm text-neutral-500">or continue with</span>
                    <div className="flex-1 h-px bg-neutral-800"></div>
                </div>

                <div className="mt-6">
                    <button
                        onClick={handleGoogleLogin}
                        disabled={loading}
                        className="w-full bg-neutral-800 border border-neutral-700 text-white font-medium rounded-xl py-3 hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                    >
                        <svg className="w-5 h-5" viewBox="0 0 24 24">
                            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                            <path d="M1 1h22v22H1z" fill="none" />
                        </svg>
                        Google
                    </button>
                </div>

                <div className="mt-8 pt-8 border-t border-neutral-800 text-center">
                    <p className="text-neutral-400 text-sm">
                        Don't have an account?{' '}
                        <Link href="/signup" className="text-white hover:underline transition-all">
                            Sign Up
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    )
}
