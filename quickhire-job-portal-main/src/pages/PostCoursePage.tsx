import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { courses, jobs as jobsApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, GraduationCap } from 'lucide-react';
import { toast } from 'sonner';

import { z } from 'zod';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

const courseSchema = z.object({
    title: z.string().min(5, 'Title must be at least 5 characters').max(200, 'Title is too long'),
    description: z.string().min(20, 'Description must be at least 20 characters'),
    category: z.string().min(2, 'Category is required'),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
    duration: z.string().min(2, 'Duration is required'),
    mode: z.enum(['online', 'offline', 'hybrid']),
    price: z.string().optional(),
    certificateProvided: z.boolean(),
    maxEnrollments: z.string().optional(),
    jobId: z.string().optional(),
});

type CourseFormValues = z.infer<typeof courseSchema>;

export default function PostCoursePage() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [employerJobs, setEmployerJobs] = useState<any[]>([]);

    useEffect(() => {
        if (user) {
            jobsApi.listByEmployer(user.id).then(res => setEmployerJobs(res.data)).catch(() => { });
        }
    }, [user]);

    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm<CourseFormValues>({
        resolver: zodResolver(courseSchema),
        defaultValues: {
            title: '',
            description: '',
            category: '',
            difficulty: 'beginner',
            duration: '',
            mode: 'online',
            price: '',
            certificateProvided: true,
            maxEnrollments: '',
            jobId: '',
        },
    });

    const onSubmit = async (data: CourseFormValues) => {
        setLoading(true);
        try {
            await courses.create({
                ...data,
                price: data.price ? parseFloat(data.price) : 0,
                maxEnrollments: data.maxEnrollments ? parseInt(data.maxEnrollments) : null,
                jobId: data.jobId && data.jobId !== 'none' ? parseInt(data.jobId) : null,
            });
            toast.success('Course published successfully!');
            navigate('/dashboard/company/courses');
        } catch (err: any) {
            toast.error('Failed to post course: ' + (err.response?.data?.error || err.message));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="pt-24 pb-12 container mx-auto px-4 max-w-3xl">
            <div className="mb-8">
                <Button variant="ghost" className="gap-2 mb-4" asChild>
                    <Link to="/dashboard/company/courses">
                        <ArrowLeft className="w-4 h-4" /> Back to Courses
                    </Link>
                </Button>
                <h1 className="text-3xl font-bold font-heading">Post a Certification Course</h1>
                <p className="text-muted-foreground">Create a training course to upskill candidates for your open positions.</p>
            </div>

            <Card className="shadow-lg border-t-4 border-t-primary">
                <CardHeader>
                    <CardTitle className="text-xl flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-primary" /> Course Details
                    </CardTitle>
                    <CardDescription>Provide clear details so workers understand what they'll learn.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="title">Course Title</Label>
                            <Input id="title" placeholder="e.g. Advanced React Development Certification" {...register('title')} />
                            {errors.title && <p className="text-red-500 text-sm">{errors.title.message}</p>}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="category">Category</Label>
                                <Input id="category" placeholder="e.g. Web Development, Data Science" {...register('category')} />
                                {errors.category && <p className="text-red-500 text-sm">{errors.category.message}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="difficulty">Difficulty Level</Label>
                                <Controller
                                    control={control}
                                    name="difficulty"
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select level" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="beginner">Beginner</SelectItem>
                                                <SelectItem value="intermediate">Intermediate</SelectItem>
                                                <SelectItem value="advanced">Advanced</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="duration">Duration</Label>
                                <Input id="duration" placeholder="e.g. 4 weeks, 20 hours" {...register('duration')} />
                                {errors.duration && <p className="text-red-500 text-sm">{errors.duration.message}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="mode">Mode</Label>
                                <Controller
                                    control={control}
                                    name="mode"
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select mode" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="online">Online</SelectItem>
                                                <SelectItem value="offline">Offline</SelectItem>
                                                <SelectItem value="hybrid">Hybrid</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="price">Price (0 = Free)</Label>
                                <Input id="price" type="number" min="0" step="0.01" placeholder="0" {...register('price')} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="maxEnrollments">Max Enrollments (Optional)</Label>
                                <Input id="maxEnrollments" type="number" min="1" placeholder="Unlimited" {...register('maxEnrollments')} />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="jobId">Link to Job Post (Optional)</Label>
                            <Controller
                                control={control}
                                name="jobId"
                                render={({ field }) => (
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a job to link..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">No linked job</SelectItem>
                                            {employerJobs.map((job) => (
                                                <SelectItem key={job.id} value={String(job.id)}>
                                                    {job.title}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                            <p className="text-xs text-muted-foreground">Link this course to a job opening to show candidates what skills they need.</p>
                        </div>

                        <div className="flex items-center gap-3">
                            <Controller
                                control={control}
                                name="certificateProvided"
                                render={({ field }) => (
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={field.value}
                                            onChange={field.onChange}
                                            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                                        />
                                        <span className="text-sm font-medium">Certificate provided upon completion</span>
                                    </label>
                                )}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">Course Description</Label>
                            <Textarea
                                id="description"
                                placeholder="Describe the course curriculum, learning outcomes, prerequisites..."
                                className="min-h-[200px]"
                                {...register('description')}
                            />
                            {errors.description && <p className="text-red-500 text-sm">{errors.description.message}</p>}
                        </div>

                        <div className="flex justify-end gap-3 pt-4">
                            <Button variant="outline" type="button" onClick={() => navigate('/dashboard/company/courses')}>
                                Cancel
                            </Button>
                            <Button type="submit" className="px-8 bg-primary hover:bg-primary/90" disabled={loading}>
                                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Publish Course'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
