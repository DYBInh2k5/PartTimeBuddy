'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface ConversationItem {
  id: string;
  job: { id: string; title: string };
  student: { id: string; fullName: string };
  employer: { id: string; fullName: string; employerProfile?: { companyName?: string | null } | null };
  messages: Array<{ content: string; createdAt: string }>;
}

interface MessageItem {
  id: string;
  senderId: string;
  content: string;
  createdAt: string;
}

export default function MessagesPage() {
  const { user, loading: authLoading } = useAuth();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const loadConversations = useCallback(async () => {
    const data = await apiFetch<{ conversations: ConversationItem[] }>('/conversations');
    setConversations(data.conversations);
    if (!activeId && data.conversations.length > 0) {
      setActiveId(data.conversations[0].id);
    }
  }, [activeId]);

  useEffect(() => {
    if (!authLoading && user) {
      loadConversations().catch(() => undefined);
    }
  }, [authLoading, user, loadConversations]);

  useEffect(() => {
    if (!activeId) return;
    const fetchMsgs = () =>
      apiFetch<{ messages: MessageItem[] }>(`/conversations/${activeId}/messages`)
        .then((d) => setMessages(d.messages))
        .catch(() => undefined);

    fetchMsgs();
    const timer = setInterval(fetchMsgs, 4000);
    return () => clearInterval(timer);
  }, [activeId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !text.trim()) return;
    setSending(true);
    try {
      const data = await apiFetch<{ message: MessageItem }>(`/conversations/${activeId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: text.trim() }),
      });
      setMessages((prev) => [...prev, data.message]);
      setText('');
    } finally {
      setSending(false);
    }
  };

  if (authLoading) return <main className="mx-auto max-w-5xl px-4 py-10">Đang tải...</main>;
  if (!user) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-slate-600">Vui lòng đăng nhập để xem tin nhắn.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">Tin nhắn</h1>

      <div className="mt-6 grid overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 md:grid-cols-3">
        <aside className="border-r border-slate-200">
          {conversations.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">Chưa có cuộc hội thoại nào.</p>
          ) : (
            conversations.map((c) => {
              const peerName =
                user.role === 'student'
                  ? c.employer.employerProfile?.companyName ?? c.employer.fullName
                  : c.student.fullName;
              const isSelected = c.id === activeId;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveId(c.id)}
                  className={`block w-full border-b border-slate-100 p-4 text-left transition ${
                    isSelected ? 'bg-indigo-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900">{peerName}</p>
                  <p className="text-xs font-medium text-indigo-600">{c.job.title}</p>
                  {c.messages[0] && (
                    <p className="mt-1 truncate text-xs text-slate-500">{c.messages[0].content}</p>
                  )}
                </button>
              );
            })
          )}
        </aside>

        <section className="flex h-[480px] flex-col md:col-span-2">
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {!activeId ? (
              <p className="text-sm text-slate-500">Chọn một cuộc hội thoại để bắt đầu.</p>
            ) : (
              messages.map((m) => {
                const mine = m.senderId === user.id;
                return (
                  <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-xs rounded-2xl px-4 py-2.5 text-sm sm:max-w-md ${
                        mine ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {activeId && (
            <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-200 p-3">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Nhập tin nhắn..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                Gửi
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
