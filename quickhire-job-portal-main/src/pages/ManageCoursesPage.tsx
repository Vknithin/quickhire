import React, { useState, useEffect } from 'react';
import { courses as coursesApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, GraduationCap, Users, Eye, Trash2, Loader2, ToggleLeft, ToggleRight, Award } from 'lucide-react';
import { Link } from 'react-router-dom';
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

export default function ManageCoursesPage() {
    const { user } = useAuth();
    const [coursesList, setCoursesList] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) {
            fetchCourses();
        }
    }, [user]);

    const fetchCourses = async () => {
        try {
            const { data } = await coursesApi.listByEmployer(user?.id);
            setCoursesList(data);
        } catch (err) {
            console.error('Error fetching courses:', err);
            toast.error('Failed to load courses');
        } finally {
            setLoading(false);
        }
    };

    const deleteCourse = async (id: string) => {
        if (!confirm('Are you sure you want to delete this course?')) return;
        try {
            await coursesApi.delete(id);
            setCoursesList(coursesList.filter(c => c.id !== id));
            toast.success('Course deleted');
        } catch (err) {
            toast.error('Failed to delete course');
        }
    };

    const toggleStatus = async (id: string, currentStatus: string) => {
        const newStatus = currentStatus === 'active' ? 'closed' : 'active';
        try {
            await coursesApi.toggleStatus(id, newStatus);
            setCoursesList(coursesList.map(c => c.id === id ? { ...c, status: newStatus } : c));
            toast.success(`Course ${newStatus === 'active' ? 'activated' : 'closed'}`);
        } catch (err) {
            toast.error('Failed to update course status');
        }
    };

    return (
        <div className="pt-24 pb-12 container mx-auto px-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold font-heading">Manage Courses</h1>
                    <p className="text-muted-foreground">Create and manage certification courses for your job openings.</p>
                </div>
                <Button className="rounded-full gap-2 bg-primary shadow-elegant" asChild>
                    <Link to="/dashboard/company/courses/post">
                        <Plus className="w-4 h-4" /> Post a New Course
                    </Link>
                </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <Card className="bg-primary/5 border-primary/20">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Courses</CardTitle>
                        <GraduationCap className="w-4 h-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{coursesList.length}</div>
                    </CardContent>
                </Card>
                <Card className="bg-secondary/5 border-secondary/20">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Enrollments</CardTitle>
                        <Users className="w-4 h-4 text-secondary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {coursesList.reduce((sum, c) => sum + (c.enrollment_count || 0), 0)}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="space-y-6">
                <h2 className="text-2xl font-bold font-heading">Your Courses</h2>

                {loading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : coursesList.length > 0 ? (
                    <div className="grid gap-4">
                        {coursesList.map((course) => (
                            <Card key={course.id} className="hover:shadow-md transition-shadow">
                                <CardContent className="p-6">
                                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-xl font-bold">{course.title}</h3>
                                                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${course.status === 'active'
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-gray-100 text-gray-500'
                                                    }`}>
                                                    {course.status}
                                                </span>
                                                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${DIFFICULTY_COLORS[course.difficulty]}`}>
                                                    {DIFFICULTY_LABELS[course.difficulty]}
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                                                <span className="flex items-center gap-1">
                                                    {course.category || 'Uncategorized'}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    {course.duration || 'Self-paced'}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Users className="w-3.5 h-3.5" /> {course.enrollment_count || 0} enrolled
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    {parseFloat(course.price) === 0 ? '🆓 Free' : `₹${course.price}`}
                                                </span>
                                                {course.job_title && (
                                                    <span className="flex items-center gap-1 text-blue-600">
                                                        📋 {course.job_title}
                                                    </span>
                                                )}
                                                <span className="flex items-center gap-1">
                                                    Posted: {new Date(course.created_at).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex gap-2 flex-wrap">
                                            <Button variant="outline" size="sm" className="gap-2" asChild>
                                                <Link to={`/courses/${course.id}`}>
                                                    <Eye className="w-4 h-4" /> View
                                                </Link>
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-muted-foreground hover:text-yellow-600"
                                                onClick={() => toggleStatus(course.id, course.status)}
                                                title={course.status === 'active' ? 'Close course' : 'Reactivate course'}
                                            >
                                                {course.status === 'active'
                                                    ? <ToggleRight className="w-4 h-4" />
                                                    : <ToggleLeft className="w-4 h-4" />
                                                }
                                            </Button>
                                            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => deleteCourse(course.id)}>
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
                                <GraduationCap className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <div className="space-y-1">
                                <p className="font-medium text-lg">No courses yet</p>
                                <p className="text-muted-foreground">Create your first certification course to train potential candidates.</p>
                            </div>
                            <Button asChild>
                                <Link to="/dashboard/company/courses/post">Post Your First Course</Link>
                            </Button>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
