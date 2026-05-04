import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Briefcase, Users, Search, CheckCircle2, MapPin, DollarSign, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { jobs as jobsApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import footerLogo from '@/assets/logo.png';

export default function LandingPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [latestJobs, setLatestJobs] = useState<any[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [heroSearch, setHeroSearch] = useState('');

  useEffect(() => {
    fetchLatestJobs();
  }, []);

  const fetchLatestJobs = async () => {
    try {
      const { data } = await jobsApi.list();
      setLatestJobs(data.slice(0, 6)); // Show up to 6 latest
    } catch (err) {
      console.error('Error fetching jobs:', err);
    } finally {
      setLoadingJobs(false);
    }
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroSearch.trim()) {
      navigate(`/jobs?q=${encodeURIComponent(heroSearch.trim())}`);
    } else {
      navigate('/jobs');
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Hero Section */}
      <section className="container mx-auto px-4 pt-32 pb-20">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-balance">
              Connecting <span className="text-primary">Talent</span> with <span className="text-secondary">Opportunity</span>
            </h1>
            <p className="mt-6 text-xl text-muted-foreground max-w-2xl mx-auto">
              QuickHire is the most vibrant job portal for both employers and job seekers.
              Find your next career move or hire the perfect candidate today.
            </p>
          </motion.div>

          {/* Hero Search Bar */}
          <motion.form
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            onSubmit={handleHeroSearch}
            className="max-w-2xl mx-auto"
          >
            <div className="flex items-center gap-2 bg-background/80 backdrop-blur border-2 border-primary/20 rounded-full px-3 py-2 shadow-lg hover:border-primary/40 transition-colors focus-within:border-primary/60">
              <Search className="w-5 h-5 text-muted-foreground ml-2 shrink-0" />
              <input
                type="text"
                placeholder="Search job titles, companies, locations..."
                className="flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground text-lg py-2 px-2"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
              />
              <Button type="submit" size="lg" className="rounded-full px-8 shrink-0">
                Search
              </Button>
            </div>
          </motion.form>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
          >
            <Button size="lg" className="rounded-full px-8 h-14 text-lg font-semibold group bg-primary hover:bg-primary/90 transition-all shadow-elegant" asChild>
              <Link to="/register/freelancer">
                Find Work (Freelance) <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="rounded-full px-8 h-14 text-lg font-semibold border-2 hover:bg-muted" asChild>
              <Link to="/register/company">
                Post a Job <Briefcase className="ml-2 w-5 h-5" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Role Selection Cards */}
      <section className="container mx-auto px-4 py-20">
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* For Freelancers */}
          <motion.div
            whileHover={{ y: -5 }}
            className="p-8 rounded-3xl glass space-y-6 flex flex-col items-center text-center group"
          >
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-300">
              <Users className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold">For Freelancers</h3>
            <ul className="space-y-3 text-left w-full text-sm">
              {[
                'Build a standout profile',
                'Apply to freelance gigs',
                'Get hired quickly',
                'Work flexibly'
              ].map((text, i) => (
                <li key={i} className="flex items-center gap-3 text-muted-foreground">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  {text}
                </li>
              ))}
            </ul>
            <Button className="w-full rounded-xl py-6 mt-auto" variant="secondary" asChild>
              <Link to="/register/freelancer">Join as Freelancer</Link>
            </Button>
          </motion.div>

          {/* For Candidates */}
          <motion.div
            whileHover={{ y: -5 }}
            className="p-8 rounded-3xl glass space-y-6 flex flex-col items-center text-center group"
          >
            <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center text-accent group-hover:bg-accent group-hover:text-white transition-colors duration-300">
              <Users className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold">For Candidates</h3>
            <ul className="space-y-3 text-left w-full text-sm">
              {[
                'Apply to full-time roles',
                'Connect with companies',
                'Advance your career',
                'Track applications'
              ].map((text, i) => (
                <li key={i} className="flex items-center gap-3 text-muted-foreground">
                  <CheckCircle2 className="w-4 h-4 text-accent" />
                  {text}
                </li>
              ))}
            </ul>
            <Button className="w-full rounded-xl py-6 mt-auto" variant="secondary" asChild>
              <Link to="/register/candidate">Join as Candidate</Link>
            </Button>
          </motion.div>

          {/* For Companies */}
          <motion.div
            whileHover={{ y: -5 }}
            className="p-8 rounded-3xl glass space-y-6 flex flex-col items-center text-center group"
          >
            <div className="w-16 h-16 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary group-hover:bg-secondary group-hover:text-white transition-colors duration-300">
              <Briefcase className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold">For Companies</h3>
            <ul className="space-y-3 text-left w-full text-sm">
              {[
                'Post job openings',
                'Find top-tier talent',
                'Manage candidates easily',
                'Showcase company culture'
              ].map((text, i) => (
                <li key={i} className="flex items-center gap-3 text-muted-foreground">
                  <CheckCircle2 className="w-4 h-4 text-secondary" />
                  {text}
                </li>
              ))}
            </ul>
            <Button className="w-full rounded-xl py-6 mt-auto" variant="secondary" asChild>
              <Link to="/register/company">Hire Talent</Link>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Latest Jobs - Now fetched from API */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/5 -z-10 blur-3xl opacity-30" />
        <div className="container mx-auto px-4">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-4xl font-bold">Latest Opportunities</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Check out some of the most recent jobs posted on QuickHire.
            </p>
          </div>

          {loadingJobs ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : latestJobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {latestJobs.map((job) => (
                <Link key={job.id} to={`/ jobs / ${job.id} `} className="group">
                  <div className="bg-background p-6 rounded-2xl shadow-sm border hover:border-primary/50 transition-all hover:shadow-md">
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-12 h-12 bg-muted rounded-xl flex items-center justify-center">
                        <Briefcase className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <span className="text-xs font-medium px-2 py-1 bg-secondary/10 text-secondary rounded-full">
                        {job.job_type}
                      </span>
                    </div>
                    <h4 className="text-xl font-bold mb-1 group-hover:text-primary transition-colors">{job.title}</h4>
                    <p className="text-muted-foreground text-sm mb-2">{job.company_name || 'Employer'}</p>
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground mb-4">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {job.location}
                      </span>
                      {job.salary_range && (
                        <span className="flex items-center gap-1">
                          <DollarSign className="w-3 h-3" /> {job.salary_range}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        {new Date(job.created_at).toLocaleDateString()}
                      </span>
                      <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-primary" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No jobs posted yet. Be the first employer to post!</p>
              <Button className="mt-4" asChild>
                <Link to="/register/company">Post a Job</Link>
              </Button>
            </div>
          )}

          {latestJobs.length > 0 && (
            <div className="text-center mt-10">
              <Button variant="outline" className="rounded-full px-8" asChild>
                <Link to="/jobs">View All Jobs <ArrowRight className="ml-2 w-4 h-4" /></Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-12 border-t mt-20">
        <div className="flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <img src={footerLogo} alt="QuickHire Logo" className="w-10 h-10 rounded-lg object-contain" />
            <span className="text-2xl font-bold font-heading">QuickHire</span>
          </div>
          <div className="flex gap-8 text-muted-foreground text-sm">
            <Link to="/jobs" className="hover:text-primary transition-colors">Browse Jobs</Link>
            <Link to="/register/company" className="hover:text-primary transition-colors">Post a Job</Link>
            {isAuthenticated ? (
              <Link to="/dashboard" className="hover:text-primary transition-colors">Dashboard</Link>
            ) : (
              <Link to="/login" className="hover:text-primary transition-colors">Sign In</Link>
            )}
          </div>
          <p className="text-muted-foreground text-sm">© 2026 QuickHire. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
