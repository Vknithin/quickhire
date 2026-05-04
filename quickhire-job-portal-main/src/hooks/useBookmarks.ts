import { useState, useEffect, useCallback } from 'react';
import { savedJobs as savedJobsApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export function useBookmarks() {
    const { user } = useAuth();
    const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) {
            fetchSavedIds();
        } else {
            setSavedIds(new Set());
            setLoading(false);
        }
    }, [user]);

    const fetchSavedIds = async () => {
        try {
            const { data } = await savedJobsApi.getIds();
            setSavedIds(new Set(data));
        } catch (err) {
            console.error('Error fetching saved job IDs:', err);
        } finally {
            setLoading(false);
        }
    };

    const isBookmarked = useCallback(
        (jobId: number) => savedIds.has(jobId),
        [savedIds]
    );

    const toggleBookmark = useCallback(
        async (jobId: number) => {
            if (!user) {
                toast.error('Please sign in to save jobs');
                return;
            }

            const wasSaved = savedIds.has(jobId);

            // Optimistic update
            setSavedIds((prev) => {
                const next = new Set(prev);
                if (wasSaved) {
                    next.delete(jobId);
                } else {
                    next.add(jobId);
                }
                return next;
            });

            try {
                if (wasSaved) {
                    await savedJobsApi.unsave(jobId);
                    toast.success('Job removed from saved');
                } else {
                    await savedJobsApi.save(jobId);
                    toast.success('Job saved!');
                }
            } catch (err) {
                // Revert on failure
                setSavedIds((prev) => {
                    const next = new Set(prev);
                    if (wasSaved) {
                        next.add(jobId);
                    } else {
                        next.delete(jobId);
                    }
                    return next;
                });
                toast.error('Failed to update bookmark');
            }
        },
        [user, savedIds]
    );

    return { isBookmarked, toggleBookmark, savedIds, loading };
}
