import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { Briefcase, ChevronDown, LogOut, Menu, User, X, LayoutDashboard, Bookmark, Gift, GraduationCap, MessageSquare, ShieldAlert } from 'lucide-react';
import navLogo from '@/assets/logo.png';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();

  const getDashboardLink = () => {
    if (!isAuthenticated) return "/";
    // Example: if user has a specific role, direct them to a different dashboard
    // if (user?.role === 'employer') return '/employer/dashboard';
    // if (user?.role === 'worker') return '/worker/dashboard';
    return "/dashboard"; // Default dashboard link
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to={getDashboardLink()} className="flex items-center gap-2">
          <img src={navLogo} alt="QuickHire Logo" className="w-10 h-10 rounded-lg object-contain" />
          <span className="text-xl font-bold font-heading text-foreground">QuickHire</span>
        </Link>

        <div className="flex items-center gap-4">
          {user?.role !== 'admin' && (
            <>
              <Link to="/jobs" className="text-sm font-medium hover:text-primary transition-colors hidden md:block">
                Browse Jobs
              </Link>
              <Link to="/courses" className="text-sm font-medium hover:text-primary transition-colors hidden md:block">
                Browse Courses
              </Link>
              <Link to="/freelancers" className="text-sm font-medium hover:text-primary transition-colors hidden md:block">
                Hire Freelancers
              </Link>
            </>
          )}
          <ThemeToggle />

          {isAuthenticated ? (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={user?.avatar_url} alt={user?.display_name} />
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {user?.display_name?.charAt(0) || user?.email?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user?.display_name || 'User'}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard">
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      <span>Dashboard</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/messages">
                      <MessageSquare className="mr-2 h-4 w-4" />
                      <span>Messages</span>
                    </Link>
                  </DropdownMenuItem>
                  {user?.role !== 'admin' && (
                    <DropdownMenuItem asChild>
                      <Link to={user?.role === 'worker' ? '/dashboard/candidate/profile' : '/profile'}>
                        <User className="mr-2 h-4 w-4" />
                        <span>Profile</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {user?.role === 'worker' && (
                    <DropdownMenuItem asChild>
                      <Link to="/dashboard/candidate/saved">
                        <Bookmark className="mr-2 h-4 w-4" />
                        <span>Saved Jobs</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {user?.role === 'worker' && (
                    <DropdownMenuItem asChild>
                      <Link to="/dashboard/candidate/referrals">
                        <Gift className="mr-2 h-4 w-4" />
                        <span>Referrals</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {user?.role === 'worker' && (
                    <DropdownMenuItem asChild>
                      <Link to="/dashboard/candidate/courses">
                        <GraduationCap className="mr-2 h-4 w-4" />
                        <span>My Courses</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {user?.role === 'employer' && (
                    <DropdownMenuItem asChild>
                      <Link to="/dashboard/company/courses">
                        <GraduationCap className="mr-2 h-4 w-4" />
                        <span>Manage Courses</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {user?.role === 'admin' && (
                    <DropdownMenuItem asChild>
                      <Link to="/dashboard/admin" className="text-destructive focus:text-destructive">
                        <ShieldAlert className="mr-2 h-4 w-4" />
                        <span>Admin Panel</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" asChild>
                <Link to="/login">Login</Link>
              </Button>
              <Button className="rounded-full px-6" asChild>
                <Link to="/register/freelancer">Get Started</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
