import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Chip,
  Box,
  Avatar,
  Button,
  IconButton,
  Tooltip,
  LinearProgress
} from '@mui/material';
import {
  LocationOn,
  Schedule,
  AttachMoney,
  Bookmark,
  BookmarkBorder,
  Share,
  Visibility,
  TrendingUp
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { format, formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';

const JobCard = ({ 
  job, 
  onBookmark, 
  onShare, 
  isBookmarked = false,
  showMatchScore = false,
  compact = false 
}) => {
  const navigate = useNavigate();

  const formatSalary = (salary) => {
    if (!salary) return 'Thỏa thuận';
    const { amount, type, currency = 'VND' } = salary;
    const formattedAmount = amount.toLocaleString('vi-VN');
    const typeText = {
      hourly: '/giờ',
      daily: '/ngày',
      fixed: ''
    };
    return `${formattedAmount} ${currency}${typeText[type] || ''}`;
  };

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'info';
      default: return 'default';
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      'food-service': '#FF6B6B',
      'retail': '#4ECDC4',
      'tutoring': '#45B7D1',
      'delivery': '#96CEB4',
      'office-work': '#FFEAA7',
      'event-staff': '#DDA0DD',
      'other': '#A8A8A8'
    };
    return colors[category] || '#A8A8A8';
  };

  const handleCardClick = () => {
    navigate(`/jobs/${job._id}`);
  };

  const handleBookmark = (e) => {
    e.stopPropagation();
    onBookmark?.(job._id);
  };

  const handleShare = (e) => {
    e.stopPropagation();
    onShare?.(job);
  };

  return (
    <Card 
      sx={{ 
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 8px 25px rgba(0,0,0,0.15)',
        },
        position: 'relative',
        overflow: 'visible'
      }}
      onClick={handleCardClick}
    >
      {/* Featured Badge */}
      {job.featured && (
        <Box
          sx={{
            position: 'absolute',
            top: -8,
            right: 16,
            bgcolor: 'warning.main',
            color: 'white',
            px: 2,
            py: 0.5,
            borderRadius: '12px',
            fontSize: '0.75rem',
            fontWeight: 'bold',
            zIndex: 1
          }}
        >
          ⭐ Nổi bật
        </Box>
      )}

      <CardContent sx={{ pb: compact ? 2 : 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box sx={{ flex: 1, mr: 2 }}>
            <Typography variant="h6" fontWeight="bold" sx={{ mb: 0.5, lineHeight: 1.3 }}>
              {job.title}
            </Typography>
            <Typography variant="body2" color="primary" fontWeight="500">
              {job.employer?.employerProfile?.companyName || job.employer?.profile?.fullName}
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title="Chia sẻ">
              <IconButton size="small" onClick={handleShare}>
                <Share fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title={isBookmarked ? "Bỏ lưu" : "Lưu việc làm"}>
              <IconButton size="small" onClick={handleBookmark}>
                {isBookmarked ? <Bookmark color="primary" fontSize="small" /> : <BookmarkBorder fontSize="small" />}
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Match Score */}
        {showMatchScore && job.matchScore && (
          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="body2" color="text.secondary">
                Độ phù hợp
              </Typography>
              <Typography variant="body2" fontWeight="bold" color="success.main">
                {Math.round(job.matchScore * 100)}%
              </Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={job.matchScore * 100} 
              sx={{ 
                height: 6, 
                borderRadius: 3,
                bgcolor: 'grey.200',
                '& .MuiLinearProgress-bar': {
                  borderRadius: 3,
                  bgcolor: job.matchScore > 0.7 ? 'success.main' : job.matchScore > 0.4 ? 'warning.main' : 'error.main'
                }
              }}
            />
          </Box>
        )}

        {/* Job Info */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
          <Chip
            icon={<AttachMoney />}
            label={formatSalary(job.salary)}
            size="small"
            color="success"
            variant="outlined"
          />
          <Chip
            icon={<LocationOn />}
            label={job.location.city}
            size="small"
            variant="outlined"
          />
          <Chip
            label={job.category}
            size="small"
            sx={{ 
              bgcolor: getCategoryColor(job.category) + '20',
              color: getCategoryColor(job.category),
              border: `1px solid ${getCategoryColor(job.category)}40`
            }}
          />
          {job.urgency === 'high' && (
            <Chip
              label="🔥 Gấp"
              size="small"
              color="error"
            />
          )}
        </Box>

        {/* Description */}
        {!compact && (
          <Typography 
            variant="body2" 
            color="text.secondary" 
            sx={{ 
              mb: 2,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden'
            }}
          >
            {job.description}
          </Typography>
        )}

        {/* Skills */}
        {job.requirements?.skills && job.requirements.skills.length > 0 && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
              Kỹ năng yêu cầu:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {job.requirements.skills.slice(0, 3).map((skill, index) => (
                <Chip
                  key={index}
                  label={skill}
                  size="small"
                  variant="outlined"
                  sx={{ fontSize: '0.7rem', height: 20 }}
                />
              ))}
              {job.requirements.skills.length > 3 && (
                <Chip
                  label={`+${job.requirements.skills.length - 3}`}
                  size="small"
                  variant="outlined"
                  sx={{ fontSize: '0.7rem', height: 20 }}
                />
              )}
            </Box>
          </Box>
        )}

        {/* Footer */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Visibility fontSize="small" color="action" />
              <Typography variant="caption" color="text.secondary">
                {job.views || 0}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <TrendingUp fontSize="small" color="action" />
              <Typography variant="caption" color="text.secondary">
                {job.applications?.length || 0} ứng viên
              </Typography>
            </Box>
          </Box>
          
          <Typography variant="caption" color="text.secondary">
            {formatDistanceToNow(new Date(job.createdAt), { addSuffix: true, locale: vi })}
          </Typography>
        </Box>

        {/* Application Deadline Warning */}
        {job.applicationDeadline && (
          <Box sx={{ mt: 1 }}>
            {new Date(job.applicationDeadline) - new Date() < 3 * 24 * 60 * 60 * 1000 && (
              <Typography variant="caption" color="error" sx={{ fontWeight: 'bold' }}>
                ⏰ Hết hạn ứng tuyển: {format(new Date(job.applicationDeadline), 'dd/MM/yyyy', { locale: vi })}
              </Typography>
            )}
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default JobCard;