import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { applications as appsApi, jobs as jobsApi, referrals as referralsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    ArrowLeft,
    Loader2,
    CheckCircle2,
    XCircle,
    Clock,
    User,
    Mail,
    GraduationCap,
    Wrench,
    ExternalLink,
    Link2,
    Eye,
    MessageSquare
} from 'lucide-react';
import { toast } from 'sonner';

export default function ViewCandidatesPage() {
    const { id: jobId } = useParams<{ id: string }>();
    const [candidates, setCandidates] = useState<any[]>([]);
    const [job, setJob] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [referralCounts, setReferralCounts] = useState<Record<number, number>>({});

    useEffect(() => {
        fetchData();
    }, [jobId]);

    const fetchData = async () => {
        try {
            const [appsRes, jobRes] = await Promise.all([
                appsApi.getByJob(jobId!),
                jobsApi.get(jobId!),
            ]);
            setCandidates(appsRes.data);
            setJob(jobRes.data);

            // Fetch referral counts for each candidate
            const counts: Record<number, number> = {};
            await Promise.all(
                appsRes.data.map(async (c: any) => {
                    try {
                        const { data } = await referralsApi.getUserCount(c.worker_id);
                        counts[c.worker_id] = data.count;
                    } catch {
                        counts[c.worker_id] = 0;
                    }
                })
            );
            setReferralCounts(counts);
        } catch (err) {
            console.error('Error fetching candidates:', err);
            toast.error('Failed to load candidates');
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (applicationId: number, status: 'accepted' | 'rejected') => {
        try {
            await appsApi.updateStatus(applicationId, status);
            setCandidates(prev =>
                prev.map(c => (c.id === applicationId ? { ...c, status } : c))
            );
            toast.success(`Application ${status}`);
        } catch (err) {
            toast.error('Failed to update application');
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
        <div className="pt-24 pb-12 container mx-auto px-4 max-w-4xl">
            <Button variant="ghost" className="gap-2 mb-6" asChild>
                <Link to="/dashboard/company">
                    <ArrowLeft className="w-4 h-4" /> Back to Dashboard
                </Link>
            </Button>

            <div className="mb-8">
                <h1 className="text-3xl font-bold font-heading">Candidates</h1>
                <p className="text-muted-foreground">
                    {job?.title ? `Applicants for "${job.title}"` : 'Viewing applicants'} — {candidates.length} total
                </p>
            </div>

            {candidates.length === 0 ? (
                <Card className="border-dashed py-16">
                    <CardContent className="flex flex-col items-center text-center space-y-4">
                        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                            <User className="w-8 h-8 text-muted-foreground" />
                        </div>
                        <div className="space-y-1">
                            <p className="font-medium text-lg">No applications yet</p>
                            <p className="text-muted-foreground">Check back later for new applicants.</p>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-4">
                    {candidates.map((candidate) => (
                        <Card key={candidate.id} className="hover:shadow-md transition-shadow">
                            <CardContent className="p-6">
                                <div className="flex flex-col md:flex-row justify-between gap-4">
                                    <div className="space-y-3 flex-1">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                                                <User className="w-6 h-6 text-primary" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-bold">
                                                    {candidate.full_name || candidate.display_name || 'Unnamed Applicant'}
                                                </h3>
                                                <p className="text-sm text-muted-foreground flex items-center gap-1">
                                                    <Mail className="w-3 h-3" /> {candidate.email}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap gap-3 text-sm">
                                            {candidate.skills && (
                                                <span className="flex items-center gap-1 text-muted-foreground">
                                                    <Wrench className="w-3.5 h-3.5" /> {candidate.skills}
                                                </span>
                                            )}
                                            {candidate.experience_years != null && (
                                                <span className="text-muted-foreground">
                                                    {candidate.experience_years} yr{candidate.experience_years !== 1 ? 's' : ''} exp.
                                                </span>
                                            )}
                                            {candidate.education && (
                                                <span className="flex items-center gap-1 text-muted-foreground">
                                                    <GraduationCap className="w-3.5 h-3.5" /> {candidate.education}
                                                </span>
                                            )}
                                            {(referralCounts[candidate.worker_id] || 0) > 0 && (
                                                <span className="flex items-center gap-1 text-primary font-medium">
                                                    <Link2 className="w-3.5 h-3.5" /> Referred {referralCounts[candidate.worker_id]} people
                                                </span>
                                            )}
                                        </div>

                                        {candidate.portfolio_url && (
                                            <a
                                                href={candidate.portfolio_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-sm text-primary hover:underline flex items-center gap-1"
                                            >
                                                <ExternalLink className="w-3 h-3" /> Portfolio
                                            </a>
                                        )}

                                        <p className="text-xs text-muted-foreground">
                                            Applied {new Date(candidate.created_at).toLocaleDateString()}
                                        </p>
                                    </div>

                                    <div className="flex flex-col items-end gap-3">
                                        {statusBadge(candidate.status)}

                                        <div className="flex gap-2 mt-auto">
                                            <Button size="sm" variant="outline" className="gap-1 border-primary/20 hover:bg-primary/5 text-primary" asChild>
                                                <Link to={`/messages?userId=${candidate.worker_id}&name=${encodeURIComponent(candidate.full_name || candidate.display_name || 'Candidate')}`}>
                                                    <MessageSquare className="w-4 h-4" /> Message
                                                </Link>
                                            </Button>
                                            <Button size="sm" variant="outline" className="gap-1" asChild>
                                                <Link to={`/candidate/${candidate.worker_id}/profile`} target="_blank">
                                                    <Eye className="w-4 h-4" /> View Profile
                                                </Link>
                                            </Button>
                                        </div>

                                        {candidate.status === 'pending' && (
                                            <div className="flex gap-2 mt-2">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="gap-1 text-green-600 border-green-200 hover:bg-green-50 hover:text-green-700"
                                                    onClick={() => updateStatus(candidate.id, 'accepted')}
                                                >
                                                    <CheckCircle2 className="w-4 h-4" /> Accept
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="gap-1 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                                                    onClick={() => updateStatus(candidate.id, 'rejected')}
                                                >
                                                    <XCircle className="w-4 h-4" /> Reject
                                                </Button>
                                            </div>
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
