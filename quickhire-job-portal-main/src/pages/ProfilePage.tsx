import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { profiles, uploads, courses as coursesApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Save, Upload, Copy, Gift, GraduationCap, Award, Building, Calendar, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { Link, Navigate } from 'react-router-dom';

export default function ProfilePage() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [profileData, setProfileData] = useState<any>({});
    const [certifications, setCertifications] = useState<any[]>([]);

    useEffect(() => {
        if (user) {
            fetchProfile();
            if (user.role === 'worker') {
                fetchCertifications();
            }
        }
    }, [user]);

    if (user?.role === 'admin') {
        return <Navigate to="/dashboard/admin" replace />;
    }

    const fetchCertifications = async () => {
        try {
            const { data } = await coursesApi.completed(user!.id);
            setCertifications(data);
        } catch (err) {
            // silently fail — certs are optional
        }
    };

    const fetchProfile = async () => {
        try {
            const { data } = await profiles.get(user?.id);
            setProfileData(data.profile || {});
        } catch (err) {
            console.error('Error fetching profile:', err);
            toast.error('Failed to load profile');
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'logo_url' | 'resume_url') => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        try {
            const { data } = await uploads.file(file);
            setProfileData((prev: any) => ({ ...prev, [field]: data.url }));
            toast.success('File uploaded successfully!');
        } catch (err) {
            console.error('Error uploading:', err);
            toast.error('Failed to upload file');
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setSaving(true);

        const formData = new FormData(e.currentTarget);
        const data: any = Object.fromEntries(formData.entries());

        // Add role to data so backend knows which table to update
        data.role = user?.role;

        try {
            await profiles.update(user?.id, data);
            toast.success('Profile updated successfully!');
            setProfileData({ ...profileData, ...data });
        } catch (err) {
            console.error('Error updating profile:', err);
            toast.error('Failed to update profile');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[400px]">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="pt-24 pb-12 container mx-auto px-4 max-w-3xl">
            <Card>
                <CardHeader>
                    <CardTitle>Profile Settings</CardTitle>
                    <CardDescription>
                        Update your profile information
                        {user?.role === 'worker' && (
                            <Button variant="link" size="sm" asChild className="ml-2 p-0 h-auto">
                                <Link to="/dashboard/candidate/profile">
                                    <Eye className="w-3.5 h-3.5 mr-1" /> View Profile
                                </Link>
                            </Button>
                        )}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">

                        {user?.role === 'employer' ? (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="companyName">Company Name</Label>
                                    <Input id="companyName" name="companyName" defaultValue={profileData.company_name} required />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="companyWebsite">Website</Label>
                                    <Input id="companyWebsite" name="companyWebsite" defaultValue={profileData.company_website} placeholder="https://example.com" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="location">Location</Label>
                                    <Input id="location" name="location" defaultValue={profileData.location} placeholder="e.g. San Francisco, CA" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="companyDescription">Description</Label>
                                    <Textarea id="companyDescription" name="companyDescription" defaultValue={profileData.company_description} className="min-h-[100px]" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Company Logo</Label>
                                    <div className="flex items-center gap-4">
                                        <Input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'logo_url')} disabled={uploading} className="flex-1" />
                                        {profileData.logo_url && (
                                            <a href={profileData.logo_url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">View Logo</a>
                                        )}
                                        <Input type="hidden" name="logoUrl" value={profileData.logo_url || ''} />
                                    </div>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="fullName">Full Name</Label>
                                        <Input id="fullName" name="fullName" defaultValue={profileData.full_name} required />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="phone">Phone Number</Label>
                                        <Input id="phone" name="phone" defaultValue={profileData.phone} placeholder="e.g. +1 (555) 000-0000" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="headline">Headline</Label>
                                    <Input id="headline" name="headline" defaultValue={profileData.headline} placeholder="e.g. Full Stack Developer | React & Node.js" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="employmentType">I am a</Label>
                                    <select
                                        id="employmentType"
                                        name="employmentType"
                                        defaultValue={profileData.employment_type || 'Full-Time Professional'}
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <option value="Full-Time Professional">Full-Time Professional</option>
                                        <option value="Freelancer">Freelancer</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="about">About</Label>
                                    <Textarea id="about" name="about" defaultValue={profileData.about} placeholder="Tell employers about yourself, your goals, and what makes you unique..." className="min-h-[120px]" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="skills">Skills</Label>
                                    <Input id="skills" name="skills" defaultValue={profileData.skills} placeholder="e.g. React, Node.js, TypeScript" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="experienceYears">Years of Experience</Label>
                                    <Input id="experienceYears" name="experienceYears" type="number" defaultValue={profileData.experience_years} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="education">Education</Label>
                                    <Input id="education" name="education" defaultValue={profileData.education} placeholder="e.g. BS Computer Science" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="portfolioUrl">Portfolio URL</Label>
                                    <Input id="portfolioUrl" name="portfolioUrl" defaultValue={profileData.portfolio_url} placeholder="https://myportfolio.com" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Resume Document</Label>
                                    <div className="flex items-center gap-4">
                                        <Input type="file" accept=".pdf,.doc,.docx" onChange={(e) => handleFileUpload(e, 'resume_url')} disabled={uploading} className="flex-1" />
                                        {profileData.resume_url && (
                                            <a href={profileData.resume_url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">View Resume</a>
                                        )}
                                        <Input type="hidden" name="resumeUrl" value={profileData.resume_url || ''} />
                                    </div>
                                </div>
                            </>
                        )}

                        <Button type="submit" disabled={saving || uploading} className="w-full sm:w-auto mt-4 px-8 bg-primary">
                            {(saving || uploading) ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
                            Save Changes
                        </Button>
                    </form>
                </CardContent>
            </Card>

            {/* Referral Code Section (workers only) */}
            {user?.role === 'worker' && user?.referral_code && (
                <Card className="mt-6 border-primary/20">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Gift className="w-5 h-5 text-primary" /> Your Referral Code
                        </CardTitle>
                        <CardDescription>Share this code with friends to earn reward points.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center gap-4">
                        <span className="text-2xl font-bold font-mono text-primary bg-primary/10 px-4 py-2 rounded-lg">
                            {user.referral_code}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            onClick={() => {
                                navigator.clipboard.writeText(user.referral_code || '');
                                toast.success('Referral code copied!');
                            }}
                        >
                            <Copy className="w-4 h-4" /> Copy
                        </Button>
                        <Button variant="link" asChild>
                            <Link to="/dashboard/candidate/referrals">View Referral Dashboard →</Link>
                        </Button>
                    </CardContent>
                </Card>
            )}

            {/* Certifications Section (workers only) */}
            {user?.role === 'worker' && (
                <Card className="mt-6 border-green-200">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Award className="w-5 h-5 text-yellow-500" /> Certifications
                        </CardTitle>
                        <CardDescription>Completed certification courses appear here and are visible to employers.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {certifications.length > 0 ? (
                            <div className="grid gap-3">
                                {certifications.map((cert) => (
                                    <div key={cert.id} className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200">
                                        <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center shrink-0">
                                            <GraduationCap className="w-6 h-6 text-white" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-bold text-sm truncate">{cert.title}</h4>
                                            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground mt-0.5">
                                                <span className="flex items-center gap-1">
                                                    <Building className="w-3 h-3" /> {cert.company_name}
                                                </span>
                                                {cert.job_title && (
                                                    <span className="text-blue-600">For: {cert.job_title}</span>
                                                )}
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" /> {new Date(cert.completed_at).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>
                                        <span className="text-xs font-semibold px-2 py-1 bg-green-100 text-green-700 rounded-full whitespace-nowrap">
                                            ✓ Certified
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-muted-foreground">
                                <GraduationCap className="w-10 h-10 mx-auto mb-2 opacity-30" />
                                <p className="text-sm">No certifications yet.</p>
                                <Button variant="link" size="sm" asChild className="mt-1">
                                    <Link to="/courses">Browse Courses →</Link>
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
