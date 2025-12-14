import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { jobsAPI } from '../services/api';
import { showMessage } from 'react-native-flash-message';

export const useJobs = (filters = {}) => {
  const queryClient = useQueryClient();
  
  const {
    data: jobsData,
    isLoading,
    error,
    refetch
  } = useQuery(
    ['jobs', filters],
    () => jobsAPI.getJobs(filters),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
    }
  );

  return {
    jobs: jobsData?.jobs || [],
    pagination: jobsData?.pagination,
    isLoading,
    error,
    refetch
  };
};

export const useJob = (jobId) => {
  const {
    data: jobData,
    isLoading,
    error,
    refetch
  } = useQuery(
    ['job', jobId],
    () => jobsAPI.getJob(jobId),
    {
      enabled: !!jobId,
      staleTime: 2 * 60 * 1000, // 2 minutes
    }
  );

  return {
    job: jobData?.job,
    isLoading,
    error,
    refetch
  };
};

export const useCreateJob = () => {
  const queryClient = useQueryClient();
  
  return useMutation(jobsAPI.createJob, {
    onSuccess: () => {
      queryClient.invalidateQueries('jobs');
      showMessage({
        message: 'Thành công',
        description: 'Đã tạo việc làm mới',
        type: 'success',
      });
    },
    onError: (error) => {
      showMessage({
        message: 'Lỗi',
        description: error.response?.data?.error || 'Không thể tạo việc làm',
        type: 'danger',
      });
    }
  });
};

export const useApplyJob = () => {
  const queryClient = useQueryClient();
  
  return useMutation(
    ({ jobId, message }) => jobsAPI.applyJob(jobId, message),
    {
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries(['job', variables.jobId]);
        queryClient.invalidateQueries('applications');
        showMessage({
          message: 'Thành công',
          description: 'Đã ứng tuyển thành công',
          type: 'success',
        });
      },
      onError: (error) => {
        showMessage({
          message: 'Lỗi',
          description: error.response?.data?.error || 'Không thể ứng tuyển',
          type: 'danger',
        });
      }
    }
  );
};

export const useRecommendedJobs = (userId) => {
  const {
    data: recommendedJobs,
    isLoading,
    error,
    refetch
  } = useQuery(
    ['recommendedJobs', userId],
    () => jobsAPI.getRecommendedJobs(userId),
    {
      enabled: !!userId,
      staleTime: 30 * 60 * 1000, // 30 minutes
    }
  );

  return {
    recommendedJobs: recommendedJobs || [],
    isLoading,
    error,
    refetch
  };
};

export const useJobFilters = () => {
  const [filters, setFilters] = useState({
    category: '',
    city: '',
    salaryMin: '',
    salaryMax: '',
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });

  const updateFilter = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const resetFilters = () => {
    setFilters({
      category: '',
      city: '',
      salaryMin: '',
      salaryMax: '',
      search: '',
      sortBy: 'createdAt',
      sortOrder: 'desc'
    });
  };

  return {
    filters,
    updateFilter,
    resetFilters
  };
};