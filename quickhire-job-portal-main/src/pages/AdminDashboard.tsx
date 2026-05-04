import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
    Users, Briefcase, GraduationCap, FileText,
    Trash2, Loader2, TrendingUp, Building2,
    UserCheck, LayoutDashboard, AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';

type Tab = 'overview' | 'users' | 'jobs' | 'courses';

interface Stats {
    totalUsers: number;
    totalCandidates: number;
    totalCompanies: number;
    totalJobs: number;
    openJobs: number;
    totalApplications: number;
    totalCourses: number;
    newUsersThisWeek: number;
}

export default function AdminDashboard() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState<Tab>('overview');
    const [stats, setStats] = useState<Stats | null>(null);
    const [users, setUsers] = useState<any[]>([]);
    const [jobs, setJobs] = useState<any[]>([]);
    const [courses, setCourses] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => { fetchStats(); }, []);
    useEffect(() => {
        if (activeTab === 'users') fetchUsers();
        else if (activeTab === 'jobs') fetchJobs();
        else if (activeTab === 'courses') fetchCourses();
    }, [activeTab]);

    const fetchStats = async () => {
        try {
            setLoading(true);
            const { data } = await api.get('/admin/stats');
            setStats(data);
        } catch { toast.error('Failed to load stats'); }
        finally { setLoading(false); }
    };

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const { data } = await api.get('/admin/users');
            setUsers(data);
        } catch { toast.error('Failed to load users'); }
        finally { setLoading(false); }
    };

    const fetchJobs = async () => {
        try {
            setLoading(true);
            const { data } = await api.get('/admin/jobs');
            setJobs(data);
        } catch { toast.error('Failed to load jobs'); }
        finally { setLoading(false); }
    };

    const fetchCourses = async () => {
        try {
            setLoading(true);
            const { data } = await api.get('/admin/courses');
            setCourses(data);
        } catch { toast.error('Failed to load courses'); }
        finally { setLoading(false); }
    };

    const deleteUser = async (id: number, name: string) => {
        if (!confirm(`Delete user "${name}"? This cannot be undone.`)) return;
        try {
            await api.delete(`/admin/users/${id}`);
            toast.success('User deleted');
            setUsers(prev => prev.filter(u => u.id !== id));
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to delete user');
        }
    };

    const deleteJob = async (id: number, title: string) => {
        if (!confirm(`Delete job "${title}"? This cannot be undone.`)) return;
        try {
            await api.delete(`/admin/jobs/${id}`);
            toast.success('Job deleted');
            setJobs(prev => prev.filter(j => j.id !== id));
            fetchStats();
        } catch { toast.error('Failed to delete job'); }
    };

    const deleteCourse = async (id: number, title: string) => {
        if (!confirm(`Delete course "${title}"? This cannot be undone.`)) return;
        try {
            await api.delete(`/admin/courses/${id}`);
            toast.success('Course deleted');
            setCourses(prev => prev.filter(c => c.id !== id));
            fetchStats();
        } catch { toast.error('Failed to delete course'); }
    };

    const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
        { key: 'overview', label: 'Overview',  icon: <LayoutDashboard className="w-4 h-4" /> },
        { key: 'users',    label: 'Users',     icon: <Users className="w-4 h-4" /> },
        { key: 'jobs',     label: 'Jobs',      icon: <Briefcase className="w-4 h-4" /> },
        { key: 'courses',  label: 'Courses',   icon: <GraduationCap className="w-4 h-4" /> },
    ];

    return (
        <div className="pt-24 pb-12 container mx-auto px-4">
            {/* Header */}
            <div className="mb-8 flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-destructive" />
                </div>
                <div>
                    <h1 className="text-3xl font-bold font-heading">Admin Dashboard</h1>
                    <p className="text-muted-foreground text-sm">Logged in as <span className="font-semibold text-foreground">{user?.email}</span></p>
                </div>
            </div>

            {/* Tab Bar */}
            <div className="flex gap-1 p-1 bg-muted rounded-xl mb-8 w-fit">
                {tabs.map(t => (
                    <button
                        key={t.key}
                        onClick={() => setActiveTab(t.key)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            activeTab === t.key
                                ? 'bg-background shadow text-foreground'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {t.icon} {t.label}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="w-10 h-10 animate-spin text-primary" />
                </div>
            ) : (
                <>
                    {/* ── OVERVIEW ─────────────────────────────────────────── */}
                    {activeTab === 'overview' && stats && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {[
                                { label: 'Total Users',          value: stats.totalUsers,        icon: <Users className="w-6 h-6" />,        color: 'text-blue-500',   bg: 'bg-blue-500/10' },
                                { label: 'Candidates',           value: stats.totalCandidates,   icon: <UserCheck className="w-6 h-6" />,     color: 'text-green-500',  bg: 'bg-green-500/10' },
                                { label: 'Companies',            value: stats.totalCompanies,    icon: <Building2 className="w-6 h-6" />,     color: 'text-purple-500', bg: 'bg-purple-500/10' },
                                { label: 'Active Jobs',          value: stats.openJobs,          icon: <Briefcase className="w-6 h-6" />,     color: 'text-orange-500', bg: 'bg-orange-500/10' },
                                { label: 'Total Jobs',           value: stats.totalJobs,         icon: <Briefcase className="w-6 h-6" />,     color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
                                { label: 'Applications',         value: stats.totalApplications, icon: <FileText className="w-6 h-6" />,      color: 'text-pink-500',   bg: 'bg-pink-500/10' },
                                { label: 'Courses',              value: stats.totalCourses,      icon: <GraduationCap className="w-6 h-6" />, color: 'text-cyan-500',   bg: 'bg-cyan-500/10' },
                                { label: 'New Users This Week',  value: stats.newUsersThisWeek,  icon: <TrendingUp className="w-6 h-6" />,    color: 'text-emerald-500',bg: 'bg-emerald-500/10' },
                            ].map(stat => (
                                <Card key={stat.label} className="hover:shadow-md transition-shadow">
                                    <CardContent className="p-6 flex items-center gap-4">
                                        <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center ${stat.color} shrink-0`}>
                                            {stat.icon}
                                        </div>
                                        <div>
                                            <p className="text-2xl font-bold">{stat.value.toLocaleString()}</p>
                                            <p className="text-sm text-muted-foreground">{stat.label}</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}

                    {/* ── USERS ────────────────────────────────────────────── */}
                    {activeTab === 'users' && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Users className="w-5 h-5" /> All Users ({users.length})
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b text-muted-foreground text-left">
                                                <th className="pb-3 pr-4">ID</th>
                                                <th className="pb-3 pr-4">Name</th>
                                                <th className="pb-3 pr-4">Email</th>
                                                <th className="pb-3 pr-4">Role</th>
                                                <th className="pb-3 pr-4">Jobs/Apps</th>
                                                <th className="pb-3 pr-4">Joined</th>
                                                <th className="pb-3">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {users.map(u => (
                                                <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                                                    <td className="py-3 pr-4 text-muted-foreground">#{u.id}</td>
                                                    <td className="py-3 pr-4 font-medium">{u.display_name || '—'}</td>
                                                    <td className="py-3 pr-4 text-muted-foreground">{u.email}</td>
                                                    <td className="py-3 pr-4">
                                                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                                                            u.role === 'employer'
                                                                ? 'bg-purple-100 text-purple-700'
                                                                : 'bg-blue-100 text-blue-700'
                                                        }`}>
                                                            {u.role === 'employer' ? 'Company' : 'Candidate'}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 pr-4 text-muted-foreground">
                                                        {u.role === 'employer' ? `${u.job_count} jobs` : `${u.application_count} apps`}
                                                    </td>
                                                    <td className="py-3 pr-4 text-muted-foreground">
                                                        {new Date(u.created_at).toLocaleDateString()}
                                                    </td>
                                                    <td className="py-3">
                                                        <Button
                                                            variant="ghost" size="sm"
                                                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                                            onClick={() => deleteUser(u.id, u.display_name || u.email)}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {users.length === 0 && (
                                        <p className="text-center text-muted-foreground py-12">No users found.</p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* ── JOBS ─────────────────────────────────────────────── */}
                    {activeTab === 'jobs' && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Briefcase className="w-5 h-5" /> All Jobs ({jobs.length})
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b text-muted-foreground text-left">
                                                <th className="pb-3 pr-4">ID</th>
                                                <th className="pb-3 pr-4">Title</th>
                                                <th className="pb-3 pr-4">Company</th>
                                                <th className="pb-3 pr-4">Type</th>
                                                <th className="pb-3 pr-4">Status</th>
                                                <th className="pb-3 pr-4">Applicants</th>
                                                <th className="pb-3 pr-4">Posted</th>
                                                <th className="pb-3">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {jobs.map(j => (
                                                <tr key={j.id} className="hover:bg-muted/30 transition-colors">
                                                    <td className="py-3 pr-4 text-muted-foreground">#{j.id}</td>
                                                    <td className="py-3 pr-4 font-medium">{j.title}</td>
                                                    <td className="py-3 pr-4 text-muted-foreground">{j.company_name}</td>
                                                    <td className="py-3 pr-4">
                                                        <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium uppercase">
                                                            {j.job_type}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 pr-4">
                                                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                                                            j.status === 'open'
                                                                ? 'bg-green-100 text-green-700'
                                                                : 'bg-gray-100 text-gray-600'
                                                        }`}>
                                                            {j.status}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 pr-4 text-muted-foreground">{j.application_count}</td>
                                                    <td className="py-3 pr-4 text-muted-foreground">
                                                        {new Date(j.created_at).toLocaleDateString()}
                                                    </td>
                                                    <td className="py-3">
                                                        <Button
                                                            variant="ghost" size="sm"
                                                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                                            onClick={() => deleteJob(j.id, j.title)}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {jobs.length === 0 && (
                                        <p className="text-center text-muted-foreground py-12">No jobs found.</p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* ── COURSES ──────────────────────────────────────────── */}
                    {activeTab === 'courses' && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <GraduationCap className="w-5 h-5" /> All Courses ({courses.length})
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b text-muted-foreground text-left">
                                                <th className="pb-3 pr-4">ID</th>
                                                <th className="pb-3 pr-4">Title</th>
                                                <th className="pb-3 pr-4">Company</th>
                                                <th className="pb-3 pr-4">Category</th>
                                                <th className="pb-3 pr-4">Difficulty</th>
                                                <th className="pb-3 pr-4">Enrolled</th>
                                                <th className="pb-3 pr-4">Status</th>
                                                <th className="pb-3">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {courses.map(c => (
                                                <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                                                    <td className="py-3 pr-4 text-muted-foreground">#{c.id}</td>
                                                    <td className="py-3 pr-4 font-medium">{c.title}</td>
                                                    <td className="py-3 pr-4 text-muted-foreground">{c.company_name}</td>
                                                    <td className="py-3 pr-4 text-muted-foreground">{c.category || '—'}</td>
                                                    <td className="py-3 pr-4">
                                                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                                                            c.difficulty === 'beginner' ? 'bg-green-100 text-green-700' :
                                                            c.difficulty === 'intermediate' ? 'bg-yellow-100 text-yellow-700' :
                                                            'bg-red-100 text-red-700'
                                                        }`}>
                                                            {c.difficulty}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 pr-4 text-muted-foreground">{c.enrollment_count}</td>
                                                    <td className="py-3 pr-4">
                                                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                                                            c.status === 'active'
                                                                ? 'bg-green-100 text-green-700'
                                                                : 'bg-gray-100 text-gray-600'
                                                        }`}>
                                                            {c.status}
                                                        </span>
                                                    </td>
                                                    <td className="py-3">
                                                        <Button
                                                            variant="ghost" size="sm"
                                                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                                            onClick={() => deleteCourse(c.id, c.title)}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {courses.length === 0 && (
                                        <p className="text-center text-muted-foreground py-12">No courses found.</p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </>
            )}
        </div>
    );
}
