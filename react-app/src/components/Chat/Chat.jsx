import { fetchMessages, fetchChatInfo, fetchRealtimeToken, sendMessage } from '../../api/api';
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Centrifuge } from 'centrifuge';
import MessageList from '../Message/MessageList';
import MessageForm from '../Message/MessageForm';

function getCurrentTime() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function Chat() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [isClearModalOpen, setIsClearModalOpen] = useState(false);
    const [senderName] = useState(() => localStorage.getItem('profile-name') || 'Я');
    const [chatName, setChatName] = useState('');
    const [inputText, setInputText] = useState('');
    const [messages, setMessages] = useState([]);

    const messagesEndRef = useRef(null);

    
    useEffect(() => {
        const loadChatData = async () => {
            try {
                const messagesData = await fetchMessages(id);
                const chatInfo = await fetchChatInfo(id);
                setChatName(chatInfo.title || 'Чат');

                const formattedMessages = messagesData.map(msg => {
                    const sender = chatInfo.members?.find(m => m.id === msg.sender_id);
                    const senderDisplayName = sender ? (sender.first_name || sender.username) : 'Неизвестный';

                    return {
                        id: msg.id,
                        chatId: id,
                        text: msg.text,
                        sender: senderDisplayName,
                        time: new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    };
                });

                setMessages(formattedMessages);
            } catch (err) {
                console.error('Ошибка загрузки:', err);
            }
        };

        if (id) {
            loadChatData();
        }
    }, [id]);

    
    useEffect(() => {
        let centrifuge = null;
        let sub = null;
        let isCancelled = false;

        const connect = async () => {
            try {
                const data = await fetchRealtimeToken();
                if (isCancelled) return;

                const wsToken = typeof data === 'string' ? data : data.token;

                if (!wsToken) {
                    console.error('Токен для WebSocket не найден!', data);
                    return;
                }

                // ИСПОЛЬЗУЕМ ТВОЙ АДРЕС
                centrifuge = new Centrifuge('ws://90.156.218.113:8080/connection/websocket', {
                    token: wsToken,
                    debug: true,
                });

                centrifuge.on('error', (ctx) => console.error('Centrifuge error:', ctx));
                centrifuge.on('disconnected', (ctx) => console.warn('Centrifuge disconnected:', ctx));

                if (data.channel) {
                    sub = centrifuge.newSubscription(data.channel);

                    sub.on('publication', (ctx) => {
                        const { type, data: eventData } = ctx.data;
                        console.log('Новое событие:', type, eventData);

                        if (type === 'message.new' && eventData.message) {
                            const msg = eventData.message;

                            if (String(msg.chat_id) === String(id)) {
                                setMessages(prev => [...prev, {
                                    id: msg.id,
                                    chatId: msg.chat_id,
                                    text: msg.text,
                                    sender: msg.sender_id === 12 ? 'Я' : 'Собеседник',
                                    time: new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                }]);

                                
                                const savedChats = JSON.parse(localStorage.getItem('chat-list')) || [];
                                const updatedChats = savedChats.map(chat => {
                                    if (String(chat.id) === String(id)) {
                                        return {
                                            ...chat,
                                            lastMessage: msg.text,
                                            time: new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                        };
                                    }
                                    return chat;
                                });
                                localStorage.setItem('chat-list', JSON.stringify(updatedChats));
                            }
                        }
                    });

                    sub.subscribe();
                }
                centrifuge.connect();
            } catch (err) {
                console.error('Ошибка подключения:', err);
            }
        };

        connect();

        return () => {
            isCancelled = true;
            if (sub) sub.unsubscribe();
            if (centrifuge) centrifuge.disconnect();
        };
    }, [id]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const confirmClearChat = () => {
        setMessages([]);
        setIsClearModalOpen(false);
        navigate('/chats');
    };

    const handleDeleteMessage = (messageId) => {
        const updatedMessages = messages.filter(msg => msg.id !== messageId);
        setMessages(updatedMessages);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const text = inputText.trim();
        if (text === '') return;

        try {
            const sentMsg = await sendMessage(id, text);
            const newMessage = {
                id: sentMsg.id || crypto.randomUUID(),
                chatId: id,
                text: sentMsg.text || text,
                sender: senderName,
                time: getCurrentTime()
            };

            setMessages((prev) => [...prev, newMessage]);
            setInputText('');
        } catch (err) {
            console.error('Ошибка отправки сообщения:', err);
        }
    };

    return (
        <>
            <title>{chatName || 'Чат'} | Мессенджер</title>
            <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>💬</text></svg>" />

            <div className="chat-container">
                <div className="clear-btn-container">
                    <button onClick={() => setIsClearModalOpen(true)} className="clear-btn">
                        Очистить чат
                    </button>
                </div>

                <div className="chat-wrapper">
                    <div className="chat-header-title">
                        {chatName || 'Чат'}
                    </div>

                    <MessageList
                        messages={messages}
                        messagesEndRef={messagesEndRef}
                        onDeleteMessage={handleDeleteMessage}
                    />

                    <MessageForm
                        inputText={inputText}
                        setInputText={setInputText}
                        onSubmit={handleSubmit}
                    />
                </div>

                {isClearModalOpen && (
                    <div className="modal-overlay">
                        <div className="modal-content">
                            <h3>Очистить чат?</h3>
                            <p>Все сообщения будут удалены безвозвратно.</p>
                            <div className="modal-actions">
                                <button onClick={() => setIsClearModalOpen(false)} className="btn-cancel">
                                    Отмена
                                </button>
                                <button onClick={confirmClearChat} className="btn-create" style={{ backgroundColor: '#ff4d4f' }}>
                                    Очистить
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

export default Chat;
