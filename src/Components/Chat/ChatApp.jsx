import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './../../assets/css/chatapp.css';
import { getUsers, getConversation, sendMessage, logout, sendHeartbeat, updateOnlineStatus, markMessagesAsRead, deleteMessage } from '../../Common/Api';
import echo from '../../utils/echo';

import ChatRoom from './ChatRoom';
import UserList from './UserList';

const ChatApp = () => {
    const [users, setUsers] = useState([]);
    const [activeUser, setActiveUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [currentUser, setCurrentUser] = useState(null);
    const navigate = useNavigate();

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
        if (!currentUser) return;

        console.log('Setting up Pusher listener for user:', currentUser.id);

        // Subscribe to private channel for current user
        const channel = echo.private(`chat.${currentUser.id}`);

        // Debug: Listen to ALL events on this channel
        channel.listenToAll((eventName, data) => {
            console.log('🎯 Event received on channel:', eventName, data);
        });

        // Try listening with dot prefix (when no broadcastAs)
        channel.listen('.MessageSent', (event) => {
            console.log('📨 [.MessageSent] Event received:', event);
            handleMessageReceived(event);
        });

        // Try listening without dot (if broadcastAs exists)
        channel.listen('MessageSent', (event) => {
            console.log('📨 [MessageSent] Event received:', event);
            handleMessageReceived(event);
        });

        // Also try the full namespace
        channel.listen('App\\Events\\MessageSent', (event) => {
            console.log('📨 [Full namespace] Event received:', event);
            handleMessageReceived(event);
        });

        // Handle received message
        function handleMessageReceived(event) {
            console.log('📊 Full event data:', JSON.stringify(event, null, 2));
            console.log('👤 Current active user ID:', activeUser?.id);
            console.log('📤 Message sender_id:', event.sender_id);

            // Event data is flat (not nested) because of broadcastWith()
            const message = event;

            // If chatting with the sender, add message to current conversation
            if (activeUser && message.sender_id === activeUser.id) {
                console.log('✅ Adding message to conversation - User is viewing this chat');

                // Add message to UI
                setMessages(prevMessages => {
                    // Avoid duplicates
                    const exists = prevMessages.some(m => m.id === message.id);
                    if (exists) {
                        console.log('⚠️ Message already exists, skipping duplicate');
                        return prevMessages;
                    }
                    return [...prevMessages, message];
                });

                // IMPORTANT: Mark as read immediately since user is actively viewing the chat
                console.log('📖 Calling markMessagesAsRead API for user:', activeUser.id);
                markMessagesAsRead(activeUser.id)
                    .then(() => {
                        console.log('✅ markMessagesAsRead API called successfully');

                        // Reload conversation to get updated read status
                        console.log('🔄 Calling getConversation API to refresh messages...');
                        return getConversation(activeUser.id);
                    })
                    .then(updatedMessages => {
                        console.log('✅ getConversation API returned:', updatedMessages?.length, 'messages');
                        setMessages(updatedMessages);
                    })
                    .catch(err => console.error('❌ Failed to mark as read:', err));
            } else {
                // Message from another user (not currently viewing their chat)
                console.log('⚠️ Message from different user. Sender:', message.sender_id, 'Active user:', activeUser?.id);
            }

            // Refresh user list to update unread message counts
            console.log('🔄 Refreshing user list...');
            getUsers()
                .then(res => {
                    const filteredUsers = res.filter(u => u.id !== currentUser.id);
                    setUsers(filteredUsers);
                    console.log('✅ User list refreshed');
                })
                .catch(err => console.error('❌ Failed to refresh users:', err));
        }

        // Listen for subscription success (debugging)
        channel.subscription.bind('pusher:subscription_succeeded', () => {
            console.log('✅ Successfully subscribed to private channel:', `chat.${currentUser.id}`);
        });

        channel.subscription.bind('pusher:subscription_error', (err) => {
            console.error('❌ Subscription error:', err);
        });

        // Cleanup on unmount or when currentUser changes
        return () => {
            console.log('Cleaning up Pusher listener');
            channel.stopListening('MessageSent');
            echo.leave(`chat.${currentUser.id}`);
        };
    }, [currentUser, activeUser]);

    // ✅ Update active user status when users list refreshes
    useEffect(() => {
        if (activeUser && users.length > 0) {
            const updatedActiveUser = users.find(u => u.id === activeUser.id);
            if (updatedActiveUser) {
                setActiveUser(updatedActiveUser);
            }
        }
    }, [users]);

    // ✅ Load conversation when user selected
    const handleSelectUser = async (user) => {
        setActiveUser(user);
        try {
            const res = await getConversation(user.id);
            setMessages(res); // res is already data

            // Mark all messages from this user as read
            markMessagesAsRead(user.id)
                .then(async () => {
                    console.log('Messages marked as read');
                    // Reload conversation to get updated is_read status
                    const updatedMessages = await getConversation(user.id);
                    setMessages(updatedMessages);
                })
                .catch(err => console.error('Failed to mark messages as read:', err));

            // Update active user status from refreshed users list
            const refreshedUser = users.find(u => u.id === user.id);
            if (refreshedUser) {
                setActiveUser(refreshedUser);
            }
        } catch (err) {
            console.error('Failed to load conversation:', err);
        }
    };

    // ✅ Send message with optional file
    const handleSend = async (file) => {
        if ((!input.trim() && !file) || !activeUser) return;

        try {
            const data = { receiver_id: activeUser.id, message: input };
            // Only pass file parameter if file exists, otherwise pass undefined
            const res = await sendMessage(data, file);
            setMessages([...messages, res]); // res is the saved message
            setInput('');
        } catch (err) {
            console.error('Failed to send message:', err);
            alert('Failed to send message. Please try again.');
        }
    };

    // ✅ Handle delete message
    const handleDeleteMessage = (messageId) => {
        // Remove message from local state
        setMessages(messages.filter(msg => msg.id !== messageId));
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
