import { useLocation, Link } from 'react-router-dom';
import { fetchWithAuth, createChat, fetchRealtimeToken, deleteChat } from '../../api/api';
import { useState, useEffect } from 'react';
import { Centrifuge } from 'centrifuge';
import ChatItem from '../ChatItem/ChatItem';
import Header from '../Header/Header';
import './ChatList.css';

function ChatList() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [chats, setChats] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newChatName, setNewChatName] = useState('');
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const location = useLocation();


    const loadChats = async () => {
        try {
            const data = await fetchWithAuth('/chats');
            const formattedChats = data.map(chat => ({
                id: chat.id,
                name: chat.title || 'Без названия',
                lastMessage: (chat.last_message && !chat.last_message.is_deleted && chat.last_message.text)
                    ? chat.last_message.text
                    : 'Нет сообщений',

                time: chat.last_message?.created_at
                    ? new Date(chat.last_message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : '',
                isRead: true,
            }));
            setChats(formattedChats);
        } catch (err) {
            console.error('Ошибка загрузки чатов:', err);
        }
    };


    useEffect(() => {
        loadChats();
    }, [location]);


    useEffect(() => {
        let centrifuge = null;
        let sub = null;

        const connect = async () => {
            try {
                const data = await fetchRealtimeToken();
                const wsToken = typeof data === 'string' ? data : data.token;

                const wsUrl = window.location.hostname === 'localhost'
                    ? 'ws://90.156.218.113:8080/connection/websocket'
                    : 'wss://vkedu-fullstack-div2.ru/connection/websocket';

                centrifuge = new Centrifuge(wsUrl, {
                    token: wsToken,
                    debug: true
                });


                if (data.channel) {
                    sub = centrifuge.newSubscription(data.channel);

                    sub.on('publication', (ctx) => {
                        const { type, data: eventData } = ctx.data;
                        console.log('Список чатов: новое событие', type, eventData);


                        if (type === 'message.new') {
                            loadChats();
                        }
                    });

                    sub.subscribe();
                }
                centrifuge.connect();
            } catch (err) {
                console.error('Ошибка подключения к WebSocket:', err);
            }
        };

        connect();

        return () => {
            if (sub) sub.unsubscribe();
            if (centrifuge) centrifuge.disconnect();
        };
    }, []);

    const handleCreateChat = async () => {
        if (!newChatName.trim()) return;

        try {
            await createChat(newChatName);
            await loadChats();
            setIsModalOpen(false);
            setNewChatName('');
        } catch (err) {
            console.error('Ошибка создания чата:', err);
            alert('Не удалось создать чат. Проверьте консоль.');
        }
    };

    const handleDeleteChat = async (chatId) => {
        if (!window.confirm('Удалить этот чат полностью?')) return;

        try {
            await deleteChat(chatId);

            const updatedChats = chats.filter((c) => String(c.id) !== String(chatId));
            setChats(updatedChats);

            const history = JSON.parse(localStorage.getItem('chat-history')) || [];
            const updatedHistory = history.filter((msg) => String(msg.chatId) !== String(chatId));
            localStorage.setItem('chat-history', JSON.stringify(updatedHistory));
        } catch (err) {
            console.error('Ошибка удаления чата:', err);
            alert('Не удалось удалить чат на сервере (возможно, это чужой или общий чат)');
        }
    };

    const filteredChats = chats.filter(chat => {
        const query = searchQuery.toLowerCase();
        return chat.name.toLowerCase().includes(query) ||
            chat.lastMessage.toLowerCase().includes(query);
    });

    return (
        <>
            <title>Чаты | Мессенджер</title>
            <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>💬</text></svg>" />

            <div className="chat-list-container">
                <Header
                    title="Чаты"
                    onSearchClick={() => setIsSearchOpen(!isSearchOpen)}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    isSearchOpen={isSearchOpen}
                    onMenuClick={() => setIsMenuOpen(true)}
                />

                <div className="chat-list-items">
                    {filteredChats.length === 0 ? (
                        <div className="empty-chats">
                            <p>У вас пока нет чатов.</p>
                            <p>Нажмите <strong>+</strong>, чтобы начать общение!</p>
                        </div>
                    ) : (
                        filteredChats.map((chat) => (
                            <ChatItem
                                key={chat.id}
                                id={chat.id}
                                name={chat.name}
                                lastMessage={chat.lastMessage}
                                time={chat.time}
                                isRead={chat.isRead}
                                onDelete={handleDeleteChat}
                            />
                        ))
                    )}
                </div>

                <button className="floating-btn" onClick={() => setIsModalOpen(true)} title="Создать чат">+</button>

                {isModalOpen && (
                    <div className="modal-overlay">
                        <div className="modal-content">
                            <h2>Новый чат</h2>
                            <input
                                type="text"
                                placeholder="Введите название чата"
                                value={newChatName}
                                onChange={(e) => setNewChatName(e.target.value)}
                                className="profile-input"
                            />
                            <div className="modal-actions">
                                <button onClick={() => setIsModalOpen(false)} className="btn-cancel">Отмена</button>
                                <button onClick={handleCreateChat} className="btn-create">Создать</button>
                            </div>
                        </div>
                    </div>
                )}

                {isMenuOpen && (
                    <div className="sidebar-overlay" onClick={() => setIsMenuOpen(false)}>
                        <div className="sidebar" onClick={(e) => e.stopPropagation()}>
                            <h3>Меню</h3>
                            <Link to="/" onClick={() => setIsMenuOpen(false)}>Главная</Link>
                            <Link to="/profile" onClick={() => setIsMenuOpen(false)}>Профиль</Link>
                            <button className="close-sidebar" onClick={() => setIsMenuOpen(false)}>Закрыть</button>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

export default ChatList;
