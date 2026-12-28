import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { DAY_LABELS, JOB_CATEGORY_LABELS, type JobCategory } from '@ptb/shared';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';

interface JobDetail {
  id: string;
  title: string;
  description: string;
  category: JobCategory;
  address: string;
  city: string;
  district?: string | null;
  salaryType: string;
  salaryAmount: number;
  requiredSkills: string[];
  benefits: string[];
  shifts: Array<{ id: string; dayOfWeek: number; startTime: string; endTime: string }>;
  employer?: {
    fullName: string;
    employerProfile?: { companyName?: string | null; verified: boolean } | null;
  };
}

export default function MobileJobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [coverMessage, setCoverMessage] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (!id) return;
    apiFetch<{ job: JobDetail }>(`/jobs/${id}`)
      .then((d) => setJob(d.job))
      .catch((err) => setNotice(err instanceof Error ? err.message : 'Không tải được chi tiết'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleApply = async () => {
    if (!id) return;
    setApplying(true);
    setNotice(null);
    try {
      await apiFetch(`/jobs/${id}/apply`, {
        method: 'POST',
        body: JSON.stringify({ coverMessage: coverMessage.trim() || undefined }),
      });
      setNotice('Ứng tuyển thành công!');
      setCoverMessage('');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Ứng tuyển thất bại');
    } finally {
      setApplying(false);
    }
  };

  const startChat = async () => {
    if (!id || !job) return;
    await apiFetch('/conversations', {
      method: 'POST',
      body: JSON.stringify({
        jobId: id,
        initialMessage: `Chào anh/chị, em quan tâm đến vị trí "${job.title}".`,
      }),
    });
    router.push('/messages');
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#4f46e5" style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  if (!job) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.pad}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Quay lại</Text>
          </Pressable>
          <Text style={styles.error}>{notice ?? 'Không tìm thấy việc làm'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.pad}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Danh sách việc làm</Text>
        </Pressable>

        <View style={styles.card}>
          <Text style={styles.badge}>{JOB_CATEGORY_LABELS[job.category] ?? job.category}</Text>
          <Text style={styles.title}>{job.title}</Text>
          <Text style={styles.company}>
            {job.employer?.employerProfile?.companyName ?? job.employer?.fullName}
            {job.employer?.employerProfile?.verified ? ' • Verified' : ''}
          </Text>
          <Text style={styles.location}>
            {job.address}, {job.district ? `${job.district}, ` : ''}
            {job.city}
          </Text>
          <Text style={styles.salary}>
            {job.salaryAmount.toLocaleString('vi-VN')} đ / {job.salaryType}
          </Text>

          {job.shifts.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.secTitle}>Ca làm việc</Text>
              <View style={styles.chipWrap}>
                {job.shifts.map((s) => (
                  <Text key={s.id} style={styles.shiftChip}>
                    {DAY_LABELS[s.dayOfWeek]} {s.startTime}-{s.endTime}
                  </Text>
                ))}
              </View>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.secTitle}>Mô tả công việc</Text>
            <Text style={styles.desc}>{job.description}</Text>
          </View>

          {notice && <Text style={styles.notice}>{notice}</Text>}

          {user?.role === 'student' && (
            <View style={styles.section}>
              <TextInput
                value={coverMessage}
                onChangeText={setCoverMessage}
                placeholder="Lời nhắn giới thiệu & ca rảnh..."
                multiline
                style={styles.input}
              />
              <Pressable onPress={handleApply} disabled={applying} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>
                  {applying ? 'Đang gửi...' : 'Nộp đơn ứng tuyển'}
                </Text>
              </Pressable>
              <Pressable onPress={startChat} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>Nhắn tin Nhà tuyển dụng</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  pad: { padding: 16, gap: 12 },
  back: { fontSize: 14, fontWeight: '600', color: '#4f46e5', marginBottom: 4 },
  error: { color: '#b91c1c', marginTop: 12 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  badge: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '600',
    color: '#4338ca',
    backgroundColor: '#eef2ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  title: { fontSize: 20, fontWeight: '700', color: '#0f172a', marginTop: 8 },
  company: { fontSize: 14, color: '#475569', marginTop: 4 },
  location: { fontSize: 13, color: '#64748b', marginTop: 4 },
  salary: { fontSize: 17, fontWeight: '700', color: '#059669', marginTop: 10 },
  section: { marginTop: 16, gap: 8 },
  secTitle: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  desc: { fontSize: 14, color: '#334155', lineHeight: 20 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  shiftChip: {
    fontSize: 12,
    backgroundColor: '#f1f5f9',
    color: '#334155',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  notice: {
    marginTop: 12,
    backgroundColor: '#eef2ff',
    color: '#3730a3',
    padding: 10,
    borderRadius: 8,
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    padding: 10,
    minHeight: 70,
    textAlignVertical: 'top',
  },
  primaryBtn: {
    backgroundColor: '#4f46e5',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: '#c7d2fe',
    backgroundColor: '#eef2ff',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#4338ca', fontWeight: '600', fontSize: 13 },
});
