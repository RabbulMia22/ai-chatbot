'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Loader2, Bot, User, LogOut, PanelLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Sidebar from './Sidebar'
import PricingPage from './PricingPage'

interface Message {
    id?: string
    role: 'user' | 'assistant'
    content: string
}

interface Conversation {
    id: string
    title: string
    created_at: string
}

export default function ChatBox({
    initialMessages,
    conversations,
    activeId,
    isAuthenticated
}: {
    initialMessages: Message[]
    conversations: Conversation[]
    activeId?: string
    isAuthenticated: boolean
}) {
    const [messages, setMessages] = useState<Message[]>(initialMessages)
    const [input, setInput] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [currentConvId, setCurrentConvId] = useState(activeId)
    const [isSidebarOpen, setIsSidebarOpen] = useState(true)
    const [guestId, setGuestId] = useState<string>('')
    const [limitReached, setLimitReached] = useState(false)
    const [limitType, setLimitType] = useState<'login_required' | 'upgrade_required' | null>(null)

    const messagesEndRef = useRef<HTMLDivElement>(null)
    const supabase = createClient()
    const router = useRouter()

    useEffect(() => {
        let storedGuestId = localStorage.getItem('chat_guest_id')
        if (!storedGuestId) {
            storedGuestId = crypto.randomUUID()
            localStorage.setItem('chat_guest_id', storedGuestId)
        }
        setGuestId(storedGuestId)
    }, [])

    useEffect(() => {
        setMessages(initialMessages)
        setCurrentConvId(activeId)
    }, [initialMessages, activeId])

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    const handleUpgrade = async () => {
        try {
            setError('Transferring to secure checkout...')
            const res = await fetch('/api/stripe/checkout', { method: 'POST' })
            const data = await res.json()
            if (data.url) {
                window.location.href = data.url
            } else {
                setError(data.error || 'Failed to initialize checkout')
            }
        } catch (e: any) {
            setError(e.message || 'Checkout error')
        }
    }

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!input.trim() || isLoading) return

        const userMessage: Message = { role: 'user', content: input }
        setMessages((prev) => [...prev, userMessage])
        setInput('')
        setIsLoading(true)
        setError(null)

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: input, conversationId: currentConvId, guestId }),
            })

            const data = await response.json()
            if (response.status === 403 && data.error === 'LIMIT_REACHED') {
                if (data.type === 'login_required') {
                    router.push('/login?message=Please%20log%20in%20to%20continue%20chatting')
                    return
                }

                setLimitType(data.type)
                setLimitReached(true)
                setIsLoading(false)
                // Remove the user message from UI since it wasn't processed
                setMessages((prev) => prev.slice(0, -1))
                return
            }
            if (data.error) throw new Error(data.error)

            setMessages((prev) => [...prev, data.message])

            if (isAuthenticated && !currentConvId && data.id) {
                setCurrentConvId(data.id)
                router.push(`/?id=${data.id}`)
            }
        } catch (err: any) {
            console.error(err)
            setError(err.message || 'Something went wrong. Please try again.')
        } finally {
            setIsLoading(false)
        }
    }

    const handleNewChat = () => {
        router.push('/')
    }

    return (
        <div className="flex h-screen bg-neutral-950">
            {limitReached && limitType && (
                <PricingPage
                    limitType={limitType}
                    onUpgrade={handleUpgrade}
                    onSignIn={() => router.push('/login')}
                    onDismiss={() => {
                        setLimitReached(false)
                        setLimitType(null)
                        setError(null)
                    }}
                />
            )}

            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Sidebar Container */}
            <div className={`
                fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0
                ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:hidden'}
            `}>
                <Sidebar
                    conversations={conversations}
                    currentId={currentConvId}
                    onSelect={(id) => {
                        router.push(`/?id=${id}`)
                        if (window.innerWidth < 768) setIsSidebarOpen(false)
                    }}
                    onNew={() => {
                        handleNewChat()
                        if (window.innerWidth < 768) setIsSidebarOpen(false)
                    }}
                    onClose={() => setIsSidebarOpen(false)}
                />
            </div>

            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-16 border-b border-neutral-800 flex items-center justify-between px-6 bg-neutral-900/50 backdrop-blur-xl">
                    <div className="flex items-center gap-4">
                        {!isSidebarOpen && (
                            <button
                                onClick={() => setIsSidebarOpen(true)}
                                className="p-2 hover:bg-white/5 rounded-lg text-neutral-400"
                                title="Open Sidebar"
                            >
                                <PanelLeft className="w-5 h-5" />
                            </button>
                        )}
                        <h1 className="font-semibold text-lg truncate">
                            {conversations.find(c => c.id === currentConvId)?.title || 'New Chat'}
                        </h1>
                    </div>
                    <button
                        onClick={async () => {
                            if (!isAuthenticated) {
                                router.push('/login')
                                return
                            }

                            await supabase.auth.signOut()
                            router.refresh()
                        }}
                        className="text-neutral-400 hover:text-white transition-colors flex items-center gap-2 text-sm font-medium"
                    >
                        <LogOut className="w-4 h-4" />
                        {isAuthenticated ? 'Logout' : 'Login'}
                    </button>
                </header>

                <div className="flex-1 overflow-y-auto px-4 py-8">
                    <div className="max-w-3xl mx-auto space-y-6">
                        {messages.map((message, index) => (
                            <div
                                key={index}
                                className={`flex gap-4 ${message.role === 'assistant' ? 'bg-neutral-900/50 border border-neutral-800 p-6 rounded-2xl' : 'px-6'}`}
                            >
                                <div className="shrink-0 mt-1">
                                    {message.role === 'user' ? (
                                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                                            <User className="w-5 h-5 text-white" />
                                        </div>
                                    ) : (
                                        <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center border border-emerald-500/20">
                                            <Bot className="w-5 h-5 text-white" />
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 space-y-2 min-w-0">
                                    <p className="text-sm font-semibold text-neutral-400 capitalize">
                                        {message.role === 'assistant' ? 'Assistant' : 'You'}
                                    </p>
                                    <p className="text-neutral-200 leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex gap-4 bg-neutral-900/50 border border-neutral-800 p-6 rounded-2xl animate-pulse">
                                <div className="w-8 h-8 bg-emerald-600 rounded-lg shrink-0" />
                                <div className="flex-1 space-y-3">
                                    <div className="flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 bg-neutral-600 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                        <span className="w-1.5 h-1.5 bg-neutral-600 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                        <span className="w-1.5 h-1.5 bg-neutral-600 rounded-full animate-bounce"></span>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                </div>

                <div className="p-4 border-t border-neutral-800 bg-neutral-950">
                    <form onSubmit={handleSend} className="max-w-3xl mx-auto relative">
                        {error && !limitReached && (
                            <div className="mb-4 p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                <div className="flex items-center gap-3">
                                    <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse shrink-0" />
                                    <span>{error}</span>
                                </div>
                            </div>
                        )}
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            disabled={isLoading}
                            placeholder="Message AI Assistant..."
                            className="w-full bg-neutral-900 border border-neutral-800 text-white rounded-2xl py-4 pl-6 pr-14 focus:outline-none focus:ring-2 focus:ring-white/10 transition-all placeholder:text-neutral-600"
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !input.trim()}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white text-black rounded-xl hover:bg-neutral-200 disabled:opacity-50 disabled:bg-neutral-800 transition-all"
                        >
                            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    )
}
