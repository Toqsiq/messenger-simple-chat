import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
    const [messages, setMessages] = useState(() => {
        const saved = JSON.parse(localStorage.getItem('chat-history')) || [];
        return saved.filter(msg => msg.chatId === id || !msg.chatId);
    });

    const messagesEndRef = useRef(null);

    useEffect(() => {
        const chats = JSON.parse(localStorage.getItem('chat-list')) || [];
        const currentChat = chats.find(c => c.id === id);
        if (currentChat) {
            setChatName(currentChat.name);
            if (!currentChat.isRead) {
                const updatedChats = chats.map(c =>
                    c.id === id ? { ...c, isRead: true } : c
                );
                localStorage.setItem('chat-list', JSON.stringify(updatedChats));
            }
        }
    }, [id]);



    useEffect(() => {
        const saved = JSON.parse(localStorage.getItem('chat-history')) || [];
        const otherMessages = saved.filter(msg => msg.chatId && msg.chatId !== id);
        const currentMessages = messages.map(msg => ({ ...msg, chatId: id }));
        const updatedHistory = [...otherMessages, ...currentMessages];
        localStorage.setItem('chat-history', JSON.stringify(updatedHistory));
        scrollToBottom();
    }, [messages, id]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };


    const confirmClearChat = () => {
        const history = JSON.parse(localStorage.getItem('chat-history')) || [];
        const updatedHistory = history.filter(msg => msg.chatId !== id);
        localStorage.setItem('chat-history', JSON.stringify(updatedHistory));
        setMessages([]);

        const chats = JSON.parse(localStorage.getItem('chat-list')) || [];
        const updatedChats = chats.filter(chat => chat.id !== id);
        localStorage.setItem('chat-list', JSON.stringify(updatedChats));

        setIsClearModalOpen(false);
        navigate('/chats');
    };


    const handleDeleteMessage = (messageId) => {

        const updatedMessages = messages.filter(msg => msg.id !== messageId);
        setMessages(updatedMessages);


        const saved = JSON.parse(localStorage.getItem('chat-history')) || [];
        const updatedHistory = saved.filter(msg => msg.id !== messageId);
        localStorage.setItem('chat-history', JSON.stringify(updatedHistory));


        const chats = JSON.parse(localStorage.getItem('chat-list')) || [];


        if (updatedMessages.length === 0) {
            const updatedChats = chats.filter(chat => chat.id !== id);
            localStorage.setItem('chat-list', JSON.stringify(updatedChats));
        } else {

            const lastMsg = updatedMessages[updatedMessages.length - 1];
            const updatedChats = chats.map(chat => {
                if (chat.id === id) {
                    return { ...chat, lastMessage: lastMsg.text, time: lastMsg.time };
                }
                return chat;
            });
            localStorage.setItem('chat-list', JSON.stringify(updatedChats));
        }
    };



    const splitMessage = (text) => {
        if (text.length <= 600) return [text];

        const words = text.split(' ');
        let currentChunk = '';
        const chunks = [];

        words.forEach(word => {
            if ((currentChunk + word).length > 600) {
                chunks.push(currentChunk.trim());
                currentChunk = word + ' ';
            } else {
                currentChunk += word + ' ';
            }
        });
        if (currentChunk.trim()) chunks.push(currentChunk.trim());

        return chunks;
    };


    const saveMessages = (newMessages) => {
        const saved = JSON.parse(localStorage.getItem('chat-history')) || [];
        const otherMessages = saved.filter(msg => msg.chatId && msg.chatId !== id);
        const currentMessages = [...messages, ...newMessages].map(msg => ({ ...msg, chatId: id }));
        localStorage.setItem('chat-history', JSON.stringify([...otherMessages, ...currentMessages]));
        setMessages([...messages, ...newMessages]);
    };


    const updateChatList = (newMessages) => {
        const savedChats = JSON.parse(localStorage.getItem('chat-list')) || [];
        const lastMsg = newMessages[newMessages.length - 1];
        const updatedChats = savedChats.map(chat => {
            if (chat.id === id) {
                return { ...chat, lastMessage: lastMsg.text, time: lastMsg.time };
            }
            return chat;
        });
        localStorage.setItem('chat-list', JSON.stringify(updatedChats));
    };


    const handleSubmit = (e) => {
        e.preventDefault();
        const text = inputText.trim();
        if (text === '') return;

        const time = getCurrentTime();
        const chunks = splitMessage(text);

        const newMessages = chunks.map(chunk => ({
            id: crypto.randomUUID(),
            chatId: id,
            text: chunk,
            sender: senderName,
            time: time
        }));

        saveMessages(newMessages);
        updateChatList(newMessages);
        setInputText('');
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
