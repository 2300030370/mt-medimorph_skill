import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ChefHat, Lock, Mail, User, LogIn, UserPlus } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card } from './ui/card';
import { useToast } from '../hooks/use-toast';

export const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('resident');
  const { login, register } = useAuth();
  const { toast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isLogin) {
        await login(email, password);
        toast({ title: 'Welcome back!', description: 'Successfully logged in.' });
      } else {
        await register(email, name, password, role);
        toast({ title: 'Account created!', description: 'Welcome to MediMorph.' });
      }
    } catch (error) {
      toast({ 
        title: 'Error', 
        description: error.response?.data?.detail || 'Authentication failed',
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F9F7F2] via-white to-[#F0EFE9] flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-center">
        <div className="hidden lg:block space-y-6">
          <div className="flex items-center gap-3">
            <div className="bg-primary rounded-2xl p-4 shadow-lg">
              <ChefHat className="w-10 h-10 text-white" />
            </div>
            <div>
              <h1 className="text-5xl font-heading font-bold text-text-primary">MediMorph</h1>
              <p className="text-lg text-text-secondary font-medium">Meal Tracker System</p>
            </div>
          </div>
          <p className="text-2xl text-text-primary font-medium leading-relaxed">
            Personalized meal planning for better care and healthier living
          </p>
          <div className="space-y-4 pt-4">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <ChefHat className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-bold text-text-primary mb-1">AI-Powered Meals</h3>
                <p className="text-text-secondary">Personalized recommendations based on preferences and health needs</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center flex-shrink-0">
                <User className="w-6 h-6 text-secondary" />
              </div>
              <div>
                <h3 className="font-bold text-text-primary mb-1">Allergy-Safe Planning</h3>
                <p className="text-text-secondary">Automatic avoidance of allergens and dietary restrictions</p>
              </div>
            </div>
          </div>
        </div>

        <Card className="bg-white rounded-3xl p-8 shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-[#E5E5E5]">
          <div className="lg:hidden mb-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-primary rounded-2xl p-3 shadow-lg">
                <ChefHat className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-3xl font-heading font-bold text-text-primary">MediMorph</h1>
            </div>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-3xl font-heading font-bold text-text-primary mb-2">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p className="text-text-secondary">
              {isLogin ? 'Sign in to your account' : 'Join our meal tracking system'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div>
                <label className="block text-sm font-bold text-text-secondary mb-2 uppercase tracking-wide">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                  <Input
                    data-testid="register-name-input"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="pl-12 bg-white border-2 border-[#E5E5E5] rounded-xl px-4 py-3 text-lg focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none"
                    placeholder="Enter your name"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-text-secondary mb-2 uppercase tracking-wide">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                <Input
                  data-testid="login-email-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="pl-12 bg-white border-2 border-[#E5E5E5] rounded-xl px-4 py-3 text-lg focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-text-secondary mb-2 uppercase tracking-wide">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                <Input
                  data-testid="login-password-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pl-12 bg-white border-2 border-[#E5E5E5] rounded-xl px-4 py-3 text-lg focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {!isLogin && (
              <div>
                <label className="block text-sm font-bold text-text-secondary mb-2 uppercase tracking-wide">
                  Role
                </label>
                <select
                  data-testid="register-role-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-white border-2 border-[#E5E5E5] rounded-xl px-4 py-3 text-lg focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none"
                >
                  <option value="resident">Resident</option>
                  <option value="kitchen_staff">Kitchen Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            )}

            <Button
              data-testid="login-submit-button"
              type="submit"
              className="w-full bg-primary text-white hover:bg-primary-hover rounded-full px-8 py-3.5 font-bold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 active:translate-y-0 text-lg"
            >
              {isLogin ? (
                <><LogIn className="w-5 h-5 mr-2" /> Sign In</>
              ) : (
                <><UserPlus className="w-5 h-5 mr-2" /> Create Account</>
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              data-testid="toggle-auth-mode-button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-text-secondary hover:text-primary font-medium"
            >
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <span className="text-primary font-bold">{isLogin ? 'Sign Up' : 'Sign In'}</span>
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
};