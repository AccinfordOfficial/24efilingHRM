import React, { useState } from 'react';
import type { News } from '../../types';
import * as supabaseService from '../../services/supabaseService';

interface CompanyNewsAdminProps {
    news: News[];
    authorId: string;
}

const NewsEditorModal: React.FC<{onClose: () => void, onSave: () => void, authorId: string, newsItem?: News}> = ({onClose, onSave, authorId, newsItem}) => {
    const [title, setTitle] = useState(newsItem?.title || '');
    const [content, setContent] = useState(newsItem?.content || '');
    const [status, setStatus] = useState<News['status']>(newsItem?.status || 'DRAFT');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const payload = { title, content, status, author_id: authorId, published_at: status === 'PUBLISHED' ? new Date().toISOString() : undefined };
            if (newsItem) {
                await supabaseService.updateNews(newsItem.id, payload);
            } else {
                await supabaseService.addNews(payload);
            }
            onSave();
            onClose();
        } catch (error) {
            console.error("Failed to save news", error);
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b flex justify-between items-center">
                    <h2 className="text-lg font-semibold">{newsItem ? 'Edit' : 'Create'} News Article</h2>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200">X</button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label htmlFor="title" className="block text-sm font-medium text-gray-700">Title</label>
                        <input type="text" name="title" id="title" required value={title} onChange={e => setTitle(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3" />
                    </div>
                    <div>
                        <label htmlFor="content" className="block text-sm font-medium text-gray-700">Content</label>
                        <textarea name="content" id="content" required value={content} onChange={e => setContent(e.target.value)} rows={8} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3" />
                    </div>
                     <div>
                        <label htmlFor="status" className="block text-sm font-medium text-gray-700">Status</label>
                        <select id="status" value={status} onChange={e => setStatus(e.target.value as News['status'])} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3">
                            <option value="DRAFT">Draft</option>
                            <option value="PUBLISHED">Published</option>
                        </select>
                    </div>
                    <div className="text-right mt-4">
                        <button type="button" onClick={onClose} className="mr-2 py-2 px-4 border rounded-md bg-white text-gray-700 hover:bg-gray-50">Cancel</button>
                        <button type="submit" disabled={loading} className="py-2 px-4 border rounded-md text-white bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400">
                            {loading ? 'Saving...' : 'Save Article'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};


export const CompanyNewsAdmin: React.FC<CompanyNewsAdminProps> = ({ news: initialNews, authorId }) => {
    const [news, setNews] = useState(initialNews);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingNews, setEditingNews] = useState<News | undefined>(undefined);

    const refreshNews = async () => {
        const updatedNews = await supabaseService.getAllNews();
        setNews(updatedNews);
    };

    const handleEdit = (newsItem: News) => {
        setEditingNews(newsItem);
        setIsModalOpen(true);
    };

    const handleCreate = () => {
        setEditingNews(undefined);
        setIsModalOpen(true);
    };

    return (
        <>
        <div className="bg-white rounded-lg shadow-sm">
            <div className="p-4 border-b flex justify-between items-center">
                <h1 className="text-xl font-bold text-gray-800">Company News Management</h1>
                <button onClick={handleCreate} className="px-4 py-2 bg-primary-600 text-white font-semibold rounded-md hover:bg-primary-700">
                    Create Article
                </button>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Published Date</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {news.map(item => (
                            <tr key={item.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.title}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${item.status === 'PUBLISHED' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                                        {item.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.published_at ? new Date(item.published_at).toLocaleDateString() : 'N/A'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                    <button onClick={() => handleEdit(item)} className="text-primary-600 hover:text-primary-900">Edit</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 {news.length === 0 && <div className="text-center py-12 text-gray-500">No news articles found.</div>}
            </div>
        </div>
        {isModalOpen && <NewsEditorModal onClose={() => setIsModalOpen(false)} onSave={refreshNews} authorId={authorId} newsItem={editingNews} />}
        </>
    );
};
