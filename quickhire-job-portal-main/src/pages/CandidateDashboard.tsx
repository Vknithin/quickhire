import React, { useState, useEffect, useCallback } from 'react';
import { jobs as jobsApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useBookmarks } from '@/hooks/useBookmarks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Search, Briefcase, MapPin, DollarSign, ArrowRight, Loader2, Filter, LogIn, FileText, Bookmark, Heart } from 'lucide-react';
import { Link, useSearchParams, Navigate } from 'react-router-dom';
import { toast } from 'sonner';

const JOB_TYPES = ['full-time', 'part-time', 'contract', 'remote'];
const JOB_TYPE_LABELS: Record<string, string> = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  'contract': 'Contract',
  'remote': 'Remote',
};

export default function CandidateDashboard() {
  const { user } = useAuth();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const [searchParams, setSearchParams] = useSearchParams();

  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [selectedTypes, setSelectedTypes] = useState<string[]>(() => {
    const t = searchParams.get('type');
    return t ? t.split(',') : [];
  });
  const [locationFilter, setLocationFilter] = useState(searchParams.get('location') || '');
  const [salaryMin, setSalaryMin] = useState(searchParams.get('salaryMin') || '');
  const [salaryMax, setSalaryMax] = useState(searchParams.get('salaryMax') || '');

  // Debounced fetch
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchJobs();
    }, 300);
    return () => clearTimeout(timer);
  }, [search, selectedTypes, locationFilter, salaryMin, salaryMax]);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const filters: any = {};
      if (search) filters.q = search;
      if (selectedTypes.length > 0) filters.type = selectedTypes.join(',');
      if (locationFilter) filters.location = locationFilter;
      if (salaryMin) filters.salaryMin = salaryMin;
      if (salaryMax) filters.salaryMax = salaryMax;

      const { data } = await jobsApi.list(filters);
      setJobs(data);

      // Update URL params (without navigation)
      const params = new URLSearchParams();
      if (search) params.set('q', search);
      if (selectedTypes.length > 0) params.set('type', selectedTypes.join(','));
      if (locationFilter) params.set('location', locationFilter);
      if (salaryMin) params.set('salaryMin', salaryMin);
      if (salaryMax) params.set('salaryMax', salaryMax);
      setSearchParams(params, { replace: true });
    } catch (err) {
      console.error('Error fetching jobs:', err);
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const toggleType = (type: string) => {
    setSelectedTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const activeFilterCount = selectedTypes.length + (locationFilter ? 1 : 0) + (salaryMin ? 1 : 0) + (salaryMax ? 1 : 0);

  const clearAllFilters = () => {
    setSearch('');
    setSelectedTypes([]);
    setLocationFilter('');
    setSalaryMin('');
    setSalaryMax('');
  };

  if (user?.role === 'admin') {
      return <Navigate to="/dashboard/admin" replace />;
  }

  if (!user) {
    return (
      <div className="pt-24 pb-12 container mx-auto px-4">
        <Card className="max-w-md mx-auto mt-12">
          <CardContent className="flex flex-col items-center text-center space-y-4 py-12">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <LogIn className="w-8 h-8 text-primary" />
            </div>
            <div className="space-y-1">
              <p className="font-medium text-lg">Sign in to browse jobs</p>
              <p className="text-muted-foreground">Create an account or sign in to discover job opportunities.</p>
            </div>
            <div className="flex gap-3">
              <Button asChild>
                <Link to="/login">Sign In</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/register/candidate">Create Account</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-12 container mx-auto px-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold font-heading">Find Your Dream Job</h1>
          <p className="text-muted-foreground">Browse thousands of opportunities tailored for you.</p>
        </div>
        <div className="flex gap-2">
          {user?.role === 'worker' && (
            <>
              <Button variant="outline" className="gap-2" asChild>
                <Link to="/dashboard/candidate/saved">
                  <Bookmark className="w-4 h-4" /> Saved Jobs
                </Link>
              </Button>
              <Button variant="outline" className="gap-2" asChild>
                <Link to="/dashboard/candidate/applications">
                  <FileText className="w-4 h-4" /> My Applications
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Search and Filters */}
      < div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8" >
        <div className="space-y-6">
          <Card className="p-2 border-primary/20 shadow-sm">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by title, location, or company..."
                  className="pl-10 h-11 border-none focus-visible:ring-0"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Button className="h-11 px-8 rounded-lg bg-primary" onClick={fetchJobs}>Search Jobs</Button>
            </div>
          </Card>

          {/* Active filter indicators */}
          {activeFilterCount > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-muted-foreground">Active filters:</span>
              {selectedTypes.map(type => (
                <span key={type} className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 bg-primary/10 text-primary rounded-full">
                  {JOB_TYPE_LABELS[type]}
                  <button onClick={() => toggleType(type)} className="ml-0.5 hover:text-primary/70">×</button>
                </span>
              ))}
              {locationFilter && (
                <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 bg-primary/10 text-primary rounded-full">
                  📍 {locationFilter}
                  <button onClick={() => setLocationFilter('')} className="ml-0.5 hover:text-primary/70">×</button>
                </span>
              )}
              {(salaryMin || salaryMax) && (
                <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 bg-primary/10 text-primary rounded-full">
                  💰 {salaryMin || '0'} – {salaryMax || '∞'}
                  <button onClick={() => { setSalaryMin(''); setSalaryMax(''); }} className="ml-0.5 hover:text-primary/70">×</button>
                </span>
              )}
              <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-xs">Clear All</Button>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
          ) : jobs.length > 0 ? (
            <div className="grid gap-4">
              {jobs.map((job) => (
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
                      {user?.role === 'worker' && (
                        <button
                          onClick={(e) => { e.preventDefault(); toggleBookmark(job.id); }}
                          className="p-4 mr-2 mt-4 rounded-full hover:bg-muted transition-colors"
                          title={isBookmarked(job.id) ? 'Remove from saved' : 'Save job'}
                        >
                          <Bookmark
                            className={`w-5 h-5 transition-colors ${isBookmarked(job.id)
                              ? 'fill-primary text-primary'
                              : 'text-muted-foreground hover:text-primary'
                              }`}
                          />
                        </button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="py-20 border-dashed">
              <CardContent className="flex flex-col items-center text-center space-y-4">
                <Search className="w-12 h-12 text-muted-foreground opacity-20" />
                <div className="space-y-1">
                  <p className="font-medium text-lg">No jobs found</p>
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
              {/* Job Type */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold">Job Type</Label>
                <div className="space-y-2">
                  {JOB_TYPES.map((type) => (
                    <label key={type} className="flex items-center gap-2 cursor-pointer group" onClick={() => toggleType(type)}>
                      <div className={`w-4 h-4 rounded border transition-colors flex items-center justify-center
                        ${selectedTypes.includes(type)
                          ? 'bg-primary border-primary'
                          : 'group-hover:border-primary'}`}
                      >
                        {selectedTypes.includes(type) && (
                          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                      <span className={`text-sm transition-colors ${selectedTypes.includes(type) ? 'text-foreground font-medium' : 'text-muted-foreground group-hover:text-foreground'}`}>
                        {JOB_TYPE_LABELS[type]}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Location */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold">Location</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="e.g. New York, Remote..."
                    className="pl-9 h-9 text-sm"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                  />
                </div>
              </div>

              {/* Salary Range */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold">Salary Range</Label>
                <div className="flex gap-2 items-center">
                  <Input
                    placeholder="Min"
                    className="h-9 text-sm"
                    value={salaryMin}
                    onChange={(e) => setSalaryMin(e.target.value)}
                  />
                  <span className="text-muted-foreground text-xs">to</span>
                  <Input
                    placeholder="Max"
                    className="h-9 text-sm"
                    value={salaryMax}
                    onChange={(e) => setSalaryMax(e.target.value)}
                  />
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
              <CardTitle>Ready for hire?</CardTitle>
              <CardDescription className="text-white/70">Complete your profile to stand out to employers.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="secondary" className="w-full font-bold" asChild>
                <Link to="/profile">Complete Profile</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div >
    </div >
  );
}
