import React, { useState } from 'react';
import {
  Box,
  TextField,
  MenuItem,
  Chip,
  Button,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  Slider,
  FormControlLabel,
  Checkbox,
  Autocomplete,
  IconButton,
  Tooltip,
  Paper
} from '@mui/material';
import {
  ExpandMore,
  Search,
  FilterList,
  Clear,
  LocationOn,
  TuneRounded
} from '@mui/icons-material';

const categories = [
  { value: 'food-service', label: 'Dịch vụ ăn uống' },
  { value: 'retail', label: 'Bán lẻ' },
  { value: 'tutoring', label: 'Gia sư' },
  { value: 'delivery', label: 'Giao hàng' },
  { value: 'office-work', label: 'Văn phòng' },
  { value: 'event-staff', label: 'Nhân viên sự kiện' },
  { value: 'other', label: 'Khác' }
];

const cities = [
  'Hồ Chí Minh',
  'Hà Nội',
  'Đà Nẵng',
  'Cần Thơ',
  'Hải Phòng',
  'Nha Trang',
  'Huế',
  'Vũng Tàu'
];

const salaryRanges = [
  { label: 'Dưới 50k/giờ', min: 0, max: 50000 },
  { label: '50k - 100k/giờ', min: 50000, max: 100000 },
  { label: '100k - 200k/giờ', min: 100000, max: 200000 },
  { label: 'Trên 200k/giờ', min: 200000, max: 1000000 }
];

const workingHours = [
  { label: 'Part-time (< 20h/tuần)', max: 20 },
  { label: 'Part-time (20-30h/tuần)', min: 20, max: 30 },
  { label: 'Gần full-time (> 30h/tuần)', min: 30 }
];

const JobFilters = ({ filters, onFiltersChange, onSearch, jobCount = 0 }) => {
  const [expanded, setExpanded] = useState(false);
  const [localFilters, setLocalFilters] = useState(filters);

  const handleFilterChange = (key, value) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleSalaryRangeChange = (event, newValue) => {
    handleFilterChange('salaryRange', newValue);
  };

  const handleSkillsChange = (event, newValue) => {
    handleFilterChange('skills', newValue);
  };

  const clearFilters = () => {
    const clearedFilters = {
      search: '',
      category: '',
      city: '',
      salaryRange: [0, 1000000],
      workingHours: '',
      skills: [],
      urgency: '',
      featured: false,
      remote: false
    };
    setLocalFilters(clearedFilters);
    onFiltersChange(clearedFilters);
  };

  const hasActiveFilters = () => {
    return localFilters.search || 
           localFilters.category || 
           localFilters.city || 
           localFilters.skills?.length > 0 ||
           localFilters.urgency ||
           localFilters.featured ||
           localFilters.remote;
  };

  const commonSkills = [
    'JavaScript', 'React', 'Node.js', 'Python', 'Java',
    'Bán hàng', 'Giao tiếp', 'Tiếng Anh', 'Marketing',
    'Photoshop', 'Excel', 'PowerPoint', 'Kế toán',
    'Phục vụ', 'Nấu ăn', 'Lái xe', 'Giao hàng'
  ];

  return (
    <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
      {/* Quick Search */}
      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <TextField
          fullWidth
          placeholder="Tìm kiếm việc làm, công ty, kỹ năng..."
          value={localFilters.search || ''}
          onChange={(e) => handleFilterChange('search', e.target.value)}
          InputProps={{
            startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
            endAdornment: localFilters.search && (
              <IconButton size="small" onClick={() => handleFilterChange('search', '')}>
                <Clear />
              </IconButton>
            )
          }}
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              onSearch();
            }
          }}
        />
        <Button
          variant="contained"
          onClick={onSearch}
          startIcon={<Search />}
          sx={{ minWidth: 120 }}
        >
          Tìm kiếm
        </Button>
      </Box>

      {/* Quick Filters */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
        <TextField
          select
          size="small"
          label="Loại công việc"
          value={localFilters.category || ''}
          onChange={(e) => handleFilterChange('category', e.target.value)}
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="">Tất cả</MenuItem>
          {categories.map((cat) => (
            <MenuItem key={cat.value} value={cat.value}>
              {cat.label}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="Thành phố"
          value={localFilters.city || ''}
          onChange={(e) => handleFilterChange('city', e.target.value)}
          sx={{ minWidth: 120 }}
        >
          <MenuItem value="">Tất cả</MenuItem>
          {cities.map((city) => (
            <MenuItem key={city} value={city}>
              {city}
            </MenuItem>
          ))}
        </TextField>

        <Button
          variant={expanded ? "contained" : "outlined"}
          startIcon={<TuneRounded />}
          onClick={() => setExpanded(!expanded)}
          size="small"
        >
          Bộ lọc nâng cao
        </Button>

        {hasActiveFilters() && (
          <Button
            variant="outlined"
            color="error"
            startIcon={<Clear />}
            onClick={clearFilters}
            size="small"
          >
            Xóa bộ lọc
          </Button>
        )}
      </Box>

      {/* Results Count */}
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Tìm thấy {jobCount} việc làm
        {hasActiveFilters() && ' phù hợp với bộ lọc'}
      </Typography>

      {/* Advanced Filters */}
      <Accordion expanded={expanded} onChange={() => setExpanded(!expanded)}>
        <AccordionSummary expandIcon={<ExpandMore />}>
          <Typography variant="subtitle2">Bộ lọc nâng cao</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {/* Salary Range */}
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Mức lương (VND/giờ)
              </Typography>
              <Slider
                value={localFilters.salaryRange || [0, 1000000]}
                onChange={handleSalaryRangeChange}
                valueLabelDisplay="auto"
                min={0}
                max={1000000}
                step={10000}
                marks={[
                  { value: 0, label: '0' },
                  { value: 250000, label: '250k' },
                  { value: 500000, label: '500k' },
                  { value: 1000000, label: '1M+' }
                ]}
                valueLabelFormat={(value) => `${value.toLocaleString()}đ`}
              />
            </Box>

            {/* Skills */}
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Kỹ năng
              </Typography>
              <Autocomplete
                multiple
                options={commonSkills}
                value={localFilters.skills || []}
                onChange={handleSkillsChange}
                freeSolo
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => (
                    <Chip
                      variant="outlined"
                      label={option}
                      {...getTagProps({ index })}
                      key={index}
                    />
                  ))
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    placeholder="Thêm kỹ năng..."
                    size="small"
                  />
                )}
              />
            </Box>

            {/* Working Hours */}
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Thời gian làm việc
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {workingHours.map((option, index) => (
                  <Chip
                    key={index}
                    label={option.label}
                    clickable
                    color={localFilters.workingHours === option.label ? "primary" : "default"}
                    onClick={() => handleFilterChange('workingHours', 
                      localFilters.workingHours === option.label ? '' : option.label
                    )}
                  />
                ))}
              </Box>
            </Box>

            {/* Additional Options */}
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Tùy chọn khác
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={localFilters.featured || false}
                      onChange={(e) => handleFilterChange('featured', e.target.checked)}
                    />
                  }
                  label="Chỉ việc làm nổi bật"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={localFilters.urgency === 'high' || false}
                      onChange={(e) => handleFilterChange('urgency', e.target.checked ? 'high' : '')}
                    />
                  }
                  label="Tuyển gấp"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={localFilters.remote || false}
                      onChange={(e) => handleFilterChange('remote', e.target.checked)}
                    />
                  }
                  label="Làm việc từ xa"
                />
              </Box>
            </Box>
          </Box>
        </AccordionDetails>
      </Accordion>

      {/* Active Filters Display */}
      {hasActiveFilters() && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
            Bộ lọc đang áp dụng:
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {localFilters.category && (
              <Chip
                label={`Loại: ${categories.find(c => c.value === localFilters.category)?.label}`}
                onDelete={() => handleFilterChange('category', '')}
                size="small"
              />
            )}
            {localFilters.city && (
              <Chip
                label={`Thành phố: ${localFilters.city}`}
                onDelete={() => handleFilterChange('city', '')}
                size="small"
              />
            )}
            {localFilters.skills?.map((skill, index) => (
              <Chip
                key={index}
                label={`Kỹ năng: ${skill}`}
                onDelete={() => {
                  const newSkills = localFilters.skills.filter((_, i) => i !== index);
                  handleFilterChange('skills', newSkills);
                }}
                size="small"
              />
            ))}
            {localFilters.featured && (
              <Chip
                label="Nổi bật"
                onDelete={() => handleFilterChange('featured', false)}
                size="small"
              />
            )}
            {localFilters.urgency === 'high' && (
              <Chip
                label="Tuyển gấp"
                onDelete={() => handleFilterChange('urgency', '')}
                size="small"
              />
            )}
          </Box>
        </Box>
      )}
    </Paper>
  );
};

export default JobFilters;