import React from 'react';
import type { Task, OnboardingPlan } from '../types';
import { OnboardingProgress } from './employee/OnboardingProgress';
import { DailyTasks } from './DailyTasks';

interface TasksAndOnboardingProps {
    tasks: Task[];
    onboardingPlan: OnboardingPlan | null;
    onAddTask: (task: Omit<Task, 'id' | 'created_at'>) => Promise<void>;
    onUpdateTaskStatus: (taskId: string, status: Task['status']) => Promise<void>;
    onUpdateTask: (taskId: string, updates: { description: string; priority: Task['priority'] }) => Promise<void>;
    onOnboardingTaskUpdate: () => void;
    userId: string;
}

export const TasksAndOnboarding: React.FC<TasksAndOnboardingProps> = (props) => {
    return (
        <div className="space-y-6">
            {props.onboardingPlan ? (
                <OnboardingProgress plan={props.onboardingPlan} onTaskUpdate={props.onOnboardingTaskUpdate} />
            ) : (
                <div className="bg-white p-6 rounded-lg shadow-sm text-center text-gray-500">
                    <p>You don't have an active onboarding plan.</p>
                </div>
            )}

            <DailyTasks
                tasks={props.tasks}
                onAddTask={props.onAddTask}
                onUpdateTaskStatus={props.onUpdateTaskStatus}
                onUpdateTask={props.onUpdateTask}
                userId={props.userId}
            />
        </div>
    );
};