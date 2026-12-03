import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Laptop,
  GraduationCap,
  LogOut,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Trash2,
  Video,
  Calendar,
} from 'lucide-react';
import {
  sendOtp,
  verifyOtp,
  getCurrentUser,
  getHrDashboard,
  getHrStudents,
  getHrJobs,
  createHrJob,
  toggleHrJob,
  getHrFreelanceProposals,
  updateProposalStatus,
  completeProposalPayout,
  getHrFreelanceProjects,
  createHrFreelanceProject,
  getDegrees,
  createDegree,
  toggleDegree,
  deleteDegree,
  getHrDegreeEnrollments,
  updateDegreeEnrollmentStatus,
  getHrScheduledInterviews,
  scheduleHrInterview,
  updateHrScheduledInterview,
} from './services/api';

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState(null);

  // Login states
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Portal Navigation
  const [activeTab, setActiveTab] = useState('dashboard');
  const [toast, setToast] = useState(null);

  // Data States
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState('');

  const [jobs, setJobs] = useState([]);
  const [showJobForm, setShowJobForm] = useState(false);
  const [jobForm, setJobForm] = useState({
    title: '',
    company_name: '',
    company_logo_url: '',
    location: 'Remote / India',
    work_mode: 'remote',
    employment_type: 'full_time',
    salary_min: '',
    salary_max: '',
    experience_min: '0',
    experience_max: '',
    required_skills: '',
    description: '',
    application_url: '',
  });

  const [proposals, setProposals] = useState([]);

  const [utrMap, setUtrMap] = useState({});

  const [freelanceProjects, setFreelanceProjects] = useState([]);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [projectForm, setProjectForm] = useState({
    title: '',
    client_name: '',
    pricing_type: 'Fixed Price',
    work_mode: 'Remote',
    rate_label: '₹15,000 fixed',
    budget_label: '₹15k - ₹25k',
    est_time_label: 'Est. 7 - 14 days',
    skills: '',
    description: '',
  });

  const [degrees, setDegrees] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [showDegreeForm, setShowDegreeForm] = useState(false);
  const [scheduledInterviews, setScheduledInterviews] = useState([]);
  const [showInterviewForm, setShowInterviewForm] = useState(false);
  const [interviewForm, setInterviewForm] = useState({
    candidate_email: '',
    company_name: '',
    role_title: '',
    location: '',
    scheduled_date: '20 May 2026',
    scheduled_time: '11:00 AM IST',
    round_type: 'Technical',
    duration_mins: 45,
    interviewer_name: '',
    interviewer_role: 'Hiring Panel',
    meeting_url: 'https://meet.google.com/',
    notes: 'Join 5 mins early via Laptop/Desktop browser with working mic & camera.',
    send_as_invite: true,
  });

  const [degreeForm, setDegreeForm] = useState({
    title: '',
    category: 'B.Tech',
    university: '',
    duration: '3 Years',
    level: 'UG Degree',
    price_label: '₹25,000',
    price_per: '/ Sem',
    total_fees_label: 'Total Fees: ₹1,50,000',
    installment_amount: 25000,
    short_desc: '',
    eligibility: '10+2 or equivalent from a recognized board.',
    specializations: '',
    highlights: 'Live interactive classes, Industry mentorship, Placement support',
  });

  const notify = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const checkAuth = async () => {
    const token = localStorage.getItem('hr_access_token');
    if (!token) {
      setAuthLoading(false);
      return;
    }
    try {
      const dashRes = await getHrDashboard();
      setUser({
        email: dashRes.data.email,
        role: dashRes.data.role,
      });
      setStats(dashRes.data.stats);
    } catch (err) {
      localStorage.removeItem('hr_access_token');
      setUser(null);
      if (err?.response?.status === 403) {
        setAuthError('Access denied: Is email par HR ya Recruiter role assigned nahi hai.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const loadTabData = async (tab = activeTab) => {
    try {
      if (tab === 'dashboard') {
        const res = await getHrDashboard();
        setStats(res.data.stats);
      } else if (tab === 'students') {
        const res = await getHrStudents({
          search: studentSearch || undefined,
          skill: skillFilter || undefined,
        });
        setStudents(res.data.items || []);
      } else if (tab === 'jobs') {
        const res = await getHrJobs();
        setJobs(res.data.items || []);
      } else if (tab === 'freelance') {
        const [propRes, projRes] = await Promise.all([
          getHrFreelanceProposals(),
          getHrFreelanceProjects(),
        ]);
        setProposals(propRes.data.items || []);
        setFreelanceProjects(projRes.data.items || []);
      } else if (tab === 'degrees') {
        const [degRes, enrRes] = await Promise.all([
          getDegrees(),
          getHrDegreeEnrollments(),
        ]);
        setDegrees(degRes.data.items || []);
        setEnrollments(enrRes.data.items || []);
      } else if (tab === 'interviews') {
        const res = await getHrScheduledInterviews();
        setScheduledInterviews(res.data.items || []);
      }
    } catch (err) {
      notify(err?.response?.data?.detail || 'Data load failed', 'error');
    }
  };

  useEffect(() => {
    if (user) {
      loadTabData(activeTab);
    }
  }, [user, activeTab]);

  // Auth Handlers
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!email.trim()) return;
    try {
      setLoginLoading(true);
      await sendOtp(email.trim().toLowerCase());
      setOtpSent(true);
    } catch (err) {
      setAuthError(err?.response?.data?.detail || 'OTP bhejne mein error aaya.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      setLoginLoading(true);
      const res = await verifyOtp(email.trim().toLowerCase(), otp.trim());
      const token = res.data?.access_token;
      if (!token) throw new Error('Token missing');
      localStorage.setItem('hr_access_token', token);
      await checkAuth();
    } catch (err) {
      setAuthError(err?.response?.data?.detail || 'Invalid OTP ya HR access nahi hai.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('hr_access_token');
    setUser(null);
    setOtpSent(false);
    setOtp('');
  };

  // Job Create
  const handleCreateJob = async (e) => {
    e.preventDefault();
    const rawUrl = jobForm.application_url.trim();
      const normalizedUrl = rawUrl
        ? /^https?:\/\//i.test(rawUrl)
          ? rawUrl
          : `https://${rawUrl}`
        : 'https://rojgarx.app/jobs';
    try {
      await createHrJob({
        ...jobForm,
        company_logo_url: jobForm.company_logo_url.trim() || null,
        salary_min: jobForm.salary_min ? Number(jobForm.salary_min) : null,
        salary_max: jobForm.salary_max ? Number(jobForm.salary_max) : null,
        experience_min: jobForm.experience_min !== '' ? Number(jobForm.experience_min) : 0,
        experience_max: jobForm.experience_max !== '' ? Number(jobForm.experience_max) : null,
        application_url: normalizedUrl,
        required_skills: jobForm.required_skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      notify('New job published! Student app mein live ho gayi hai.');
      setShowJobForm(false);
      setJobForm({
        title: '',
        company_name: '',
        company_logo_url: '',
        location: 'Remote / India',
        work_mode: 'remote',
        employment_type: 'full_time',
        salary_min: '',
        salary_max: '',
        experience_min: '0',
        experience_max: '',
        required_skills: '',
        description: '',
        application_url: '',
      });
      loadTabData('jobs');
    } catch (err) {
      notify(err?.response?.data?.detail || 'Job post failed', 'error');
    }
  };

  const handleToggleJob = async (id) => {
    try {
      await toggleHrJob(id);
      notify('Job status updated');
      loadTabData('jobs');
    } catch (err) {
      notify('Failed to update job', 'error');
    }
  };

  // Proposal Status
  const handleProposalAction = async (id, status) => {
    try {
      await updateProposalStatus(id, status);
      notify(`Proposal marked as ${status} & student notified!`);
      loadTabData('freelance');
    } catch (err) {
      notify('Failed to update proposal', 'error');
    }
  };

  const handleReleasePayout = async (id) => {
    try {
      await completeProposalPayout(id, utrMap[id] || '');
      notify('Work approved & payout released to student!');
      loadTabData('freelance');
    } catch (err) {
      notify(err?.response?.data?.detail || 'Failed to release payout', 'error');
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      await createHrFreelanceProject({
        ...projectForm,
        skills: projectForm.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      notify('Freelance project published! Student app mein live ho gaya hai.');
      setShowProjectForm(false);
      setProjectForm({
        title: '',
        client_name: '',
        pricing_type: 'Fixed Price',
        work_mode: 'Remote',
        rate_label: '₹15,000 fixed',
        budget_label: '₹15k - ₹25k',
        est_time_label: 'Est. 7 - 14 days',
        skills: '',
        description: '',
      });
      loadTabData('freelance');
    } catch (err) {
      notify(err?.response?.data?.detail || 'Project post failed', 'error');
    }
  };

  // Degree Create
  const handleCreateDegree = async (e) => {
    e.preventDefault();
    try {
      await createDegree({
        ...degreeForm,
        installment_amount: Number(degreeForm.installment_amount) || 0,
        specializations: degreeForm.specializations
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        highlights: degreeForm.highlights
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      notify('University degree published! Student app ke Degree tab mein live hai.');
      setShowDegreeForm(false);
      loadTabData('degrees');
    } catch (err) {
      notify(err?.response?.data?.detail || 'Degree publish failed', 'error');
    }
  };

  const handleEnrollmentAction = async (id, status) => {
    try {
      await updateDegreeEnrollmentStatus(id, status);
      notify(`Enrollment updated to ${status} & student notified!`);
      loadTabData('degrees');
    } catch (err) {
      notify('Failed to update enrollment', 'error');
    }
  };

  const handleToggleDegree = async (id) => {
    try {
      await toggleDegree(id);
      notify('Degree status updated');
      loadTabData('degrees');
    } catch (err) {
      notify('Failed to update degree', 'error');
    }
  };

  const handleDeleteDegree = async (id) => {
    try {
      await deleteDegree(id);
      notify('Degree removed');
      loadTabData('degrees');
    } catch (err) {
      notify(err?.response?.data?.detail || 'Failed to delete degree', 'error');
    }
  };

  // Scheduled Interviews Handlers
  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    if (!interviewForm.meeting_url.includes('meet.google.com')) {
      notify('Valid Google Meet link daalo (https://meet.google.com/...)', 'error');
      return;
    }
    try {
      await scheduleHrInterview({
        ...interviewForm,
        duration_mins: Number(interviewForm.duration_mins) || 45,
      });
      notify('Interview scheduled! Candidate ko app mein notification bhej di gayi hai.');
      setShowInterviewForm(false);
      setInterviewForm((prev) => ({
        ...prev,
        candidate_email: '',
        role_title: '',
        meeting_url: 'https://meet.google.com/',
      }));
      loadTabData('interviews');
    } catch (err) {
      notify(err?.response?.data?.detail || 'Interview schedule failed', 'error');
    }
  };

  const handleUpdateInterviewStatus = async (id, tab_status, score_out_of_five = null) => {
    try {
      await updateHrScheduledInterview(id, {
        tab_status,
        ...(score_out_of_five !== null ? { score_out_of_five } : {}),
      });
      notify(`Interview marked as ${tab_status} & candidate notified!`);
      loadTabData('interviews');
    } catch (err) {
      notify(err?.response?.data?.detail || 'Failed to update interview', 'error');
    }
  };

  const openScheduleForStudent = (studentEmail) => {
    setInterviewForm((prev) => ({ ...prev, candidate_email: studentEmail }));
    setShowInterviewForm(true);
    setActiveTab('interviews');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#050B14] flex items-center justify-center text-slate-300">
        Loading RojgarX Portal...
      </div>
    );
  }

  // LOGIN SCREEN
  if (!user) {
    return (
      <div className="min-h-screen bg-[#050B14] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#0E1629] border border-[#1E293B] rounded-2xl p-8 shadow-2xl">
          <div className="mb-6">
            <h1 className="text-3xl font-black text-white tracking-tight">
              Rojgar<span className="text-[#FF6B00]">X</span>
            </h1>
            <p className="text-xs uppercase tracking-widest text-slate-400 mt-1 font-semibold">
              HR &amp; Recruiter Command Portal
            </p>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
              {authError}
            </div>
          )}

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Official HR / Recruiter Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hr@company.com"
                  className="w-full bg-[#050B14] border border-[#1E293B] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-[#FF6B00] hover:bg-[#e56000] text-white font-bold py-3 rounded-xl text-sm transition"
              >
                {loginLoading ? 'Sending OTP...' : 'Send Login OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <p className="text-xs text-slate-400">
                Enter the 6-digit OTP sent to <span className="text-white font-semibold">{email}</span>
              </p>
              <input
                type="text"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                className="w-full bg-[#050B14] border border-[#1E293B] rounded-xl px-4 py-3 text-center tracking-[0.5em] text-lg font-bold text-white focus:outline-none focus:border-[#FF6B00]"
              />
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-[#FF6B00] hover:bg-[#e56000] text-white font-bold py-3 rounded-xl text-sm transition"
              >
                {loginLoading ? 'Verifying...' : 'Verify & Open Portal'}
              </button>
              <button
                type="button"
                onClick={() => setOtpSent(false)}
                className="w-full text-xs text-slate-400 hover:text-white"
              >
                Change Email
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'Students Talent', icon: Users },
    { id: 'jobs', label: 'Jobs & Hiring', icon: Briefcase },
    { id: 'interviews', label: 'Interviews (Meet)', icon: Video },
    { id: 'freelance', label: 'Freelance Bids', icon: Laptop },
    { id: 'degrees', label: 'Degrees & Universities', icon: GraduationCap },
  ];

  return (
    <div className="min-h-screen bg-[#050B14] text-slate-100 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-[#0E1629] border-r border-[#1E293B] flex flex-col justify-between p-5">
        <div>
          <div className="mb-8">
            <div className="text-2xl font-black text-white">
              Rojgar<span className="text-[#FF6B00]">X</span>
            </div>
            <div className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#FF6B00]/15 text-[#FF6B00] border border-[#FF6B00]/30">
              <Sparkles size={11} /> {user.role} Portal
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    active
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-slate-400 hover:text-white hover:bg-[#1E293B]/60'
                  }`}
                >
                  <Icon size={17} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#1E293B]">
          <p className="text-xs text-slate-400 truncate mb-3">{user.email}</p>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#050B14] border border-[#1E293B] text-xs font-semibold text-slate-300 hover:text-red-400"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        {toast && (
          <div
            className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl border text-xs font-semibold shadow-xl ${
              toast.type === 'error'
                ? 'bg-red-950/90 border-red-500/40 text-red-200'
                : 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {toast.msg}
          </div>
        )}

        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && stats && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-extrabold text-white">Portal Overview</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Real-time sync with RojgarX Student Mobile App
                </p>
              </div>
              <button
                onClick={() => loadTabData('dashboard')}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0E1629] border border-[#1E293B] text-xs font-semibold text-slate-300 hover:text-white"
              >
                <RefreshCw size={14} /> Refresh
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { label: 'Registered Students', value: stats.total_students },
                { label: 'Active Jobs Live', value: stats.active_jobs },
                { label: 'Open Freelance Projects', value: stats.open_freelance_projects },
                { label: 'Pending Freelance Bids', value: stats.pending_proposals },
                { label: 'Active Online Degrees', value: stats.active_degrees },
                { label: 'Degree Enrollment Leads', value: stats.degree_enrollments },
              ].map((card) => (
                <div
                  key={card.label}
                  className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-5"
                >
                  <p className="text-xs text-slate-400 font-medium">{card.label}</p>
                  <p className="text-3xl font-black text-white mt-2">{card.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: STUDENTS */}
        {activeTab === 'students' && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-extrabold text-white">Student Talent Directory</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Browse verified student profiles, skills, and portfolios
                </p>
              </div>

              <div className="flex gap-2">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search name, email, city..."
                    className="bg-[#0E1629] border border-[#1E293B] rounded-xl pl-9 pr-3 py-2 text-xs text-white"
                  />
                </div>
                <input
                  value={skillFilter}
                  onChange={(e) => setSkillFilter(e.target.value)}
                  placeholder="Filter skill (e.g. React)"
                  className="bg-[#0E1629] border border-[#1E293B] rounded-xl px-3 py-2 text-xs text-white"
                />
                <button
                  onClick={() => loadTabData('students')}
                  className="px-4 py-2 rounded-xl bg-[#FF6B00] text-xs font-bold text-white"
                >
                  Search
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {students.map((st) => (
                <div
                  key={st.id}
                  className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-base font-bold text-white">
                          {st.full_name || 'Unnamed Student'}
                        </h3>
                        <p className="text-xs text-slate-400">{st.email}</p>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                          st.onboarding_completed
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        {st.onboarding_completed ? 'Profile Complete' : 'Onboarding'}
                      </span>
                    </div>

                    {st.headline && (
                      <p className="text-xs text-slate-300 mt-2">{st.headline}</p>
                    )}

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {(st.skills || []).map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 rounded-md bg-[#1E293B] text-[11px] text-slate-300"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-[#1E293B] text-xs">
                    <div className="flex gap-3">
                    {st.github_url && (
                      <a href={st.github_url} target="_blank" rel="noreferrer" className="text-[#FF6B00] flex items-center gap-1">
                        GitHub <ExternalLink size={11} />
                      </a>
                    )}
                    {st.linkedin_url && (
                      <a href={st.linkedin_url} target="_blank" rel="noreferrer" className="text-[#FF6B00] flex items-center gap-1">
                        LinkedIn <ExternalLink size={11} />
                      </a>
                    )}
                    {st.portfolio_url && (
                      <a href={st.portfolio_url} target="_blank" rel="noreferrer" className="text-[#FF6B00] flex items-center gap-1">
                        Portfolio <ExternalLink size={11} />
                      </a>
                    )}
                    </div>
                    <button
                      type="button"
                      onClick={() => openScheduleForStudent(st.email)}
                      className="px-2.5 py-1 rounded-lg bg-[#FF6B00]/15 border border-[#FF6B00]/40 text-[#FF6B00] font-bold hover:bg-[#FF6B00] hover:text-white transition"
                    >
                      + Schedule Meet
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: JOBS */}
        {activeTab === 'jobs' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-extrabold text-white">Jobs &amp; Hiring</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Post openings that appear directly on student Home &amp; Jobs screens
                </p>
              </div>
              <button
                onClick={() => setShowJobForm((p) => !p)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6B00] text-xs font-bold text-white"
              >
                <Plus size={15} /> {showJobForm ? 'Close Form' : 'Post New Job'}
              </button>
            </div>

            {showJobForm && (
              <form
                onSubmit={handleCreateJob}
                className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-5 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                <input
                  required
                  placeholder="Job Title (e.g. Generative AI Developer)"
                  value={jobForm.title}
                  onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  required
                  placeholder="Company Name (e.g. DiGrows)"
                  value={jobForm.company_name}
                  onChange={(e) => setJobForm({ ...jobForm, company_name: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  placeholder="Company Logo URL (e.g. https://digrows.ai/logo.png)"
                  value={jobForm.company_logo_url}
                  onChange={(e) => setJobForm({ ...jobForm, company_logo_url: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Job / Apply URL (e.g. https://company.com/careers/role-id)"
                  value={jobForm.application_url}
                  onChange={(e) => setJobForm({ ...jobForm, application_url: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  placeholder="Location (e.g. Remote / India)"
                  value={jobForm.location}
                  onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={jobForm.work_mode}
                    onChange={(e) => setJobForm({ ...jobForm, work_mode: e.target.value })}
                    className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                  >
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">On-site</option>
                  </select>
                  <select
                    value={jobForm.employment_type}
                    onChange={(e) => setJobForm({ ...jobForm, employment_type: e.target.value })}
                    className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                  >
                    <option value="full_time">Full Time</option>
                    <option value="part_time">Part Time</option>
                    <option value="internship">Internship</option>
                    <option value="contract">Contract</option>
                  </select>
                </div>
                <input
                  type="number"
                  placeholder="Min Salary (INR e.g. 600000)"
                  value={jobForm.salary_min}
                  onChange={(e) => setJobForm({ ...jobForm, salary_min: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="number"
                  placeholder="Max Salary (INR e.g. 1200000)"
                  value={jobForm.salary_max}
                  onChange={(e) => setJobForm({ ...jobForm, salary_max: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Min Experience (Years e.g. 0)"
                  value={jobForm.experience_min}
                  onChange={(e) => setJobForm({ ...jobForm, experience_min: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Max Experience (Years e.g. 2)"
                  value={jobForm.experience_max}
                  onChange={(e) => setJobForm({ ...jobForm, experience_max: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  placeholder="Required Skills (comma separated: Python, FastAPI, LangChain)"
                  value={jobForm.required_skills}
                  onChange={(e) => setJobForm({ ...jobForm, required_skills: e.target.value })}
                  className="md:col-span-2 bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Role description & responsibilities..."
                  value={jobForm.description}
                  onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                  className="md:col-span-2 bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <button
                  type="submit"
                  className="md:col-span-2 bg-[#FF6B00] py-2.5 rounded-xl text-xs font-bold text-white"
                >
                  Publish Job to Student App
                </button>
              </form>
            )}

            <div className="space-y-3">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-4 flex items-center justify-between"
                >
                  <div>
                    <h3 className="text-sm font-bold text-white">{job.title}</h3>
                    <p className="text-xs text-slate-400">
                      {job.company_name} • {job.location || 'India'} • {job.work_mode}
                    </p>
                  </div>
                  <button
                    onClick={() => handleToggleJob(job.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      job.is_active
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {job.is_active ? 'Active (Click to Pause)' : 'Paused (Click to Activate)'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}


        {/* TAB: INTERVIEWS (GOOGLE MEET) */}
        {activeTab === 'interviews' && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-extrabold text-white">
                  Scheduled Interviews (Google Meet)
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Schedule live interviews — candidate gets instant app notification &amp; Laptop-only Google Meet link
                </p>
              </div>
              <button
                onClick={() => setShowInterviewForm((p) => !p)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6B00] text-xs font-bold text-white"
              >
                <Plus size={15} /> {showInterviewForm ? 'Close Form' : 'Schedule Interview'}
              </button>
            </div>

            {showInterviewForm && (
              <form
                onSubmit={handleScheduleInterview}
                className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-5 mb-6 grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                <input
                  type="email"
                  required
                  placeholder="Candidate Registered Email *"
                  value={interviewForm.candidate_email}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, candidate_email: e.target.value })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  required
                  placeholder="Company Name (e.g. Google / DiGrows) *"
                  value={interviewForm.company_name}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, company_name: e.target.value })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  required
                  placeholder="Job Role (e.g. Backend Developer) *"
                  value={interviewForm.role_title}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, role_title: e.target.value })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  required
                  placeholder="Location / Mode (e.g. Remote, Bengaluru, Hybrid) *"
                  value={interviewForm.location}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, location: e.target.value })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />

                <select
                  value={interviewForm.round_type}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, round_type: e.target.value })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                >
                  <option value="Technical">Technical Round</option>
                  <option value="HR">HR Round</option>
                  <option value="Managerial">Managerial Round</option>
                  <option value="Screening">Screening Round</option>
                </select>
                <input
                  required
                  placeholder="Date (e.g. 20 May 2026) *"
                  value={interviewForm.scheduled_date}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, scheduled_date: e.target.value })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  required
                  placeholder="Time (e.g. 11:00 AM IST) *"
                  value={interviewForm.scheduled_time}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, scheduled_time: e.target.value })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />

                <input
                  required
                  placeholder="Interviewer Name (e.g. Rohit Sharma) *"
                  value={interviewForm.interviewer_name}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, interviewer_name: e.target.value })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  placeholder="Interviewer Role (e.g. Senior Engineer)"
                  value={interviewForm.interviewer_role}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, interviewer_role: e.target.value })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="number"
                  min={15}
                  max={180}
                  placeholder="Duration in mins (e.g. 45)"
                  value={interviewForm.duration_mins}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, duration_mins: e.target.value })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />

                <input
                  required
                  placeholder="Google Meet Link (https://meet.google.com/xxx-xxxx-xxx) *"
                  value={interviewForm.meeting_url}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, meeting_url: e.target.value })
                  }
                  className="md:col-span-2 bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <select
                  value={interviewForm.send_as_invite ? 'invite' : 'direct'}
                  onChange={(e) =>
                    setInterviewForm({
                      ...interviewForm,
                      send_as_invite: e.target.value === 'invite',
                    })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                >
                  <option value="invite">Send as Invite (Candidate Accepts)</option>
                  <option value="direct">Direct Upcoming (Auto-Confirmed)</option>
                </select>

                <input
                  placeholder="Instructions / Notes for Candidate"
                  value={interviewForm.notes}
                  onChange={(e) =>
                    setInterviewForm({ ...interviewForm, notes: e.target.value })
                  }
                  className="md:col-span-3 bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />

                <button
                  type="submit"
                  className="md:col-span-3 bg-[#FF6B00] py-2.5 rounded-xl text-xs font-bold text-white"
                >
                  Schedule Interview &amp; Notify Candidate
                </button>
              </form>
            )}

            <div className="space-y-3">
              {scheduledInterviews.length === 0 ? (
                <div className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-6 text-xs text-slate-400">
                  No interviews scheduled yet. Click &quot;Schedule Interview&quot; above to send a Google Meet invite to any candidate.
                </div>
              ) : (
                scheduledInterviews.map((item) => (
                  <div
                    key={item.id}
                    className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#FF6B00]/15 text-[#FF6B00]">
                          {item.round}
                        </span>
                        <span className="text-xs font-bold text-slate-300">
                          {item.company} • {item.role} • {item.location}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white">
                        {item.candidateName}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          ({item.candidateEmail})
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400 flex items-center gap-2">
                        <Calendar size={12} /> {item.date} at {item.time} ({item.duration}) • Panel: {item.interviewer}
                      </p>
                      <p className="text-xs text-sky-400 font-mono">{item.meetingUrl}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-lg bg-[#050B14] border border-[#1E293B] text-slate-200">
                        {item.status}
                      </span>

                      <a
                        href={item.meetingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-500/30 text-sky-300 text-xs font-bold flex items-center gap-1"
                      >
                        <Video size={13} /> Join Meet
                      </a>

                      {item.tab !== 'Completed' && item.tab !== 'Cancelled' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUpdateInterviewStatus(item.id, 'Completed', 4.5)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold flex items-center gap-1"
                          >
                            <CheckCircle2 size={13} /> Mark Completed
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateInterviewStatus(item.id, 'Cancelled')}
                            className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-300 text-xs font-bold flex items-center gap-1"
                          >
                            <XCircle size={13} /> Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 4: FREELANCE PROJECTS & BIDS */}
        {activeTab === 'freelance' && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-extrabold text-white">Freelance Projects &amp; Bids</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Post freelance gigs &amp; review student bids — accepting/shortlisting notifies the student in the app
                </p>
              </div>
              <button
                onClick={() => setShowProjectForm((p) => !p)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6B00] text-xs font-bold text-white"
              >
                <Plus size={15} /> {showProjectForm ? 'Close Form' : 'Post Freelance Project'}
              </button>
            </div>

            {showProjectForm && (
              <form
                onSubmit={handleCreateProject}
                className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-5 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                <input
                  required
                  placeholder="Project Title (e.g. Build React Native Dashboard)"
                  value={projectForm.title}
                  onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  required
                  placeholder="Client / Company Name"
                  value={projectForm.client_name}
                  onChange={(e) => setProjectForm({ ...projectForm, client_name: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  placeholder="Rate Label (e.g. ₹15,000 fixed or ₹800/hr)"
                  value={projectForm.rate_label}
                  onChange={(e) => setProjectForm({ ...projectForm, rate_label: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  placeholder="Budget Label (e.g. ₹15k - ₹25k)"
                  value={projectForm.budget_label}
                  onChange={(e) => setProjectForm({ ...projectForm, budget_label: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <select
                  value={projectForm.pricing_type}
                  onChange={(e) => setProjectForm({ ...projectForm, pricing_type: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                >
                  <option value="Fixed Price">Fixed Price</option>
                  <option value="Hourly">Hourly</option>
                </select>
                <select
                  value={projectForm.work_mode}
                  onChange={(e) => setProjectForm({ ...projectForm, work_mode: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                >
                  <option value="Remote">Remote</option>
                  <option value="Part Time">Part Time</option>
                  <option value="On-site">On-site</option>
                </select>

                <input
                  placeholder="Timeline (e.g. Est. 7 - 14 days)"
                  value={projectForm.est_time_label}
                  onChange={(e) => setProjectForm({ ...projectForm, est_time_label: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                
                <input
                  placeholder="Skills (comma separated: React Native, FastAPI, PostgreSQL)"
                  value={projectForm.skills}
                  onChange={(e) => setProjectForm({ ...projectForm, skills: e.target.value })}
                  className="md:col-span-2 bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <textarea
                  rows={3}
                  placeholder="Project deliverables & scope..."
                  value={projectForm.description}
                  onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                  className="md:col-span-2 bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <button
                  type="submit"
                  className="md:col-span-2 bg-[#FF6B00] py-2.5 rounded-xl text-xs font-bold text-white"
                >
                  Publish Freelance Project
                </button>
              </form>
            )}

            <h3 className="text-sm font-bold text-slate-300 mb-3">
              Student Proposals / Bids ({proposals.length})
            </h3>
            {proposals.length === 0 ? (
              <div className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-6 text-xs text-slate-400 mb-8">
                No student has bid on the freelance project yet. Once a student places a bid via the app, it will appear here.
              </div>
            ) : (
              <div className="space-y-3 mb-8">
                {proposals.map((prop) => {
                  const cleanPhone = (prop.freelancer_phone || '').replace(/\D/g, '');
                  const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
                  const waText = encodeURIComponent(
                    `Hi ${prop.freelancer_name}, regarding your proposal for "${prop.project_title}" on RojgarX.`
                  );

                  return (
                    <div
                      key={prop.id}
                      className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-5 flex flex-col gap-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#FF6B00]/15 text-[#FF6B00]">
                            {prop.project_title}
                          </span>

                          <h3 className="text-base font-bold text-white">
                            {prop.freelancer_name}{' '}
                            <span className="text-xs font-normal text-slate-400">
                              ({prop.freelancer_email})
                            </span>
                          </h3>

                          {(prop.freelancer_headline || prop.freelancer_location) && (
                            <p className="text-xs text-slate-400">
                              {[prop.freelancer_headline, prop.freelancer_location]
                                .filter(Boolean)
                                .join(' • ')}
                            </p>
                          )}

                          <p className="text-xs text-slate-300">
                            Bid: <strong className="text-white">{prop.bid_amount}</strong> • Delivery:{' '}
                            {prop.delivery_days || 'N/A'} days
                            {prop.freelancer_phone ? ` • Phone: ${prop.freelancer_phone}` : ''}
                          </p>

                          {prop.proposal_note && (
                            <p className="text-xs text-slate-400 bg-[#050B14] border border-[#1E293B] rounded-xl px-3 py-2">
                              "{prop.proposal_note}"
                            </p>
                          )}

                          {/* Skills & Profile Links */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {(prop.skills || []).slice(0, 6).map((sk) => (
                              <span
                                key={sk}
                                className="px-2 py-0.5 rounded-md bg-[#1E293B] text-[10px] text-slate-300"
                              >
                                {sk}
                              </span>
                            ))}
                            {prop.github_url && (
                              <a
                                href={prop.github_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[11px] text-[#FF6B00] hover:underline ml-1"
                              >
                                GitHub ↗
                              </a>
                            )}
                            {prop.linkedin_url && (
                              <a
                                href={prop.linkedin_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[11px] text-[#FF6B00] hover:underline ml-1"
                              >
                                LinkedIn ↗
                              </a>
                            )}
                            {prop.portfolio_url && (
                              <a
                                href={prop.portfolio_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[11px] text-[#FF6B00] hover:underline ml-1"
                              >
                                Portfolio ↗
                              </a>
                            )}
                          </div>

                          {/* Deliverable & UPI Info */}
                          {prop.deliverable_url && (
                            <p className="text-xs text-emerald-400 pt-1">
                              Submitted Work:{' '}
                              <a
                                href={prop.deliverable_url}
                                target="_blank"
                                rel="noreferrer"
                                className="underline font-semibold"
                              >
                                {prop.deliverable_url}
                              </a>
                              {prop.deliverable_note ? ` — ${prop.deliverable_note}` : ''}
                            </p>
                          )}

                          {prop.upi_id && (
                            <p className="text-xs text-amber-300">
                              Student UPI ID: <strong className="font-mono">{prop.upi_id}</strong>
                            </p>
                          )}

                          {prop.payout_utr && (
                            <p className="text-xs text-emerald-300">
                              Paid Ref / UTR: <strong className="font-mono">{prop.payout_utr}</strong>
                            </p>
                          )}
                        </div>

                        {/* Right Side Actions */}
                        <div className="flex flex-col items-end gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {waPhone && (
                              <a
                                href={`https://wa.me/${waPhone}?text=${waText}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold"
                              >
                                WhatsApp Student
                              </a>
                            )}
                            {prop.freelancer_email && (
                              <a
                                href={`mailto:${prop.freelancer_email}?subject=${encodeURIComponent(
                                  `RojgarX Project: ${prop.project_title}`
                                )}`}
                                className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-bold"
                              >
                                Email
                              </a>
                            )}
                            <span
                              className={`text-xs font-bold uppercase px-2.5 py-1 rounded-lg border ${
                                prop.status === 'paid'
                                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                  : 'bg-[#050B14] border-[#1E293B] text-slate-200'
                              }`}
                            >
                              {prop.status}
                            </span>
                          </div>

                          {(prop.status === 'submitted' || prop.status === 'shortlisted') && (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleProposalAction(prop.id, 'shortlisted')}
                                className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-bold"
                              >
                                Shortlist
                              </button>
                              <button
                                onClick={() => handleProposalAction(prop.id, 'accepted')}
                                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold flex items-center gap-1"
                              >
                                <CheckCircle2 size={13} /> Accept
                              </button>
                              <button
                                onClick={() => handleProposalAction(prop.id, 'rejected')}
                                className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-300 text-xs font-bold flex items-center gap-1"
                              >
                                <XCircle size={13} /> Reject
                              </button>
                            </div>
                          )}

                          {(prop.status === 'accepted' || prop.status === 'delivered') && (
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <input
                                type="text"
                                placeholder="Enter UPI / Bank UTR No."
                                value={utrMap[prop.id] || ''}
                                onChange={(e) =>
                                  setUtrMap({ ...utrMap, [prop.id]: e.target.value })
                                }
                                className="bg-[#050B14] border border-[#1E293B] rounded-lg px-3 py-1.5 text-xs text-white w-48"
                              />
                              <button
                                onClick={() => handleReleasePayout(prop.id)}
                                className="px-3.5 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#e56000] text-white text-xs font-bold"
                              >
                                Approve &amp; Release Payout
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <h3 className="text-sm font-bold text-slate-300 mb-3">
              Active Freelance Projects ({freelanceProjects.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {freelanceProjects.map((proj) => (
                <div key={proj.id} className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-white">{proj.title}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {proj.client_name} • {proj.work_mode} • {proj.pricing_type}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs font-extrabold text-[#FF6B00]">{proj.rate_label}</span>
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                          proj.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : proj.status === 'in_progress'
                            ? 'bg-amber-500/15 text-amber-400'
                            : 'bg-sky-500/15 text-sky-400'
                        }`}
                      >
                        {proj.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">
                    Budget: {proj.budget_label} • {proj.est_time_label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: DEGREES & UNIVERSITIES */}
        {activeTab === 'degrees' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-extrabold text-white">Degrees &amp; Universities</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Add online degrees for student DegreeScreen &amp; manage enrollment leads
                </p>
              </div>
              <button
                onClick={() => setShowDegreeForm((p) => !p)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6B00] text-xs font-bold text-white"
              >
                <Plus size={15} /> {showDegreeForm ? 'Close Form' : 'Add University Degree'}
              </button>
            </div>

            {showDegreeForm && (
              <form
                onSubmit={handleCreateDegree}
                className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-5 mb-6 grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                <input
                  required
                  placeholder="Degree Title (e.g. Online B.Tech / Online MBA)"
                  value={degreeForm.title}
                  onChange={(e) => setDegreeForm({ ...degreeForm, title: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <select
                  value={degreeForm.category}
                  onChange={(e) => setDegreeForm({ ...degreeForm, category: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                >
                  {['B.Tech', 'MBA', 'BCA', 'BBA', 'MCA', 'M.Tech', 'Diploma'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={degreeForm.level}
                  onChange={(e) => setDegreeForm({ ...degreeForm, level: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                >
                  <option value="UG Degree">UG Degree</option>
                  <option value="PG Degree">PG Degree</option>
                  <option value="Diploma / Certification">Diploma / Certification</option>
                </select>

                <input
                  required
                  placeholder="University Name (e.g. Amity University Online)"
                  value={degreeForm.university}
                  onChange={(e) => setDegreeForm({ ...degreeForm, university: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  required
                  placeholder="Duration (e.g. 3 Years / 2 Years)"
                  value={degreeForm.duration}
                  onChange={(e) => setDegreeForm({ ...degreeForm, duration: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  required
                  placeholder="Per Sem / Year Fee Label (e.g. ₹25,000)"
                  value={degreeForm.price_label}
                  onChange={(e) => setDegreeForm({ ...degreeForm, price_label: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />

                <select
                  value={degreeForm.price_per}
                  onChange={(e) => setDegreeForm({ ...degreeForm, price_per: e.target.value })}
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                >
                  <option value="/ Sem">/ Sem</option>
                  <option value="/ Year">/ Year</option>
                  <option value="Total">Total</option>
                </select>
                <input
                  type="number"
                  required
                  placeholder="Installment Amount in INR (e.g. 25000)"
                  value={degreeForm.installment_amount}
                  onChange={(e) =>
                    setDegreeForm({ ...degreeForm, installment_amount: e.target.value })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  required
                  placeholder="Total Fees Label (e.g. Total Fees: ₹1,50,000)"
                  value={degreeForm.total_fees_label}
                  onChange={(e) =>
                    setDegreeForm({ ...degreeForm, total_fees_label: e.target.value })
                  }
                  className="bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />

                <input
                  required
                  placeholder="Eligibility (e.g. 10+2 with 50% or Graduation for PG)"
                  value={degreeForm.eligibility}
                  onChange={(e) => setDegreeForm({ ...degreeForm, eligibility: e.target.value })}
                  className="md:col-span-3 bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  required
                  placeholder="Short Description"
                  value={degreeForm.short_desc}
                  onChange={(e) => setDegreeForm({ ...degreeForm, short_desc: e.target.value })}
                  className="md:col-span-3 bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  placeholder="Specializations (comma separated: AI & ML, CSE, Data Science)"
                  value={degreeForm.specializations}
                  onChange={(e) =>
                    setDegreeForm({ ...degreeForm, specializations: e.target.value })
                  }
                  className="md:col-span-3 bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  placeholder="Highlights (comma separated: UGC-DEB Approved, Live Classes, Placement Support)"
                  value={degreeForm.highlights}
                  onChange={(e) => setDegreeForm({ ...degreeForm, highlights: e.target.value })}
                  className="md:col-span-3 bg-[#050B14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <button
                  type="submit"
                  className="md:col-span-3 bg-[#FF6B00] py-2.5 rounded-xl text-xs font-bold text-white"
                >
                  Publish Degree to Student App
                </button>
              </form>
            )}

            <h3 className="text-sm font-bold text-slate-300 mb-3">
              Published Degrees ({degrees.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {degrees.map((d) => (
                <div
                  key={d.id}
                  className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#FF6B00]/15 text-[#FF6B00]">
                        {d.category} • {d.level || 'Degree'}
                      </span>
                      <h4 className="text-sm font-bold text-white mt-1.5">{d.title}</h4>
                      <p className="text-xs text-slate-400">
                        {d.university} • {d.duration}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-[#FF6B00] shrink-0">
                      {d.price} <span className="text-[11px] text-slate-400">{d.pricePer}</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#1E293B]">
                    <button
                      type="button"
                      onClick={() => handleToggleDegree(d.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold ${
                        d.isActive !== false
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {d.isActive !== false ? 'Active (Click to Pause)' : 'Paused (Click to Activate)'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteDegree(d.id)}
                      title="Delete Degree"
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-bold hover:bg-red-500/20"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <h3 className="text-sm font-bold text-slate-300 mb-3">
              Student Enrollment Requests ({enrollments.length})
            </h3>
            <div className="space-y-3">
              {enrollments.map((enr) => {
                const cleanPhone = (enr.student_phone || '').replace(/\D/g, '');
                const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
                const waText = encodeURIComponent(
                  `Hi ${enr.student_name}, regarding your admission inquiry for ${enr.degree_title} (${enr.university}) on RojgarX.`
                );

                return (
                  <div
                    key={enr.id}
                    className="bg-[#0E1629] border border-[#1E293B] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <h4 className="text-sm font-bold text-white">
                        {enr.student_name}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          ({enr.student_email})
                        </span>
                      </h4>
                      <p className="text-xs text-slate-400">
                        {enr.degree_title} • {enr.university}
                        {enr.student_phone ? ` • Phone: ${enr.student_phone}` : ''}
                      </p>
                      {enr.notes && (
                        <p className="text-xs text-slate-300 mt-1">Note: {enr.notes}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {waPhone && (
                        <a
                          href={`https://wa.me/${waPhone}?text=${waText}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold"
                        >
                          WhatsApp
                        </a>
                      )}
                      <span className="text-xs font-bold uppercase px-2.5 py-1 rounded bg-[#050B14] border border-[#1E293B]">
                        {enr.status}
                      </span>
                      <button
                        onClick={() => handleEnrollmentAction(enr.id, 'applied')}
                        className="px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-300 text-xs font-bold"
                      >
                        Mark Applied
                      </button>
                      <button
                        onClick={() => handleEnrollmentAction(enr.id, 'enrolled')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold"
                      >
                        Confirm Enrolled
                      </button>
                      <button
                        onClick={() => handleEnrollmentAction(enr.id, 'rejected')}
                        className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-300 text-xs font-bold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}