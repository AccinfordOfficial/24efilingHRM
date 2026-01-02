import React from 'react';
import type { News as NewsType } from '../../types';

interface NewsProps {
    newsItems: NewsType[];
}

export const News: React.FC<NewsProps> = ({ newsItems }) => {
    return (
        <div className="w-full">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Company News & Announcements</h1>
                <p className="text-gray-500 mt-2">Stay informed with the latest updates from the team.</p>
            </div>
            <div className="space-y-8">
                {newsItems.map(item => (
                    <article key={item.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-300">
                        <div className="p-8">
                            <div className="flex items-center gap-2 mb-4">
                                <span className="px-3 py-1 text-xs font-semibold text-blue-700 bg-blue-50 rounded-full uppercase tracking-wide">
                                    {item.category || 'General'}
                                </span>
                                <span className="text-sm text-gray-400">•</span>
                                <time className="text-sm text-gray-500">
                                    {new Date(item.published_at || item.created_at).toLocaleDateString('en-US', {
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                    })}
                                </time>
                            </div>

                            <h2 className="text-2xl font-bold text-gray-900 mb-4 leading-tight">
                                {item.title}
                            </h2>

                            <div className="prose prose-blue max-w-none text-gray-600 leading-relaxed whitespace-pre-wrap mb-6">
                                {item.content}
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-100 pt-6 mt-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center text-white font-bold shadow-sm">
                                        Admin
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-sm font-semibold text-gray-900">Posted by Admin</span>
                                        <span className="text-xs text-gray-500">Human Resources Team</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 text-gray-400 text-sm">
                                    {/* Placeholder for future features like comments/likes */}
                                    {/* 
                                    <div className="flex items-center gap-1"><span className="font-medium">0</span> Comments</div> 
                                    <div className="flex items-center gap-1"><span className="font-medium">12</span> Likes</div>
                                    */}
                                </div>
                            </div>
                        </div>
                    </article>
                ))}
            </div>
            {newsItems.length === 0 && (
                <div className="text-center py-20 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                    <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" /></svg>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900">No news yet</h3>
                    <p className="text-gray-500 mt-1">Check back later for company updates.</p>
                </div>
            )}
        </div>
    );
};
