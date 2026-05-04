import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { courses as coursesApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, GraduationCap, Clock, MapPin, DollarSign, Users, Award, Briefcase, Loader2, CheckCircle2, Globe, Building } from 'lucide-react';
import { toast } from 'sonner';

const DIFFICULTY_LABELS: Record<string, string> = {
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
};

const DIFFICULTY_COLORS: Record<string, string> = {
    beginner: 'bg-green-100 text-green-700',
    intermediate: 'bg-yellow-100 text-yellow-700',
    advanced: 'bg-red-100 text-red-700',
};

const MODE_LABELS: Record<string, string> = {
    online: 'Online',
    offline: 'Offline',
    hybrid: 'Hybrid',
};

export default function CourseDetailPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [course, setCourse] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [enrolling, setEnrolling] = useState(false);
    const [enrolledCourses, setEnrolledCourses] = useState<any[]>([]);

    useEffect(() => {
        fetchCourse();
        if (user?.role === 'worker') {
            fetchEnrolled();
        }
    }, [id, user]);

    const fetchCourse = async () => {
        try {
            const { data } = await coursesApi.get(id!);
            setCourse(data);
        } catch (err) {
            toast.error('Failed to load course details');
        } finally {
            setLoading(false);
        }
    };

    const fetchEnrolled = async () => {
        try {
            const { data } = await coursesApi.enrolled();
            setEnrolledCourses(data);
        } catch (err) {
            // ignore
        }
    };

    const isEnrolled = enrolledCourses.some((c: any) => c.id === course?.id);
    const enrollmentData = enrolledCourses.find((c: any) => c.id === course?.id);
    const isCompleted = enrollmentData?.enrollment_status === 'completed';

    const handleEnroll = async () => {
        if (!user) {
            navigate('/login');
            return;
        }
        setEnrolling(true);
        try {
            await coursesApi.enroll(id!);
            toast.success('Successfully enrolled!');
            fetchCourse();
            fetchEnrolled();
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to enroll');
        } finally {
            setEnrolling(false);
        }
    };

    const handleUnenroll = async () => {
        setEnrolling(true);
        try {
            await coursesApi.unenroll(id!);
            toast.success('Unenrolled from course');
            fetchCourse();
            fetchEnrolled();
        } catch (err: any) {
            toast.error('Failed to unenroll');
        } finally {
            setEnrolling(false);
        }
    };

    const handleComplete = async () => {
        setEnrolling(true);
        try {
            await coursesApi.complete(id!);
            toast.success('🎉 Course completed! Certificate added to your profile.');
            fetchCourse();
            fetchEnrolled();
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to mark as completed');
        } finally {
            setEnrolling(false);
        }
    };

    if (loading) {
        return (
            <div className="pt-24 pb-12 container mx-auto px-4 flex justify-center">
                <Loader2 className="w-10 h-10 animate-spin text-primary mt-20" />
            </div>
        );
    }

    if (!course) {
        return (
            <div className="pt-24 pb-12 container mx-auto px-4 text-center mt-20">
                <p className="text-lg text-muted-foreground">Course not found.</p>
                <Button asChild className="mt-4">
                    <Link to="/courses">Browse Courses</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="pt-24 pb-12 container mx-auto px-4 max-w-4xl">
            <Button variant="ghost" className="gap-2 mb-6" asChild>
                <Link to="/courses">
                    <ArrowLeft className="w-4 h-4" /> Back to Courses
                </Link>
            </Button>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
                {/* Main Content */}
                <div className="space-y-6">
                    <div>
                        <div className="flex items-center gap-3 mb-3">
                            <span className={`text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider ${DIFFICULTY_COLORS[course.difficulty]}`}>
                                {DIFFICULTY_LABELS[course.difficulty]}
                            </span>
                            <span className="text-xs font-medium px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">
                                {MODE_LABELS[course.mode]}
                            </span>
                            {course.certificate_provided && (
                                <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full">
                                    <Award className="w-3 h-3" /> Certificate
                                </span>
                            )}
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${course.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                {course.status}
                            </span>
                        </div>
                        <h1 className="text-3xl font-bold font-heading mb-2">{course.title}</h1>
                        <p className="text-muted-foreground">{course.category}</p>
                    </div>

                    {course.job_title && (
                        <Card className="bg-blue-50 border-blue-200">
                            <CardContent className="p-4 flex items-center gap-3">
                                <Briefcase className="w-5 h-5 text-blue-600 shrink-0" />
                                <div>
                                    <p className="text-sm font-medium text-blue-800">This course prepares you for:</p>
                                    <Link to={`/jobs/${course.linked_job_id}`} className="text-blue-600 hover:underline font-semibold">
                                        {course.job_title}
                                    </Link>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Course Description</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="prose prose-sm max-w-none whitespace-pre-wrap text-muted-foreground">
                                {course.description}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    <Card className="shadow-lg border-t-4 border-t-primary">
                        <CardContent className="p-6 space-y-4">
                            <div className="text-center">
                                <div className="text-3xl font-bold text-primary mb-1">
                                    {parseFloat(course.price) === 0 ? (
                                        <span className="text-green-600">Free</span>
                                    ) : (
                                        `₹${course.price}`
                                    )}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {course.enrollment_count || 0} enrolled
                                    {course.max_enrollments ? ` / ${course.max_enrollments} max` : ''}
                                </p>
                            </div>

                            {user?.role === 'worker' && (
                                <div className="space-y-2">
                                    {isCompleted ? (
                                        <Button className="w-full gap-2 bg-green-600 hover:bg-green-700" disabled>
                                            <CheckCircle2 className="w-4 h-4" /> Completed ✓
                                        </Button>
                                    ) : isEnrolled ? (
                                        <>
                                            <Button className="w-full gap-2" onClick={handleComplete} disabled={enrolling}>
                                                {enrolling ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                                                Mark as Completed
                                            </Button>
                                            <Button variant="outline" className="w-full" onClick={handleUnenroll} disabled={enrolling}>
                                                Unenroll
                                            </Button>
                                        </>
                                    ) : (
                                        <Button className="w-full gap-2 bg-primary hover:bg-primary/90" onClick={handleEnroll} disabled={enrolling || course.status !== 'active'}>
                                            {enrolling ? <Loader2 className="w-4 h-4 animate-spin" /> : <GraduationCap className="w-4 h-4" />}
                                            Enroll Now
                                        </Button>
                                    )}
                                </div>
                            )}

                            {!user && (
                                <Button className="w-full" asChild>
                                    <Link to="/login">Sign in to Enroll</Link>
                                </Button>
                            )}

                            <div className="space-y-3 pt-2 border-t">
                                <div className="flex items-center gap-3 text-sm">
                                    <Clock className="w-4 h-4 text-muted-foreground" />
                                    <span>{course.duration || 'Self-paced'}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm">
                                    <Globe className="w-4 h-4 text-muted-foreground" />
                                    <span>{MODE_LABELS[course.mode]}</span>
                                </div>
                                {course.certificate_provided && (
                                    <div className="flex items-center gap-3 text-sm">
                                        <Award className="w-4 h-4 text-yellow-500" />
                                        <span>Certificate on completion</span>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Building className="w-4 h-4" /> Posted by
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <p className="font-semibold">{course.company_name}</p>
                            {course.company_description && (
                                <p className="text-sm text-muted-foreground line-clamp-3">{course.company_description}</p>
                            )}
                            {course.company_website && (
                                <a href={course.company_website} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                                    Visit website →
                                </a>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
