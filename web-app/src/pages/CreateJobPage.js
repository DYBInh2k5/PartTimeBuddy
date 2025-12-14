import React, { useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  MenuItem,
  Box,
  Alert
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from 'react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { jobsAPI } from '../services/api';

const categories = [
  { value: 'food-service', label: 'Dịch vụ ăn uống' },
  { value: 'retail', label: 'Bán lẻ' },
  { value: 'tutoring', label: 'Gia sư' },
  { value: 'delivery', label: 'Giao hàng' },
  { value: 'office-work', label: 'Văn phòng' },
  { value: 'event-staff', label: 'Nhân viên sự kiện' },
  { value: 'other', label: 'Khác' }
];

const salaryTypes = [
  { value: 'hourly', label: 'Theo giờ' },
  { value: 'daily', label: 'Theo ngày' },
  { value: 'fixed', label: 'Cố định' }
];

const CreateJobPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { register, handleSubmit, formState: { errors }, watch } = useForm();
  const [submitError, setSubmitError] = useState('');

  const createJobMutation = useMutation(jobsAPI.createJob, {
    onSuccess: () => {
      queryClient.invalidateQueries('jobs');
      toast.success('Tạo việc làm thành công!');
      navigate('/jobs');
    },
    onError: (error) => {
      const errorMessage = error.response?.data?.error || 'Có lỗi xảy ra';
      setSubmitError(errorMessage);
      toast.error(errorMessage);
    }
  });

  const onSubmit = (data) => {
    setSubmitError('');
    
    const jobData = {
      ...data,
      salary: {
        type: data.salaryType,
        amount: parseInt(data.salaryAmount)
      },
      location: {
        address: data.address,
        city: data.city,
        district: data.district,
        coordinates: [106.660172, 10.762622] // Default coordinates for demo
      },
      workingHours: {
        type: 'flexible',
        totalHoursPerWeek: parseInt(data.hoursPerWeek) || 20
      },
      requirements: {
        skills: data.skills ? data.skills.split(',').map(s => s.trim()) : [],
        experience: data.experience,
        education: data.education
      },
      benefits: data.benefits ? data.benefits.split(',').map(s => s.trim()) : [],
      applicationDeadline: data.applicationDeadline ? new Date(data.applicationDeadline) : null,
      startDate: data.startDate ? new Date(data.startDate) : null,
      duration: data.duration || '3 tháng',
      maxApplicants: parseInt(data.maxApplicants) || 10
    };

    createJobMutation.mutate(jobData);
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom>
          Đăng việc làm mới
        </Typography>
        
        {submitError && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {submitError}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit(onSubmit)}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Tiêu đề công việc"
                {...register('title', { required: 'Tiêu đề là bắt buộc' })}
                error={!!errors.title}
                helperText={errors.title?.message}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Mô tả công việc"
                multiline
                rows={4}
                {...register('description', { required: 'Mô tả là bắt buộc' })}
                error={!!errors.description}
                helperText={errors.description?.message}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Loại công việc"
                {...register('category', { required: 'Loại công việc là bắt buộc' })}
                error={!!errors.category}
                helperText={errors.category?.message}
              >
                {categories.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Thành phố"
                {...register('city', { required: 'Thành phố là bắt buộc' })}
                error={!!errors.city}
                helperText={errors.city?.message}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Địa chỉ cụ thể"
                {...register('address', { required: 'Địa chỉ là bắt buộc' })}
                error={!!errors.address}
                helperText={errors.address?.message}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Loại lương"
                {...register('salaryType', { required: 'Loại lương là bắt buộc' })}
                error={!!errors.salaryType}
                helperText={errors.salaryType?.message}
              >
                {salaryTypes.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Mức lương (VND)"
                type="number"
                {...register('salaryAmount', { 
                  required: 'Mức lương là bắt buộc',
                  min: { value: 1000, message: 'Mức lương phải lớn hơn 1000' }
                })}
                error={!!errors.salaryAmount}
                helperText={errors.salaryAmount?.message}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Số giờ làm việc/tuần"
                type="number"
                {...register('hoursPerWeek')}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Số lượng ứng viên tối đa"
                type="number"
                {...register('maxApplicants')}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Kỹ năng yêu cầu (phân cách bằng dấu phẩy)"
                {...register('skills')}
                helperText="Ví dụ: giao tiếp, bán hàng, tin học"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Yêu cầu kinh nghiệm"
                {...register('experience')}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Phúc lợi (phân cách bằng dấu phẩy)"
                {...register('benefits')}
                helperText="Ví dụ: đào tạo, bảo hiểm, thưởng"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Hạn ứng tuyển"
                type="date"
                InputLabelProps={{ shrink: true }}
                {...register('applicationDeadline')}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Ngày bắt đầu"
                type="date"
                InputLabelProps={{ shrink: true }}
                {...register('startDate')}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Thời gian làm việc"
                {...register('duration')}
                helperText="Ví dụ: 3 tháng, 6 tháng, dài hạn"
              />
            </Grid>

            <Grid item xs={12}>
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/jobs')}
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={createJobMutation.isLoading}
                >
                  {createJobMutation.isLoading ? 'Đang tạo...' : 'Tạo việc làm'}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </Box>
      </Paper>
    </Container>
  );
};

export default CreateJobPage;