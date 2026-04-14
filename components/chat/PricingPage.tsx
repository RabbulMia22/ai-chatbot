'use client'

import { Check, X, Zap, MessageSquare, Crown, ArrowLeft, Sparkles, Shield, Clock, Globe } from 'lucide-react'

interface PricingPageProps {
    limitType: 'login_required' | 'upgrade_required'
    onUpgrade: () => void
    onSignIn: () => void
    onDismiss: () => void
}

export default function PricingPage({ limitType, onUpgrade, onSignIn, onDismiss }: PricingPageProps) {
    return (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-2xl flex flex-col animate-fadeIn overflow-hidden">
            {/* Ambient Background Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-blue-600/10 rounded-full blur-[100px] pointer-events-none" />

            {/* Header */}
            <div className="relative z-10 flex items-center justify-between px-4 sm:px-8 py-4 border-b border-white/5 bg-black/20">
                <button
                    onClick={onDismiss}
                    className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors text-sm font-medium group"
                >
                    <div className="p-1.5 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors">
                        <ArrowLeft className="w-4 h-4" />
                    </div>
                    <span className="hidden sm:inline">Back</span>
                </button>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    <span className="text-sm font-semibold text-white tracking-wide">AI Chatbot</span>
                </div>
            </div>

            {/* Main Content */}
            <div className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden flex flex-col items-center px-4 py-8 sm:py-12 lg:py-20">
                {/* Title */}
                <div className="text-center mb-10 sm:mb-16 animate-slideUp w-full max-w-2xl px-4" style={{ animationDelay: '0.1s' }}>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold uppercase tracking-widest mb-6">
                        <Crown className="w-3.5 h-3.5" />
                        Unlock Full Power
                    </div>
                    <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight tracking-tight">
                        Upgrade Your <br className="hidden sm:block" />
                        <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent pb-2">Experience</span>
                    </h1>
                    <p className="text-neutral-400 text-base sm:text-lg max-w-xl mx-auto leading-relaxed">
                        {limitType === 'login_required'
                            ? 'You\'ve reached the guest limit. Sign in to continue your journey, or upgrade to Pro for unlimited possibilities.'
                            : 'You\'ve reached the free plan limit. Upgrade to Pro and never lose your creative flow.'
                        }
                    </p>
                </div>

                {/* Plan Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 max-w-4xl w-full animate-slideUp px-2 sm:px-4" style={{ animationDelay: '0.2s' }}>

                    {/* Free Plan Card */}
                    <div className="relative rounded-3xl border border-white/10 bg-black/40 backdrop-blur-xl p-6 sm:p-8 flex flex-col hover:border-white/20 transition-colors">
                        <div className="mb-8">
                            <h2 className="text-xl sm:text-2xl font-semibold text-white mb-2">Free</h2>
                            <div className="flex items-baseline gap-1">
                                <span className="text-4xl sm:text-5xl font-bold text-white tracking-tight">$0</span>
                                <span className="text-neutral-500 text-sm font-medium">/ month</span>
                            </div>
                            <p className="text-neutral-500 text-sm mt-3">Essential AI capabilities for everyday use</p>
                        </div>

                        <div className="py-6 border-t border-white/5 flex-1">
                            <p className="text-xs font-bold text-neutral-600 uppercase tracking-widest mb-6">Included</p>
                            <ul className="space-y-4">
                                <FeatureItem icon={<MessageSquare className="w-4 h-4" />} text="5 high-quality messages/mo" />
                                <FeatureItem icon={<Zap className="w-4 h-4" />} text="Standard AI model access" />
                                <FeatureItem icon={<Clock className="w-4 h-4" />} text="Standard response speed" />
                            </ul>
                        </div>

                        <div className="mt-8">
                            <button
                                disabled
                                className="w-full py-4 px-4 rounded-2xl text-sm font-semibold bg-white/5 text-neutral-400 cursor-not-allowed border border-white/5"
                            >
                                Current Plan
                            </button>
                        </div>
                    </div>

                    {/* Pro Plan Card */}
                    <div className="relative rounded-3xl border border-purple-500/30 bg-gradient-to-b from-purple-900/20 via-black/80 to-black/80 backdrop-blur-xl p-6 sm:p-8 flex flex-col shadow-2xl shadow-purple-900/20 ring-1 ring-inset ring-purple-500/10 hover:border-purple-500/50 transition-all duration-300 transform md:-translate-y-2">
                        {/* Popular Badge */}
                        <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                            <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg shadow-purple-500/30 ring-2 ring-black">
                                MOST POPULAR
                            </div>
                        </div>

                        <div className="mb-8 mt-2 md:mt-0">
                            <div className="flex items-center gap-2 mb-2">
                                <h2 className="text-xl sm:text-2xl font-semibold text-white">Pro</h2>
                            </div>
                            <div className="flex items-baseline gap-1">
                                <span className="text-4xl sm:text-5xl font-bold text-white tracking-tight">$9.99</span>
                                <span className="text-neutral-500 text-sm font-medium">/ month</span>
                            </div>
                            <p className="text-purple-300 text-sm mt-3">Maximum power for professionals</p>
                        </div>

                        <div className="py-6 border-t border-purple-500/20 flex-1">
                            <p className="text-xs font-bold text-purple-400 uppercase tracking-widest mb-6">Everything in Free, plus</p>
                            <ul className="space-y-4">
                                <FeatureItem icon={<MessageSquare className="w-4 h-4" />} text="Unlimited intelligent messages" highlight />
                                <FeatureItem icon={<Sparkles className="w-4 h-4" />} text="Access to advanced reasoning models" highlight />
                                <FeatureItem icon={<Zap className="w-4 h-4" />} text="Lightning fast response times" highlight />
                                <FeatureItem icon={<Globe className="w-4 h-4" />} text="Expanded context memory" highlight />
                                <FeatureItem icon={<Shield className="w-4 h-4" />} text="Priority VIP support" highlight />
                            </ul>
                        </div>

                        <div className="mt-8">
                            {limitType === 'upgrade_required' ? (
                                <button
                                    onClick={onUpgrade}
                                    className="group relative w-full overflow-hidden rounded-2xl py-4 px-4 text-sm font-bold text-white shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98]"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 transition-transform duration-300 group-hover:scale-[1.05]" />
                                    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />
                                    <span className="relative flex items-center justify-center gap-2">
                                        Upgrade Now <Zap className="w-4 h-4" />
                                    </span>
                                </button>
                            ) : (
                                <div className="space-y-3">
                                    <button
                                        onClick={onSignIn}
                                        className="w-full py-4 px-4 rounded-2xl text-sm font-bold bg-white hover:bg-neutral-200 text-black transition-all shadow-xl hover:scale-[1.02] active:scale-[0.98]"
                                    >
                                        Sign In to Continue
                                    </button>
                                    <p className="text-center text-neutral-500 text-xs font-medium">
                                        Sign in for 5 free messages, or upgrade directly
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Bottom note */}
                <p className="text-neutral-500 text-xs mt-12 mb-8 text-center animate-slideUp font-medium max-w-sm px-4" style={{ animationDelay: '0.3s' }}>
                    Cancel anytime • Secure checkout via Stripe • Powered by advanced AI
                </p>
            </div>
        </div>
    )
}

function FeatureItem({ icon, text, highlight = false }: { icon: React.ReactNode; text: string; highlight?: boolean }) {
    return (
        <li className="flex items-center gap-3">
            <div className={`shrink-0 ${highlight ? 'text-purple-400' : 'text-neutral-500'}`}>
                {icon}
            </div>
            <span className={`text-sm ${highlight ? 'text-neutral-200' : 'text-neutral-400'}`}>{text}</span>
        </li>
    )
}
