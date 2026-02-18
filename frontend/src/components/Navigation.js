import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, ChefHat } from 'lucide-react';
import { Button } from './ui/button';

export const Navigation = () => {
  const { user, logout } = useAuth();

  return (
    <nav className="bg-white border-b border-[#E5E5E5] shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary rounded-xl p-2.5 shadow-md">
              <ChefHat className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-heading font-bold text-text-primary">MediMorph</h1>
              <p className="text-xs text-text-secondary">{user.role === 'admin' ? 'Admin' : user.role === 'kitchen_staff' ? 'Kitchen Staff' : 'Resident'}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-semibold text-text-primary">{user.name}</p>
              <p className="text-sm text-text-secondary">{user.email}</p>
            </div>
            <Button
              data-testid="logout-button"
              onClick={logout}
              className="bg-accent-red hover:bg-accent-red/90 text-white rounded-full px-6 py-2 font-semibold flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};