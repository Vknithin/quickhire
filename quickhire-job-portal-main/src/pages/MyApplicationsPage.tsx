import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { applications as appsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    ArrowLeft,
    Loader2,
    CheckCircle2,
    XCircle,
    Clock,
    Briefcase,
    MapPin,
    DollarSign,
    Trash2,
    FileText,
} from 'lucide-react';
import { toast } from 'sonner';

export default function MyApplicationsPage() {
    const [myApps, setMyApps] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchApplications();
    }, []);

    const fetchApplications = async () => {
        try {
            const { data } = await appsApi.getByWorker();
            setMyApps(data);
        } catch (err) {
            console.error('Error fetching applications:', err);
            toast.error('Failed to load your applications');
        } finally {
            setLoading(false);
        }
    };

    const withdrawApplication = async (id: number) => {
        if (!confirm('Are you sure you want to withdraw this application?')) return;
        try {
            await appsApi.withdraw(id);
            setMyApps(prev => prev.filter(a => a.id !== id));
            toast.success('Application withdrawn');
        } catch (err) {
            toast.error('Failed to withdraw application');
        }
    };

    const statusBadge = (status: string) => {
        switch (status) {
            case 'accepted':
                return <Badge className="bg-green-500/10 text-green-600 border-green-500/20 gap-1"><CheckCircle2 className="w-3 h-3" /> Accepted</Badge>;
            case 'rejected':
                return <Badge className="bg-red-500/10 text-red-600 border-red-500/20 gap-1"><XCircle className="w-3 h-3" /> Rejected</Badge>;
            default:
                return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20 gap-1"><Clock className="w-3 h-3" /> Pending</Badge>;
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[400px] pt-24">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="pt-24 pb-12 container mx-auto px-4 max-w-3xl">
            <Button variant="ghost" className="gap-2 mb-6" asChild>
                <Link to="/dashboard/candidate">
                    <ArrowLeft className="w-4 h-4" /> Back to Jobs
                </Link>
            </Button>

            <div className="mb-8">
                <h1 className="text-3xl font-bold font-heading">My Applications</h1>
                <p className="text-muted-foreground">Track the status of your job applications.</p>
            </div>

            {myApps.length === 0 ? (
                <Card className="border-dashed py-16">
                    <CardContent className="flex flex-col items-center text-center space-y-4">
                        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                            <FileText className="w-8 h-8 text-muted-foreground" />
                        </div>
                        <div className="space-y-1">
                            <p className="font-medium text-lg">No applications yet</p>
                            <p className="text-muted-foreground">Browse and apply to jobs to see them here.</p>
                        </div>
                        <Button asChild>
                            <Link to="/jobs">Browse Jobs</Link>
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-4">
                    {myApps.map((app) => (
                        <Card key={app.id} className="hover:shadow-md transition-shadow">
                            <CardContent className="p-6">
                                <div className="flex flex-col md:flex-row justify-between gap-4">
                                    <div className="space-y-2">
                                        <Link to={`/jobs/${app.job_id}`} className="group">
                                            <h3 className="text-lg font-bold group-hover:text-primary transition-colors">
                                                {app.title}
                                            </h3>
                                        </Link>
                                        <p className="text-sm text-muted-foreground font-medium">{app.company_name}</p>
                                        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                                            {app.location && (
                                                <span className="flex items-center gap-1">
                                                    <MapPin className="w-3.5 h-3.5" /> {app.location}
                                                </span>
                                            )}
                                            {app.salary_range && (
                                                <span className="flex items-center gap-1">
                                                    <DollarSign className="w-3.5 h-3.5" /> {app.salary_range}
                                                </span>
                                            )}
                                            <span className="flex items-center gap-1">
                                                <Briefcase className="w-3.5 h-3.5" /> {app.job_type}
                                            </span>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Applied {new Date(app.created_at).toLocaleDateString()}
                                        </p>
                                    </div>

                                    <div className="flex flex-col items-end gap-3">
                                        {statusBadge(app.status)}
                                        {app.status === 'pending' && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="text-destructive hover:text-destructive gap-1"
                                                onClick={() => withdrawApplication(app.id)}
                                            >
                                                <Trash2 className="w-4 h-4" /> Withdraw
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
