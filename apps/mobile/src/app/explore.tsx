import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/auth-context';

export default function AccountScreen() {
  const { user, loading, login, logout } = useAuth();
  const [email, setEmail] = useState('student1@example.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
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
          </View>
        ) : (
          <View style={styles.form}>
            {error && <Text style={styles.error}>{error}</Text>}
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
            <Pressable onPress={handleLogin} disabled={submitting} style={styles.loginBtn}>
              <Text style={styles.loginText}>
                {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </Text>
            </Pressable>
          </View>
        )}
      </View>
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
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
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
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  loginText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
});
