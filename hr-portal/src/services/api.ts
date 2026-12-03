import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hr_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth (Same OTP flow as app)
export const sendOtp = (email: string) =>
  api.post('/auth/send-otp', null, { params: { email } });

export const verifyOtp = (email: string, otp: string) =>
  api.post('/auth/verify-otp', null, { params: { email, otp } });

export const getCurrentUser = () => api.get('/auth/me');

// HR Dashboard & Students
export const getHrDashboard = () => api.get('/hr/dashboard');

export const getHrStudents = (params?: { search?: string; skill?: string }) =>
  api.get('/hr/students', { params });

// HR Jobs
export const getHrJobs = () => api.get('/hr/jobs');
export const createHrJob = (payload: any) => api.post('/hr/jobs', payload);
export const toggleHrJob = (jobId: string) => api.patch(`/hr/jobs/${jobId}/toggle`);

// HR Freelance Proposals
export const getHrFreelanceProposals = () => api.get('/hr/freelance-proposals');
export const updateProposalStatus = (proposalId: string, status: string) =>
  api.patch(`/hr/freelance-proposals/${proposalId}/status`, { status });

// Degrees (Public/Portal CRUD + Enrollments)
export const getDegrees = (params?: { search?: string; category?: string }) =>
  api.get('/degrees', { params: { include_inactive: true, ...params } });
export const createDegree = (payload: any) => api.post('/degrees', payload);
export const fetchDegrees = () => api.get('/degrees?include_inactive=true');
export const toggleDegree = (degreeId: string) =>
  api.patch(`/degrees/${degreeId}/toggle`);
export const deleteDegree = (degreeId: string) =>
  api.delete(`/degrees/${degreeId}`);
export const getHrDegreeEnrollments = () => api.get('/hr/degree-enrollments');
export const updateDegreeEnrollmentStatus = (enrollmentId: string, status: string) =>
  api.patch(`/hr/degree-enrollments/${enrollmentId}/status`, { status });

export const getHrFreelanceProjects = () => api.get('/hr/freelance-projects');
export const createHrFreelanceProject = (payload: any) =>
  api.post('/hr/freelance-projects', payload);

export const completeProposalPayout = (proposalId: string, payout_utr?: string) =>
  api.post(`/hr/freelance-proposals/${proposalId}/complete-payout`, {
    payout_utr: payout_utr || null,
  });

// HR Scheduled Interviews (Google Meet)
export const getHrScheduledInterviews = () =>
  api.get('/scheduled-interviews/hr/list');

export const scheduleHrInterview = (payload: any) =>
  api.post('/scheduled-interviews/hr/schedule', payload);

export const updateHrScheduledInterview = (interviewId: string, payload: any) =>
  api.patch(`/scheduled-interviews/hr/${interviewId}`, payload);