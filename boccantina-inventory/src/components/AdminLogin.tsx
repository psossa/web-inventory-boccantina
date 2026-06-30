import React, { useState } from 'react';
import Logo from './Logo';
import { ShieldCheck, LogIn, Eye, EyeOff, UserCheck } from 'lucide-react';

interface AdminLoginProps {
  onLoginSuccess: (user: { username: string; role: 'admin' }) => void;
}

export default function AdminLogin({ onLoginSuccess }: AdminLoginProps) {
  const [email, setEmail] = useState('manager@boccantina.com');
  const [password, setPassword] = useState('boccantina2026');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Authentic login verification simulating a secure credential evaluation
    setTimeout(() => {
      if ((email.toLowerCase() === 'manager@boccantina.com' || email.toLowerCase() === 'admin@boccantina.com') && password === 'boccantina2026') {
        onLoginSuccess({
          username: email.split('@')[0].toUpperCase(),
          role: 'admin'
        });
      } else {
        setError('Invalid manager credentials. Please check the email or password and try again.');
        setIsLoading(false);
      }
    }, 800);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 bg-neutral-950">
      <div className="w-full max-w-md p-8 rounded-2xl bg-[#0d1017] border border-[#dfb445]/20 shadow-[0_4px_30px_rgba(0,0,0,0.5)] transition-all duration-300">
        <div className="text-center mb-8">
          <Logo size="lg" className="mb-2" />
          <div className="flex items-center justify-center gap-1.5 mt-4 text-[#dfb445] text-xs font-mono tracking-widest bg-[#dfb445]/10 px-3 py-1 rounded-full w-fit mx-auto border border-[#dfb445]/20">
            <ShieldCheck className="w-3.5 h-3.5" />
            SECURED MANAGER PORTAL
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-3 text-xs bg-red-950/40 border border-red-500/30 text-red-400 rounded-lg text-center font-sans">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-sans tracking-wider text-neutral-400 uppercase">
              Manager Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-800 text-neutral-200 rounded-lg focus:outline-none focus:border-[#dfb445] focus:ring-1 focus:ring-[#dfb445] transition-all text-sm font-sans"
              placeholder="e.g. manager@boccantina.com"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-sans tracking-wider text-neutral-400 uppercase">
              Security PIN / Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-4 pr-10 py-3 bg-neutral-900 border border-neutral-800 text-neutral-200 rounded-lg focus:outline-none focus:border-[#dfb445] focus:ring-1 focus:ring-[#dfb445] transition-all text-sm font-sans"
                placeholder="Manager Access PIN"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 pointer-events-auto"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-gradient-to-r from-[#dfb445] to-[#bfa136] hover:from-[#f0d381] hover:to-[#dfb445] text-neutral-950 font-semibold rounded-lg shadow-lg hover:shadow-[#dfb445]/20 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <span className="w-5 h-5 border-2 border-neutral-950 border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Authenticate Manager
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-neutral-900 text-center text-[11px] text-neutral-500 space-y-2">
          <p className="font-mono">Default Demo Access Credentials:</p>
          <div className="flex justify-center gap-4 bg-neutral-900/50 p-2.5 rounded-lg border border-neutral-800/40 font-mono text-neutral-400 select-all">
            <div>
              <span className="text-neutral-500">Email:</span> manager@boccantina.com
            </div>
            <div>
              <span className="text-neutral-500">PIN:</span> boccantina2026
            </div>
          </div>
          <p className="pt-2 text-[10px] text-neutral-600">
            For production hosting, these roles synch with the Firebase console user management.
          </p>
        </div>
      </div>
    </div>
  );
}
