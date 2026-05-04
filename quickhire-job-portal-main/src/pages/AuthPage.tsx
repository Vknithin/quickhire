import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from 'framer-motion';
import { useNavigate, useLocation, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import axios from 'axios';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { MagneticButton } from '@/components/ui/magnetic-button';
import { InteractiveShape } from '@/components/ui/interactive-shape';
import { Loader2, Mail, Lock, User, Briefcase, ArrowLeft, Gift, ShieldCheck, KeyRound, CheckCircle2, XCircle, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import authLogo from '@/assets/logo.png';

// RFC 5322-inspired email regex
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

// Stable color palette — defined outside component so reference never changes
const AUTH_SHAPE_COLORS = [
  '#1e3a8a', // deep navy
  '#1d4ed8', // dark royal blue
  '#2563eb', // royal blue
  '#3b82f6', // bright blue
  '#60a5fa', // sky blue
  '#93c5fd', // light sky blue
  '#38bdf8', // vivid cyan-blue
  '#0ea5e9', // electric cyan
  '#818cf8', // periwinkle / indigo-blue
  '#6366f1', // indigo
];
export default function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, signup, completeLogin } = useAuth();
  const isRegister = location.pathname.includes('register');
  const [userType, setUserType] = useState<'freelancer' | 'candidate' | 'company'>(
    location.pathname.includes('company') ? 'company' : location.pathname.includes('candidate') ? 'candidate' : 'freelancer'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const refCode = searchParams.get('ref') || '';

  // ─── Email validation state ──────────────────────────────────────────────
  const [emailValue, setEmailValue] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const emailValid = EMAIL_REGEX.test(emailValue);
  const showEmailError = emailTouched && emailValue.length > 0 && !emailValid;
  const showEmailSuccess = emailTouched && emailValid;

  // ─── Card Tilt Logic (Framer Motion) ──────────────────────────────────
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  
  const rotateX = useSpring(useTransform(mouseY, [-300, 300], [7, -7]), { stiffness: 150, damping: 20 });
  const rotateY = useSpring(useTransform(mouseX, [-300, 300], [-7, 7]), { stiffness: 150, damping: 20 });

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    mouseX.set(e.clientX - centerX);
    mouseY.set(e.clientY - centerY);
  }

  function handleMouseLeave() {
    mouseX.set(0);
    mouseY.set(0);
  }

  // ─── Login OTP (2FA) state ──────────────────────────────────────────
  const [loginOtpOpen, setLoginOtpOpen] = useState(false);
  const [loginOtpEmail, setLoginOtpEmail] = useState('');
  const [loginOtp, setLoginOtp] = useState('');
  const [loginOtpLoading, setLoginOtpLoading] = useState(false);
  const [loginOtpError, setLoginOtpError] = useState<string | null>(null);
  const [loginOtpResendCd, setLoginOtpResendCd] = useState(0);

  useEffect(() => {
    if (loginOtpResendCd <= 0) return;
    const t = setTimeout(() => setLoginOtpResendCd(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [loginOtpResendCd]);

  // ─── Signup OTP (Email Verification) state ──────────────────────────
  const [signupOtpOpen, setSignupOtpOpen] = useState(false);
  const [signupOtp, setSignupOtp] = useState('');
  const [signupOtpLoading, setSignupOtpLoading] = useState(false);
  const [signupOtpError, setSignupOtpError] = useState<string | null>(null);
  const [signupOtpResendCd, setSignupOtpResendCd] = useState(0);
  const [pendingSignupData, setPendingSignupData] = useState<any>(null);

  useEffect(() => {
    if (signupOtpResendCd <= 0) return;
    const t = setTimeout(() => setSignupOtpResendCd(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [signupOtpResendCd]);

  async function handleSendSignupOtp(formData: any) {
    setLoading(true);
    setError(null);
    try {
      await axios.post('http://localhost:5000/api/auth/send-signup-otp', { email: formData.email });
      setPendingSignupData(formData);
      setSignupOtp('');
      setSignupOtpError(null);
      setSignupOtpResendCd(60);
      setSignupOtpOpen(true);
      toast.success('Verification code sent! Check your email.');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to send verification code');
      toast.error(err.response?.data?.error || 'Failed to send code');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifySignupOtp(e: React.FormEvent) {
    e.preventDefault();
    setSignupOtpLoading(true);
    setSignupOtpError(null);
    try {
      await axios.post('http://localhost:5000/api/auth/verify-signup-otp', {
        email: pendingSignupData.email,
        otp: signupOtp,
      });
      await signup({ ...pendingSignupData, signupOtp });
      toast.success('Account created successfully!');
      setSignupOtpOpen(false);
      navigate('/dashboard');
    } catch (err: any) {
      setSignupOtpError(err.response?.data?.error || 'Invalid or expired code');
    } finally {
      setSignupOtpLoading(false);
    }
  }

  async function handleResendSignupOtp() {
    if (!pendingSignupData) return;
    try {
      await axios.post('http://localhost:5000/api/auth/send-signup-otp', { email: pendingSignupData.email });
      setSignupOtpResendCd(60);
      setSignupOtpError(null);
      toast.success('New verification code sent!');
    } catch (err: any) {
      toast.error('Failed to resend code');
    }
  }

  async function handleVerifyLoginOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoginOtpLoading(true);
    setLoginOtpError(null);
    try {
      const res = await axios.post('http://localhost:5000/api/auth/verify-login-otp', {
        email: loginOtpEmail,
        otp: loginOtp,
      });
      completeLogin(res.data);
      toast.success('Signed in successfully!');
      setLoginOtpOpen(false);
      navigate('/dashboard');
    } catch (err: any) {
      setLoginOtpError(err.response?.data?.error || 'Invalid or expired code');
    } finally {
      setLoginOtpLoading(false);
    }
  }

  async function handleResendLoginOtp() {
    try {
      await axios.post('http://localhost:5000/api/auth/login', {
        email: loginOtpEmail,
        password: '__resend__', // won't match — we need to re-trigger from form; just close modal
      });
    } catch { }
    // Re-open to email step — simpler: just show a toast
    toast('Please sign in again to resend the code.');
    setLoginOtpOpen(false);
  }
  // ───────────────────────────────────────────────────────────────────

  // ─── Forgot Password state ───────────────────────────────────────────────
  type FPStep = 'email' | 'otp' | 'newPassword' | 'done';
  const [fpOpen, setFpOpen] = useState(false);
  const [fpStep, setFpStep] = useState<FPStep>('email');
  const [fpEmail, setFpEmail] = useState('');
  const [fpOtp, setFpOtp] = useState('');
  const [fpPassword, setFpPassword] = useState('');
  const [fpConfirm, setFpConfirm] = useState('');
  const [fpLoading, setFpLoading] = useState(false);
  const [fpError, setFpError] = useState<string | null>(null);
  const [fpResendCd, setFpResendCd] = useState(0);

  // countdown timer for resend
  useEffect(() => {
    if (fpResendCd <= 0) return;
    const t = setTimeout(() => setFpResendCd(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [fpResendCd]);

  function openForgotPassword() {
    setFpStep('email');
    setFpEmail('');
    setFpOtp('');
    setFpPassword('');
    setFpConfirm('');
    setFpError(null);
    setFpResendCd(0);
    setFpOpen(true);
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setFpLoading(true);
    setFpError(null);
    try {
      await axios.post('http://localhost:5000/api/auth/forgot-password', { email: fpEmail });
      toast.success('OTP sent! Check your email.');
      setFpStep('otp');
      setFpResendCd(60);
    } catch (err: any) {
      setFpError(err.response?.data?.error || 'Failed to send OTP');
    } finally {
      setFpLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setFpLoading(true);
    setFpError(null);
    try {
      await axios.post('http://localhost:5000/api/auth/verify-otp', { email: fpEmail, otp: fpOtp });
      setFpStep('newPassword');
    } catch (err: any) {
      setFpError(err.response?.data?.error || 'Invalid OTP');
    } finally {
      setFpLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (fpPassword !== fpConfirm) { setFpError('Passwords do not match'); return; }
    setFpLoading(true);
    setFpError(null);
    try {
      await axios.post('http://localhost:5000/api/auth/reset-password', { email: fpEmail, otp: fpOtp, newPassword: fpPassword });
      setFpStep('done');
      toast.success('Password reset successfully!');
    } catch (err: any) {
      setFpError(err.response?.data?.error || 'Failed to reset password');
    } finally {
      setFpLoading(false);
    }
  }
  // ─────────────────────────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Block submission if email is invalid
    if (!emailValid) {
      setEmailTouched(true);
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const displayName = formData.get('displayName') as string;

    try {
      if (isRegister) {
        await handleSendSignupOtp({
          email,
          password,
          role: userType === 'company' ? 'employer' : 'worker',
          displayName,
          referralCode: formData.get('referralCode') as string,
        });
        return; // wait for OTP verification
      } else {
        const data = await login(email, password);
        if (data.requiresOtp) {
          // Show 2FA OTP modal
          setLoginOtpEmail(data.email);
          setLoginOtp('');
          setLoginOtpError(null);
          setLoginOtpResendCd(60);
          setLoginOtpOpen(true);
        } else {
          // Fallback: direct login (no email configured)
          completeLogin(data);
          toast.success('Signed in successfully!');
          navigate('/dashboard');
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || err.message || 'An error occurred');
      toast.error(err.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Full-screen 3D background — pointer-events:none so it never blocks the form */}
      <InteractiveShape colors={AUTH_SHAPE_COLORS} />

      {/* Page content sits above the 3D layer */}
      <div className="relative min-h-screen flex items-center justify-center px-4 py-12" style={{ zIndex: 10 }}>
        <div className="absolute top-8 left-8">
          <MagneticButton intensity={0.2}>
            <Button variant="ghost" className="gap-2" asChild>
              <Link to="/">
                <ArrowLeft className="w-4 h-4" /> Back to Home
              </Link>
            </Button>
          </MagneticButton>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          style={{ 
            perspective: 1000,
            rotateX,
            rotateY,
          }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="w-full max-w-md relative group"
        >
          {/* Outer Glow Effect (Royal Blue) */}
          <div className="absolute -inset-1 bg-gradient-to-r from-blue-600/50 to-indigo-600/50 rounded-3xl blur-xl opacity-20 group-hover:opacity-60 transition duration-1000 group-hover:duration-300"></div>

          <Card
            className="relative shadow-2xl border border-white/20 dark:border-white/10 rounded-2xl bg-white/70 dark:bg-black/70 backdrop-blur-3xl overflow-hidden"
          >
            <CardHeader className="space-y-1 text-center">
              <div className="flex justify-center mb-4">
                <img src={authLogo} alt="QuickHire Logo" className="w-16 h-16 rounded-2xl shadow-sm" />
              </div>
              <CardTitle className="text-3xl font-bold font-heading">
                {isRegister ? 'Create an account' : 'Welcome back'}
              </CardTitle>
              <CardDescription>
                {isRegister ? 'Join QuickHire to find talent or get hired' : 'Sign in to your account to continue'}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {isRegister && (
                <div className="flex p-1 bg-white/5 rounded-lg mb-6">
                  <button
                    onClick={() => setUserType('freelancer')}
                    className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 rounded-md text-sm font-medium transition-all ${userType === 'freelancer' ? 'bg-white/10 shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    <User className="w-4 h-4" /> Freelancer
                  </button>
                  <button
                    onClick={() => setUserType('candidate')}
                    className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 rounded-md text-sm font-medium transition-all ${userType === 'candidate' ? 'bg-white/10 shadow-sm text-secondary' : 'text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    <Briefcase className="w-4 h-4" /> Candidate
                  </button>
                  <button
                    onClick={() => setUserType('company')}
                    className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 rounded-md text-sm font-medium transition-all ${userType === 'company' ? 'bg-white/10 shadow-sm text-accent' : 'text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    <Briefcase className="w-4 h-4" /> Company
                  </button>
                </div>
              )}

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <form key={isRegister ? `register-${userType}` : 'login'} onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
                {isRegister && (
                  <div className="space-y-2">
                    <Label htmlFor="displayName">{userType === 'company' ? 'Company Name' : 'Full Name'}</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="displayName"
                        name="displayName"
                        placeholder={userType === 'company' ? 'Acme Inc.' : 'John Doe'}
                        className="pl-10 h-11 bg-white/5 border-white/10"
                        autoComplete="off"
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className={`absolute left-3 top-3 h-4 w-4 transition-colors ${showEmailError ? 'text-destructive' : showEmailSuccess ? 'text-green-500' : 'text-muted-foreground'
                      }`} />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="name@example.com"
                      autoComplete={isRegister ? 'email' : 'new-email'}
                      className={`pl-10 pr-10 h-11 bg-white/5 transition-colors ${showEmailError
                        ? 'border-destructive focus-visible:ring-destructive'
                        : showEmailSuccess
                          ? 'border-green-500 focus-visible:ring-green-500'
                          : 'border-white/10'
                        }`}
                      value={emailValue}
                      onChange={e => setEmailValue(e.target.value)}
                      onBlur={() => setEmailTouched(true)}
                      required
                    />
                    {showEmailError && (
                      <XCircle className="absolute right-3 top-3 h-4 w-4 text-destructive" />
                    )}
                    {showEmailSuccess && (
                      <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-green-500" />
                    )}
                  </div>
                  {showEmailError && (
                    <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                      <XCircle className="w-3 h-3" />
                      Please enter a valid email (e.g. name@example.com)
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative group/input">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within/input:text-primary transition-colors" />
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      className="pl-10 pr-10 h-11 bg-white/5 border-white/10 focus:border-blue-500/50 focus:ring-blue-500/20 transition-all"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {isRegister && (
                  <div className="space-y-2">
                    <Label htmlFor="referralCode" className="flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5 text-primary" /> Referral Code
                      <span className="text-xs text-muted-foreground ml-1">(optional)</span>
                    </Label>
                    <Input
                      id="referralCode"
                      name="referralCode"
                      defaultValue={refCode}
                      placeholder="e.g. QH-A7X2K9"
                      autoComplete="off"
                      className="h-11 font-mono bg-white/5 border-white/10"
                    />
                  </div>
                )}

                <MagneticButton className="w-full">
                  <Button
                    type="submit"
                    className="w-full h-12 text-lg font-semibold mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/20 transition-all duration-300"
                    disabled={loading}
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    ) : (
                      <>
                        {isRegister ? 'Create Account' : 'Sign In'}
                        <ArrowLeft className="w-4 h-4 ml-2 rotate-180" />
                      </>
                    )}
                  </Button>
                </MagneticButton>


              </form>
            </CardContent>

            <CardFooter className="flex flex-col space-y-4 text-center">
              <p className="text-sm text-muted-foreground">
                {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
                <Link to={isRegister ? '/login' : '/register/freelancer'} className="text-primary font-semibold hover:underline">
                  {isRegister ? 'Sign In' : 'Sign Up'}
                </Link>
              </p>
              {!isRegister && (
                <button
                  type="button"
                  id="forgot-password-btn"
                  onClick={openForgotPassword}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors underline-offset-4 hover:underline"
                >
                  Forgot your password?
                </button>
              )}
            </CardFooter>
          </Card>
        </motion.div>
      </div>

      {/* ── Signup Email Verification OTP Dialog ── */}
      <Dialog open={signupOtpOpen} onOpenChange={setSignupOtpOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border border-purple-100 dark:border-purple-900/30 bg-white/90 dark:bg-black/80 backdrop-blur-xl">
          <DialogHeader>
            <div className="flex justify-center mb-2">
              <div className="w-14 h-14 rounded-full bg-green-500/10 flex items-center justify-center">
                <Mail className="w-7 h-7 text-green-500" />
              </div>
            </div>
            <DialogTitle className="text-xl font-bold text-center">Verify Your Email</DialogTitle>
            <DialogDescription className="text-center">
              A verification code was sent to <strong>{pendingSignupData?.email}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleVerifySignupOtp} className="space-y-4 mt-2">
            {signupOtpError && <Alert variant="destructive"><AlertDescription>{signupOtpError}</AlertDescription></Alert>}
            <div className="space-y-2">
              <Label htmlFor="signup-otp">Verification Code</Label>
              <Input
                id="signup-otp"
                type="text"
                placeholder="123456"
                className="h-12 text-center tracking-[0.5em] text-xl"
                value={signupOtp}
                onChange={e => setSignupOtp(e.target.value.replace(/\D/g, ''))}
                required
              />
            </div>
            <Button type="submit" className="w-full h-11" disabled={signupOtpLoading}>
              {signupOtpLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Verify & Create Account
            </Button>
            <div className="text-center">
              {signupOtpResendCd > 0 ? (
                <span className="text-sm text-muted-foreground">Resend in {signupOtpResendCd}s</span>
              ) : (
                <button type="button" className="text-sm text-primary hover:underline" onClick={handleResendSignupOtp}>Resend code</button>
              )}
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Login 2FA OTP Dialog ── */}
      <Dialog open={loginOtpOpen} onOpenChange={setLoginOtpOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border border-purple-100 dark:border-purple-900/30 bg-white/90 dark:bg-black/80 backdrop-blur-xl">
          <DialogHeader>
            <div className="flex justify-center mb-2">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                <ShieldCheck className="w-7 h-7 text-primary" />
              </div>
            </div>
            <DialogTitle className="text-xl font-bold text-center">Verify Your Identity</DialogTitle>
            <DialogDescription className="text-center">
              A 6-digit verification code was sent to <strong>{loginOtpEmail}</strong>. Enter it below to complete sign-in.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleVerifyLoginOtp} className="space-y-4 mt-2">
            {loginOtpError && (
              <Alert variant="destructive">
                <AlertDescription>{loginOtpError}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="login-otp">Verification Code</Label>
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="login-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  className="pl-10 h-12 font-mono text-center tracking-[0.6em] text-xl"
                  value={loginOtp}
                  onChange={e => setLoginOtp(e.target.value.replace(/\D/g, ''))}
                  autoFocus
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-11"
              disabled={loginOtpLoading || loginOtp.length !== 6}
            >
              {loginOtpLoading
                ? <Loader2 className="w-4 h-4 animate-spin mr-2" />
                : <ShieldCheck className="w-4 h-4 mr-2" />
              }
              Verify & Sign In
            </Button>

            <div className="text-center">
              {loginOtpResendCd > 0 ? (
                <span className="text-sm text-muted-foreground">
                  Resend code in <strong>{loginOtpResendCd}s</strong>
                </span>
              ) : (
                <button
                  type="button"
                  className="text-sm text-primary hover:underline"
                  onClick={handleResendLoginOtp}
                >
                  Didn't receive a code? Go back
                </button>
              )}
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Forgot Password Dialog ── */}
      <Dialog open={fpOpen} onOpenChange={setFpOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border border-purple-100 dark:border-purple-900/30 bg-white/90 dark:bg-black/80 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              {fpStep === 'done' ? 'All Done! 🎉' : 'Reset Your Password'}
            </DialogTitle>
            <DialogDescription>
              {fpStep === 'email' && 'Enter your email to receive a one-time verification code.'}
              {fpStep === 'otp' && `Enter the 6-digit code sent to ${fpEmail}`}
              {fpStep === 'newPassword' && 'Choose a strong new password.'}
              {fpStep === 'done' && 'Your password has been updated. You can now sign in.'}
            </DialogDescription>
          </DialogHeader>

          <AnimatePresence mode="wait">

            {/* Step 1 — Email */}
            {fpStep === 'email' && (
              <motion.form
                key="fp-email"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                onSubmit={handleSendOtp}
                className="space-y-4 mt-2"
              >
                {fpError && <Alert variant="destructive"><AlertDescription>{fpError}</AlertDescription></Alert>}
                <div className="space-y-2">
                  <Label htmlFor="fp-email">Email address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="fp-email"
                      type="email"
                      placeholder="name@example.com"
                      className="pl-10 h-11"
                      value={fpEmail}
                      onChange={e => setFpEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full h-11" disabled={fpLoading}>
                  {fpLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Mail className="w-4 h-4 mr-2" />}
                  Send OTP
                </Button>
              </motion.form>
            )}

            {/* Step 2 — OTP */}
            {fpStep === 'otp' && (
              <motion.form
                key="fp-otp"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                onSubmit={handleVerifyOtp}
                className="space-y-4 mt-2"
              >
                {fpError && <Alert variant="destructive"><AlertDescription>{fpError}</AlertDescription></Alert>}
                <div className="space-y-2">
                  <Label htmlFor="fp-otp">6-digit OTP</Label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="fp-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="123456"
                      className="pl-10 h-11 font-mono text-center tracking-[0.5em] text-lg"
                      value={fpOtp}
                      onChange={e => setFpOtp(e.target.value.replace(/\D/g, ''))}
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full h-11" disabled={fpLoading || fpOtp.length !== 6}>
                  {fpLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
                  Verify OTP
                </Button>
                <div className="text-center">
                  {fpResendCd > 0 ? (
                    <span className="text-sm text-muted-foreground">Resend OTP in <strong>{fpResendCd}s</strong></span>
                  ) : (
                    <button
                      type="button"
                      className="text-sm text-primary hover:underline"
                      onClick={() => { setFpStep('email'); setFpError(null); }}
                    >
                      Resend OTP
                    </button>
                  )}
                </div>
              </motion.form>
            )}

            {/* Step 3 — New Password */}
            {fpStep === 'newPassword' && (
              <motion.form
                key="fp-new"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                onSubmit={handleResetPassword}
                className="space-y-4 mt-2"
              >
                {fpError && <Alert variant="destructive"><AlertDescription>{fpError}</AlertDescription></Alert>}
                <div className="space-y-2">
                  <Label htmlFor="fp-password">New Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="fp-password"
                      type="password"
                      placeholder="Min. 6 characters"
                      className="pl-10 h-11"
                      value={fpPassword}
                      onChange={e => setFpPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fp-confirm">Confirm Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="fp-confirm"
                      type="password"
                      placeholder="Repeat your password"
                      className="pl-10 h-11"
                      value={fpConfirm}
                      onChange={e => setFpConfirm(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full h-11" disabled={fpLoading}>
                  {fpLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <KeyRound className="w-4 h-4 mr-2" />}
                  Reset Password
                </Button>
              </motion.form>
            )}

            {/* Step 4 — Done */}
            {fpStep === 'done' && (
              <motion.div
                key="fp-done"
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center gap-4 py-6"
              >
                <CheckCircle2 className="w-16 h-16 text-green-500" />
                <p className="text-center text-muted-foreground">Your password has been reset. Sign in with your new credentials.</p>
                <Button className="w-full h-11" onClick={() => setFpOpen(false)}>
                  Go to Sign In
                </Button>
              </motion.div>
            )}

          </AnimatePresence>

          {/* Step indicator dots */}
          {fpStep !== 'done' && (
            <div className="flex justify-center gap-2 mt-4">
              {(['email', 'otp', 'newPassword'] as const).map((s, i) => (
                <div
                  key={s}
                  className={`h-2 rounded-full transition-all duration-300 ${fpStep === s ? 'w-6 bg-primary' : ['email', 'otp', 'newPassword'].indexOf(fpStep) > i ? 'w-2 bg-primary/60' : 'w-2 bg-muted'
                    }`}
                />
              ))}
            </div>
          )}

        </DialogContent>
      </Dialog>
    </>
  );
}
