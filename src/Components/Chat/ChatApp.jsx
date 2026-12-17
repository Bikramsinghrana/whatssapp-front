import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './../../assets/css/chatapp.css';
import { getUsers, getConversation, sendMessage, logout, sendHeartbeat, updateOnlineStatus, markMessagesAsRead, markMessageDelivered } from '../../Common/Api';
import echo from '../../utils/echo';

import ChatRoom from './ChatRoom';
import UserList from './UserList';

const ChatApp = () => {
    const [users, setUsers] = useState([]);
    const [activeUser, setActiveUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const activeUserRef = useRef(null);
    const sendingRef = useRef(false);
    const seenMessageIdsRef = useRef(new Set());
    const deliveredIdsRef = useRef(new Set());
    const readIdsRef = useRef(new Set());
    const navigate = useNavigate();

    useEffect(() => {
        activeUserRef.current = activeUser;
    }, [activeUser]);

    // ✅ Check authentication and load current user
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) return navigate('/login');

        // ✅ Get current user from localStorage
        const userData = localStorage.getItem('user');
        if (userData) {
            try {
                const parsedUser = JSON.parse(userData);
                setCurrentUser(parsedUser);
                console.log('Current logged in user:', parsedUser);
            } catch (error) {
                console.error('Error parsing user data:', error);
            }
        }
    }, [navigate]);

    // ✅ Fetch all users on load
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) return;

        const fetchUsers = () => {
            getUsers()
                .then(res => {
                    // Filter out current user from the list
                    const filteredUsers = currentUser
                        ? res.filter(u => u.id !== currentUser.id)
                        : res;
                    setUsers(filteredUsers);
                })
                .catch(err => console.error('Failed to load users:', err));
        };

        // Fetch users immediately
        fetchUsers();

        // Refresh user list every 30 seconds to update online status
        const interval = setInterval(fetchUsers, 30000);

        return () => clearInterval(interval);
    }, [currentUser]);

    // ✅ Send heartbeat to keep user online
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) return;

        // Send heartbeat every 2 minutes
        const heartbeatInterval = setInterval(() => {
            sendHeartbeat()
                .then(() => console.log('Heartbeat sent'))
                .catch(err => console.error('Heartbeat failed:', err));
        }, 120000); // 2 minutes

        return () => clearInterval(heartbeatInterval);
    }, []);

    // ✅ Listen for real-time messages via Pusher
    useEffect(() => {
        if (!currentUser?.id) return;

        const channelName = `chat.${currentUser.id}`;
        const channel = echo.private(channelName);

        function handleMessageReceived(event) {
            const message = event;
            if (!message) return;

            if (message.id && seenMessageIdsRef.current.has(message.id)) {
                return;
            }
            if (message.id) {
                seenMessageIdsRef.current.add(message.id);
            }

            const viewingUser = activeUserRef.current;
            const isViewingSender =
                viewingUser && Number(message.sender_id) === Number(viewingUser.id);

            if (isViewingSender) {
                setMessages(prevMessages => {
                    const exists = prevMessages.some(m => m.id === message.id);
                    if (exists) return prevMessages;
                    return [...prevMessages, message];
                });

                markMessagesAsRead(viewingUser.id)
                    .then(() => getConversation(viewingUser.id))
                    .then(updatedMessages => {
                        setMessages(updatedMessages);
                    })
                    .catch(err => console.error('Failed to mark as read:', err));

                setUsers(prevUsers =>
                    prevUsers.map(u =>
                        Number(u.id) === Number(viewingUser.id)
                            ? { ...u, unread_count: 0 }
                            : u
                    )
                );
            } else {
                // Immediately increment unread count in front of the sender's name
                setUsers(prevUsers =>
                    prevUsers.map(u =>
                        Number(u.id) === Number(message.sender_id)
                            ? { ...u, unread_count: Number(u.unread_count || 0) + 1 }
                            : u
                    )
                );

                // Mark as delivered in backend so sender gets real-time double tick
                if (message.id) {
                    markMessageDelivered(message.id)
                        .catch(err => console.error('Failed to mark as delivered:', err));
                }

                // Sync with backend user list
                getUsers()
                    .then(res => {
                        const filteredUsers = res.filter(u => u.id !== currentUser.id);
                        setUsers(filteredUsers);
                    })
                    .catch(err => console.error('Failed to refresh users:', err));
            }
        }

        function handleMessageDelivered(event) {
            if (!event?.id) return;
            deliveredIdsRef.current.add(Number(event.id));

            const viewingUser = activeUserRef.current;
            if (viewingUser && Number(event.receiver_id) === Number(viewingUser.id)) {
                setMessages(prevMessages =>
                    prevMessages.map(msg =>
                        Number(msg.id) === Number(event.id) &&
                        !msg.is_read &&
                        msg.status !== 'seen'
                            ? { ...msg, status: 'delivered' }
                            : msg
                    )
                );
            }
        }

        function handleMessageRead(event) {
            if (!event) return;
            const readIds = Array.isArray(event.message_ids)
                ? event.message_ids.map(id => Number(id))
                : [];
            readIds.forEach(id => readIdsRef.current.add(id));

            const viewingUser = activeUserRef.current;
            if (viewingUser && Number(event.reader_id) === Number(viewingUser.id)) {
                setMessages(prevMessages =>
                    prevMessages.map(msg => {
                        const isMine = Number(msg.sender_id) === Number(currentUser.id);
                        const matchesId = readIds.length === 0 || readIds.includes(Number(msg.id));
                        if (isMine && matchesId) {
                            return {
                                ...msg,
                                is_read: true,
                                status: 'seen',
                                read_at: event.read_at || msg.read_at,
                            };
                        }
                        return msg;
                    })
                );
            }
        }

        channel.listen('.MessageSent', handleMessageReceived);
        channel.listen('.MessageDelivered', handleMessageDelivered);
        channel.listen('.MessageRead', handleMessageRead);

        channel.subscription.bind('pusher:subscription_error', (err) => {
            console.error('Pusher subscription error:', err);
        });

        return () => {
            channel.stopListening('.MessageSent');
            channel.stopListening('.MessageDelivered');
            channel.stopListening('.MessageRead');
            echo.leave(channelName);
        };
    }, [currentUser?.id]);

    // ✅ Update active user status when users list refreshes
    useEffect(() => {
        if (activeUser && users.length > 0) {
            const updatedActiveUser = users.find(u => u.id === activeUser.id);
            if (
                updatedActiveUser &&
                (updatedActiveUser.is_online !== activeUser.is_online ||
                    updatedActiveUser.last_seen !== activeUser.last_seen ||
                    updatedActiveUser.name !== activeUser.name)
            ) {
                setActiveUser(updatedActiveUser);
            }
        }
    }, [users, activeUser]);

    // ✅ Load conversation when user selected
    const handleSelectUser = async (user) => {
        setActiveUser(user);
        setUsers(prevUsers =>
            prevUsers.map(u =>
                Number(u.id) === Number(user.id) ? { ...u, unread_count: 0 } : u
            )
        );

        try {
            const res = await getConversation(user.id);
            setMessages(res);

            markMessagesAsRead(user.id)
                .then(async () => {
                    const updatedMessages = await getConversation(user.id);
                    setMessages(updatedMessages);
                })
                .catch(err => console.error('Failed to mark messages as read:', err));

            const refreshedUser = users.find(u => u.id === user.id);
            if (refreshedUser) {
                setActiveUser({ ...refreshedUser, unread_count: 0 });
            }
        } catch (err) {
            console.error('Failed to load conversation:', err);
        }
    };

    // ✅ Send message with optional file
    const handleSend = async (file) => {
        if (sendingRef.current) return;
        if ((!input.trim() && !file) || !activeUser) return;

        sendingRef.current = true;
        setSending(true);
        const messageText = input;
        setInput('');

        try {
            const data = { receiver_id: activeUser.id, message: messageText };
            // Only pass file parameter if file exists, otherwise pass undefined
            const res = await sendMessage(data, file);

            const hydratedMessage = {
                ...res,
                ...(deliveredIdsRef.current.has(Number(res.id)) ? { status: 'delivered' } : {}),
                ...(readIdsRef.current.has(Number(res.id)) ? { is_read: true, status: 'seen' } : {}),
            };

            setMessages(prevMessages => {
                if (prevMessages.some(m => m.id === hydratedMessage.id)) return prevMessages;
                return [...prevMessages, hydratedMessage];
            });
        } catch (err) {
            console.error('Failed to send message:', err);
            setInput(prev => prev || messageText);
            alert('Failed to send message. Please try again.');
        } finally {
            sendingRef.current = false;
            setSending(false);
        }
    };

    // ✅ Handle delete message
    const handleDeleteMessage = (messageId) => {
        // Remove message from local state
        setMessages(prevMessages => prevMessages.filter(msg => msg.id !== messageId));
    };

    // ✅ Logout
    const handleLogout = async () => {
        try {
            // Set user offline before logout
            await updateOnlineStatus(false);
            await logout();
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            navigate('/login');
        } catch (err) {
            console.error('Logout failed:', err);
            // Even if API fails, clear local data
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            navigate('/login');
        }
    };

    // Get initials for avatar
    const getInitials = (name) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <div className="chat-container">
            <div className="chat-header d-flex justify-content-between align-items-center p-2 border-bottom">
                <h3>
                    <span className="chat-emoji">💬</span> Real-Time Chat
                </h3>
                <div className="header-user-section">
                    {currentUser && (
                        <div className="header-user-info">
                            <div className="header-user-avatar">
                                {getInitials(currentUser.name)}
                            </div>
                            <span className="header-user-name">{currentUser.name}</span>
                        </div>
                    )}
                    <button className="logout-btn" onClick={handleLogout}>Logout</button>
                </div>
            </div>

            <div className="chat-body d-flex">
                <div className="user-list border-end">
                    <UserList users={users} onSelect={handleSelectUser} activeUser={activeUser?.id} />
                </div>

                <div className="chat-room flex-grow-1">
                    {activeUser ? (
                        <ChatRoom
                            messages={messages}
                            onSend={handleSend}
                            input={input}
                            setInput={setInput}
                            sending={sending}
                            user={activeUser}
                            activeUser={activeUser}
                            onDeleteMessage={handleDeleteMessage}
                        />
                    ) : (
                        <div className="no-chat-selected">
                            <div className="no-chat-icon">💬</div>
                            <h3>Welcome to Chat</h3>
                            <p>Select a user from the list to start chatting</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ChatApp;
