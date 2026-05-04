import React, { useState, useEffect } from 'react';
import { referrals as referralsApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Gift, Users, Trophy, Star, Copy, Check, Share2, Loader2, ArrowRight,
    ExternalLink, Clock, Crown, Medal,
} from 'lucide-react';
import { toast } from 'sonner';

export default function ReferralDashboardPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState<any>(null);
    const [points, setPoints] = useState<any[]>([]);
    const [leaderboard, setLeaderboard] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [statsRes, pointsRes, leaderRes] = await Promise.all([
                referralsApi.getStats(),
                referralsApi.getPoints(),
                referralsApi.getLeaderboard(),
            ]);
            setStats(statsRes.data);
            setPoints(pointsRes.data);
            setLeaderboard(leaderRes.data);
        } catch (err) {
            console.error('Error fetching referral data:', err);
            toast.error('Failed to load referral data');
        } finally {
            setLoading(false);
        }
    };

    const referralLink = stats?.referralCode
        ? `${window.location.origin}/register/worker?ref=${stats.referralCode}`
        : '';

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(referralLink);
            setCopied(true);
            toast.success('Referral link copied!');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    };

    const copyCode = async () => {
        try {
            await navigator.clipboard.writeText(stats?.referralCode || '');
            toast.success('Referral code copied!');
        } catch {
            toast.error('Failed to copy');
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[400px] pt-24">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="pt-24 pb-12 container mx-auto px-4 max-w-5xl">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold font-heading flex items-center gap-3">
                    <Gift className="w-8 h-8 text-primary" />
                    Referral Program
                </h1>
                <p className="text-muted-foreground mt-1">
                    Invite friends, earn rewards. Share your unique link to get started.
                </p>
            </div>

            {/* Share Section */}
            <Card className="mb-8 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
                <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Share2 className="w-5 h-5 text-primary" /> Share Your Referral Link
                    </CardTitle>
                    <CardDescription>
                        Share this link with friends. When they sign up, you earn <strong className="text-primary">10 points</strong>.
                        If they get hired, you earn <strong className="text-primary">25 bonus points</strong>!
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex gap-2">
                        <Input
                            value={referralLink}
                            readOnly
                            className="font-mono text-sm bg-background"
                        />
                        <Button onClick={copyLink} className="shrink-0 gap-2 min-w-[120px]">
                            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            {copied ? 'Copied!' : 'Copy Link'}
                        </Button>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-sm text-muted-foreground">Your code:</span>
                        <button
                            onClick={copyCode}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary font-bold font-mono text-lg rounded-lg hover:bg-primary/20 transition-colors"
                        >
                            {stats?.referralCode || '—'}
                            <Copy className="w-4 h-4" />
                        </button>
                    </div>
                </CardContent>
            </Card>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <Card className="bg-blue-500/5 border-blue-500/20">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">People Referred</CardTitle>
                        <Users className="w-4 h-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{stats?.totalReferrals || 0}</div>
                    </CardContent>
                </Card>
                <Card className="bg-amber-500/5 border-amber-500/20">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Points</CardTitle>
                        <Star className="w-4 h-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-amber-600">{stats?.totalPoints || 0}</div>
                    </CardContent>
                </Card>
                <Card className="bg-green-500/5 border-green-500/20">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Successful Hires</CardTitle>
                        <Trophy className="w-4 h-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-green-600">{stats?.successfulHires || 0}</div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8">
                {/* Left Column — Points History + Referred Users */}
                <div className="space-y-8">
                    {/* Points History */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Star className="w-5 h-5 text-amber-500" /> Points History
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {points.length > 0 ? (
                                <div className="space-y-3">
                                    {points.map((pt) => (
                                        <div key={pt.id} className="flex items-center justify-between py-3 border-b last:border-0">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                                                    <Star className="w-5 h-5 text-amber-500" />
                                                </div>
                                                <div>
                                                    <p className="font-medium text-sm">{pt.reason}</p>
                                                    {pt.referred_user_name && (
                                                        <p className="text-xs text-muted-foreground">Referred: {pt.referred_user_name}</p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <span className="font-bold text-amber-600">+{pt.points}</span>
                                                <p className="text-xs text-muted-foreground">
                                                    {new Date(pt.created_at).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                    <p>No points earned yet. Share your referral link to get started!</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Referred Users */}
                    {stats?.referredUsers?.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Users className="w-5 h-5 text-blue-500" /> People You Referred
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    {stats.referredUsers.map((u: any) => (
                                        <div key={u.id} className="flex items-center justify-between py-2 border-b last:border-0">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                                                    {(u.display_name || u.email || '?').charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-sm">{u.display_name || 'User'}</p>
                                                    <p className="text-xs text-muted-foreground">{u.email}</p>
                                                </div>
                                            </div>
                                            <span className="text-xs text-muted-foreground">
                                                Joined {new Date(u.referred_at).toLocaleDateString()}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Right Column — Leaderboard */}
                <div>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Trophy className="w-5 h-5 text-amber-500" /> Top Referrers
                            </CardTitle>
                            <CardDescription>Community leaderboard</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {leaderboard.length > 0 ? (
                                <div className="space-y-3">
                                    {leaderboard.map((leader, index) => (
                                        <div key={leader.id} className="flex items-center gap-3 py-2">
                                            <div className="w-8 text-center">
                                                {index === 0 ? (
                                                    <Crown className="w-6 h-6 text-amber-500 mx-auto" />
                                                ) : index === 1 ? (
                                                    <Medal className="w-6 h-6 text-gray-400 mx-auto" />
                                                ) : index === 2 ? (
                                                    <Medal className="w-6 h-6 text-amber-700 mx-auto" />
                                                ) : (
                                                    <span className="text-sm font-bold text-muted-foreground">#{index + 1}</span>
                                                )}
                                            </div>
                                            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                                                {(leader.display_name || '?').charAt(0).toUpperCase()}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium text-sm truncate">
                                                    {leader.display_name || 'User'}
                                                    {leader.id === user?.id && (
                                                        <span className="text-xs text-primary ml-1">(You)</span>
                                                    )}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {leader.referral_count} referral{leader.referral_count !== 1 ? 's' : ''}
                                                </p>
                                            </div>
                                            <span className="font-bold text-amber-600 text-sm">{leader.total_points} pts</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-6 text-muted-foreground">
                                    <Trophy className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                    <p className="text-sm">No referrals yet. Be the first!</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Points Guide */}
                    <Card className="mt-6 bg-gradient-to-br from-amber-50 to-transparent dark:from-amber-500/5">
                        <CardHeader>
                            <CardTitle className="text-base">How Points Work</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                                    <Users className="w-4 h-4 text-blue-500" />
                                </div>
                                <div>
                                    <p className="font-medium">Sign-up Referral</p>
                                    <p className="text-muted-foreground text-xs">+10 points when someone signs up with your code</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                                    <Trophy className="w-4 h-4 text-green-500" />
                                </div>
                                <div>
                                    <p className="font-medium">Successful Hire</p>
                                    <p className="text-muted-foreground text-xs">+25 bonus points when a referred user gets hired</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
