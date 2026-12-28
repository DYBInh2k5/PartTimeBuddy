import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  readAt: string | null;
}

export default function AccountScreen() {
  const { user, loading, login, register, logout } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<'student' | 'employer'>('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('student1@example.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ notifications: NotificationItem[] }>('/notifications')
      .then((d) => setNotifications(d.notifications))
      .catch(() => undefined);
  }, [user]);

  const markAllRead = async () => {
    await apiFetch('/notifications/read-all', { method: 'PATCH' }).catch(() => undefined);
    setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? 'read' })));
  };

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register({
          email: email.trim(),
          password,
          role,
          fullName: fullName.trim(),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thao tác thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.card}>
          <Text style={styles.title}>Tài khoản</Text>

        {loading ? (
          <Text style={styles.muted}>Đang kiểm tra đăng nhập...</Text>
        ) : user ? (
          <View style={styles.profileBox}>
            <Text style={styles.name}>{user.fullName}</Text>
            <Text style={styles.muted}>{user.email}</Text>
            <Text style={styles.roleBadge}>{user.role}</Text>
            <Pressable onPress={logout} style={styles.logoutBtn}>
              <Text style={styles.logoutText}>Đăng xuất</Text>
            </Pressable>

            <View style={styles.notifBox}>
              <View style={styles.notifHeader}>
                <Text style={styles.notifTitle}>Thông báo gần đây</Text>
                {notifications.some((n) => !n.readAt) && (
                  <Pressable onPress={markAllRead}>
                    <Text style={styles.readAll}>Đọc tất cả</Text>
                  </Pressable>
                )}
              </View>
              {notifications.length === 0 ? (
                <Text style={styles.muted}>Chưa có thông báo.</Text>
              ) : (
                notifications.slice(0, 6).map((n) => (
                  <View
                    key={n.id}
                    style={[styles.notifItem, !n.readAt && styles.notifUnread]}
                  >
                    <Text style={styles.notifItemTitle}>{n.title}</Text>
                    <Text style={styles.notifItemBody}>{n.body}</Text>
                  </View>
                ))
              )}
            </View>
          </View>
        ) : (
          <View style={styles.form}>
            <View style={styles.tabRow}>
              <Pressable
                onPress={() => setMode('login')}
                style={[styles.tabBtn, mode === 'login' && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
                  Đăng nhập
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setMode('register')}
                style={[styles.tabBtn, mode === 'register' && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>
                  Đăng ký
                </Text>
              </Pressable>
            </View>

            {error && <Text style={styles.error}>{error}</Text>}

            {mode === 'register' && (
              <>
                <View style={styles.tabRow}>
                  {(['student', 'employer'] as const).map((r) => (
                    <Pressable
                      key={r}
                      onPress={() => setRole(r)}
                      style={[styles.tabBtn, role === r && styles.tabBtnActive]}
                    >
                      <Text style={[styles.tabText, role === r && styles.tabTextActive]}>
                        {r === 'student' ? 'Sinh viên' : 'Nhà tuyển dụng'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Họ và tên"
                  style={styles.input}
                />
              </>
            )}

            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="Email"
              style={styles.input}
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Mật khẩu"
              style={styles.input}
            />
            <Pressable onPress={handleSubmit} disabled={submitting} style={styles.loginBtn}>
              <Text style={styles.loginText}>
                {submitting ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
              </Text>
            </Pressable>
          </View>
        )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  title: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  muted: { fontSize: 14, color: '#64748b', marginTop: 6 },
  profileBox: { marginTop: 14, gap: 6 },
  name: { fontSize: 17, fontWeight: '600', color: '#0f172a' },
  roleBadge: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: '#eef2ff',
    color: '#4338ca',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: '600',
  },
  logoutBtn: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  logoutText: { fontSize: 14, fontWeight: '600', color: '#334155' },
  form: { marginTop: 14, gap: 10 },
  tabRow: { flexDirection: 'row', gap: 8 },
  tabBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  tabBtnActive: { borderColor: '#4f46e5', backgroundColor: '#eef2ff' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  tabTextActive: { color: '#4338ca' },
  error: { fontSize: 13, color: '#b91c1c', backgroundColor: '#fef2f2', padding: 8, borderRadius: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  loginBtn: {
    backgroundColor: '#4f46e5',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  loginText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
  notifBox: { marginTop: 18, borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 14, gap: 8 },
  notifHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  notifTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  readAll: { fontSize: 12, fontWeight: '600', color: '#4f46e5' },
  notifItem: { padding: 10, borderRadius: 8, backgroundColor: '#f8fafc' },
  notifUnread: { backgroundColor: '#eef2ff' },
  notifItemTitle: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  notifItemBody: { fontSize: 12, color: '#475569', marginTop: 2 },
});
