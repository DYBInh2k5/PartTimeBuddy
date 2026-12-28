import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';

interface ConversationItem {
  id: string;
  job: { id: string; title: string };
  student: { id: string; fullName: string };
  employer: { id: string; fullName: string; employerProfile?: { companyName?: string | null } | null };
  messages: Array<{ content: string }>;
}

interface MessageItem {
  id: string;
  senderId: string;
  content: string;
}

export default function MessagesScreen() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [text, setText] = useState('');

  const loadConversations = useCallback(async () => {
    if (!user) return;
    const data = await apiFetch<{ conversations: ConversationItem[] }>('/conversations');
    setConversations(data.conversations);
    if (!activeId && data.conversations.length > 0) {
      setActiveId(data.conversations[0].id);
    }
  }, [user, activeId]);

  useEffect(() => {
    loadConversations().catch(() => undefined);
  }, [loadConversations]);

  useEffect(() => {
    if (!activeId || !user) return;
    const fetchMsgs = () =>
      apiFetch<{ messages: MessageItem[] }>(`/conversations/${activeId}/messages`)
        .then((d) => setMessages(d.messages))
        .catch(() => undefined);

    fetchMsgs();
    const timer = setInterval(fetchMsgs, 4000);
    return () => clearInterval(timer);
  }, [activeId, user]);

  const sendMessage = async () => {
    if (!activeId || !text.trim()) return;
    const res = await apiFetch<{ message: MessageItem }>(`/conversations/${activeId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content: text.trim() }),
    });
    setMessages((prev) => [...prev, res.message]);
    setText('');
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.empty}>Vui lòng đăng nhập ở tab Tài khoản để xem tin nhắn.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Tin nhắn</Text>

      <FlatList
        horizontal
        data={conversations}
        keyExtractor={(c) => c.id}
        style={styles.convList}
        contentContainerStyle={styles.convContent}
        renderItem={({ item }) => {
          const name =
            user.role === 'student'
              ? item.employer.employerProfile?.companyName ?? item.employer.fullName
              : item.student.fullName;
          const active = item.id === activeId;
          return (
            <Pressable
              onPress={() => setActiveId(item.id)}
              style={[styles.convChip, active && styles.convChipActive]}
            >
              <Text style={[styles.convName, active && styles.convNameActive]}>{name}</Text>
              <Text style={styles.convJob} numberOfLines={1}>
                {item.job.title}
              </Text>
            </Pressable>
          );
        }}
      />

      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.msgList}
        renderItem={({ item }) => {
          const mine = item.senderId === user.id;
          return (
            <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
              <Text style={mine ? styles.msgMine : styles.msgOther}>{item.content}</Text>
            </View>
          );
        }}
      />

      {activeId && (
        <View style={styles.inputRow}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Nhập tin nhắn..."
            style={styles.input}
          />
          <Pressable onPress={sendMessage} style={styles.sendBtn}>
            <Text style={styles.sendText}>Gửi</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  title: { fontSize: 20, fontWeight: '700', color: '#0f172a', padding: 16, paddingBottom: 8 },
  empty: { padding: 24, textAlign: 'center', color: '#64748b' },
  convList: { maxHeight: 70 },
  convContent: { paddingHorizontal: 16, gap: 8 },
  convChip: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    minWidth: 140,
  },
  convChipActive: { borderColor: '#4f46e5', backgroundColor: '#eef2ff' },
  convName: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  convNameActive: { color: '#4338ca' },
  convJob: { fontSize: 11, color: '#64748b', marginTop: 2 },
  msgList: { padding: 16, gap: 8 },
  bubble: { maxWidth: '80%', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  bubbleMine: { alignSelf: 'flex-end', backgroundColor: '#4f46e5' },
  bubbleOther: { alignSelf: 'flex-start', backgroundColor: '#e2e8f0' },
  msgMine: { color: '#ffffff', fontSize: 14 },
  msgOther: { color: '#0f172a', fontSize: 14 },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  sendBtn: {
    backgroundColor: '#4f46e5',
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  sendText: { color: '#ffffff', fontWeight: '600' },
});
