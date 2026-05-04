import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { profiles, courses as coursesApi, applications, referrals } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
    Loader2, Pencil, MapPin, Briefcase, GraduationCap, Award, ExternalLink,
    FileText, Copy, Gift, Calendar, Building, ChevronDown, ChevronUp,
    Sparkles, Trophy, Star, Globe, Download, User, Mail, Clock, MessageSquare, Phone
} from 'lucide-react';
import { toast } from 'sonner';
import { Link, useParams } from 'react-router-dom';

export default function CandidateProfilePage() {
    const { user } = useAuth();
    const { userId: paramUserId } = useParams<{ userId?: string }>();
    const targetUserId = paramUserId ? parseInt(paramUserId) : user?.id;
    const isOwnProfile = !paramUserId || targetUserId === user?.id;

    const [loading, setLoading] = useState(true);
    const [profileData, setProfileData] = useState<any>({});
    const [certifications, setCertifications] = useState<any[]>([]);
    const [applicationStats, setApplicationStats] = useState({ total: 0, accepted: 0, pending: 0 });
    const [referralStats, setReferralStats] = useState<any>(null);
    const [aboutExpanded, setAboutExpanded] = useState(false);

    useEffect(() => {
        if (user && targetUserId) {
            fetchAllData();
        }
    }, [user, targetUserId]);

    const fetchAllData = async () => {
        try {
            const [profileRes, certsRes] = await Promise.allSettled([
                profiles.get(targetUserId),
                coursesApi.completed(targetUserId!),
            ]);

            if (profileRes.status === 'fulfilled') {
                setProfileData(profileRes.value.data.profile || {});
            }
            if (certsRes.status === 'fulfilled') {
                setCertifications(certsRes.value.data || []);
            }

            // Fetch application stats (only for own profile)
            if (isOwnProfile) {
                try {
                    const appsRes = await applications.getByWorker();
                    const apps = appsRes.data || [];
                    setApplicationStats({
                        total: apps.length,
                        accepted: apps.filter((a: any) => a.status === 'accepted').length,
                        pending: apps.filter((a: any) => a.status === 'pending').length,
                    });
                } catch { /* optional */ }
            }

            // Fetch referral stats (only for own profile)
            if (isOwnProfile) {
                try {
                    const refRes = await referrals.getStats();
                    setReferralStats(refRes.data);
                } catch { /* optional */ }
            }

        } catch (err) {
            console.error('Error loading profile:', err);
            toast.error('Failed to load profile');
        } finally {
            setLoading(false);
        }
    };

    const getInitials = (name?: string) => {
        if (!name) return user?.display_name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || '?';
        return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    };

    const skillTags = profileData.skills
        ? profileData.skills.split(',').map((s: string) => s.trim()).filter(Boolean)
        : [];

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[600px]">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    const displayName = profileData.full_name || (isOwnProfile ? user?.display_name : 'Candidate') || 'Candidate';
    const headline = profileData.headline || 'QuickHire Professional';
    const about = profileData.about || '';
    const aboutIsLong = about.length > 280;

    return (
        <div className="pt-20 pb-12 min-h-screen">
            <div className="max-w-4xl mx-auto px-4">

                {/* ═══════════ Cover Banner + Avatar Card ═══════════ */}
                <Card className="overflow-hidden border-0 shadow-xl">
                    {/* Cover Banner */}
                    <div className="h-48 sm:h-56 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(270,85%,55%)] via-[hsl(290,80%,60%)] to-[hsl(330,100%,70%)]" />
                        <div className="absolute inset-0" style={{
                            background: `
                radial-gradient(circle at 20% 50%, hsla(180, 100%, 60%, 0.3) 0%, transparent 50%),
                radial-gradient(circle at 80% 30%, hsla(45, 100%, 65%, 0.25) 0%, transparent 40%),
                radial-gradient(circle at 60% 80%, hsla(270, 85%, 75%, 0.4) 0%, transparent 40%)
              `,
                        }} />
                        {/* Decorative elements */}
                        <div className="absolute top-6 right-8 w-20 h-20 rounded-full bg-white/10 blur-xl" />
                        <div className="absolute bottom-4 left-12 w-32 h-32 rounded-full bg-white/5 blur-2xl" />
                        <div className="absolute top-1/2 left-1/3 w-16 h-16 rounded-full bg-white/10 blur-lg" />
                    </div>

                    {/* Profile Info Section */}
                    <div className="relative px-6 sm:px-8 pb-6">
                        {/* Avatar */}
                        <div className="absolute -top-16 left-6 sm:left-8">
                            <div className="w-32 h-32 rounded-full border-4 border-card bg-gradient-to-br from-primary to-[hsl(330,100%,70%)] flex items-center justify-center shadow-lg">
                                {/* Note: we don't have avatar_url for other users in profileData currently, fallback to initials */}
                                {isOwnProfile && user?.avatar_url ? (
                                    <img src={user.avatar_url} alt={displayName} className="w-full h-full rounded-full object-cover" />
                                ) : (
                                    <span className="text-4xl font-bold text-white font-heading">
                                        {getInitials(profileData.full_name)}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Edit Button */}
                        <div className="flex justify-end pt-3 h-12">
                            {isOwnProfile ? (
                                <Button variant="outline" size="sm" className="gap-2 rounded-full" asChild>
                                    <Link to="/profile">
                                        <Pencil className="w-3.5 h-3.5" /> Edit Profile
                                    </Link>
                                </Button>
                            ) : (
                                <Button className="gap-2 rounded-full" size="sm" asChild>
                                    <Link to={`/messages?userId=${targetUserId}&name=${encodeURIComponent(displayName)}`}>
                                        <MessageSquare className="w-4 h-4" /> Message Candidate
                                    </Link>
                                </Button>
                            )}
                        </div>

                        {/* Name & Headline */}
                        <div className="mt-8 sm:mt-6 flex flex-col items-start">
                            <h1 className="text-2xl sm:text-3xl font-bold font-heading">{displayName}</h1>
                            <div className="flex items-center gap-2 mt-1">
                                <p className="text-base sm:text-lg text-muted-foreground">{headline}</p>
                                <Badge variant="outline" className={`ml-2 ${profileData.employment_type === 'Freelancer' ? 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30' : 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30'}`}>
                                    {profileData.employment_type || 'Full-Time Professional'}
                                </Badge>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-muted-foreground">
                                {profileData.email && (
                                    <span className="flex items-center gap-1.5">
                                        <Mail className="w-3.5 h-3.5" /> {profileData.email}
                                    </span>
                                )}
                                {profileData.phone && (
                                    <span className="flex items-center gap-1.5">
                                        <Phone className="w-3.5 h-3.5" /> {profileData.phone}
                                    </span>
                                )}
                                {profileData.experience_years && (
                                    <span className="flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5" /> {profileData.experience_years}+ years experience
                                    </span>
                                )}
                                {profileData.portfolio_url && (
                                    <a href={profileData.portfolio_url} target="_blank" rel="noopener noreferrer"
                                        className="flex items-center gap-1.5 text-primary hover:underline">
                                        <Globe className="w-3.5 h-3.5" /> Portfolio
                                    </a>
                                )}
                            </div>
                        </div>

                        {/* Quick Stats (Only show for own profile for now) */}
                        {isOwnProfile && (
                            <div className="flex flex-wrap gap-4 mt-5">
                                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
                                    <Briefcase className="w-4 h-4" />
                                    {applicationStats.total} Applications
                                </div>
                                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 text-green-600 text-sm font-medium">
                                    <Trophy className="w-4 h-4" />
                                    {applicationStats.accepted} Accepted
                                </div>
                                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-yellow-500/10 text-yellow-600 text-sm font-medium">
                                    <Award className="w-4 h-4" />
                                    {certifications.length} Certifications
                                </div>
                            </div>
                        )}
                        {!isOwnProfile && certifications.length > 0 && (
                            <div className="flex flex-wrap gap-4 mt-5">
                                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-yellow-500/10 text-yellow-600 text-sm font-medium">
                                    <Award className="w-4 h-4" />
                                    {certifications.length} Certifications
                                </div>
                            </div>
                        )}
                    </div>
                </Card>

                {/* ═══════════ Content Grid ═══════════ */}
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 mt-6">

                    {/* ── Left Column (main content) ── */}
                    <div className="space-y-6">

                        {/* About Section */}
                        <Card className="overflow-hidden">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2 font-heading">
                                    <User className="w-5 h-5 text-primary" /> About
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {about ? (
                                    <div>
                                        <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                                            {aboutExpanded || !aboutIsLong ? about : about.slice(0, 280) + '...'}
                                        </p>
                                        {aboutIsLong && (
                                            <button
                                                onClick={() => setAboutExpanded(!aboutExpanded)}
                                                className="flex items-center gap-1 text-primary text-sm font-medium mt-2 hover:underline"
                                            >
                                                {aboutExpanded ? (
                                                    <><ChevronUp className="w-4 h-4" /> Show less</>
                                                ) : (
                                                    <><ChevronDown className="w-4 h-4" /> See more</>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-6 text-muted-foreground">
                                        <User className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                        <p className="text-sm">No about section yet.</p>
                                        {isOwnProfile && (
                                            <Button variant="link" size="sm" asChild className="mt-1">
                                                <Link to="/profile">Add your story →</Link>
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Skills Section */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2 font-heading">
                                    <Sparkles className="w-5 h-5 text-primary" /> Skills
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {skillTags.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                        {skillTags.map((skill: string, index: number) => (
                                            <Badge
                                                key={index}
                                                variant="secondary"
                                                className="px-3 py-1.5 text-sm font-medium rounded-full bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 transition-colors"
                                            >
                                                {skill}
                                            </Badge>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-6 text-muted-foreground">
                                        <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                        <p className="text-sm">No skills added yet.</p>
                                        {isOwnProfile && (
                                            <Button variant="link" size="sm" asChild className="mt-1">
                                                <Link to="/profile">Add skills →</Link>
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Experience Section */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2 font-heading">
                                    <Briefcase className="w-5 h-5 text-primary" /> Experience
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {profileData.experience_years ? (
                                    <div className="flex items-start gap-4 p-4 rounded-xl bg-muted/50">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center shrink-0">
                                            <Briefcase className="w-6 h-6 text-primary" />
                                        </div>
                                        <div>
                                            <h4 className="font-semibold">Professional Experience</h4>
                                            <p className="text-sm text-muted-foreground mt-0.5">
                                                {profileData.experience_years} {profileData.experience_years === 1 ? 'year' : 'years'} of experience
                                            </p>
                                            {profileData.portfolio_url && (
                                                <a
                                                    href={profileData.portfolio_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline mt-2"
                                                >
                                                    <ExternalLink className="w-3.5 h-3.5" /> View Portfolio
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-6 text-muted-foreground">
                                        <Briefcase className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                        <p className="text-sm">No experience added yet.</p>
                                        {isOwnProfile && (
                                            <Button variant="link" size="sm" asChild className="mt-1">
                                                <Link to="/profile">Add experience →</Link>
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Education Section */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2 font-heading">
                                    <GraduationCap className="w-5 h-5 text-primary" /> Education
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {profileData.education ? (
                                    <div className="flex items-start gap-4 p-4 rounded-xl bg-muted/50">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-500/10 flex items-center justify-center shrink-0">
                                            <GraduationCap className="w-6 h-6 text-blue-500" />
                                        </div>
                                        <div>
                                            <h4 className="font-semibold">{profileData.education}</h4>
                                            <p className="text-sm text-muted-foreground mt-0.5">Education</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-6 text-muted-foreground">
                                        <GraduationCap className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                        <p className="text-sm">No education added yet.</p>
                                        {isOwnProfile && (
                                            <Button variant="link" size="sm" asChild className="mt-1">
                                                <Link to="/profile">Add education →</Link>
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Certifications Section */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2 font-heading">
                                    <Award className="w-5 h-5 text-yellow-500" /> Licenses & Certifications
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {certifications.length > 0 ? (
                                    <div className="space-y-3">
                                        {certifications.map((cert) => (
                                            <div key={cert.id} className="flex items-start gap-4 p-4 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/20 border border-green-200 dark:border-green-800">
                                                <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center shrink-0 shadow-sm">
                                                    <GraduationCap className="w-6 h-6 text-white" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-semibold text-sm">{cert.title}</h4>
                                                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground mt-1">
                                                        <span className="flex items-center gap-1">
                                                            <Building className="w-3 h-3" /> {cert.company_name}
                                                        </span>
                                                        {cert.job_title && (
                                                            <span className="text-blue-600 dark:text-blue-400">For: {cert.job_title}</span>
                                                        )}
                                                        <span className="flex items-center gap-1">
                                                            <Calendar className="w-3 h-3" /> {new Date(cert.completed_at).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                </div>
                                                <span className="text-xs font-semibold px-2.5 py-1 bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300 rounded-full whitespace-nowrap">
                                                    ✓ Certified
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-6 text-muted-foreground">
                                        <Award className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                        <p className="text-sm">No certifications yet.</p>
                                        {isOwnProfile && (
                                            <Button variant="link" size="sm" asChild className="mt-1">
                                                <Link to="/courses">Browse Courses →</Link>
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* ── Right Column (sidebar) ── */}
                    <div className="space-y-6">

                        {/* Resume Card */}
                        <Card className="overflow-hidden">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2 font-heading">
                                    <FileText className="w-5 h-5 text-primary" /> Resume
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {profileData.resume_url ? (
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                                            <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                                                <FileText className="w-5 h-5 text-red-500" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium truncate">Resume Document</p>
                                                <p className="text-xs text-muted-foreground">PDF / Document</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            <Button variant="outline" size="sm" className="flex-1 gap-1.5" asChild>
                                                <a href={profileData.resume_url} target="_blank" rel="noopener noreferrer">
                                                    <ExternalLink className="w-3.5 h-3.5" /> View
                                                </a>
                                            </Button>
                                            <Button variant="outline" size="sm" className="flex-1 gap-1.5" asChild>
                                                <a href={profileData.resume_url} download>
                                                    <Download className="w-3.5 h-3.5" /> Download
                                                </a>
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-4 text-muted-foreground">
                                        <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                        <p className="text-sm">No resume uploaded.</p>
                                        {isOwnProfile && (
                                            <Button variant="link" size="sm" asChild className="mt-1">
                                                <Link to="/profile">Upload resume →</Link>
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Referral Card (Only for own profile) */}
                        {isOwnProfile && user?.referral_code && (
                            <Card className="overflow-hidden border-primary/20">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-lg flex items-center gap-2 font-heading">
                                        <Gift className="w-5 h-5 text-primary" /> Referral Code
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="flex items-center gap-3">
                                        <span className="text-xl font-bold font-mono text-primary bg-primary/10 px-4 py-2 rounded-lg flex-1 text-center">
                                            {user.referral_code}
                                        </span>
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="shrink-0"
                                            onClick={() => {
                                                navigator.clipboard.writeText(user.referral_code || '');
                                                toast.success('Referral code copied!');
                                            }}
                                        >
                                            <Copy className="w-4 h-4" />
                                        </Button>
                                    </div>
                                    {referralStats && (
                                        <div className="grid grid-cols-2 gap-2 text-center">
                                            <div className="p-2 rounded-lg bg-muted/50">
                                                <p className="text-lg font-bold text-primary">{referralStats.total_referrals || 0}</p>
                                                <p className="text-xs text-muted-foreground">Referrals</p>
                                            </div>
                                            <div className="p-2 rounded-lg bg-muted/50">
                                                <p className="text-lg font-bold text-yellow-500">{referralStats.total_points || 0}</p>
                                                <p className="text-xs text-muted-foreground">Points</p>
                                            </div>
                                        </div>
                                    )}
                                    <Button variant="link" size="sm" className="w-full" asChild>
                                        <Link to="/dashboard/candidate/referrals">View Referral Dashboard →</Link>
                                    </Button>
                                </CardContent>
                            </Card>
                        )}

                        {/* Quick Actions Card */}
                        {isOwnProfile && (
                            <Card className="bg-gradient-to-br from-primary to-[hsl(290,80%,55%)] text-white overflow-hidden relative">
                                <div className="absolute top-0 right-0 w-28 h-28 bg-white/10 rounded-full blur-2xl -mr-14 -mt-14" />
                                <div className="absolute bottom-0 left-0 w-20 h-20 bg-white/5 rounded-full blur-xl -ml-10 -mb-10" />
                                <CardHeader className="pb-2 relative">
                                    <CardTitle className="text-lg font-heading flex items-center gap-2">
                                        <Star className="w-5 h-5" /> Quick Actions
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="relative space-y-2">
                                    <Button variant="secondary" size="sm" className="w-full justify-start gap-2 font-medium" asChild>
                                        <Link to="/jobs">
                                            <Briefcase className="w-4 h-4" /> Browse Jobs
                                        </Link>
                                    </Button>
                                    <Button variant="secondary" size="sm" className="w-full justify-start gap-2 font-medium" asChild>
                                        <Link to="/dashboard/candidate/applications">
                                            <FileText className="w-4 h-4" /> My Applications
                                        </Link>
                                    </Button>
                                    <Button variant="secondary" size="sm" className="w-full justify-start gap-2 font-medium" asChild>
                                        <Link to="/courses">
                                            <GraduationCap className="w-4 h-4" /> Browse Courses
                                        </Link>
                                    </Button>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
