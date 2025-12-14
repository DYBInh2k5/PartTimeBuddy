import React, { useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Avatar,
  Chip,
  Grid,
  Card,
  CardContent,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider
} from '@mui/material';
import { Edit as EditIcon, Work as WorkIcon, School as SchoolIcon } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from 'react-query';
import toast from 'react-hot-toast';
import { usersAPI } from '../services/api';

const ProfilePage = () => {
  const { user } = useAuth();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: {
      fullName: user?.profile?.fullName || '',
      phone: user?.profile?.phone || '',
      university: user?.studentProfile?.university || '',
      major: user?.studentProfile?.major || '',
      year: user?.studentProfile?.year || '',
      companyName: user?.employerProfile?.companyName || '',
      industry: user?.employerProfile?.industry || '',
      description: user?.employerProfile?.description || ''
    }
  });

  const updateProfileMutation = useMutation(usersAPI.updateProfile, {
    onSuccess: () => {
      queryClient.invalidateQueries('user');
      toast.success('Cập nhật profile thành công!');
      setEditDialogOpen(false);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Có lỗi xảy ra');
    }
  });

  const onSubmit = (data) => {
    const profileData = {
      profile: {
        fullName: data.fullName,
        phone: data.phone
      }
    };

    if (user?.role === 'student') {
      profileData.studentProfile = {
        university: data.university,
        major: data.major,
        year: parseInt(data.year) || undefined
      };
    } else if (user?.role === 'employer') {
      profileData.employerProfile = {
        companyName: data.companyName,
        industry: data.industry,
        description: data.description
      };
    }

    updateProfileMutation.mutate(profileData);
  };

  const handleEditClick = () => {
    reset({
      fullName: user?.profile?.fullName || '',
      phone: user?.profile?.phone || '',
      university: user?.studentProfile?.university || '',
      major: user?.studentProfile?.major || '',
      year: user?.studentProfile?.year || '',
      companyName: user?.employerProfile?.companyName || '',
      industry: user?.employerProfile?.industry || '',
      description: user?.employerProfile?.description || ''
    });
    setEditDialogOpen(true);
  };

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6">
            Đang tải thông tin người dùng...
          </Typography>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Grid container spacing={3}>
        {/* Profile Header */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                <Avatar
                  sx={{ width: 80, height: 80, bgcolor: 'primary.main' }}
                >
                  {user.profile?.fullName?.charAt(0)?.toUpperCase()}
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h4" gutterBottom>
                    {user.profile?.fullName}
                  </Typography>
                  <Chip
                    label={user.role === 'student' ? 'Sinh viên' : 'Nhà tuyển dụng'}
                    color={user.role === 'student' ? 'primary' : 'secondary'}
                    icon={user.role === 'student' ? <SchoolIcon /> : <WorkIcon />}
                  />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {user.email}
                  </Typography>
                  {user.profile?.phone && (
                    <Typography variant="body2" color="text.secondary">
                      📞 {user.profile.phone}
                    </Typography>
                  )}
                </Box>
                <Button
                  variant="outlined"
                  startIcon={<EditIcon />}
                  onClick={handleEditClick}
                >
                  Chỉnh sửa
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Student Profile */}
        {user.role === 'student' && (
          <>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Thông tin học tập
                  </Typography>
                  <Divider sx={{ mb: 2 }} />
                  
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Trường đại học
                    </Typography>
                    <Typography variant="body1">
                      {user.studentProfile?.university || 'Chưa cập nhật'}
                    </Typography>
                  </Box>

                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Chuyên ngành
                    </Typography>
                    <Typography variant="body1">
                      {user.studentProfile?.major || 'Chưa cập nhật'}
                    </Typography>
                  </Box>

                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Năm học
                    </Typography>
                    <Typography variant="body1">
                      {user.studentProfile?.year ? `Năm ${user.studentProfile.year}` : 'Chưa cập nhật'}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Kỹ năng
                  </Typography>
                  <Divider sx={{ mb: 2 }} />
                  
                  {user.studentProfile?.skills?.length ? (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {user.studentProfile.skills.map((skill, index) => (
                        <Chip key={index} label={skill} variant="outlined" />
                      ))}
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      Chưa có kỹ năng nào được thêm
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Gamification
                  </Typography>
                  <Divider sx={{ mb: 2 }} />
                  
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={4}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" color="primary">
                          {user.studentProfile?.gamification?.points || 0}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Điểm
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" color="secondary">
                          {user.studentProfile?.gamification?.level || 1}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Cấp độ
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" color="success.main">
                          {user.studentProfile?.gamification?.completedJobs || 0}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Công việc hoàn thành
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  {user.studentProfile?.gamification?.badges?.length > 0 && (
                    <Box sx={{ mt: 3 }}>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        Huy hiệu
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {user.studentProfile.gamification.badges.map((badge, index) => (
                          <Chip key={index} label={badge} color="warning" />
                        ))}
                      </Box>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </>
        )}

        {/* Employer Profile */}
        {user.role === 'employer' && (
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Thông tin công ty
                </Typography>
                <Divider sx={{ mb: 2 }} />
                
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" color="text.secondary">
                        Tên công ty
                      </Typography>
                      <Typography variant="body1">
                        {user.employerProfile?.companyName || 'Chưa cập nhật'}
                      </Typography>
                    </Box>

                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" color="text.secondary">
                        Ngành nghề
                      </Typography>
                      <Typography variant="body1">
                        {user.employerProfile?.industry || 'Chưa cập nhật'}
                      </Typography>
                    </Box>

                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Quy mô
                      </Typography>
                      <Typography variant="body1">
                        {user.employerProfile?.companySize || 'Chưa cập nhật'}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Box>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        Mô tả công ty
                      </Typography>
                      <Typography variant="body1">
                        {user.employerProfile?.description || 'Chưa có mô tả'}
                      </Typography>
                    </Box>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Ratings */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Đánh giá
              </Typography>
              <Divider sx={{ mb: 2 }} />
              
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Typography variant="h4" color="warning.main">
                  {user.ratings?.average?.toFixed(1) || '0.0'}
                </Typography>
                <Box>
                  <Typography variant="body1">
                    ⭐ ({user.ratings?.count || 0} đánh giá)
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Điểm đánh giá trung bình
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Edit Profile Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Chỉnh sửa thông tin cá nhân</DialogTitle>
        <DialogContent>
          <Box component="form" sx={{ mt: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Họ và tên"
                  {...register('fullName', { required: 'Họ tên là bắt buộc' })}
                  error={!!errors.fullName}
                  helperText={errors.fullName?.message}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Số điện thoại"
                  {...register('phone')}
                />
              </Grid>

              {user.role === 'student' && (
                <>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Trường đại học"
                      {...register('university')}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Chuyên ngành"
                      {...register('major')}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Năm học"
                      type="number"
                      {...register('year')}
                    />
                  </Grid>
                </>
              )}

              {user.role === 'employer' && (
                <>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Tên công ty"
                      {...register('companyName')}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Ngành nghề"
                      {...register('industry')}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Mô tả công ty"
                      multiline
                      rows={3}
                      {...register('description')}
                    />
                  </Grid>
                </>
              )}
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>
            Hủy
          </Button>
          <Button
            onClick={handleSubmit(onSubmit)}
            variant="contained"
            disabled={updateProfileMutation.isLoading}
          >
            {updateProfileMutation.isLoading ? 'Đang lưu...' : 'Lưu'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ProfilePage;