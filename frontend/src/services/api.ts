import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://129.121.188.132/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    Accept: 'application/json',
    'User-Agent':
      'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  },
});

// JWT automatically
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('access_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/* =========================================================
   INTERVIEW TYPES
========================================================= */

export interface InterviewQuestion {
  id: string;
  question_number: number;
  category: string;
  difficulty: string;
  question_text: string;
  skill: string;
  project: string | null;
  expected_concepts: string[];
  is_follow_up: boolean;
  asked_at?: string;
  answered_at?: string | null;
}

export interface InterviewSession {
  id: string;
  status: string;
  room_name: string | null;
  current_question_number: number;
  total_questions: number;
  current_category: string;
}

/* =========================================================
   START INTERVIEW
========================================================= */

export const startInterview = async () => {
  const response = await api.post('/interview/start');

  return response.data;
};

/* =========================================================
   GET CURRENT QUESTION
========================================================= */

export const getCurrentQuestion = async (sessionId: string) => {
  const response = await api.get(
    `/interview/${sessionId}/current-question`
  );

  return response.data;
};

/* =========================================================
   SUBMIT ANSWER
========================================================= */

export const submitInterviewAnswer = async (
  sessionId: string,
  questionId: string,
  transcript: string,
  responseDurationSeconds: number
) => {
  const response = await api.post(
    `/interview/${sessionId}/answer`,
    {
      question_id: questionId,
      transcript,
      response_duration_seconds: responseDurationSeconds,
    }
  );

  return response.data;
};

/* =========================================================
   GET FINAL RESULT
========================================================= */

export const getInterviewResult = async (sessionId: string) => {
  const response = await api.get(
    `/interview/${sessionId}/result`
  );

  console.log(
    '========== FINAL RESULT API =========='
  );

  console.log(
    JSON.stringify(response.data, null, 2)
  );

  console.log(
    '======================================'
  );

  return response.data;
};

export const getInterviewHistory = async () => {
  const response = await api.get('/interview/history/all');

  return response.data;
};


/* =========================================================
   INTERVIEW INTEGRITY / CHEATING EVENTS
========================================================= */

export type IntegrityEventType =
  | 'APP_BACKGROUND'
  | 'WINDOW_FOCUS_LOST'
  | 'CAMERA_DISABLED'
  | 'CAMERA_PERMISSION_LOST'
  | 'CAMERA_ERROR'
  | 'CAMERA_RESTORED'
  | 'MIC_DISABLED'
  | 'MIC_PERMISSION_LOST'
  | 'RECORDING_INTERRUPTED'
  | 'FACE_NOT_DETECTED'
  | 'FACE_REAPPEARED'
  | 'MULTIPLE_FACES'
  | 'FACE_SWITCHED';

export interface IntegrityEventRequest {
  event_type: IntegrityEventType;
  description?: string;
  duration_seconds?: number;
  metadata?: Record<string, any>;
}

export interface IntegrityEventResponse {
  accepted: boolean;
  duplicate: boolean;
  warning_issued: boolean;
  warning_count: number;
  penalty: number;
  total_penalty: number;
  integrity_score: number;
  action: 'continue' | 'warning' | 'terminate';
  event_type: string;
  severity: string;
  message: string;
}

export const recordIntegrityEvent = async (
  sessionId: string,
  event: IntegrityEventRequest
): Promise<IntegrityEventResponse> => {
  const response = await api.post(
    `/interview/${sessionId}/integrity-event`,
    {
      event_type: event.event_type,
      description: event.description,
      duration_seconds: event.duration_seconds,
      metadata: event.metadata,
    }
  );

  console.log(
    '========== INTEGRITY EVENT =========='
  );

  console.log(
    JSON.stringify(response.data, null, 2)
  );

  console.log(
    '====================================='
  );

  return response.data;
};


/* =========================================================
   AUDIO TRANSCRIPTION
========================================================= */

export const transcribeInterviewAudio = async (
  audioUri: string
) => {
  if (!audioUri) {
    throw new Error('Audio URI is missing.');
  }

  const fileName = `interview-${Date.now()}.m4a`;

  const formData = new FormData();

  formData.append(
    'audio',
    {
      uri: audioUri,
      name: fileName,
      type: 'audio/m4a',
    } as any
  );

  console.log('🎧 AUDIO UPLOAD');
  console.log('URI:', audioUri);
  console.log('File:', fileName);
  console.log('Type:', 'audio/m4a');

  try {
    const response = await api.post(
      '/interview/transcribe',
      formData,
      {
        /*
         * IMPORTANT:
         * Do not manually set Content-Type.
         *
         * React Native / Axios will generate the
         * multipart boundary automatically.
         */
        transformRequest: [
          (data) => data,
        ],
      }
    );

    console.log(
      '📝 TRANSCRIPTION RESPONSE:',
      JSON.stringify(
        response.data,
        null,
        2
      )
    );

    return response.data;

  } catch (error: any) {

    /*
     * Keep the original Axios error intact.
     *
     * The retry layer in InterviewSessionScreen
     * decides whether this is recoverable.
     */

    const normalizedError = {
      code: error?.code,
      message: error?.message,
      status: error?.response?.status,
      data: error?.response?.data,
    };

    /*
     * Do NOT console.error here.
     *
     * A temporary ERR_NETWORK can be recovered by
     * the retry mechanism and should not look like
     * a production failure when retry succeeds.
     */

    throw Object.assign(
      error instanceof Error
        ? error
        : new Error(
            error?.message ||
            'Transcription request failed.'
          ),
      {
        code: error?.code,
        response: error?.response,
        normalizedError,
      }
    );
  }
};

/* =========================================================
   JOBS TYPES & API
========================================================= */

export type WorkMode = 'remote' | 'hybrid' | 'onsite';
export type EmploymentType = 'full_time' | 'part_time' | 'internship' | 'contract';
export type JobFilterChip = 'All' | 'For You' | 'Remote' | 'On-site';

export interface JobItem {
  id: string;
  title: string;
  company_name: string;
  company_logo_url: string | null;
  description: string;
  location: string | null;
  work_mode: WorkMode | string;
  employment_type: EmploymentType | string;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  required_skills: string[];
  experience_min: number | null;
  experience_max: number | null;
  application_url: string;
  source: string;
  is_active: boolean;
  posted_at: string;
  match_percentage?: number;
  matched_skills?: string[];
  missing_skills?: string[];
  is_saved?: boolean;
}

export interface AdvancedJobFilters {
  employment_type?: EmploymentType;
  min_salary?: number;
  max_experience?: number;
}

export interface JobListApiResponse {
  items: JobItem[];
  total: number;
  page: number;
  limit: number;
  has_next: boolean;
}

export interface FetchJobsParams {
  search?: string;
  chip?: JobFilterChip;
  page?: number;
  limit?: number;
}

export const getRecommendedJobs = async (params: {
  search?: string;
  category?: 'all' | 'remote' | 'onsite' | 'hybrid';
  employment_type?: EmploymentType;
  min_salary?: number;
  max_experience?: number;
  page?: number;
  limit?: number;
} = {}): Promise<JobListApiResponse> => {
  const response = await api.get('/jobs/recommended', {
    params: {
      ...(params.search?.trim() ? { search: params.search.trim() } : {}),
      category: params.category ?? 'all',
      ...(params.employment_type ? { employment_type: params.employment_type } : {}),
      ...(params.min_salary !== undefined ? { min_salary: params.min_salary } : {}),
      ...(params.max_experience !== undefined ? { max_experience: params.max_experience } : {}),
      page: params.page ?? 1,
      limit: params.limit ?? 10,
    },
  });
  return response.data;
};

export const getAllJobs = async (params: {
  search?: string;
  category?: 'all' | 'remote' | 'onsite' | 'hybrid';
  employment_type?: EmploymentType;
  min_salary?: number;
  max_experience?: number;
  page?: number;
  limit?: number;
} = {}): Promise<JobListApiResponse> => {
  const response = await api.get('/jobs', {
    params: {
      ...(params.search?.trim() ? { search: params.search.trim() } : {}),
      category: params.category ?? 'all',
      ...(params.employment_type ? { employment_type: params.employment_type } : {}),
      ...(params.min_salary !== undefined ? { min_salary: params.min_salary } : {}),
      ...(params.max_experience !== undefined ? { max_experience: params.max_experience } : {}),
      page: params.page ?? 1,
      limit: params.limit ?? 10,
    },
  });
  return response.data;
};

export const saveJob = async (jobId: string) => {
  const response = await api.post(`/jobs/${jobId}/save`);
  return response.data;
};

export const unsaveJob = async (jobId: string) => {
  const response = await api.delete(`/jobs/${jobId}/save`);
  return response.data;
};

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  notif_type: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  unread_count: number;
  items: NotificationItem[];
}

export const getNotifications = async (limit = 20): Promise<NotificationListResponse> => {
  const response = await api.get('/notifications', { params: { limit } });
  return response.data;
};

export const markNotificationRead = async (notificationId: string) => {
  const response = await api.patch(`/notifications/${notificationId}/read`);
  return response.data;
};

export const markAllNotificationsRead = async () => {
  const response = await api.post('/notifications/read-all');
  return response.data;
};

export const registerPushToken = async (expoPushToken: string) => {
  const response = await api.post('/notifications/register-token', {
    expo_push_token: expoPushToken,
  });
  return response.data;
};

export const getJobDetails = async (jobId: string): Promise<JobItem> => {
  const response = await api.get(`/jobs/${jobId}`);
  return response.data;
};

export const getSavedJobs = async (params: {
  page?: number;
  limit?: number;
} = {}): Promise<JobListApiResponse> => {
  const response = await api.get('/jobs/saved/list', {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
  });
  return response.data;
};

export const logoutUser = async () => {
  await AsyncStorage.removeItem('access_token');
};

/* =========================================================
   FREELANCE TYPES & API
========================================================= */

export type FreelanceSortOption = 'newest' | 'budget_high' | 'budget_low' | 'featured';

export interface FreelanceProjectItem {
  id: string;
  title: string;
  description?: string;
  client_name?: string;
  logo?: string | null;
  skills: string[] | string;
  isFeatured: boolean;
  timeAgo?: string;
  createdAt?: string | null;
  type: 'Hourly' | 'Fixed Price' | string;
  rate: string;
  workMode: 'Remote' | 'Part Time' | 'On-site' | string;
  totalPrice: string;
  budgetMin?: number;
  budgetMax?: number;
  estTime: string;
  isBookmarked?: boolean;
}

export interface FreelanceProposalItem {
  id: string;
  projectId: string;
  projectTitle: string;
  bidAmount: string;
  deliveryDays?: number | null;
  proposalNote?: string;
  status: string;
  projectStatus?: string;
  deliverableUrl?: string | null;
  deliverableNote?: string | null;
  paidAt?: string | null;
  createdAt?: string | null;
}

export interface FreelanceMyWorkResponse {
  proposals: FreelanceProposalItem[];
  activeWork: FreelanceProposalItem[];
  payouts: {
    currency: string;
    totalEarned: number;
    pendingEscrow: number;
  };
}

export const getFreelanceProjects = async (params: {
  search?: string;
  filter?: string;
  sort?: FreelanceSortOption;
  limit?: number;
  offset?: number;
} = {}): Promise<{ items: FreelanceProjectItem[]; total: number }> => {
  const response = await api.get('/freelance/projects', {
    params: {
      filter: params.filter ?? 'All',
      sort: params.sort ?? 'newest',
      limit: params.limit ?? 50,
      offset: params.offset ?? 0,
      ...(params.search?.trim() ? { search: params.search.trim() } : {}),
    },
  });
  return response.data;
};

export const createFreelanceProject = async (payload: {
  title: string;
  description?: string;
  client_name?: string;
  skills: string[];
  pricing_type: 'Fixed Price' | 'Hourly';
  work_mode: 'Remote' | 'Part Time' | 'On-site';
  rate_label: string;
  budget_label: string;
  budget_min?: number;
  budget_max?: number;
  est_time_label?: string;
  logo_url?: string | null;
  is_featured?: boolean;
}) => {
  const response = await api.post('/freelance/projects', payload);
  return response.data;
};

export const applyToFreelanceProject = async (
  projectId: string,
  payload: {
    bid_amount: string;
    delivery_days?: number | null;
    proposal_note?: string;
  }
) => {
  const response = await api.post(`/freelance/projects/${projectId}/apply`, payload);
  return response.data;
};

export const toggleBookmarkFreelanceProject = async (projectId: string) => {
  const response = await api.post(`/freelance/projects/${projectId}/bookmark`);
  return response.data;
};

export const getFreelanceMyWork = async (): Promise<FreelanceMyWorkResponse> => {
  const response = await api.get('/freelance/my-work');
  return response.data;
};

export const getMyFreelanceContracts = async () => {
  const response = await api.get('/freelance/my-contracts');
  return response.data;
};

export const submitFreelanceDeliverable = async (
  proposalId: string,
  payload: {
    deliverable_url: string;
    deliverable_note?: string;
  }
) => {
  const response = await api.post(
    `/freelance/proposals/${proposalId}/deliver`,
    payload
  );
  return response.data;
};

export const getDegrees = async (params?: {
  search?: string;
  category?: string;
  level?: string;
  max_installment?: number;
}) => {
  const response = await api.get('/degrees', { params });
  return response.data;
};

export const enrollInDegree = async (degreeId: string, notes?: string) => {
  const response = await api.post(`/degrees/${degreeId}/enroll`, { notes });
  return response.data;
};

export const getMyDegreeEnrollments = async () => {
  const response = await api.get('/degrees/enrollments/me');
  return response.data;
};

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string;
  role?: string;
}

export const getMyProfile = async (): Promise<UserProfile> => {
  const response = await api.get('/auth/me');
  return response.data;
};

export const updateMyProfile = async (payload: {
  full_name?: string;
  avatar_url?: string;
}): Promise<UserProfile> => {
  const response = await api.patch('/auth/me', payload);
  return response.data;
};

export const uploadMyAvatar = async (imageUri: string): Promise<UserProfile> => {
  const filename = imageUri.split('/').pop() || 'avatar.jpg';
  const match = /\.(\w+)$/.exec(filename);
  const ext = match ? match[1].toLowerCase() : 'jpg';
  const mimeType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

  const formData = new FormData();
  formData.append('file', {
    uri: imageUri,
    name: filename,
    type: mimeType,
  } as any);

  const response = await api.post('/auth/upload-avatar', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export interface CoachChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export const askAiCoach = async (
  message: string,
  history: CoachChatTurn[] = []
): Promise<{ reply: string }> => {
  const response = await api.post('/ai-coach/chat', { message, history });
  return response.data;
};

export interface LiveScheduledInterview {
  id: string;
  tab: 'Upcoming' | 'Completed' | 'Invites' | 'Cancelled';
  company: string;
  role: string;
  location: string;
  logo: string;
  status: string;
  statusColor: string;
  statusBg: string;
  date: string;
  time: string;
  isCurrentMonth: boolean;
  round: string;
  duration: string;
  interviewer: string;
  interviewerRole: string;
  interviewerPic: string;
  meetingUrl?: string;
  scoreOutOfFive?: number | null;
  notes?: string;
}

export const getMyScheduledInterviews = async (): Promise<{ items: LiveScheduledInterview[] }> => {
  const response = await api.get('/scheduled-interviews/my');
  return response.data;
};

export const acceptScheduledInterviewInvite = async (
  interviewId: string
): Promise<{ item: LiveScheduledInterview }> => {
  const response = await api.post(`/scheduled-interviews/${interviewId}/accept`);
  return response.data;
};