import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { JOB_CATEGORIES, type JobCategory } from '@ptb/shared';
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
  employer?: {
    fullName: string;
    employerProfile?: { companyName?: string | null } | null;
  };
}

export default function JobsFeedScreen() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<JobCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);

  const loadJobs = useCallback(async (category: JobCategory | null) => {
    setError(null);
    try {
      const query = category ? `?category=${encodeURIComponent(category)}` : '';
      const data = await apiFetch<{ jobs: JobItem[] }>(`/jobs${query}`);
      setJobs(data.jobs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được việc làm');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadJobs(selectedCategory);
  }, [loadJobs, selectedCategory]);

  const handleApply = async (jobId: string) => {
    setApplyingId(jobId);
    try {
      await apiFetch(`/jobs/${jobId}/apply`, { method: 'POST', body: JSON.stringify({}) });
      setError('Ứng tuyển thành công!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ứng tuyển thất bại');
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Part-Time Buddy</Text>
        <Text style={styles.subtitle}>Việc làm bán thời gian cho sinh viên</Text>
      </View>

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
                {item ?? 'Tất cả'}
              </Text>
            </Pressable>
          );
        }}
      />

      {error && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{error}</Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" style={styles.loader} />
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
                loadJobs(selectedCategory);
              }}
            />
          }
          ListEmptyComponent={<Text style={styles.empty}>Chưa có tin tuyển dụng nào.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.badge}>{item.category}</Text>
              </View>
              <Text style={styles.company}>
                {item.employer?.employerProfile?.companyName ?? item.employer?.fullName}
              </Text>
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
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  title: { fontSize: 22, fontWeight: '700', color: '#0f172a' },
  subtitle: { fontSize: 13, color: '#64748b', marginTop: 2 },
  filterList: { maxHeight: 44 },
  filterContent: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#e2e8f0',
  },
  chipActive: { backgroundColor: '#2563eb' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  chipTextActive: { color: '#ffffff' },
  banner: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#fef3c7',
  },
  bannerText: { fontSize: 12, color: '#92400e' },
  loader: { marginTop: 40 },
  listContent: { padding: 16, gap: 12 },
  empty: { textAlign: 'center', color: '#64748b', marginTop: 32 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#0f172a', flex: 1 },
  badge: {
    fontSize: 11,
    color: '#1d4ed8',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  company: { fontSize: 13, color: '#475569', marginTop: 4 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    alignItems: 'center',
  },
  location: { fontSize: 12, color: '#64748b' },
  salary: { fontSize: 13, fontWeight: '700', color: '#047857' },
  applyBtn: {
    marginTop: 10,
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  applyBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
});
