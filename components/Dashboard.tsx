import React, { SVGProps } from 'react';
import type { HRMStats, Task, Holiday } from '../types';

interface DashboardProps {
  stats: HRMStats;
  tasks: Task[];
  holidays: Holiday[];
  userName: string;
  onCheckIn?: () => void;
  onTakeBreak?: () => void;
  onResumeWork?: () => void;
  onNavigate?: (view: string) => void;
  attendanceStatus?: 'WORKING' | 'ON_BREAK' | 'COMPLETED' | 'PENDING';
  checkInTime?: string | null;
}

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.FC<SVGProps<SVGSVGElement>>;
  color: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color }) => (
  <div className="bg-white p-4 rounded-lg shadow-sm flex items-start justify-between">
    <div>
      <p className="text-sm text-gray-500">{title}</p>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
    </div>
    <div className={`p-2 rounded-lg ${color}`}>
      <Icon className="h-5 w-5 text-white" />
    </div>
  </div>
);

const getPriorityColor = (priority: Task['priority']) => {
  switch (priority) {
    case 'high': return 'bg-red-100 text-red-600';
    case 'medium': return 'bg-yellow-100 text-yellow-600';
    case 'low': return 'bg-blue-100 text-blue-600';
  }
};

const getPriorityBorderColor = (priority: Task['priority']) => {
  switch (priority) {
    case 'high': return 'border-l-danger-500';
    case 'medium': return 'border-l-yellow-400';
    case 'low': return 'border-l-primary-500';
    default: return 'border-l-gray-300';
  }
};

export const Dashboard: React.FC<DashboardProps> = ({ stats, tasks, holidays, userName, onCheckIn, onTakeBreak, onResumeWork, onNavigate, attendanceStatus = 'PENDING', checkInTime }) => {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">{getGreeting()}, {userName}!</h1>
        <p className="text-gray-500">Here's your overview for today</p>
      </div>

      <div className="bg-primary-600 text-white p-6 rounded-xl shadow-lg flex flex-col md:flex-row items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Today's Attendance</h2>
          <p className="opacity-80 mt-1">
            {attendanceStatus === 'WORKING' ? `Working since ${checkInTime}` :
              attendanceStatus === 'ON_BREAK' ? 'On Break' :
                attendanceStatus === 'COMPLETED' ? 'Work day validation completed' :
                  'Not started yet'}
          </p>
        </div>
        <div className="flex space-x-3 mt-4 md:mt-0">
          {/* Check In Button */}
          {(attendanceStatus === 'PENDING' || attendanceStatus === 'COMPLETED') && (
            <button
              onClick={onCheckIn}
              className="bg-white text-primary-600 font-bold py-2 px-6 rounded-lg shadow-md hover:bg-primary-50 transition-colors duration-200 flex items-center space-x-2"
            >
              <ArrowRightOnRectangleIcon className="h-5 w-5" />
              <span>{attendanceStatus === 'COMPLETED' ? 'Check In Again' : 'Check In'}</span>
            </button>
          )}

          {/* Check Out Button */}
          {(attendanceStatus === 'WORKING' || attendanceStatus === 'ON_BREAK') && (
            <button
              onClick={onCheckIn}
              className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-6 rounded-lg shadow-md transition-colors duration-200 flex items-center space-x-2"
            >
              <ArrowRightOnRectangleIcon className="h-5 w-5 rotate-180" />
              <span>Check Out</span>
            </button>
          )}

          {/* Take Break / Resume */}
          {attendanceStatus === 'WORKING' && (
            <button
              onClick={onTakeBreak}
              className="bg-primary-700 hover:bg-primary-800 text-white font-bold py-2 px-6 rounded-lg shadow-md transition-colors duration-200 flex items-center space-x-2"
            >
              <ClockIcon className="h-5 w-5" />
              <span>Take Break</span>
            </button>
          )}
          {attendanceStatus === 'ON_BREAK' && (
            <button
              onClick={onResumeWork}
              className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-6 rounded-lg shadow-md transition-colors duration-200 flex items-center space-x-2"
            >
              <ClockIcon className="h-5 w-5" />
              <span>Resume Work</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Fix: Changed stats property access to snake_case to match HRMStats type */}
        <StatCard title="Hours This Week" value={stats.hours_this_week} icon={ClockIcon} color="bg-blue-500" />
        {/* Fix: Changed stats property access to snake_case to match HRMStats type */}
        <StatCard title="Tasks Completed" value={stats.tasks_completed} icon={CheckCircleIcon} color="bg-green-500" />
        {/* Fix: Changed stats property access to snake_case to match HRMStats type */}
        <StatCard title="Pending Tasks" value={stats.pending_tasks} icon={ExclamationCircleIcon} color="bg-red-500" />
        {/* Fix: Changed stats property access to snake_case to match HRMStats type */}
        <StatCard title="Attendance Rate" value={`${stats.attendance_rate}%`} icon={ChartPieIcon} color="bg-purple-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Today's Tasks</h3>
            <button 
                onClick={() => onNavigate && onNavigate('My Tasks / Agenda')} 
                className="text-sm font-medium text-primary-600 hover:underline flex items-center gap-1"
            >
                View All Tasks →
            </button>
          </div>
          <div className="space-y-3">
            {tasks.length > 0 ? tasks.map(task => (
              <div key={task.id} className={`p-3 border rounded-lg flex justify-between items-center border-l-4 ${getPriorityBorderColor(task.priority)}`}>
                <div className="flex items-center space-x-3">
                  <ListBulletIcon className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-700">{task.description}</p>
                    <p className="text-xs text-gray-500">{task.duration}</p>
                  </div>
                </div>
                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getPriorityColor(task.priority)}`}>
                  {task.priority}
                </span>
              </div>
            )) : (
              <div className="text-center py-8 text-gray-500">
                <p>No tasks for today. Add your first task!</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <CalendarDaysIcon className="h-5 w-5 mr-2 text-green-500" />
            Upcoming Holidays
          </h3>
          <div className="space-y-4">
            {holidays.map(holiday => (
              <div key={holiday.id} className="flex justify-between items-center">
                <div>
                  <p className="font-medium text-gray-700">{holiday.name}</p>
                  <p className="text-sm text-gray-500">{holiday.date}</p>
                </div>
                <span className="text-sm font-semibold text-gray-600">{holiday.date.split(',')[0]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Icons
function ArrowRightOnRectangleIcon(props: SVGProps<SVGSVGElement>) { return <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" /></svg> }
function ClockIcon(props: SVGProps<SVGSVGElement>) { return <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> }
function CheckCircleIcon(props: SVGProps<SVGSVGElement>) { return <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> }
function ExclamationCircleIcon(props: SVGProps<SVGSVGElement>) { return <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg> }
function ChartPieIcon(props: SVGProps<SVGSVGElement>) { return <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6a7.5 7.5 0 100 12h-3a7.5 7.5 0 000-12h3zM10.5 9a2.5 2.5 0 105 0 2.5 2.5 0 00-5 0z" /></svg> }
function ListBulletIcon(props: SVGProps<SVGSVGElement>) { return <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 17.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg> }
function CalendarDaysIcon(props: SVGProps<SVGSVGElement>) { return <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0h18" /></svg> }