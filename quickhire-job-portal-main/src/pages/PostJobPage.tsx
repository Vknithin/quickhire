import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { jobs } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import { z } from 'zod';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

// Define the validation schema using Zod
const jobSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters long").max(100, "Title is too long"),
  jobType: z.enum(['full-time', 'part-time', 'contract', 'remote']),
  location: z.string().min(2, "Location is required"),
  salaryRange: z.string().optional(),
  description: z.string().min(20, "Description must be at least 20 characters long"),
});

type JobFormValues = z.infer<typeof jobSchema>;

export default function PostJobPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  // Initialize react-hook-form with Zod
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<JobFormValues>({
    resolver: zodResolver(jobSchema),
    defaultValues: {
      title: '',
      jobType: 'full-time',
      location: '',
      salaryRange: '',
      description: '',
    },
  });

  const onSubmit = async (data: JobFormValues) => {
    setLoading(true);

    const jobData = {
      ...data,
      status: 'open',
    };

    try {
      await jobs.create(jobData);
      toast.success('Job posted successfully!');
      navigate('/dashboard/company');
    } catch (err: any) {
      toast.error('Failed to post job: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-24 pb-12 container mx-auto px-4 max-w-3xl">
      <div className="mb-8">
        <Button variant="ghost" className="gap-2 mb-4" asChild>
          <Link to="/dashboard/company">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
        </Button>
        <h1 className="text-3xl font-bold font-heading">Post a Job</h1>
        <p className="text-muted-foreground">Fill in the details below to find your next great hire.</p>
      </div>

      <Card className="shadow-lg border-t-4 border-t-primary">
        <CardHeader>
          <CardTitle className="text-xl flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" /> Job Details
          </CardTitle>
          <CardDescription>Provide a clear title and description to attract the right candidates.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title">Job Title</Label>
              <Input id="title" placeholder="e.g. Senior Frontend Engineer" {...register('title')} />
              {errors.title && <p className="text-red-500 text-sm">{errors.title.message}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="jobType">Job Type</Label>
                <Controller
                  control={control}
                  name="jobType"
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="full-time">Full-time</SelectItem>
                        <SelectItem value="part-time">Part-time</SelectItem>
                        <SelectItem value="contract">Contract</SelectItem>
                        <SelectItem value="remote">Remote</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.jobType && <p className="text-red-500 text-sm">{errors.jobType.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" placeholder="e.g. Remote or New York, NY" {...register('location')} />
                {errors.location && <p className="text-red-500 text-sm">{errors.location.message}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="salaryRange">Salary Range (Optional)</Label>
              <Input id="salaryRange" placeholder="e.g. $80k - $120k / year" {...register('salaryRange')} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Job Description</Label>
              <Textarea
                id="description"
                placeholder="Describe the role, responsibilities, and requirements..."
                className="min-h-[200px]"
                {...register('description')}
              />
              {errors.description && <p className="text-red-500 text-sm">{errors.description.message}</p>}
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="outline" type="button" onClick={() => navigate('/dashboard/company')}>
                Cancel
              </Button>
              <Button type="submit" className="px-8 bg-primary hover:bg-primary/90" disabled={loading}>
                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Publish Job'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
