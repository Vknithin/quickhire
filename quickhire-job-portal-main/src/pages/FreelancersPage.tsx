import React, { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { profiles as profilesApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Loader2,
    User,
    Search,
    Wrench,
    Briefcase,
    ExternalLink,
    Eye,
} from 'lucide-react';
import { toast } from 'sonner';

export default function FreelancersPage() {
    const { user } = useAuth();
    
    const [freelancers, setFreelancers] = useState<any[]>([]);
    const [filteredFreelancers, setFilteredFreelancers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        fetchFreelancers();
    }, []);

    useEffect(() => {
        if (!searchQuery.trim()) {
            setFilteredFreelancers(freelancers);
            return;
        }
        const query = searchQuery.toLowerCase();
        const filtered = freelancers.filter(f =>
            (f.full_name && f.full_name.toLowerCase().includes(query)) ||
            (f.headline && f.headline.toLowerCase().includes(query)) ||
            (f.skills && f.skills.toLowerCase().includes(query))
        );
        setFilteredFreelancers(filtered);
    }, [searchQuery, freelancers]);

    const fetchFreelancers = async () => {
        try {
            const { data } = await profilesApi.getFreelancers();
            setFreelancers(data);
            setFilteredFreelancers(data);
        } catch (err) {
            console.error('Error fetching freelancers:', err);
            toast.error('Failed to load freelancers');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[400px] pt-24">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    if (user?.role === 'admin') {
        return <Navigate to="/dashboard/admin" replace />;
    }

    return (
        <div className="pt-24 pb-12 container mx-auto px-4 max-w-6xl">
            <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold font-heading">Hire Freelancers</h1>
                    <p className="text-muted-foreground mt-1">
                        Discover top independent talent for your next project.
                    </p>
                </div>
                <div className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by skill, name, or role..."
                        className="pl-9"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            {filteredFreelancers.length === 0 ? (
                <Card className="border-dashed py-16">
                    <CardContent className="flex flex-col items-center text-center space-y-4">
                        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                            <Search className="w-8 h-8 text-muted-foreground" />
                        </div>
                        <div className="space-y-1">
                            <p className="font-medium text-lg">No freelancers found</p>
                            <p className="text-muted-foreground">Try adjusting your search criteria.</p>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredFreelancers.map((freelancer) => (
                        <Card key={freelancer.user_id} className="hover:shadow-md transition-shadow flex flex-col h-full bg-card">
                            <CardContent className="p-6 flex flex-col flex-1">
                                <div className="flex items-start gap-4 mb-4">
                                    <div className="w-14 h-14 bg-primary/10 rounded-full flex shrink-0 items-center justify-center overflow-hidden border border-primary/20">
                                        {freelancer.avatar_url ? (
                                            <img src={freelancer.avatar_url} alt={freelancer.full_name} className="w-full h-full object-cover" />
                                        ) : (
                                            <User className="w-6 h-6 text-primary" />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-lg font-bold truncate">
                                            {freelancer.full_name || 'Unnamed Freelancer'}
                                        </h3>
                                        <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5" title={freelancer.headline}>
                                            {freelancer.headline || 'No headline provided'}
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-3 mb-6 flex-1">
                                    {freelancer.experience_years != null && (
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Briefcase className="w-4 h-4 shrink-0" />
                                            <span>{freelancer.experience_years} yr{freelancer.experience_years !== 1 ? 's' : ''} experience</span>
                                        </div>
                                    )}

                                    {freelancer.skills && (
                                        <div className="flex items-start gap-2 text-sm text-muted-foreground">
                                            <Wrench className="w-4 h-4 shrink-0 mt-0.5" />
                                            <div className="flex flex-wrap gap-1.5">
                                                {freelancer.skills.split(',').slice(0, 4).map((skill: string, idx: number) => (
                                                    <Badge key={idx} variant="secondary" className="font-normal text-xs">{skill.trim()}</Badge>
                                                ))}
                                                {freelancer.skills.split(',').length > 4 && (
                                                    <Badge variant="outline" className="font-normal text-xs">+{freelancer.skills.split(',').length - 4}</Badge>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {freelancer.portfolio_url && (
                                        <div className="flex items-center gap-2 text-sm">
                                            <ExternalLink className="w-4 h-4 text-primary shrink-0" />
                                            <a href={freelancer.portfolio_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline truncate">
                                                Portfolio
                                            </a>
                                        </div>
                                    )}
                                </div>

                                <Button className="w-full gap-2 mt-auto" asChild>
                                    <Link to={`/candidate/${freelancer.user_id}/profile`}>
                                        <Eye className="w-4 h-4" /> View Full Profile
                                    </Link>
                                </Button>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
