import { createClient } from '@/lib/supabase/server'
import ChatBox from '@/components/chat/ChatBox'

export default async function HomePage({
  searchParams
}: {
  searchParams: Promise<{ id?: string }>
}) {
  const { id } = await searchParams
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  let conversations = []
  let messages = []

  if (user) {
    const { data: fetchedConversations } = await supabase
      .from('conversations')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })

    conversations = fetchedConversations || []

    if (id) {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', id)
        .order('created_at', { ascending: true })
      messages = data || []
    }
  }

  return (
    <main className="h-screen">
      <ChatBox
        initialMessages={messages}
        conversations={conversations}
        activeId={user ? id : undefined}
        isAuthenticated={!!user}
      />
    </main>
  )
}
