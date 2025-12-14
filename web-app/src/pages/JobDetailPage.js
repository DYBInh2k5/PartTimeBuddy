import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  Chip,
  Grid,
  Avatar,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Rating,
} from '@mui/material';
import {
  LocationOn,
  AttachMoney,
  Schedule,
  Business,
  Person,
  Star,
  CheckCircle,
  Work,
  School,
  Phone,
  Email,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { jobsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const [applyDialogOpen, setApplyDialogOpen] = useState(false);
  const [applicationMessage, setApplicationMessage] = useState('');

  const { data: jobData, isLoading, error } = useQuery(
    ['job', id],
    () => jobsAPI.getJob(id),
    { enabled: !!id }
  );

  const applyMutation = useMutation(
    ({ jobId, message }) => jobsAPI.applyJob(jobId, message),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['job', id]);
        toast.success('Ứng tuyển thành công!');
        setApplyDialogOpen(false);
        setApplicationMessage('');
      },
      onError: (error) => {
        toast.error(error.response?.data?.error || 'Không thể ứng tuyển');
      }
    }
  );

  if (isLoading) {
    return <LoadingSpinner message="Đang tải chi tiết việc làm..." />;
  }

  if (error || !jobData?.job) {
    return (
      <Card>
        <CardContent sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h6" color="error" mb={2}>
            Không tìm thấy việc làm
          </Typography>
          <Button variant="outlined" onClick={() => navigate('/jobs')}>
            Quay lại danh sách
          </Button>
        </CardContent>
      </Card>
    );
  }

  const job = jobData.job;
  const isOwner = user?.role === 'employer' && job.employer._id === user.id;
  const hasApplied = job.applications?.some(app => app.applicant._id === user?.id);
  const canApply = user?.role === 'student' && !hasApplied && job.status === 'active';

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

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'paused': return 'warning';
      case 'closed': return 'error';
      case 'expired': return 'default';
      default: return 'default';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'active': return 'Đang tuyển';
      case 'paused': return 'Tạm dừng';
      case 'closed': return 'Đã đóng';
      case 'expired': return 'Hết hạn';
      default: return status;
    }
  };

  const handleApply = () => {
    applyMutation.mutate({
      jobId: id,
      message: applicationMessage
    });
  };

  return (
    <Box>
      {/* Header */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={3} alignItems="flex-start">
            <Grid item>
              <Avatar sx={{ width: 80, height: 80, bgcolor: 'primary.main' }}>
                <Work sx={{ fontSize: 40 }} />
              </Avatar>
            </Grid>
            <Grid item xs>
              <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                <Box>
                  <Typography variant="h4" fontWeight="bold" mb={1}>
                    {job.title}
                  </Typography>
                  <Typography variant="h6" color="primary" mb={1}>
                    {job.employer?.employerProfile?.companyName || job.employer?.profile?.fullName}
                  </Typography>
                  <Box display="flex" alignItems="center" gap={1} mb={2}>
                    <Chip 
                      label={getStatusText(job.status)}
                      color={getStatusColor(job.status)}
                      size="small"
                    />
                    {job.urgency === 'high' && (
                      <Chip label="🔥 Gấp" color="error" size="small" />
                    )}
                    {job.featured && (
                      <Chip label="⭐ Nổi bật" color="warning" size="small" />
                    )}
                  </Box>
                </Box>
                
                <Box textAlign="right">
                  <Typography variant="h5" color="success.main" fontWeight="bold" mb={1}>
                    {formatSalary(job.salary)}
                  </Typography>
                  {canApply && (
                    <Button
                      variant="contained"
                      size="large"
                      onClick={() => setApplyDialogOpen(true)}
                      sx={{ minWidth: 120 }}
                    >
                      Ứng tuyển ngay
                    </Button>
                  )}
                  {hasApplied && (
                    <Chip 
                      label="✓ Đã ứng tuyển" 
                      color="success" 
                      icon={<CheckCircle />}
                    />
                  )}
                </Box>
              </Box>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Box display="flex" alignItems="center">
                    <LocationOn sx={{ mr: 1, color: 'text.secondary' }} />
                    <Typography variant="body2">
                      {job.location.address}, {job.location.city}
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Box display="flex" alignItems="center">
                    <Schedule sx={{ mr: 1, color: 'text.secondary' }} />
                    <Typography variant="body2">
                      {job.workingHours.type === 'flexible' ? 'Linh hoạt' : 'Cố định'}
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Box display="flex" alignItems="center">
                    <Person sx={{ mr: 1, color: 'text.secondary' }} />
                    <Typography variant="body2">
                      {job.applications?.length || 0} ứng viên
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="body2" color="text.secondary">
                    Đăng {new Date(job.createdAt).toLocaleDateString('vi-VN')}
                  </Typography>
                </Grid>
              </Grid>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        {/* Main Content */}
        <Grid item xs={12} md={8}>
          {/* Job Description */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" mb={2}>
                Mô tả công việc
              </Typography>
              <Typography variant="body1" sx={{ whiteSpace: 'pre-line', lineHeight: 1.7 }}>
                {job.description}
              </Typography>
            </CardContent>
          </Card>

          {/* Requirements */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" mb={2}>
                Yêu cầu công việc
              </Typography>
              
              {job.requirements.skills && job.requirements.skills.length > 0 && (
                <Box mb={2}>
                  <Typography variant="subtitle2" fontWeight="bold" mb={1}>
                    Kỹ năng yêu cầu:
                  </Typography>
                  <Box display="flex" flexWrap="wrap" gap={1}>
                    {job.requirements.skills.map((skill, index) => (
                      <Chip key={index} label={skill} variant="outlined" size="small" />
                    ))}
                  </Box>
                </Box>
              )}
              
              {job.requirements.experience && (
                <Box mb={2}>
                  <Typography variant="subtitle2" fontWeight="bold" mb={1}>
                    Kinh nghiệm:
                  </Typography>
                  <Typography variant="body2">{job.requirements.experience}</Typography>
                </Box>
              )}
              
              {job.requirements.education && (
                <Box mb={2}>
                  <Typography variant="subtitle2" fontWeight="bold" mb={1}>
                    Học vấn:
                  </Typography>
                  <Typography variant="body2">{job.requirements.education}</Typography>
                </Box>
              )}
              
              {job.requirements.age && (
                <Box mb={2}>
                  <Typography variant="subtitle2" fontWeight="bold" mb={1}>
                    Độ tuổi:
                  </Typography>
                  <Typography variant="body2">
                    {job.requirements.age.min} - {job.requirements.age.max} tuổi
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Benefits */}
          {job.benefits && job.benefits.length > 0 && (
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" fontWeight="bold" mb={2}>
                  Quyền lợi
                </Typography>
                <List dense>
                  {job.benefits.map((benefit, index) => (
                    <ListItem key={index} sx={{ py: 0.5 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        <CheckCircle color="success" fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary={benefit} />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          )}
        </Grid>

        {/* Sidebar */}
        <Grid item xs={12} md={4}>
          {/* Company Info */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" mb={2}>
                Thông tin nhà tuyển dụng
              </Typography>
              
              <Box display="flex" alignItems="center" mb={2}>
                <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
                  <Business />
                </Avatar>
                <Box>
                  <Typography variant="subtitle1" fontWeight="bold">
                    {job.employer?.employerProfile?.companyName || job.employer?.profile?.fullName}
                  </Typography>
                  {job.employer?.employerProfile?.industry && (
                    <Typography variant="body2" color="text.secondary">
                      {job.employer.employerProfile.industry}
                    </Typography>
                  )}
                </Box>
              </Box>

              {job.employer?.ratings && (
                <Box display="flex" alignItems="center" mb={2}>
                  <Rating 
                    value={job.employer.ratings.average || 0} 
                    readOnly 
                    size="small" 
                    sx={{ mr: 1 }}
                  />
                  <Typography variant="body2" color="text.secondary">
                    ({job.employer.ratings.count || 0} đánh giá)
                  </Typography>
                </Box>
              )}

              {job.employer?.employerProfile?.description && (
                <Typography variant="body2" color="text.secondary" mb={2}>
                  {job.employer.employerProfile.description}
                </Typography>
              )}

              {job.employer?.employerProfile?.verified && (
                <Chip 
                  label="✓ Đã xác minh" 
                  color="success" 
                  size="small"
                  sx={{ mb: 2 }}
                />
              )}
            </CardContent>
          </Card>

          {/* Job Details */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" mb={2}>
                Chi tiết công việc
              </Typography>
              
              <List dense>
                <ListItem sx={{ px: 0 }}>
                  <ListItemIcon>
                    <AttachMoney />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Mức lương"
                    secondary={formatSalary(job.salary)}
                  />
                </ListItem>
                
                <ListItem sx={{ px: 0 }}>
                  <ListItemIcon>
                    <Schedule />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Thời gian làm việc"
                    secondary={`${job.workingHours.totalHoursPerWeek || 'Không xác định'} giờ/tuần`}
                  />
                </ListItem>
                
                <ListItem sx={{ px: 0 }}>
                  <ListItemIcon>
                    <LocationOn />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Địa điểm"
                    secondary={`${job.location.address}, ${job.location.city}`}
                  />
                </ListItem>
                
                {job.applicationDeadline && (
                  <ListItem sx={{ px: 0 }}>
                    <ListItemIcon>
                      <Schedule />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Hạn ứng tuyển"
                      secondary={new Date(job.applicationDeadline).toLocaleDateString('vi-VN')}
                    />
                  </ListItem>
                )}
                
                {job.startDate && (
                  <ListItem sx={{ px: 0 }}>
                    <ListItemIcon>
                      <Schedule />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Ngày bắt đầu"
                      secondary={new Date(job.startDate).toLocaleDateString('vi-VN')}
                    />
                  </ListItem>
                )}
              </List>
            </CardContent>
          </Card>

          {/* Application Stats */}
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" mb={2}>
                Thống kê ứng tuyển
              </Typography>
              
              <Box display="flex" justifyContent="space-between" mb={1}>
                <Typography variant="body2">Số lượt xem:</Typography>
                <Typography variant="body2" fontWeight="bold">{job.views || 0}</Typography>
              </Box>
              
              <Box display="flex" justifyContent="space-between" mb={1}>
                <Typography variant="body2">Số ứng viên:</Typography>
                <Typography variant="body2" fontWeight="bold">{job.applications?.length || 0}</Typography>
              </Box>
              
              <Box display="flex" justifyContent="space-between">
                <Typography variant="body2">Tối đa:</Typography>
                <Typography variant="body2" fontWeight="bold">{job.maxApplicants || 'Không giới hạn'}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Apply Dialog */}
      <Dialog 
        open={applyDialogOpen} 
        onClose={() => setApplyDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Ứng tuyển: {job.title}
        </DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 2 }}>
            Hãy viết một thư giới thiệu ngắn gọn để tăng cơ hội được chọn!
          </Alert>
          <TextField
            autoFocus
            margin="dense"
            label="Thư ứng tuyển"
            multiline
            rows={4}
            fullWidth
            variant="outlined"
            value={applicationMessage}
            onChange={(e) => setApplicationMessage(e.target.value)}
            placeholder="Tôi rất quan tâm đến vị trí này vì..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApplyDialogOpen(false)}>
            Hủy
          </Button>
          <Button 
            onClick={handleApply}
            variant="contained"
            disabled={applyMutation.isLoading}
          >
            {applyMutation.isLoading ? 'Đang gửi...' : 'Gửi ứng tuyển'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default JobDetailPage;