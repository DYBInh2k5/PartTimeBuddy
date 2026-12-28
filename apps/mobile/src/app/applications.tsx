import { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';

interface StudentApp {
  id: string;
  status: string;
  matchScore: number;
  job: { id: string; title: string; city: string; salaryAmount: number; salaryType: string };
}

export default function MobileApplicationsScreen() {
  const { user } = useAuth();
  const [apps, setApps] = useState<StudentApp[]>([]);
  const [qrToken, setQrToken] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user || user.role !== 'student') return;
    try {
      const data = await apiFetch<{ applications: StudentApp[] }>('/users/applications');
      setApps(data.applications);
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAttendance = async (action: 'check-in' | 'check-out') => {
    if (!qrToken.trim()) return;
    setNotice(null);
    try {
      const res = await apiFetch<{ message: string }>(`/attendance/${action}`, {
        method: 'POST',
        body: JSON.stringify({ qrToken: qrToken.trim() }),
      });
      setNotice(res.message);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Thao tác thất bại');
    }
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.empty}>Vui lòng đăng nhập ở tab Tài khoản.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Đơn ứng tuyển & Chấm công</Text>

      {user.role === 'student' && (
        <View style={styles.qrBox}>
          <Text style={styles.qrTitle}>Check-in / Check-out Ca làm (QR)</Text>
          <TextInput
            value={qrToken}
            onChangeText={(t) => setQrToken(t.toUpperCase())}
            placeholder="Nhập mã PTB-XXXXXXXX"
            style={styles.input}
          />
          <View style={styles.qrRow}>
            <Pressable onPress={() => handleAttendance('check-in')} style={styles.inBtn}>
              <Text style={styles.btnText}>Check-in</Text>
            </Pressable>
            <Pressable onPress={() => handleAttendance('check-out')} style={styles.outBtn}>
              <Text style={styles.btnText}>Check-out</Text>
            </Pressable>
          </View>
          {notice && <Text style={styles.notice}>{notice}</Text>}
        </View>
      )}

      <FlatList
        data={apps}
        keyExtractor={(a) => a.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
        ListEmptyComponent={<Text style={styles.empty}>Chưa có đơn ứng tuyển nào.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.job.title}</Text>
            <Text style={styles.meta}>
              {item.job.city} • {item.job.salaryAmount.toLocaleString('vi-VN')} đ/
              {item.job.salaryType}
            </Text>
            <View style={styles.row}>
              <Text style={styles.match}>{item.matchScore}% Match</Text>
              <Text style={styles.status}>{item.status}</Text>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  title: { fontSize: 20, fontWeight: '700', color: '#0f172a', padding: 16, paddingBottom: 8 },
  empty: { padding: 24, textAlign: 'center', color: '#64748b' },
  qrBox: {
    marginHorizontal: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  qrTitle: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
  qrRow: { flexDirection: 'row', gap: 8 },
  inBtn: {
    flex: 1,
    backgroundColor: '#4f46e5',
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: 'center',
  },
  outBtn: {
    flex: 1,
    backgroundColor: '#059669',
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: 'center',
  },
  btnText: { color: '#ffffff', fontWeight: '600', fontSize: 13 },
  notice: { fontSize: 12, color: '#3730a3', fontWeight: '600' },
  list: { padding: 16, gap: 10 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  meta: { fontSize: 12, color: '#64748b', marginTop: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  match: { fontSize: 12, fontWeight: '700', color: '#059669' },
  status: { fontSize: 12, fontWeight: '600', color: '#4338ca' },
});
