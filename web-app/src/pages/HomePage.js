import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  Avatar,
  Chip,
  LinearProgress,
  Paper,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Work,
  Person,
  TrendingUp,
  LocationOn,
  Star,
  Add,
  Assignment,
  Notifications,
  Bookmark,
  Schedule,
  AttachMoney,
  EmojiEvents,
  School,
  Business,
  Visibility,
  ArrowForward
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import { useAuth } from '../contexts/AuthContext';
import { jobsAPI, usersAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import JobCard from '../components/JobCard';

function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Fetch featured jobs
  const { data: featuredJobs, isLoading: jobsLoading } = useQuery(
    'featuredJobs',
    () => jobsAPI.getJobs({ featured: true, limit: 6 }),
    { staleTime: 5 * 60 * 1000 }
  );

  // Fetch user applications (for students)
  const { data: applications } = useQuery(
    'userApplications',
    usersAPI.getApplications,
    { 
      enabled: user?.role === 'student',
      staleTime: 2 * 60 * 1000 
    }
  );

  // Mock stats for demo
  const stats = {
    totalJobs: featuredJobs?.pagination?.total || 0,
    nearbyJobs: Math.floor((featuredJobs?.pagination?.total || 0) * 0.3),
    applications: applications?.applications?.length || 0,
    bookmarked: JSON.parse(localStorage.getItem('bookmarkedJobs') || '[]').length
  };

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

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Chào buổi sáng';
    if (hour < 18) return 'Chào buổi chiều';
    return 'Chào buổi tối';
  };

  const getMotivationalMessage = () => {
    const messages = [
      'Hôm nay là một ngày tuyệt vời để tìm việc làm mới!',
      'Cơ hội việc làm đang chờ đón bạn!',
      'Hãy khám phá những công việc phù hợp với bạn!',
      'Thành công bắt đầu từ bước đầu tiên!'
    ];
    return messages[Math.floor(Math.random() * messages.length)];
  };

  if (jobsLoading) {
    return <LoadingSpinner message="Đang tải dashboard..." />;
  }

  return (
    <Box>
      {/* Welcome Section */}
      <Paper
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          p: 4,
          mb: 4,
          borderRadius: 3
        }}
      >
        <Grid container alignItems="center" spacing={3}>
          <Grid item>
            <Avatar
              sx={{
                width: 80,
                height: 80,
                bgcolor: 'rgba(255,255,255,0.2)',
                fontSize: '2rem'
              }}
            >
              {user?.profile?.fullName?.charAt(0) || 'U'}
            </Avatar>
          </Grid>
          <Grid item xs>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              {getGreeting()}, {user?.profile?.fullName}! 👋
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.9, mb: 2 }}>
              {getMotivationalMessage()}
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              {user?.role === 'student' ? (
                <>
                  <Button
                    variant="contained"
                    size="large"
                    startIcon={<Work />}
                    onClick={() => navigate('/jobs')}
                    sx={{ bgcolor: 'rgba(255,255,255,0.2)', '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' } }}
                  >
                    Tìm việc làm
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    startIcon={<Person />}
                    onClick={() => navigate('/profile')}
                    sx={{ borderColor: 'rgba(255,255,255,0.5)', color: 'white' }}
                  >
                    Cập nhật hồ sơ
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="contained"
                    size="large"
                    startIcon={<Add />}
                    onClick={() => navigate('/create-job')}
                    sx={{ bgcolor: 'rgba(255,255,255,0.2)', '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' } }}
                  >
                    Đăng việc làm
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    startIcon={<Assignment />}
                    onClick={() => navigate('/applications')}
                    sx={{ borderColor: 'rgba(255,255,255,0.5)', color: 'white' }}
                  >
                    Quản lý tuyển dụng
                  </Button>
                </>
              )}
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ textAlign: 'center', p: 2 }}>
            <CardContent>
              <Avatar sx={{ bgcolor: 'primary.main', mx: 'auto', mb: 2 }}>
                <Work />
              </Avatar>
              <Typography variant="h4" fontWeight="bold" color="primary">
                {stats.totalJobs}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Việc làm có sẵn
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ textAlign: 'center', p: 2 }}>
            <CardContent>
              <Avatar sx={{ bgcolor: 'success.main', mx: 'auto', mb: 2 }}>
                <LocationOn />
              </Avatar>
              <Typography variant="h4" fontWeight="bold" color="success.main">
                {stats.nearbyJobs}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Việc làm gần bạn
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ textAlign: 'center', p: 2 }}>
            <CardContent>
              <Avatar sx={{ bgcolor: 'warning.main', mx: 'auto', mb: 2 }}>
                {user?.role === 'student' ? <Assignment /> : <Person />}
              </Avatar>
              <Typography variant="h4" fontWeight="bold" color="warning.main">
                {stats.applications}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {user?.role === 'student' ? 'Đơn ứng tuyển' : 'Ứng viên'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ textAlign: 'center', p: 2 }}>
            <CardContent>
              <Avatar sx={{ bgcolor: 'error.main', mx: 'auto', mb: 2 }}>
                <Bookmark />
              </Avatar>
              <Typography variant="h4" fontWeight="bold" color="error.main">
                {stats.bookmarked}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Việc làm đã lưu
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Main Content */}
        <Grid item xs={12} md={8}>
          {/* Featured Jobs */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h5" fontWeight="bold">
                  🌟 Việc làm nổi bật
                </Typography>
                <Button
                  endIcon={<ArrowForward />}
                  onClick={() => navigate('/jobs')}
                >
                  Xem tất cả
                </Button>
              </Box>

              {featuredJobs?.jobs?.length > 0 ? (
                <Grid container spacing={2}>
                  {featuredJobs.jobs.slice(0, 4).map((job) => (
                    <Grid item xs={12} sm={6} key={job._id}>
                      <JobCard
                        job={job}
                        showMatchScore={user?.role === 'student'}
                        compact={true}
                      />
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Work sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="body1" color="text.secondary">
                    Chưa có việc làm nổi bật
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          {user?.role === 'student' && applications?.applications?.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h5" fontWeight="bold" gutterBottom>
                  📋 Hoạt động gần đây
                </Typography>
                <List>
                  {applications.applications.slice(0, 3).map((app, index) => (
                    <ListItem key={index} divider={index < 2}>
                      <ListItemIcon>
                        <Assignment color={
                          app.applicationStatus === 'accepted' ? 'success' :
                          app.applicationStatus === 'rejected' ? 'error' : 'warning'
                        } />
                      </ListItemIcon>
                      <ListItemText
                        primary={app.jobTitle}
                        secondary={`${app.employer?.profile?.fullName} • ${
                          app.applicationStatus === 'accepted' ? 'Được chấp nhận' :
                          app.applicationStatus === 'rejected' ? 'Bị từ chối' : 'Đang chờ'
                        }`}
                      />
                      <Button
                        size="small"
                        onClick={() => navigate(`/jobs/${app.jobId}`)}
                      >
                        Xem
                      </Button>
                    </ListItem>
                  ))}
                </List>
                <Box sx={{ textAlign: 'center', mt: 2 }}>
                  <Button onClick={() => navigate('/applications')}>
                    Xem tất cả đơn ứng tuyển
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}
        </Grid>

        {/* Sidebar */}
        <Grid item xs={12} md={4}>
          {/* Profile Completion */}
          {user?.role === 'student' && (
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  📊 Hoàn thiện hồ sơ
                </Typography>
                
                {(() => {
                  let completionScore = 0;
                  const checks = [
                    { label: 'Thông tin cơ bản', completed: !!user.profile?.fullName },
                    { label: 'Trường đại học', completed: !!user.studentProfile?.university },
                    { label: 'Kỹ năng', completed: user.studentProfile?.skills?.length > 0 },
                    { label: 'Kinh nghiệm', completed: user.studentProfile?.cv?.experience?.length > 0 },
                    { label: 'Ảnh đại diện', completed: !!user.profile?.avatar }
                  ];
                  
                  completionScore = (checks.filter(c => c.completed).length / checks.length) * 100;
                  
                  return (
                    <>
                      <Box sx={{ mb: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Typography variant="body2">Tiến độ hoàn thành</Typography>
                          <Typography variant="body2" fontWeight="bold">
                            {Math.round(completionScore)}%
                          </Typography>
                        </Box>
                        <LinearProgress 
                          variant="determinate" 
                          value={completionScore}
                          sx={{ height: 8, borderRadius: 4 }}
                        />
                      </Box>
                      
                      <List dense>
                        {checks.map((check, index) => (
                          <ListItem key={index} sx={{ px: 0 }}>
                            <ListItemIcon sx={{ minWidth: 32 }}>
                              {check.completed ? 
                                <Star color="success" fontSize="small" /> : 
                                <Star color="disabled" fontSize="small" />
                              }
                            </ListItemIcon>
                            <ListItemText 
                              primary={check.label}
                              primaryTypographyProps={{
                                variant: 'body2',
                                color: check.completed ? 'text.primary' : 'text.secondary'
                              }}
                            />
                          </ListItem>
                        ))}
                      </List>
                      
                      <Button
                        fullWidth
                        variant="outlined"
                        onClick={() => navigate('/profile')}
                        sx={{ mt: 2 }}
                      >
                        Cập nhật hồ sơ
                      </Button>
                    </>
                  );
                })()}
              </CardContent>
            </Card>
          )}

          {/* Gamification for Students */}
          {user?.role === 'student' && user.studentProfile?.gamification && (
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  🎮 Thành tích của bạn
                </Typography>
                
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  <Grid item xs={4} sx={{ textAlign: 'center' }}>
                    <Typography variant="h5" color="primary" fontWeight="bold">
                      {user.studentProfile.gamification.points || 0}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Điểm
                    </Typography>
                  </Grid>
                  <Grid item xs={4} sx={{ textAlign: 'center' }}>
                    <Typography variant="h5" color="secondary" fontWeight="bold">
                      {user.studentProfile.gamification.level || 1}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Cấp độ
                    </Typography>
                  </Grid>
                  <Grid item xs={4} sx={{ textAlign: 'center' }}>
                    <Typography variant="h5" color="success.main" fontWeight="bold">
                      {user.studentProfile.gamification.completedJobs || 0}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Hoàn thành
                    </Typography>
                  </Grid>
                </Grid>

                {user.studentProfile.gamification.badges?.length > 0 && (
                  <Box>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Huy hiệu:
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {user.studentProfile.gamification.badges.map((badge, index) => (
                        <Chip
                          key={index}
                          label={badge}
                          size="small"
                          color="warning"
                          icon={<EmojiEvents />}
                        />
                      ))}
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>
          )}

          {/* Quick Actions */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                ⚡ Thao tác nhanh
              </Typography>
              
              <List>
                {user?.role === 'student' ? (
                  <>
                    <ListItem button onClick={() => navigate('/jobs')}>
                      <ListItemIcon>
                        <Work color="primary" />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Tìm việc làm mới"
                        secondary="Khám phá cơ hội việc làm"
                      />
                    </ListItem>
                    <ListItem button onClick={() => navigate('/applications')}>
                      <ListItemIcon>
                        <Assignment color="warning" />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Theo dõi đơn ứng tuyển"
                        secondary={`${stats.applications} đơn đang xử lý`}
                      />
                    </ListItem>
                    <ListItem button onClick={() => navigate('/profile')}>
                      <ListItemIcon>
                        <Person color="info" />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Cập nhật hồ sơ"
                        secondary="Tăng cơ hội được tuyển"
                      />
                    </ListItem>
                  </>
                ) : (
                  <>
                    <ListItem button onClick={() => navigate('/create-job')}>
                      <ListItemIcon>
                        <Add color="primary" />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Đăng việc làm mới"
                        secondary="Tìm nhân sự phù hợp"
                      />
                    </ListItem>
                    <ListItem button onClick={() => navigate('/jobs')}>
                      <ListItemIcon>
                        <Person color="warning" />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Quản lý tuyển dụng"
                        secondary="Xem và quản lý ứng viên"
                      />
                    </ListItem>
                    <ListItem button onClick={() => navigate('/profile')}>
                      <ListItemIcon>
                        <Business color="info" />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Thông tin công ty"
                        secondary="Cập nhật profile công ty"
                      />
                    </ListItem>
                  </>
                )}
              </List>
            </CardContent>
          </Card>

          {/* Tips & Suggestions */}
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                💡 Gợi ý cho bạn
              </Typography>
              
              {user?.role === 'student' ? (
                <List dense>
                  <ListItem>
                    <ListItemText 
                      primary="Cập nhật kỹ năng thường xuyên"
                      secondary="Thêm kỹ năng mới để tăng cơ hội"
                      primaryTypographyProps={{ variant: 'body2' }}
                      secondaryTypographyProps={{ variant: 'caption' }}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText 
                      primary="Viết thư ứng tuyển hấp dẫn"
                      secondary="Thể hiện sự quan tâm và phù hợp"
                      primaryTypographyProps={{ variant: 'body2' }}
                      secondaryTypographyProps={{ variant: 'caption' }}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText 
                      primary="Theo dõi thông báo"
                      secondary="Không bỏ lỡ cơ hội việc làm mới"
                      primaryTypographyProps={{ variant: 'body2' }}
                      secondaryTypographyProps={{ variant: 'caption' }}
                    />
                  </ListItem>
                </List>
              ) : (
                <List dense>
                  <ListItem>
                    <ListItemText 
                      primary="Viết mô tả công việc chi tiết"
                      secondary="Giúp ứng viên hiểu rõ yêu cầu"
                      primaryTypographyProps={{ variant: 'body2' }}
                      secondaryTypographyProps={{ variant: 'caption' }}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText 
                      primary="Đặt mức lương cạnh tranh"
                      secondary="Thu hút nhiều ứng viên chất lượng"
                      primaryTypographyProps={{ variant: 'body2' }}
                      secondaryTypographyProps={{ variant: 'caption' }}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText 
                      primary="Phản hồi ứng viên nhanh chóng"
                      secondary="Tạo ấn tượng tốt với ứng viên"
                      primaryTypographyProps={{ variant: 'body2' }}
                      secondaryTypographyProps={{ variant: 'caption' }}
                    />
                  </ListItem>
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Right Sidebar */}
        <Grid item xs={12} md={4}>
          {/* User Profile Summary */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
                  {user?.profile?.fullName?.charAt(0) || 'U'}
                </Avatar>
                <Box>
                  <Typography variant="subtitle1" fontWeight="bold">
                    {user?.profile?.fullName}
                  </Typography>
                  <Chip
                    label={user?.role === 'student' ? 'Sinh viên' : 'Nhà tuyển dụng'}
                    size="small"
                    color={user?.role === 'student' ? 'primary' : 'secondary'}
                  />
                </Box>
              </Box>

              {user?.role === 'student' && (
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {user.studentProfile?.university || 'Chưa cập nhật trường'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {user.studentProfile?.major || 'Chưa cập nhật chuyên ngành'}
                  </Typography>
                </Box>
              )}

              {user?.role === 'employer' && (
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {user.employerProfile?.companyName || 'Chưa cập nhật tên công ty'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {user.employerProfile?.industry || 'Chưa cập nhật ngành nghề'}
                  </Typography>
                </Box>
              )}

              <Button
                fullWidth
                variant="outlined"
                onClick={() => navigate('/profile')}
                sx={{ mt: 2 }}
              >
                Xem hồ sơ
              </Button>
            </CardContent>
          </Card>

          {/* Market Insights */}
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                📈 Thông tin thị trường
              </Typography>
              
              <List dense>
                <ListItem sx={{ px: 0 }}>
                  <ListItemIcon>
                    <TrendingUp color="success" />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Dịch vụ ăn uống"
                    secondary="Nhu cầu cao nhất tuần này"
                    primaryTypographyProps={{ variant: 'body2' }}
                    secondaryTypographyProps={{ variant: 'caption' }}
                  />
                </ListItem>
                <ListItem sx={{ px: 0 }}>
                  <ListItemIcon>
                    <AttachMoney color="warning" />
                  </ListItemIcon>
                  <ListItemText 
                    primary="50,000 - 80,000 VND/giờ"
                    secondary="Mức lương trung bình"
                    primaryTypographyProps={{ variant: 'body2' }}
                    secondaryTypographyProps={{ variant: 'caption' }}
                  />
                </ListItem>
                <ListItem sx={{ px: 0 }}>
                  <ListItemIcon>
                    <LocationOn color="info" />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Hồ Chí Minh"
                    secondary="Nhiều cơ hội nhất"
                    primaryTypographyProps={{ variant: 'body2' }}
                    secondaryTypographyProps={{ variant: 'caption' }}
                  />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default HomePage;