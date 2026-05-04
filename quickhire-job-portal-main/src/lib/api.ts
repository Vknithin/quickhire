import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add a request interceptor to include the JWT token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

export const auth = {
    login: (email: string, password: string) => api.post('/auth/login', { email, password }),
    signup: (userData: any) => api.post('/auth/signup', userData),
    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    },
};

export const jobs = {
    list: (filters?: { q?: string; type?: string; location?: string; salaryMin?: string; salaryMax?: string }) =>
        api.get('/jobs', { params: filters }),
    get: (id: number | string) => api.get(`/jobs/${id}`),
    listByEmployer: (employerId: number | undefined) => api.get(`/jobs/employer/${employerId}`),
    create: (jobData: any) => api.post('/jobs', jobData),
    update: (id: number | string, jobData: any) => api.put(`/jobs/${id}`, jobData),
    toggleStatus: (id: number | string, status: string) => api.patch(`/jobs/${id}/status`, { status }),
    delete: (id: number | string) => api.delete(`/jobs/${id}`),
};

export const applications = {
    apply: (jobId: number | string) => api.post('/applications', { jobId }),
    getByJob: (jobId: number | string) => api.get(`/applications/job/${jobId}`),
    getByWorker: () => api.get('/applications/worker'),
    getCounts: () => api.get('/applications/counts/employer'),
    updateStatus: (id: number | string, status: string) => api.put(`/applications/${id}`, { status }),
    withdraw: (id: number | string) => api.delete(`/applications/${id}`),
};

export const profiles = {
    getFreelancers: () => api.get('/profiles/browse/freelancers'),
    get: (userId: number | undefined) => api.get(`/profiles/${userId}`),
    update: (userId: number | undefined, profileData: any) => api.put(`/profiles/${userId}`, profileData),
};

export const savedJobs = {
    list: () => api.get('/saved-jobs'),
    getIds: () => api.get('/saved-jobs/ids'),
    save: (jobId: number | string) => api.post('/saved-jobs', { jobId }),
    unsave: (jobId: number | string) => api.delete(`/saved-jobs/${jobId}`),
};

export const referrals = {
    getStats: () => api.get('/referrals/stats'),
    getPoints: () => api.get('/referrals/points'),
    getCode: () => api.get('/referrals/code'),
    getLeaderboard: () => api.get('/referrals/leaderboard'),
    getUserCount: (userId: number | string) => api.get(`/referrals/user/${userId}/count`),
};

export const courses = {
    list: (filters?: { q?: string; category?: string; difficulty?: string; mode?: string }) =>
        api.get('/courses', { params: filters }),
    get: (id: number | string) => api.get(`/courses/${id}`),
    listByEmployer: (employerId: number | undefined) => api.get(`/courses/employer/${employerId}`),
    create: (data: any) => api.post('/courses', data),
    update: (id: number | string, data: any) => api.put(`/courses/${id}`, data),
    toggleStatus: (id: number | string, status: string) => api.patch(`/courses/${id}/status`, { status }),
    delete: (id: number | string) => api.delete(`/courses/${id}`),
    enroll: (id: number | string) => api.post(`/courses/${id}/enroll`),
    unenroll: (id: number | string) => api.delete(`/courses/${id}/enroll`),
    complete: (id: number | string) => api.patch(`/courses/${id}/complete`),
    enrolled: () => api.get('/courses/enrolled'),
    completed: (userId: number | string) => api.get(`/courses/completed/${userId}`),
};

export const uploads = {
    file: (file: File) => {
        const formData = new FormData();
        formData.append('file', file);
        return api.post('/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
    },
};

export default api;
