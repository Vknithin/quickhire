import React, { useState, useEffect } from 'react';
import { courses as coursesApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Search, GraduationCap, Clock, MapPin, DollarSign, ArrowRight, Loader2, Filter, Award, Briefcase } from 'lucide-react';
import { Link, useSearchParams, Navigate } from 'react-router-dom';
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

export default function CoursesPage() {
    const { user } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();

    const [coursesList, setCoursesList] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState(searchParams.get('q') || '');
    const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || '');
    const [difficultyFilter, setDifficultyFilter] = useState(searchParams.get('difficulty') || '');
    const [modeFilter, setModeFilter] = useState(searchParams.get('mode') || '');

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchCourses();
        }, 300);
        return () => clearTimeout(timer);
    }, [search, categoryFilter, difficultyFilter, modeFilter]);

    const fetchCourses = async () => {
        setLoading(true);
        try {
            const filters: any = {};
            if (search) filters.q = search;
            if (categoryFilter) filters.category = categoryFilter;
            if (difficultyFilter) filters.difficulty = difficultyFilter;
            if (modeFilter) filters.mode = modeFilter;

            const { data } = await coursesApi.list(filters);
            setCoursesList(data);

            const params = new URLSearchParams();
            if (search) params.set('q', search);
            if (categoryFilter) params.set('category', categoryFilter);
            if (difficultyFilter) params.set('difficulty', difficultyFilter);
            if (modeFilter) params.set('mode', modeFilter);
            setSearchParams(params, { replace: true });
        } catch (err) {
            console.error('Error fetching courses:', err);
            toast.error('Failed to load courses');
        } finally {
            setLoading(false);
        }
    };

    const activeFilterCount = (categoryFilter ? 1 : 0) + (difficultyFilter ? 1 : 0) + (modeFilter ? 1 : 0);

    const clearAllFilters = () => {
        setSearch('');
        setCategoryFilter('');
        setDifficultyFilter('');
        setModeFilter('');
    };

    if (user?.role === 'admin') {
        return <Navigate to="/dashboard/admin" replace />;
    }

    return (
        <div className="pt-24 pb-12 container mx-auto px-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold font-heading">Certification Courses</h1>
                    <p className="text-muted-foreground">Upskill yourself with employer-certified training programs.</p>
                </div>
                {user?.role === 'worker' && (
                    <Button variant="outline" className="gap-2" asChild>
                        <Link to="/dashboard/candidate/courses">
                            <Award className="w-4 h-4" /> My Courses
                        </Link>
                    </Button>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8">
                <div className="space-y-6">
                    <Card className="p-2 border-primary/20 shadow-sm">
                        <div className="flex flex-col sm:flex-row gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search courses by title, category, or company..."
                                    className="pl-10 h-11 border-none focus-visible:ring-0"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                            <Button className="h-11 px-8 rounded-lg bg-primary" onClick={fetchCourses}>Search</Button>
                        </div>
                    </Card>

                    {activeFilterCount > 0 && (
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm text-muted-foreground">Active filters:</span>
                            {categoryFilter && (
                                <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 bg-primary/10 text-primary rounded-full">
                                    {categoryFilter}
                                    <button onClick={() => setCategoryFilter('')} className="ml-0.5 hover:text-primary/70">×</button>
                                </span>
                            )}
                            {difficultyFilter && (
                                <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 bg-primary/10 text-primary rounded-full">
                                    {DIFFICULTY_LABELS[difficultyFilter]}
                                    <button onClick={() => setDifficultyFilter('')} className="ml-0.5 hover:text-primary/70">×</button>
                                </span>
                            )}
                            {modeFilter && (
                                <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 bg-primary/10 text-primary rounded-full">
                                    {MODE_LABELS[modeFilter]}
                                    <button onClick={() => setModeFilter('')} className="ml-0.5 hover:text-primary/70">×</button>
                                </span>
                            )}
                            <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-xs">Clear All</Button>
                        </div>
                    )}

                    {loading ? (
                        <div className="flex justify-center py-20">
                            <Loader2 className="w-10 h-10 animate-spin text-primary" />
                        </div>
                    ) : coursesList.length > 0 ? (
                        <div className="grid gap-4">
                            {coursesList.map((course) => (
                                <Card key={course.id} className="group hover:shadow-lg transition-all duration-300 border-l-4 border-l-transparent hover:border-l-primary overflow-hidden">
                                    <CardContent className="p-0">
                                        <Link to={`/courses/${course.id}`} className="block p-6">
                                            <div className="flex flex-col md:flex-row justify-between gap-4">
                                                <div className="flex gap-4">
                                                    <div className="w-14 h-14 bg-gradient-to-br from-primary/20 to-primary/5 rounded-2xl flex items-center justify-center shrink-0">
                                                        <GraduationCap className="w-7 h-7 text-primary" />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <h3 className="text-xl font-bold group-hover:text-primary transition-colors">{course.title}</h3>
                                                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                                                            <span className="flex items-center gap-1.5 font-medium text-foreground/80">
                                                                {course.company_name || 'Verified Employer'}
                                                            </span>
                                                            <span className="flex items-center gap-1.5">
                                                                <Clock className="w-3.5 h-3.5" /> {course.duration || 'Self-paced'}
                                                            </span>
                                                            <span className="flex items-center gap-1.5">
                                                                <DollarSign className="w-3.5 h-3.5" />
                                                                {parseFloat(course.price) === 0 ? (
                                                                    <span className="text-green-600 font-semibold">Free</span>
                                                                ) : (
                                                                    `₹${course.price}`
                                                                )}
                                                            </span>
                                                            {course.job_title && (
                                                                <span className="flex items-center gap-1.5">
                                                                    <Briefcase className="w-3.5 h-3.5" /> For: {course.job_title}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className={`text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider ${DIFFICULTY_COLORS[course.difficulty] || 'bg-gray-100 text-gray-700'}`}>
                                                        {DIFFICULTY_LABELS[course.difficulty] || course.difficulty}
                                                    </span>
                                                    <span className="text-xs font-medium px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">
                                                        {MODE_LABELS[course.mode] || course.mode}
                                                    </span>
                                                    {course.certificate_provided && (
                                                        <Award className="w-4 h-4 text-yellow-500" />
                                                    )}
                                                    <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                                                </div>
                                            </div>
                                        </Link>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <Card className="py-20 border-dashed">
                            <CardContent className="flex flex-col items-center text-center space-y-4">
                                <Search className="w-12 h-12 text-muted-foreground opacity-20" />
                                <div className="space-y-1">
                                    <p className="font-medium text-lg">No courses found</p>
                                    <p className="text-muted-foreground">Try adjusting your search filters.</p>
                                </div>
                                <Button variant="outline" onClick={clearAllFilters}>Clear All Filters</Button>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Sidebar Filters */}
                <div className="hidden lg:block space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Filter className="w-4 h-4" /> Filters
                                {activeFilterCount > 0 && (
                                    <span className="ml-auto text-xs font-medium px-2 py-0.5 bg-primary text-white rounded-full">
                                        {activeFilterCount}
                                    </span>
                                )}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-3">
                                <Label className="text-sm font-semibold">Category</Label>
                                <Input
                                    placeholder="e.g. Web Development"
                                    className="h-9 text-sm"
                                    value={categoryFilter}
                                    onChange={(e) => setCategoryFilter(e.target.value)}
                                />
                            </div>

                            <div className="space-y-3">
                                <Label className="text-sm font-semibold">Difficulty</Label>
                                <div className="space-y-2">
                                    {['beginner', 'intermediate', 'advanced'].map((level) => (
                                        <label
                                            key={level}
                                            className="flex items-center gap-2 cursor-pointer group"
                                            onClick={() => setDifficultyFilter(difficultyFilter === level ? '' : level)}
                                        >
                                            <div className={`w-4 h-4 rounded border transition-colors flex items-center justify-center
                        ${difficultyFilter === level ? 'bg-primary border-primary' : 'group-hover:border-primary'}`}>
                                                {difficultyFilter === level && (
                                                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                )}
                                            </div>
                                            <span className={`text-sm transition-colors ${difficultyFilter === level ? 'text-foreground font-medium' : 'text-muted-foreground group-hover:text-foreground'}`}>
                                                {DIFFICULTY_LABELS[level]}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-3">
                                <Label className="text-sm font-semibold">Mode</Label>
                                <div className="space-y-2">
                                    {['online', 'offline', 'hybrid'].map((m) => (
                                        <label
                                            key={m}
                                            className="flex items-center gap-2 cursor-pointer group"
                                            onClick={() => setModeFilter(modeFilter === m ? '' : m)}
                                        >
                                            <div className={`w-4 h-4 rounded border transition-colors flex items-center justify-center
                        ${modeFilter === m ? 'bg-primary border-primary' : 'group-hover:border-primary'}`}>
                                                {modeFilter === m && (
                                                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                )}
                                            </div>
                                            <span className={`text-sm transition-colors ${modeFilter === m ? 'text-foreground font-medium' : 'text-muted-foreground group-hover:text-foreground'}`}>
                                                {MODE_LABELS[m]}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {activeFilterCount > 0 && (
                                <Button variant="ghost" size="sm" className="w-full" onClick={clearAllFilters}>
                                    Clear All Filters
                                </Button>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="bg-primary text-white overflow-hidden relative">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-2xl -mr-12 -mt-12" />
                        <CardHeader>
                            <CardTitle>Get Certified!</CardTitle>
                            <CardDescription className="text-white/70">Complete courses to build your profile and stand out to employers.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button variant="secondary" className="w-full font-bold" asChild>
                                <Link to="/profile">View Profile</Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
