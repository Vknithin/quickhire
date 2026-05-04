import React, { useState, useEffect } from 'react';
import { savedJobs as savedJobsApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useBookmarks } from '@/hooks/useBookmarks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Briefcase, MapPin, DollarSign, ArrowRight, Loader2, Bookmark, BookmarkX, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

export default function SavedJobsPage() {
    const { user } = useAuth();
    const { toggleBookmark } = useBookmarks();
    const [savedJobs, setSavedJobs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchSavedJobs();
    }, []);

    const fetchSavedJobs = async () => {
        try {
            const { data } = await savedJobsApi.list();
            setSavedJobs(data);
        } catch (err) {
            console.error('Error fetching saved jobs:', err);
            toast.error('Failed to load saved jobs');
        } finally {
            setLoading(false);
        }
    };

    const handleUnsave = async (jobId: number) => {
        await toggleBookmark(jobId);
        setSavedJobs(prev => prev.filter(j => j.id !== jobId));
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[400px] pt-24">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="pt-24 pb-12 container mx-auto px-4 max-w-4xl">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold font-heading flex items-center gap-3">
                        <Bookmark className="w-8 h-8 text-primary" />
                        Saved Jobs
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        {savedJobs.length > 0
                            ? `You have ${savedJobs.length} saved job${savedJobs.length !== 1 ? 's' : ''}`
                            : 'Jobs you save will appear here'}
                    </p>
                </div>
                <Button variant="outline" className="gap-2" asChild>
                    <Link to="/jobs">
                        <Briefcase className="w-4 h-4" /> Browse Jobs
                    </Link>
                </Button>
            </div>

            {savedJobs.length > 0 ? (
                <div className="grid gap-4">
                    {savedJobs.map((job) => (
                        <Card key={job.id} className="group hover:shadow-lg transition-all duration-300 border-l-4 border-l-transparent hover:border-l-primary overflow-hidden">
                            <CardContent className="p-0">
                                <div className="flex items-start">
                                    <Link to={`/jobs/${job.id}`} className="block p-6 flex-1">
                                        <div className="flex flex-col md:flex-row justify-between gap-4">
                                            <div className="flex gap-4">
                                                <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center shrink-0">
                                                    <Briefcase className="w-7 h-7 text-muted-foreground" />
                                                </div>
                                                <div className="space-y-1">
                                                    <h3 className="text-xl font-bold group-hover:text-primary transition-colors">{job.title}</h3>
                                                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                                                        <span className="flex items-center gap-1.5 font-medium text-foreground/80">
                                                            {job.company_name || 'Verified Employer'}
                                                        </span>
                                                        <span className="flex items-center gap-1.5">
                                                            <MapPin className="w-3.5 h-3.5" /> {job.location}
                                                        </span>
                                                        <span className="flex items-center gap-1.5">
                                                            <DollarSign className="w-3.5 h-3.5" /> {job.salary_range || 'Competitive'}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground mt-2">
                                                        Saved on {new Date(job.saved_at).toLocaleDateString()}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="text-xs font-semibold px-3 py-1 bg-primary/10 text-primary rounded-full uppercase tracking-wider">
                                                    {job.job_type}
                                                </span>
                                                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                                            </div>
                                        </div>
                                    </Link>
                                    <button
                                        onClick={() => handleUnsave(job.id)}
                                        className="p-4 mr-2 mt-4 rounded-full hover:bg-destructive/10 transition-colors group/btn"
                                        title="Remove from saved"
                                    >
                                        <BookmarkX className="w-5 h-5 text-muted-foreground group-hover/btn:text-destructive transition-colors" />
                                    </button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <Card className="py-20 border-dashed">
                    <CardContent className="flex flex-col items-center text-center space-y-4">
                        <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
                            <Bookmark className="w-10 h-10 text-muted-foreground opacity-30" />
                        </div>
                        <div className="space-y-1">
                            <p className="font-medium text-lg">No saved jobs yet</p>
                            <p className="text-muted-foreground">Browse jobs and click the bookmark icon to save them for later.</p>
                        </div>
                        <Button asChild>
                            <Link to="/jobs">Browse Jobs</Link>
                        </Button>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
