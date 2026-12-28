import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { JOB_CATEGORIES, JOB_CATEGORY_LABELS, type JobCategory } from '@ptb/shared';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';

interface JobItem {
  id: string;
  title: string;
  category: JobCategory;
  city: string;
  district?: string | null;
  salaryType: string;
  salaryAmount: number;
  matchScore?: number;
  matchReasons?: string[];
  employer?: {
    fullName: string;
    employerProfile?: { companyName?: string | null; verified?: boolean } | null;
  };
}

export default function JobsFeedScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<JobCategory | null>(null);
  const [mode, setMode] = useState<'all' | 'recommended'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);

  const loadJobs = useCallback(
    async (category: JobCategory | null, currentMode: 'all' | 'recommended') => {
      setNotice(null);
      try {
        if (currentMode === 'recommended' && user?.role === 'student') {
          const data = await apiFetch<{ jobs: JobItem[] }>('/jobs/recommended');
          setJobs(data.jobs);
        } else {
          const query = category ? `?category=${encodeURIComponent(category)}` : '';
          const data = await apiFetch<{ jobs: JobItem[] }>(`/jobs${query}`);
          setJobs(data.jobs);
        }
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'Không tải được việc làm');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useEffect(() => {
    loadJobs(selectedCategory, mode);
  }, [loadJobs, selectedCategory, mode]);

  const handleApply = async (jobId: string) => {
    setApplyingId(jobId);
    try {
      await apiFetch(`/jobs/${jobId}/apply`, { method: 'POST', body: JSON.stringify({}) });
      setNotice('Ứng tuyển thành công!');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Ứng tuyển thất bại');
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image source={require('@/assets/images/icon.png')} style={styles.brandIcon} />
          <View>
            <Text style={styles.title}>Part-Time Buddy</Text>
            <Text style={styles.subtitle}>Việc làm bán thời gian thông minh</Text>
          </View>
        </View>
        {user?.role === 'student' && (
          <View style={styles.modeSwitch}>
            <Pressable
              onPress={() => setMode('all')}
              style={[styles.modeBtn, mode === 'all' && styles.modeBtnActive]}
            >
              <Text style={[styles.modeText, mode === 'all' && styles.modeTextActive]}>Tất cả</Text>
            </Pressable>
            <Pressable
              onPress={() => setMode('recommended')}
              style={[styles.modeBtn, mode === 'recommended' && styles.modeBtnActive]}
            >
              <Text style={[styles.modeText, mode === 'recommended' && styles.modeTextActive]}>
                Gợi ý
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {mode === 'all' && (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterList}
          contentContainerStyle={styles.filterContent}
          data={[null, ...JOB_CATEGORIES]}
          keyExtractor={(item) => item ?? 'all'}
          renderItem={({ item }) => {
            const active = selectedCategory === item;
            return (
              <Pressable
                onPress={() => setSelectedCategory(item)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item ? JOB_CATEGORY_LABELS[item] : 'Tất cả'}
                </Text>
              </Pressable>
            );
          }}
        />
      )}

      {notice && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{notice}</Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" color="#4f46e5" style={styles.loader} />
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadJobs(selectedCategory, mode);
              }}
            />
          }
          ListEmptyComponent={<Text style={styles.empty}>Chưa có tin tuyển dụng nào.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.badgeRow}>
                <Text style={styles.badge}>
                  {JOB_CATEGORY_LABELS[item.category] ?? item.category}
                </Text>
                {item.matchScore !== undefined && (
                  <Text style={styles.matchBadge}>{item.matchScore}% Match</Text>
                )}
              </View>

              <Pressable onPress={() => router.push({ pathname: '/job/[id]', params: { id: item.id } })}>
                <Text style={styles.cardTitle}>{item.title}</Text>
              </Pressable>
              <Text style={styles.company}>
                {item.employer?.employerProfile?.companyName ?? item.employer?.fullName}
                {item.employer?.employerProfile?.verified ? ' • Verified' : ''}
              </Text>

              {item.matchReasons && item.matchReasons.length > 0 && (
                <Text style={styles.reasons}>{item.matchReasons.join(' • ')}</Text>
              )}

              <View style={styles.cardFooter}>
                <Text style={styles.location}>
                  {item.district ? `${item.district}, ` : ''}
                  {item.city}
                </Text>
                <Text style={styles.salary}>
                  {item.salaryAmount.toLocaleString('vi-VN')} đ / {item.salaryType}
                </Text>
              </View>

              {user?.role === 'student' && (
                <Pressable
                  onPress={() => handleApply(item.id)}
                  disabled={applyingId === item.id}
                  style={styles.applyBtn}
                >
                  <Text style={styles.applyBtnText}>
                    {applyingId === item.id ? 'Đang gửi...' : 'Ứng tuyển nhanh'}
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: { width: 36, height: 36, borderRadius: 10 },
  title: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  subtitle: { fontSize: 12, color: '#64748b', marginTop: 2 },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#e2e8f0',
    borderRadius: 10,
    padding: 3,
  },
  modeBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  modeBtnActive: { backgroundColor: '#4f46e5' },
  modeText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  modeTextActive: { color: '#ffffff' },
  filterList: { maxHeight: 44 },
  filterContent: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#e2e8f0',
  },
  chipActive: { backgroundColor: '#4f46e5' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  chipTextActive: { color: '#ffffff' },
  banner: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#eef2ff',
  },
  bannerText: { fontSize: 12, color: '#3730a3', fontWeight: '600' },
  loader: { marginTop: 40 },
  listContent: { padding: 16, gap: 12 },
  empty: { textAlign: 'center', color: '#64748b', marginTop: 32 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  badgeRow: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  badge: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4338ca',
    backgroundColor: '#eef2ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  matchBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  company: { fontSize: 13, color: '#475569', marginTop: 3 },
  reasons: { fontSize: 12, color: '#059669', marginTop: 6 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    alignItems: 'center',
  },
  location: { fontSize: 12, color: '#64748b' },
  salary: { fontSize: 13, fontWeight: '700', color: '#059669' },
  applyBtn: {
    marginTop: 12,
    backgroundColor: '#4f46e5',
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  applyBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
});
