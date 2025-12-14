import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  TextField,
  MenuItem,
  Chip,
  InputAdornment,
  Pagination,
  FormControl,
  InputLabel,
  Select,
  ToggleButton,
  ToggleButtonGroup,
  Fab,
  Zoom,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Search,
  LocationOn,
  Work,
  AttachMoney,
  FilterList,
  ViewList,
  ViewModule,
  Add,
  Bookmark,
  BookmarkBorder,
  Share,
  TrendingUp
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import { jobsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import JobCard from '../components/JobCard';

const categories = [
  { value: '', label: 'Tất cả' },
  { value: 'food-service', label: 'Dịch vụ ăn uống' },
  { value: 'retail', label: 'Bán lẻ' },
  { value: 'tutoring', label: 'Gia sư' },
  { value: 'delivery', label: 'Giao hàng' },
  { value: 'office-work', label: 'Văn phòng' },
  { value: 'event-staff', label: 'Nhân viên sự kiện' },
  { value: 'other', label: 'Khác' },
];

const cities = [
  { value: '', label: 'Tất cả' },
  { value: 'Hồ Chí Minh', label: 'Hồ Chí Minh' },
  { value: 'Hà Nội', label: 'Hà Nội' },
  { value: 'Đà Nẵng', label: 'Đà Nẵng' },
  { value: 'Cần Thơ', label: 'Cần Thơ' },
];

function JobsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [bookmarkedJobs, setBookmarkedJobs] = useState(new Set());
  
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    city: '',
    salaryMin: '',
    salaryMax: '',
    page: 1,
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });

  // Load bookmarked jobs from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('bookmarkedJobs');
    if (saved) {
      setBookmarkedJobs(new Set(JSON.parse(saved)));
    }
  }, []);

  const { data: jobsData, isLoading, refetch } = useQuery(
    ['jobs', filters],
    () => jobsAPI.getJobs({
      ...filters,
      limit: 12,
    }),
    { keepPreviousData: true }
  );

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value,
      page: 1, // Reset to first page when filtering
    }));
  };

  const handlePageChange = (event, value) => {
    setFilters(prev => ({ ...prev, page: value }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookmark = (jobId) => {
    const newBookmarked = new Set(bookmarkedJobs);
    if (newBookmarked.has(jobId)) {
      newBookmarked.delete(jobId);
    } else {
      newBookmarked.add(jobId);
    }
    setBookmarkedJobs(newBookmarked);
    localStorage.setItem('bookmarkedJobs', JSON.stringify([...newBookmarked]));
  };

  const handleShare = (job) => {
    if (navigator.share) {
      navigator.share({
        title: job.title,
        text: `Việc làm tại ${job.employer?.employerProfile?.companyName || job.employer?.profile?.fullName}`,
        url: `${window.location.origin}/jobs/${job._id}`
      });
    } else {
      navigator.clipboard.writeText(`${window.location.origin}/jobs/${job._id}`);
    }
  };

  const handleSortChange = (sortBy, sortOrder) => {
    setFilters(prev => ({ ...prev, sortBy, sortOrder, page: 1 }));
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

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getUrgencyText = (urgency) => {
    switch (urgency) {
      case 'high': return '🔥 Gấp';
      case 'medium': return '⏰ Bình thường';
      case 'low': return '📅 Không gấp';
      default: return '';
    }
  };

  if (isLoading && !jobsData) {
    return <LoadingSpinner message="Đang tải danh sách việc làm..." />;
  }

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" fontWeight="bold">
          Việc làm bán thời gian
        </Typography>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {/* Sort Options */}
          <ToggleButtonGroup
            value={`${filters.sortBy}-${filters.sortOrder}`}
            exclusive
            onChange={(e, value) => {
              if (value) {
                const [sortBy, sortOrder] = value.split('-');
                handleSortChange(sortBy, sortOrder);
              }
            }}
            size="small"
          >
            <ToggleButton value="createdAt-desc">Mới nhất</ToggleButton>
            <ToggleButton value="salary.amount-desc">Lương cao</ToggleButton>
            <ToggleButton value="applications-asc">Ít ứng viên</ToggleButton>
          </ToggleButtonGroup>

          {/* View Mode Toggle */}
          <ToggleButtonGroup
            value={viewMode}
            exclusive
            onChange={(e, newMode) => newMode && setViewMode(newMode)}
            size="small"
          >
            <ToggleButton value="grid">
              <ViewModule />
            </ToggleButton>
            <ToggleButton value="list">
              <ViewList />
            </ToggleButton>
          </ToggleButtonGroup>

          {user?.role === 'employer' && (
            <Button
              variant="contained"
              startIcon={<Work />}
              onClick={() => navigate('/create-job')}
            >
              Đăng việc mới
            </Button>
          )}
        </Box>
      </Box>

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight="bold" mb={2} display="flex" alignItems="center">
            <FilterList sx={{ mr: 1 }} />
            Bộ lọc tìm kiếm
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Tìm kiếm"
                placeholder="Nhập từ khóa..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            
            <Grid item xs={12} md={2}>
              <FormControl fullWidth>
                <InputLabel>Danh mục</InputLabel>
                <Select
                  value={filters.category}
                  label="Danh mục"
                  onChange={(e) => handleFilterChange('category', e.target.value)}
                >
                  {categories.map((cat) => (
                    <MenuItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={2}>
              <FormControl fullWidth>
                <InputLabel>Thành phố</InputLabel>
                <Select
                  value={filters.city}
                  label="Thành phố"
                  onChange={(e) => handleFilterChange('city', e.target.value)}
                >
                  {cities.map((city) => (
                    <MenuItem key={city.value} value={city.value}>
                      {city.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={2}>
              <TextField
                fullWidth
                label="Lương tối thiểu"
                type="number"
                value={filters.salaryMin}
                onChange={(e) => handleFilterChange('salaryMin', e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <AttachMoney />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            
            <Grid item xs={12} md={2}>
              <TextField
                fullWidth
                label="Lương tối đa"
                type="number"
                value={filters.salaryMax}
                onChange={(e) => handleFilterChange('salaryMax', e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <AttachMoney />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Results Summary */}
      <Box mb={2}>
        <Typography variant="body1" color="text.secondary">
          Tìm thấy {jobsData?.pagination?.total || 0} việc làm
          {filters.search && ` cho "${filters.search}"`}
        </Typography>
      </Box>

      {/* Jobs Grid */}
      <Grid container spacing={viewMode === 'grid' ? 3 : 2}>
        {jobsData?.jobs?.map((job) => (
          <Grid 
            item 
            xs={12} 
            md={viewMode === 'grid' ? 6 : 12} 
            lg={viewMode === 'grid' ? 4 : 12}
            key={job._id}
          >
            <JobCard
              job={job}
              onBookmark={handleBookmark}
              onShare={handleShare}
              isBookmarked={bookmarkedJobs.has(job._id)}
              showMatchScore={user?.role === 'student'}
              compact={viewMode === 'list'}
            />
          </Grid>
        ))}
      </Grid>

      {/* Empty State */}
      {(!jobsData?.jobs || jobsData.jobs.length === 0) && (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 8 }}>
            <Work sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" mb={1}>
              Không tìm thấy việc làm nào
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>
              Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm
            </Typography>
            <Button 
              variant="outlined" 
              onClick={() => setFilters({
                search: '',
                category: '',
                city: '',
                salaryMin: '',
                salaryMax: '',
                page: 1,
              })}
            >
              Xóa bộ lọc
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      {jobsData?.pagination && jobsData.pagination.pages > 1 && (
        <Box display="flex" justifyContent="center" mt={4}>
          <Pagination
            count={jobsData.pagination.pages}
            page={filters.page}
            onChange={handlePageChange}
            color="primary"
            size="large"
          />
        </Box>
      )}

      {/* Floating Action Button for Employers */}
      {user?.role === 'employer' && (
        <Zoom in={true}>
          <Fab
            color="primary"
            sx={{
              position: 'fixed',
              bottom: 24,
              right: 24,
              zIndex: 1000
            }}
            onClick={() => navigate('/create-job')}
          >
            <Add />
          </Fab>
        </Zoom>
      )}
    </Box>
  );
}

export default JobsPage;