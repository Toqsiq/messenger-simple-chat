const BASE_URL = 'https://vkedu-fullstack-div2.ru/api';


export const fetchWithAuth = async (endpoint, options = {}) => {
    const token = localStorage.getItem('token');

    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
        ...(token && { 'Authorization': `Bearer ${token}` }),
    };

    const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers,
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Ошибка запроса к серверу');
    }

    if (response.status === 204) return null;
    return response.json().catch(() => null);
};
export const fetchMessages = async (chatId) => {
    return fetchWithAuth(`/chats/${chatId}/messages`);
};
export const sendMessage = async (chatId, text) => {
    return fetchWithAuth(`/chats/${chatId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text }),
    });
};
export const createChat = async (title) => {
    const formData = new FormData();
    formData.append('title', title);

    const token = localStorage.getItem('token');

    const response = await fetch('https://vkedu-fullstack-div2.ru/api/chats/group', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,

        },
        body: formData,
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Ошибка создания чата');
    }

    return response.json();
};
export const fetchChatInfo = async (chatId) => {
    return fetchWithAuth(`/chats/${chatId}`);
};
export const fetchRealtimeToken = async () => {
    return fetchWithAuth('/realtime/token');
};
export const deleteChat = async (chatId) => {
  return fetchWithAuth(`/chats/${chatId}`, {
    method: 'DELETE',
  });
};

export const deleteMessage = async (chatId, messageId) => {
  return fetchWithAuth(`/chats/${chatId}/messages/${messageId}`, {
    method: 'DELETE',
  });
};
