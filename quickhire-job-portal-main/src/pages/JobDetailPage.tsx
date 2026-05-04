import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { jobs as jobsApi, applications as appsApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useBookmarks } from '@/hooks/useBookmarks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    ArrowLeft,
    Briefcase,
    MapPin,
    DollarSign,
    Clock,
    Building2,
    Globe,
    Users,
    Loader2,
    CheckCircle2,
    Send,
    Bookmark,
} from 'lucide-react';
import { toast } from 'sonner';

export default function JobDetailPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { isBookmarked, toggleBookmark } = useBookmarks();
    const [job, setJob] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [applying, setApplying] = useState(false);
    const [hasApplied, setHasApplied] = useState(false);

    useEffect(() => {
        fetchJob();
        if (user?.role === 'worker') {
            checkIfApplied();
        }
    }, [id, user]);

    const fetchJob = async () => {
        try {
            const { data } = await jobsApi.get(id!);
            setJob(data);
        } catch (err) {
            console.error('Error fetching job:', err);
            toast.error('Failed to load job details');
        } finally {
            setLoading(false);
        }
    };

    const checkIfApplied = async () => {
        try {
            const { data } = await appsApi.getByWorker();
            const applied = data.some((app: any) => app.job_id === parseInt(id!));
            setHasApplied(applied);
        } catch (err) {
            // User might not be authenticated
        }
    };

    const handleApply = async () => {
        if (!user) {
            toast.error('Please sign in to apply');
            navigate('/login');
            return;
        }

        setApplying(true);
        try {
            await appsApi.apply(id!);
            toast.success('Application submitted successfully!');
            setHasApplied(true);
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || 'Failed to apply';
            toast.error(errorMsg);
            if (errorMsg.toLowerCase().includes('profile')) {
                navigate('/profile');
            }
        } finally {
            setApplying(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[400px] pt-24">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    if (!job) {
        return (
            <div className="pt-24 pb-12 container mx-auto px-4 text-center">
                <h1 className="text-2xl font-bold mb-4">Job not found</h1>
                <Button asChild>
                    <Link to="/jobs">Browse Jobs</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="pt-24 pb-12 container mx-auto px-4 max-w-4xl">
            <Button variant="ghost" className="gap-2 mb-6" asChild>
                <Link to="/jobs">
                    <ArrowLeft className="w-4 h-4" /> Back to Jobs
                </Link>
            </Button>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
                {/* Main Content */}
                <div className="space-y-6">
                    <Card className="border-t-4 border-t-primary">
                        <CardHeader>
                            <div className="flex justify-between items-start">
                                <div className="space-y-2">
                                    <CardTitle className="text-3xl font-bold">{job.title}</CardTitle>
                                    <div className="flex flex-wrap gap-3 text-muted-foreground">
                                        <span className="flex items-center gap-1.5 font-medium text-foreground/80">
                                            <Building2 className="w-4 h-4" />
                                            {job.company_name || 'Verified Employer'}
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <MapPin className="w-4 h-4" /> {job.location}
                                        </span>
                                        {job.salary_range && (
                                            <span className="flex items-center gap-1.5">
                                                <DollarSign className="w-4 h-4" /> {job.salary_range}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <Badge variant={job.status === 'open' ? 'default' : 'secondary'} className="text-sm">
                                    {job.status === 'open' ? 'Hiring' : 'Closed'}
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="flex flex-wrap gap-2">
                                <Badge variant="outline" className="gap-1">
                                    <Briefcase className="w-3 h-3" /> {job.job_type}
                                </Badge>
                                <Badge variant="outline" className="gap-1">
                                    <Clock className="w-3 h-3" /> Posted {new Date(job.created_at).toLocaleDateString()}
                                </Badge>
                                <Badge variant="outline" className="gap-1">
                                    <Users className="w-3 h-3" /> {job.application_count || 0} applicant{job.application_count !== 1 ? 's' : ''}
                                </Badge>
                            </div>

                            <div className="space-y-3">
                                <h3 className="text-xl font-semibold">Job Description</h3>
                                <div className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap leading-relaxed">
                                    {job.description}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    {/* Bookmark Button */}
                    {user?.role === 'worker' && (
                        <Button
                            variant={isBookmarked(job.id) ? 'default' : 'outline'}
                            className="w-full gap-2 h-12"
                            onClick={() => toggleBookmark(job.id)}
                        >
                            <Bookmark className={`w-5 h-5 transition-all ${isBookmarked(job.id) ? 'fill-white' : ''}`} />
                            {isBookmarked(job.id) ? 'Saved' : 'Save Job'}
                        </Button>
                    )}

                    {/* Apply Card */}
                    {user?.role === 'worker' && (
                        <Card className="sticky top-24">
                            <CardHeader>
                                <CardTitle className="text-lg">Apply for this position</CardTitle>
                                <CardDescription>Submit your application to this employer.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {job.status === 'closed' ? (
                                    <p className="text-sm text-muted-foreground">
                                        This position is no longer accepting applications.
                                    </p>
                                ) : hasApplied ? (
                                    <div className="flex items-center gap-2 text-sm text-green-600">
                                        <CheckCircle2 className="w-5 h-5" />
                                        <span className="font-medium">You've already applied!</span>
                                    </div>
                                ) : (
                                    <Button className="w-full gap-2" onClick={handleApply} disabled={applying}>
                                        {applying ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Send className="w-4 h-4" />
                                        )}
                                        Apply Now
                                    </Button>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {!user && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Interested in this role?</CardTitle>
                                <CardDescription>Sign in to apply for this position.</CardDescription>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-2">
                                <Button asChild>
                                    <Link to="/login">Sign In</Link>
                                </Button>
                                <Button variant="outline" asChild>
                                    <Link to="/register/freelancer">Create Account</Link>
                                </Button>
                            </CardContent>
                        </Card>
                    )}

                    {/* Company Info */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">About the Company</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <p className="font-semibold text-lg">{job.company_name}</p>
                            {job.company_location && (
                                <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                                    <MapPin className="w-3.5 h-3.5" /> {job.company_location}
                                </p>
                            )}
                            {job.company_website && (
                                <a
                                    href={job.company_website}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sm text-primary hover:underline flex items-center gap-1.5"
                                >
                                    <Globe className="w-3.5 h-3.5" /> {job.company_website}
                                </a>
                            )}
                            {job.company_description && (
                                <p className="text-sm text-muted-foreground">{job.company_description}</p>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
