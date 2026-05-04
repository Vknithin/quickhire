import React, { useState, useEffect } from 'react';
import { jobs as jobsApi, applications as appsApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Briefcase, Users, Eye, Edit2, Trash2, Loader2, ToggleLeft, ToggleRight, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

export default function CompanyDashboard() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalJobs: 0, totalApplications: 0 });

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const [jobsRes, countsRes] = await Promise.all([
        jobsApi.listByEmployer(user?.id),
        appsApi.getCounts(),
      ]);

      setJobs(jobsRes.data);
      setStats({
        totalJobs: jobsRes.data.length,
        totalApplications: countsRes.data.total || 0,
      });
    } catch (err) {
      console.error('Error fetching data:', err);
      toast.error('Failed to load job listings');
    } finally {
      setLoading(false);
    }
  };

  const deleteJob = async (id: string) => {
    if (!confirm('Are you sure you want to delete this job listing?')) return;

    try {
      await jobsApi.delete(id);
      setJobs(jobs.filter(j => j.id !== id));
      setStats(prev => ({ ...prev, totalJobs: prev.totalJobs - 1 }));
      toast.success('Job listing deleted');
    } catch (err) {
      toast.error('Failed to delete job');
    }
  };

  const toggleJobStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'open' ? 'closed' : 'open';
    try {
      await jobsApi.toggleStatus(id, newStatus);
      setJobs(jobs.map(j => j.id === id ? { ...j, status: newStatus } : j));
      toast.success(`Job ${newStatus === 'open' ? 'reopened' : 'closed'}`);
    } catch (err) {
      toast.error('Failed to update job status');
    }
  };

  return (
    <div className="pt-24 pb-12 container mx-auto px-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold font-heading">Company Dashboard</h1>
          <p className="text-muted-foreground">Manage your job openings and view candidates.</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Button className="rounded-full gap-2 bg-primary shadow-elegant" asChild>
            <Link to="/dashboard/company/post">
              <Plus className="w-4 h-4" /> Post a New Job
            </Link>
          </Button>
          <Button variant="outline" className="rounded-full gap-2" asChild>
            <Link to="/dashboard/company/courses/post">
              <GraduationCap className="w-4 h-4" /> Post a Course
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Jobs</CardTitle>
            <Briefcase className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalJobs}</div>
          </CardContent>
        </Card>
        <Card className="bg-secondary/5 border-secondary/20">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Applications</CardTitle>
            <Users className="w-4 h-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalApplications}</div>
          </CardContent>
        </Card>
        <Card className="bg-green-50 border-green-200 cursor-pointer hover:shadow-md transition-shadow" onClick={() => window.location.href = '/dashboard/company/courses'}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Courses</CardTitle>
            <GraduationCap className="w-4 h-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-700">Manage →</div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <h2 className="text-2xl font-bold font-heading">Your Job Listings</h2>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : jobs.length > 0 ? (
          <div className="grid gap-4">
            {jobs.map((job) => (
              <Card key={job.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-bold">{job.title}</h3>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${job.status === 'open'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-500'
                          }`}>
                          {job.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          {job.location}
                        </span>
                        <span className="flex items-center gap-1 uppercase">
                          {job.job_type}
                        </span>
                        <span className="flex items-center gap-1">
                          Posted: {new Date(job.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2 flex-wrap">
                      <Button variant="outline" size="sm" className="gap-2" asChild>
                        <Link to={`/dashboard/company/job/${job.id}`}>
                          <Eye className="w-4 h-4" /> Candidates
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary" asChild>
                        <Link to={`/dashboard/company/job/${job.id}/edit`}>
                          <Edit2 className="w-4 h-4" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-yellow-600"
                        onClick={() => toggleJobStatus(job.id, job.status)}
                        title={job.status === 'open' ? 'Close job' : 'Reopen job'}
                      >
                        {job.status === 'open'
                          ? <ToggleRight className="w-4 h-4" />
                          : <ToggleLeft className="w-4 h-4" />
                        }
                      </Button>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => deleteJob(job.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed py-12">
            <CardContent className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                <Briefcase className="w-8 h-8 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="font-medium text-lg">No jobs posted yet</p>
                <p className="text-muted-foreground">Start by posting your first job opening to find talent.</p>
              </div>
              <Button asChild>
                <Link to="/dashboard/company/post">Post Your First Job</Link>
              </Button>
            </CardContent>
          </Card>
        )
        }
      </div >
    </div >
  );
}
