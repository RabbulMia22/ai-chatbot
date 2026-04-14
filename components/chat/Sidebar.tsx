'use client'

import { Plus, MessageSquare, Trash2, Bot, PanelLeftClose, SquarePen, Search } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface Conversation {
    id: string
    title: string
    created_at: string
}

export default function Sidebar({
    conversations,
    currentId,
    onSelect,
    onNew,
    onClose,
}: {
    conversations: Conversation[]
    currentId?: string
    onSelect: (id: string) => void
    onNew: () => void
    onClose: () => void
}) {
    const supabase = createClient()
    const router = useRouter()

    const deleteConversation = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation()
        const { error } = await supabase.from('conversations').delete().eq('id', id)
        if (!error) {
            if (currentId === id) {
                router.push('/')
            } else {
                router.refresh()
            }
        }
    }

    return (
        <div className="w-72 bg-neutral-900 border-r border-neutral-800 flex flex-col h-full">
            <div className="flex items-center justify-between p-3">
                <button
                    onClick={onClose}
                    className="p-2 hover:bg-neutral-800 rounded-lg text-neutral-400 transition-colors"
                    title="Close sidebar"
                >
                    <PanelLeftClose className="w-5 h-5" />
                </button>
                <button
                    onClick={onNew}
                    className="p-2 hover:bg-neutral-800 rounded-lg text-neutral-400 transition-colors"
                    title="New chat"
                >
                    <SquarePen className="w-5 h-5" />
                </button>
            </div>

            <div className="px-3 mt-1 space-y-1">
                <button
                    onClick={onNew}
                    className="w-full flex items-center gap-3 px-3 py-2 text-neutral-200 rounded-lg hover:bg-neutral-800 transition-all text-sm group"
                >
                    <div className="w-7 h-7 bg-white rounded-full flex items-center justify-center shrink-0">
                        <Bot className="w-4 h-4 text-black" />
                    </div>
                    <span className="font-medium">New chat</span>
                </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 mt-6 space-y-1">
                <div className="px-3 py-2 text-xs font-semibold text-neutral-500">
                    Recents
                </div>
                {conversations.map((conv) => (
                    <button
                        key={conv.id}
                        onClick={() => onSelect(conv.id)}
                        className={`w-full group relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${currentId === conv.id
                            ? 'bg-neutral-800 text-white'
                            : 'text-neutral-300 hover:bg-neutral-800/50'
                            }`}
                    >
                        <span className="truncate flex-1 text-left">{conv.title}</span>
                        <Trash2
                            onClick={(e) => deleteConversation(e, conv.id)}
                            className="w-4 h-4 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all"
                        />
                    </button>
                ))}
            </div>

            <div className="p-4 mt-auto border-t border-neutral-800">
                <div className="flex items-center gap-3 px-2">
                    <div className="w-8 h-8 rounded-lg bg-emerald-600/10 border border-emerald-600/20 flex items-center justify-center">
                        <Bot className="w-5 h-5 text-emerald-500" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-white uppercase tracking-tighter">Pro Plan</p>
                        <p className="text-[10px] text-neutral-500">Upgrade for more limits</p>
                    </div>
                </div>
            </div>
        </div>
    )
}
