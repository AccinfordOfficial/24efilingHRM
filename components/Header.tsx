import React, { useState, useRef, useEffect, SVGProps } from 'react';
import type { Profile } from '../types';

interface HeaderProps {
  user: {
    name: string;
    role: Profile['role'];
    avatar: string; // Initials
    avatarUrl?: string; // Image URL
  };
  onMenuClick: () => void;
  onLogout: () => void;
  onNavigate: (view: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ user, onMenuClick, onLogout, onNavigate }) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getRoleDisplayName = (role: Profile['role']) => {
    const roleMap: Record<Profile['role'], string> = {
      'Admin': 'Administrator',
      'HR Admin': 'HR Administrator',
      'Manager': 'Manager',
      'Employee': 'Employee'
    };
    return roleMap[role];
  }

  return (
    <header className="flex items-center justify-between p-4 bg-white border-b sticky top-0 z-40">
      <div className="flex items-center">
        <button
          onClick={onMenuClick}
          className="text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 rounded-md lg:hidden"
          aria-label="Open sidebar"
        >
          <Bars3Icon className="h-6 w-6" />
        </button>
        <div className="relative ml-4 hidden md:block">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search employees, tasks, documents..."
            className="block w-full md:w-80 lg:w-96 pl-10 pr-3 py-2 border border-gray-200 rounded-md bg-gray-50 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 text-sm"
          />
        </div>
      </div>

      <div className="flex items-center">
        <div className="relative" ref={dropdownRef}>
          <button onClick={() => setDropdownOpen(!dropdownOpen)} className="flex items-center space-x-2 p-1 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-9 h-9 rounded-full object-cover shadow-sm bg-gray-100" />
            ) : (
              <div className="w-9 h-9 bg-primary-600 rounded-full flex items-center justify-center text-white font-semibold shadow-sm">
                {user.avatar}
              </div>
            )}
            <div className="hidden sm:flex flex-col items-start">
              <span className="text-sm font-semibold text-gray-800">{user.name}</span>
              <span className="text-xs text-gray-500">{getRoleDisplayName(user.role)}</span>
            </div>
          </button>
          {dropdownOpen && (
            <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5 z-50 animate-in fade-in zoom-in-95 duration-100">
              <a
                href="#"
                onClick={(e) => { e.preventDefault(); onNavigate('My Profile'); setDropdownOpen(false); }}
                className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                My Profile
              </a>
              <a
                href="#"
                onClick={(e) => { e.preventDefault(); onNavigate('Settings'); setDropdownOpen(false); }}
                className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                Settings
              </a>
              <div className="border-t border-gray-100"></div>
              <button
                onClick={(e) => { e.preventDefault(); onLogout(); }}
                className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};


// Icons
function Bars3Icon(props: SVGProps<SVGSVGElement>) { return (<svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 6H20M4 12H20M4 18H14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>); }
function MagnifyingGlassIcon(props: SVGProps<SVGSVGElement>) { return (<svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>); }