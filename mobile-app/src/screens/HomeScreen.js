import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  Button,
  Chip,
  Surface,
  Text
} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useAuth } from '../context/AuthContext';
import { jobsAPI } from '../services/api';

const { width } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [stats, setStats] = useState({
    totalJobs: 0,
    nearbyJobs: 0,
    applications: 0
  });
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadHomeData();
  }, []);

  const loadHomeData = async () => {
    try {
      // Load featured jobs
      const jobsResponse = await jobsAPI.getJobs({ 
        limit: 5, 
        featured: true 
      });
      setFeaturedJobs(jobsResponse.jobs);

      // Load stats (mock data for now)
      setStats({
        totalJobs: jobsResponse.pagination.total,
        nearbyJobs: Math.floor(jobsResponse.pagination.total * 0.3),
        applications: user?.role === 'student' ? 5 : 12
      });
    } catch (error) {
      console.error('Load home data error:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHomeData();
    setRefreshing(false);
  };

  const renderWelcomeCard = () => (
    <Card style={styles.welcomeCard}>
      <Card.Content>
        <Title style={styles.welcomeTitle}>
          Xin chào, {user?.profile?.fullName}! 👋
        </Title>
        <Paragraph style={styles.welcomeText}>
          {user?.role === 'student' 
            ? 'Tìm kiếm công việc bán thời gian phù hợp với bạn'
            : 'Quản lý và tạo các cơ hội việc làm mới'
          }
        </Paragraph>
      </Card.Content>
    </Card>
  );

  const renderStatsCards = () => (
    <View style={styles.statsContainer}>
      <Surface style={styles.statCard}>
        <Icon name="work" size={24} color="#2196F3" />
        <Text style={styles.statNumber}>{stats.totalJobs}</Text>
        <Text style={styles.statLabel}>Việc làm</Text>
      </Surface>
      
      <Surface style={styles.statCard}>
        <Icon name="location-on" size={24} color="#4CAF50" />
        <Text style={styles.statNumber}>{stats.nearbyJobs}</Text>
        <Text style={styles.statLabel}>Gần bạn</Text>
      </Surface>
      
      <Surface style={styles.statCard}>
        <Icon name="assignment" size={24} color="#FF9800" />
        <Text style={styles.statNumber}>{stats.applications}</Text>
        <Text style={styles.statLabel}>
          {user?.role === 'student' ? 'Đã ứng tuyển' : 'Ứng viên'}
        </Text>
      </Surface>
    </View>
  );

  const renderQuickActions = () => (
    <Card style={styles.card}>
      <Card.Content>
        <Title style={styles.sectionTitle}>Thao tác nhanh</Title>
        <View style={styles.quickActions}>
          {user?.role === 'student' ? (
            <>
              <Button
                mode="contained"
                icon="search"
                onPress={() => navigation.navigate('Jobs')}
                style={styles.actionButton}
              >
                Tìm việc làm
              </Button>
              <Button
                mode="outlined"
                icon="person"
                onPress={() => navigation.navigate('Profile')}
                style={styles.actionButton}
              >
                Cập nhật hồ sơ
              </Button>
            </>
          ) : (
            <>
              <Button
                mode="contained"
                icon="add"
                onPress={() => navigation.navigate('CreateJob')}
                style={styles.actionButton}
              >
                Đăng việc làm
              </Button>
              <Button
                mode="outlined"
                icon="people"
                onPress={() => navigation.navigate('Jobs')}
                style={styles.actionButton}
              >
                Quản lý tuyển dụng
              </Button>
            </>
          )}
        </View>
      </Card.Content>
    </Card>
  );

  const renderFeaturedJobs = () => (
    <Card style={styles.card}>
      <Card.Content>
        <View style={styles.sectionHeader}>
          <Title style={styles.sectionTitle}>Việc làm nổi bật</Title>
          <Button
            mode="text"
            onPress={() => navigation.navigate('Jobs')}
          >
            Xem tất cả
          </Button>
        </View>
        
        {featuredJobs.map((job) => (
          <Card
            key={job._id}
            style={styles.jobCard}
            onPress={() => navigation.navigate('JobDetail', { jobId: job._id })}
          >
            <Card.Content>
              <View style={styles.jobHeader}>
                <Title style={styles.jobTitle}>{job.title}</Title>
                <Chip mode="outlined" compact>
                  {job.salary.amount.toLocaleString()} {job.salary.currency}
                </Chip>
              </View>
              <Paragraph numberOfLines={2}>{job.description}</Paragraph>
              <View style={styles.jobFooter}>
                <Text style={styles.companyName}>
                  {job.employer?.employerProfile?.companyName || job.employer?.profile?.fullName}
                </Text>
                <Text style={styles.location}>
                  📍 {job.location.city}
                </Text>
              </View>
            </Card.Content>
          </Card>
        ))}
      </Card.Content>
    </Card>
  );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {renderWelcomeCard()}
      {renderStatsCards()}
      {renderQuickActions()}
      {renderFeaturedJobs()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  welcomeCard: {
    margin: 16,
    backgroundColor: '#2196F3',
  },
  welcomeTitle: {
    color: 'white',
    fontSize: 20,
  },
  welcomeText: {
    color: 'white',
    opacity: 0.9,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  statCard: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 2,
    width: (width - 64) / 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  card: {
    margin: 16,
    marginTop: 0,
  },
  sectionTitle: {
    fontSize: 18,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  jobCard: {
    marginBottom: 12,
    elevation: 1,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  jobTitle: {
    fontSize: 16,
    flex: 1,
    marginRight: 8,
  },
  jobFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  companyName: {
    fontWeight: 'bold',
    color: '#2196F3',
  },
  location: {
    color: '#666',
  },
});