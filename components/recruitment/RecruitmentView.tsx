import React, { useState } from 'react';
import { JobOpeningsList } from './JobOpeningsList';
import { CandidateKanban } from './CandidateKanban';
import { InterviewManager } from './InterviewManager';
import { JobOpening, Profile } from '../../types';
import { Briefcase, Users, Calendar, BarChart2 } from 'lucide-react';

interface RecruitmentViewProps {
    employees: Profile[];
}

export const RecruitmentView: React.FC<RecruitmentViewProps> = ({ employees }) => {
    const [activeTab, setActiveTab] = useState<'jobs' | 'pipeline' | 'interviews'>('jobs');
    const [selectedJob, setSelectedJob] = useState<JobOpening | null>(null);

    // If a job is selected for Pipeline view
    const handleSelectJobForPipeline = (job: JobOpening) => {
        setSelectedJob(job);
        setActiveTab('pipeline');
    };

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)]">
            {/* Header / Tabs */}
            <div className="bg-white border-b border-gray-200 px-6 pt-4 shrink-0">
                <h1 className="text-2xl font-bold text-gray-900 mb-4">Recruitment</h1>
                <div className="flex space-x-8">
                    <button
                        onClick={() => { setActiveTab('jobs'); setSelectedJob(null); }}
                        className={`pb-3 flex items-center gap-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'jobs'
                            ? 'border-primary-600 text-primary-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                    >
                        <Briefcase className="w-4 h-4" />
                        Job Openings
                    </button>
                    <button
                        onClick={() => setActiveTab('pipeline')}
                        className={`pb-3 flex items-center gap-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'pipeline'
                            ? 'border-primary-600 text-primary-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                    >
                        <BarChart2 className="w-4 h-4" />
                        Pipeline
                    </button>
                    <button
                        onClick={() => setActiveTab('interviews')}
                        className={`pb-3 flex items-center gap-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'interviews'
                            ? 'border-primary-600 text-primary-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                    >
                        <Calendar className="w-4 h-4" />
                        Interviews
                    </button>
                </div>
            </div>

            {/* Content Content */}
            <div className="flex-1 overflow-hidden bg-gray-50">
                {activeTab === 'jobs' && (
                    <div className="h-full p-6 overflow-auto">
                        <JobOpeningsList onSelectJob={handleSelectJobForPipeline} />
                    </div>
                )}

                {activeTab === 'pipeline' && (
                    <div className="h-full">
                        {selectedJob ? (
                            <CandidateKanban job={selectedJob} onBack={() => setSelectedJob(null)} employees={employees} />
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-gray-500">
                                <Users className="w-16 h-16 text-gray-300 mb-4" />
                                <h3 className="text-lg font-medium text-gray-900">Select a Job Position</h3>
                                <p className="mb-6">Please select a job opening to view its candidate pipeline.</p>
                                <button
                                    onClick={() => setActiveTab('jobs')}
                                    className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
                                >
                                    Browse Job Openings
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'interviews' && (
                    <InterviewManager employees={employees} />
                )}
            </div>
        </div>
    );
};
