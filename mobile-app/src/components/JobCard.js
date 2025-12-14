import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  Chip,
  Text,
  Avatar,
  Button
} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useLocation } from '../hooks/useLocation';
import { formatSalary, formatTimeAgo, getCategoryIcon } from '../utils/helpers';

const JobCard = ({ 
  job, 
  onPress, 
  onApply, 
  showApplyButton = false,
  showMatchScore = false 
}) => {
  const { getDistanceToJob } = useLocation();
  
  const distance = getDistanceToJob(job);
  const categoryIcon = getCategoryIcon(job.category);
  
  const handleApply = (e) => {
    e.stopPropagation();
    onApply?.(job);
  };

  return (
    <Card style={styles.card} onPress={() => onPress?.(job)}>
      <Card.Content>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <Avatar.Icon 
              size={40} 
              icon={categoryIcon} 
              style={styles.categoryIcon}
            />
            <View style={styles.titleInfo}>
              <Title style={styles.title} numberOfLines={2}>
                {job.title}
              </Title>
              <Text style={styles.company}>
                {job.employer?.employerProfile?.companyName || 
                 job.employer?.profile?.fullName}
              </Text>
            </View>
          </View>
          
          {showMatchScore && job.matchScore && (
            <Chip 
              mode="outlined" 
              compact
              style={[styles.matchChip, { 
                backgroundColor: job.matchScore > 0.7 ? '#e8f5e8' : '#fff3e0' 
              }]}
            >
              {Math.round(job.matchScore * 100)}% phù hợp
            </Chip>
          )}
        </View>

        {/* Description */}
        <Paragraph numberOfLines={2} style={styles.description}>
          {job.description}
        </Paragraph>

        {/* Tags */}
        <View style={styles.tagsContainer}>
          <Chip mode="outlined" compact style={styles.tag}>
            💰 {formatSalary(job.salary)}
          </Chip>
          <Chip mode="outlined" compact style={styles.tag}>
            📍 {job.location.city}
          </Chip>
          {distance && (
            <Chip mode="outlined" compact style={styles.tag}>
              🚗 {distance.toFixed(1)}km
            </Chip>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerLeft}>
            <Text style={styles.timeAgo}>
              {formatTimeAgo(job.createdAt)}
            </Text>
            {job.urgency === 'high' && (
              <Chip 
                mode="flat" 
                compact 
                style={styles.urgentChip}
                textStyle={styles.urgentText}
              >
                🔥 Gấp
              </Chip>
            )}
          </View>
          
          <View style={styles.footerRight}>
            <View style={styles.statsContainer}>
              <Icon name="visibility" size={14} color="#666" />
              <Text style={styles.statsText}>{job.views || 0}</Text>
            </View>
            <View style={styles.statsContainer}>
              <Icon name="people" size={14} color="#666" />
              <Text style={styles.statsText}>
                {job.applications?.length || 0}
              </Text>
            </View>
          </View>
        </View>

        {/* Apply Button */}
        {showApplyButton && (
          <Button
            mode="contained"
            onPress={handleApply}
            style={styles.applyButton}
            contentStyle={styles.applyButtonContent}
          >
            Ứng tuyển ngay
          </Button>
        )}

        {/* Match Reasons */}
        {showMatchScore && job.matchReasons && job.matchReasons.length > 0 && (
          <View style={styles.matchReasons}>
            <Text style={styles.matchReasonsTitle}>Lý do phù hợp:</Text>
            {job.matchReasons.slice(0, 2).map((reason, index) => (
              <Text key={index} style={styles.matchReason}>
                • {reason}
              </Text>
            ))}
          </View>
        )}
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 8,
    elevation: 2,
    borderRadius: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleContainer: {
    flexDirection: 'row',
    flex: 1,
    alignItems: 'flex-start',
  },
  categoryIcon: {
    backgroundColor: '#2196F3',
    marginRight: 12,
  },
  titleInfo: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
    lineHeight: 20,
  },
  company: {
    fontSize: 14,
    color: '#2196F3',
    fontWeight: '500',
  },
  matchChip: {
    marginLeft: 8,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    lineHeight: 18,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  tag: {
    marginRight: 8,
    marginBottom: 4,
    height: 28,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  timeAgo: {
    fontSize: 12,
    color: '#999',
    marginRight: 8,
  },
  urgentChip: {
    backgroundColor: '#ffebee',
    height: 24,
  },
  urgentText: {
    fontSize: 11,
    color: '#d32f2f',
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  statsText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  applyButton: {
    marginTop: 12,
    borderRadius: 8,
  },
  applyButtonContent: {
    paddingVertical: 4,
  },
  matchReasons: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  matchReasonsTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  matchReason: {
    fontSize: 11,
    color: '#666',
    lineHeight: 16,
  },
});

export default JobCard;