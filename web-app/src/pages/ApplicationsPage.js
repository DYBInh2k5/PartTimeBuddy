import React from 'react';
import {
  Container,
  Typography,
  Paper,
  Box,
  Card,
  CardContent,
  Chip,
  Grid,
  Button
} from '@mui/material';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import LoadingSpinner from '../components/LoadingSpinner';
import { usersAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const ApplicationsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: applications, isLoading, error } = useQuery(
    'applications',
    usersAPI.getApplications,
    {
      enabled: !!user && user.role === 'student'
    }
  );

  const getStatusColor = (status) => {
    switch (status) {
      case 'accepted':
        return 'success';
      case 'rejected':
        return 'error';
      case 'pending':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'accepted':
        return 'Được chấp nhận';
      case 'rejected':
        return 'Bị từ chối';
      case 'pending':
        return 'Đang chờ';
      default:
        return status;
    }
  };

  if (user?.role !== 'student') {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="error">
            Chỉ sinh viên mới có thể xem đơn ứng tuyển
          </Typography>
          <Button
            variant="contained"
            onClick={() => navigate('/')}
            sx={{ mt: 2 }}
          >
            Về trang chủ
          </Button>
        </Paper>
      </Container>
    );
  }

  if (isLoading) {
    return <LoadingSpinner message="Đang tải đơn ứng tuyển..." />;
  }

  if (error) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="error">
            Có lỗi xảy ra khi tải đơn ứng tuyển
          </Typography>
          <Button
            variant="contained"
            onClick={() => window.location.reload()}
            sx={{ mt: 2 }}
          >
            Thử lại
          </Button>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Đơn ứng tuyển của tôi
      </Typography>

      {!applications?.applications?.length ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Bạn chưa ứng tuyển việc làm nào
          </Typography>
          <Button
            variant="contained"
            onClick={() => navigate('/jobs')}
            sx={{ mt: 2 }}
          >
            Tìm việc làm
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {applications.applications.map((application) => (
            <Grid item xs={12} md={6} key={application.jobId}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Typography variant="h6" component="h3">
                      {application.jobTitle}
                    </Typography>
                    <Chip
                      label={getStatusText(application.applicationStatus)}
                      color={getStatusColor(application.applicationStatus)}
                      size="small"
                    />
                  </Box>

                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {application.employer?.employerProfile?.companyName || 
                     application.employer?.profile?.fullName}
                  </Typography>

                  <Typography variant="body2" gutterBottom>
                    📍 {application.location?.city}
                  </Typography>

                  <Typography variant="body2" gutterBottom>
                    💰 {application.salary?.amount?.toLocaleString()} VND
                    {application.salary?.type === 'hourly' && '/giờ'}
                    {application.salary?.type === 'daily' && '/ngày'}
                  </Typography>

                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Ứng tuyển: {format(new Date(application.appliedAt), 'dd/MM/yyyy HH:mm', { locale: vi })}
                  </Typography>

                  {application.message && (
                    <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        Lời nhắn:
                      </Typography>
                      <Typography variant="body2">
                        {application.message}
                      </Typography>
                    </Box>
                  )}

                  <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
                    <Button
                      size="small"
                      onClick={() => navigate(`/jobs/${application.jobId}`)}
                    >
                      Xem chi tiết
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
};

export default ApplicationsPage;