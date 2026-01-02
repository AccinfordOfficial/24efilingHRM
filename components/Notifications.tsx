import React, { SVGProps } from 'react';
import type { Notification } from '../types';

interface NotificationsProps {
    notifications: Notification[];
}

const NotificationIcon: React.FC<{type: Notification['type']}> = ({ type }) => {
    if (type === 'approved') {
        return (
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircleIcon className="w-6 h-6 text-green-600" />
            </div>
        );
    }
    return (
        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <InformationCircleIcon className="w-6 h-6 text-blue-600" />
        </div>
    );
}

export const Notifications: React.FC<NotificationsProps> = ({ notifications }) => {
    const unreadCount = notifications.filter(n => !n.read).length;

    return (
        <div className="bg-white rounded-lg shadow-sm">
            <div className="p-4 border-b">
                <h1 className="text-xl font-bold text-gray-800">Notifications</h1>
                <p className="text-sm text-gray-500">{unreadCount} unread notifications</p>
            </div>
            <div className="divide-y divide-gray-200">
                {notifications.map(notification => (
                    <div key={notification.id} className={`p-4 flex items-start space-x-4 ${!notification.read ? 'bg-primary-50' : 'bg-white'}`}>
                        <NotificationIcon type={notification.type} />
                        <div className="flex-1">
                            <h2 className="font-semibold text-gray-800">{notification.title}</h2>
                            <p className="text-sm text-gray-600">{notification.message}</p>
                            <p className="text-xs text-gray-400 mt-1">{notification.timestamp}</p>
                        </div>
                        {!notification.read && <div className="w-2.5 h-2.5 bg-primary-500 rounded-full self-center"></div>}
                    </div>
                ))}
            </div>
        </div>
    );
};

// Icons
const CheckCircleIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
const InformationCircleIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" /></svg>;