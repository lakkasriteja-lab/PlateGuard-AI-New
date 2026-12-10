import apiClient from './api.js';

export const notificationsService = {
  getNotifications: async (limit = 50) => {
    return await apiClient.get('/notifications', { params: { limit } });
  },

  getUnreadCount: async () => {
    const res = await apiClient.get('/notifications/unread-count');
    return res?.unreadCount ?? 0;
  },

  markAsRead: async (notifId) => {
    return await apiClient.patch(`/notifications/${notifId}/read`);
  },

  markAllAsRead: async () => {
    return await apiClient.post('/notifications/mark-all-read');
  },

  dispatchTest: async (payload) => {
    return await apiClient.post('/notifications/test-dispatch', payload);
  },
};

export default notificationsService;
