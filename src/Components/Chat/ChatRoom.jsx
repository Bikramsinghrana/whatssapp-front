import React, { useEffect, useRef, useState } from 'react';
import { deleteMessage } from '../../Common/Api';

function ChatRoom({ messages, onSend, input, setInput, user, activeUser, onDeleteMessage }) {
    const endRef = useRef(null);
    const fileInputRef = useRef(null);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [deletingMessageId, setDeletingMessageId] = useState(null);

    // Common emojis for quick access
    const commonEmojis = [
        '😊', '😂', '❤️', '👍', '🎉', '🔥', '✨', '💯',
        '😍', '🤗', '😎', '🤔', '👏', '🙌', '💪', '✅',
        '😢', '😅', '🤣', '😇', '🥰', '😘', '💕', '🎊'
    ];

    // Get current logged-in user ID
    useEffect(() => {
        const getUserData = () => {
            try {
                const userData = localStorage.getItem('user');
                if (userData) {
                    const parsedUser = JSON.parse(userData);
                    console.log('Logged in user data:', parsedUser);
                    setCurrentUserId(parsedUser.id);
                } else {
                    console.warn('No user data found in localStorage');
                }
            } catch (error) {
                console.error('Error parsing user data:', error);
            }
        };

        getUserData();
    }, []);

    // Close emoji picker when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (showEmojiPicker && !event.target.closest('.emoji-picker-container')) {
                setShowEmojiPicker(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showEmojiPicker]);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const getInitials = (name) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const formatTime = (timestamp) => {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    };

    const getCurrentUserName = () => {
        const user = JSON.parse(localStorage.getItem('user'));
        return user?.name || 'You';
    };

    // Handle emoji selection
    const handleEmojiClick = (emoji) => {
        setInput(input + emoji);
        setShowEmojiPicker(false);
    };

    // Toggle emoji picker
    const toggleEmojiPicker = () => {
        setShowEmojiPicker(!showEmojiPicker);
    };

    // Handle file attachment
    const handleFileAttachment = () => {
        fileInputRef.current?.click();
    };

    // Handle file selection
    const handleFileChange = (event) => {
        const file = event.target.files[0];
        if (file) {
            console.log('File selected:', file.name);

            // Validate file size (max 10MB)
            const maxSize = 10 * 1024 * 1024; // 10MB
            if (file.size > maxSize) {
                alert('File size must be less than 10MB');
                event.target.value = '';
                return;
            }

            // Send file with message
            if (window.confirm(`Send file: ${file.name}?`)) {
                onSend(file); // Pass file to send handler
            }

            // Reset file input
            event.target.value = '';
        }
    };

    // Check if user is online
    const isUserOnline = (user) => {
        if (!user) return false;

        // Check if user has is_online field
        if (user.hasOwnProperty('is_online')) {
            return user.is_online === 1 || user.is_online === true;
        }

        // Check if user has last_seen field
        if (user.last_seen) {
            const lastSeen = new Date(user.last_seen);
            const now = new Date();
            const diffMinutes = (now - lastSeen) / (1000 * 60);
            // Consider online if last seen within 5 minutes
            return diffMinutes < 5;
        }

        // Default to offline if no status info
        return false;
    };

    // Get user status text
    const getUserStatus = (user) => {
        if (!user) return 'Offline';

        if (isUserOnline(user)) {
            return 'Online';
        }

        if (user.last_seen) {
            const lastSeen = new Date(user.last_seen);
            const now = new Date();
            const diffMinutes = Math.floor((now - lastSeen) / (1000 * 60));

            if (diffMinutes < 60) {
                return `Last seen ${diffMinutes}m ago`;
            } else if (diffMinutes < 1440) {
                return `Last seen ${Math.floor(diffMinutes / 60)}h ago`;
            } else {
                return `Last seen ${Math.floor(diffMinutes / 1440)}d ago`;
            }
        }

        return 'Offline';
    };

    // Get message delivery status (single tick or double tick)
    const getMessageStatus = (message) => {
        // Check if message is read (is_read = 1 or true)
        if (message.is_read === 1 || message.is_read === true) {
            return <span className="tick-icon read">✓✓</span>; // Blue double tick (read)
        }

        // Check if message has explicit status from backend
        if (message.status === 'read') {
            return <span className="tick-icon read">✓✓</span>; // Blue double tick (read)
        } else if (message.status === 'delivered' || message.is_delivered) {
            return <span className="tick-icon delivered">✓✓</span>; // White double tick (delivered)
        } else if (message.status === 'sent') {
            return <span className="tick-icon sent">✓</span>; // Gray single tick (sent)
        }

        // If no explicit status, check if receiver is online
        // If receiver is online, assume delivered (double tick)
        // If receiver is offline, show single tick
        if (isUserOnline(activeUser)) {
            return <span className="tick-icon delivered">✓✓</span>; // Receiver is online, delivered
        } else {
            return <span className="tick-icon sent">✓</span>; // Receiver is offline, just sent
        }
    };

    // Handle delete message
    const handleDeleteMessage = async (messageId) => {
        if (!window.confirm('Delete this message?')) return;

        setDeletingMessageId(messageId);
        try {
            await deleteMessage(messageId);
            if (onDeleteMessage) {
                onDeleteMessage(messageId);
            }
        } catch (err) {
            console.error('Failed to delete message:', err);
            alert('Failed to delete message');
        } finally {
            setDeletingMessageId(null);
        }
    };

    // Get file icon based on file type
    const getFileIcon = (fileName) => {
        if (!fileName) return '📄';
        const ext = fileName.split('.').pop().toLowerCase();

        if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return '🖼️';
        if (['mp4', 'avi', 'mov', 'mkv'].includes(ext)) return '🎥';
        if (['pdf'].includes(ext)) return '📕';
        if (['doc', 'docx'].includes(ext)) return '📘';
        if (['xls', 'xlsx'].includes(ext)) return '📗';
        if (['zip', 'rar', '7z'].includes(ext)) return '🗜️';
        return '📄';
    };

    // Get file URL from path
    const getFileUrl = (msg) => {
        // If file_url exists, use it
        if (msg.file_url) return msg.file_url;

        // If file_path exists, construct URL
        if (msg.file_path) {
            const baseUrl = 'http://127.0.0.1:8000';
            return `${baseUrl}/storage/${msg.file_path}`;
        }

        return null;
    };

    return (
        <div className="chat-room-inner">
            {/* Chat Header with Active User Info */}
            <div className="chat-room-header">
                <div className="user-avatar-circle">
                    {getInitials(activeUser?.name)}
                </div>
                <div className="active-user-info">
                    <h4 className="user-name">{activeUser?.name}</h4>
                    <span className={`user-status ${isUserOnline(activeUser) ? 'online' : 'offline'}`}>
                        {getUserStatus(activeUser)}
                    </span>
                </div>
            </div>

            {/* Messages Container */}
            <div className="messages-container">
                {messages.length === 0 ? (
                    <div className="no-messages">
                        <div className="no-messages-icon">💬</div>
                        <p>No messages yet. Start the conversation!</p>
                    </div>
                ) : (
                    messages.map((msg, idx) => {
                        // Sender message = sent by current user (right side)
                        // Receiver message = received from other user (left side)
                        const isSentByMe = msg.sender_id === currentUserId;

                        // Debug logging to check sender_id
                        console.log('Message:', msg.message, 'Sender ID:', msg.sender_id, 'Current User ID:', currentUserId, 'Is Sent By Me:', isSentByMe);

                        return (
                            <div
                                key={msg.id || idx}
                                className={`message-wrapper ${isSentByMe ? 'message-sent' : 'message-received'}`}
                            >
                                {/* Show receiver avatar on left for received messages */}
                                {!isSentByMe && (
                                    <div className="message-avatar">
                                        {getInitials(activeUser?.name)}
                                    </div>
                                )}

                                <div className="message-bubble">
                                    {/* Show file attachment if exists */}
                                    {getFileUrl(msg) && (
                                        <div className="message-file-attachment">
                                            {msg.file_type && msg.file_type.startsWith('image/') ? (
                                                <img
                                                    src={getFileUrl(msg)}
                                                    alt={msg.file_name || 'attachment'}
                                                    className="message-image"
                                                    onClick={() => window.open(getFileUrl(msg), '_blank')}
                                                    onError={(e) => {
                                                        console.error('Image load error:', msg.file_path);
                                                        e.target.onerror = null;
                                                        e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><text x="50%" y="50%" text-anchor="middle" fill="gray">Image not found</text></svg>';
                                                    }}
                                                />
                                            ) : (
                                                <a
                                                    href={getFileUrl(msg)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="message-file-link"
                                                    download={msg.file_name}
                                                >
                                                    <span className="file-icon">{getFileIcon(msg.file_name)}</span>
                                                    <span className="file-name">{msg.file_name || 'Download File'}</span>
                                                </a>
                                            )}
                                        </div>
                                    )}

                                    {/* Show message text if exists */}
                                    {msg.message && <div className="message-text">{msg.message}</div>}

                                    <div className="message-time">
                                        {formatTime(msg.created_at)}
                                        {isSentByMe && (
                                            <>
                                                <span className="message-status">
                                                    {getMessageStatus(msg)}
                                                </span>
                                                <button
                                                    className="delete-message-btn"
                                                    onClick={() => handleDeleteMessage(msg.id)}
                                                    disabled={deletingMessageId === msg.id}
                                                    title="Delete message"
                                                >
                                                    {deletingMessageId === msg.id ? '⏳' : '🗑️'}
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Show sender avatar on right for sent messages */}
                                {isSentByMe && (
                                    <div className="message-avatar message-avatar-self">
                                        {getInitials(getCurrentUserName())}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
                <div ref={endRef}></div>
            </div>

            {/* Chat Input Area */}
            <div className="chat-input-container">
                {/* Hidden file input */}
                <input
                    ref={fileInputRef}
                    type="file"
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                    accept="image/*,video/*,.pdf,.doc,.docx,.txt"
                />

                <div className="chat-input-wrapper">
                    <button
                        className="input-icon-btn attach-btn"
                        type="button"
                        title="Attach file"
                        onClick={handleFileAttachment}
                    >
                        📎
                    </button>
                    <input
                        className="chat-input-field"
                        type="text"
                        value={input}
                        placeholder="Type a message..."
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && !e.shiftKey && input.trim() && onSend()}
                    />

                    {/* Emoji Button with Picker */}
                    <div className="emoji-picker-container" style={{ position: 'relative' }}>
                        <button
                            className="input-icon-btn emoji-btn"
                            type="button"
                            title="Add emoji"
                            onClick={toggleEmojiPicker}
                        >
                            😊
                        </button>

                        {/* Emoji Picker Popup */}
                        {showEmojiPicker && (
                            <div className="emoji-picker-popup">
                                <div className="emoji-picker-header">Pick an emoji</div>
                                <div className="emoji-grid">
                                    {commonEmojis.map((emoji, index) => (
                                        <button
                                            key={index}
                                            className="emoji-item"
                                            type="button"
                                            onClick={() => handleEmojiClick(emoji)}
                                        >
                                            {emoji}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <button
                        className="send-btn-modern"
                        type="button"
                        onClick={() => onSend()}
                        disabled={!input.trim()}
                        title="Send message"
                        style={{
                            background: 'linear-gradient(135deg, #6e8efb, #a777e3)',
                            width: '55px',
                            height: '55px',
                            minWidth: '55px',
                            minHeight: '55px',
                            borderRadius: '50%',
                            border: 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            flexShrink: 0,
                            boxShadow: '0 6px 20px rgba(110, 142, 251, 0.5)',
                            padding: '0'
                        }}
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="white"
                            style={{
                                width: '40px',
                                height: '40px',
                                display: 'block',
                                transform: 'translateX(2px)'
                            }}
                        >
                            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ChatRoom;
