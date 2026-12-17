import React from 'react';

function UserList({ users = [], onSelect, activeUser }) {
    const getInitials = (name) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const getAvatarColor = (id) => {
        const colors = [
            'linear-gradient(135deg, #667eea, #764ba2)',
            'linear-gradient(135deg, #f093fb, #f5576c)',
            'linear-gradient(135deg, #4facfe, #00f2fe)',
            'linear-gradient(135deg, #43e97b, #38f9d7)',
            'linear-gradient(135deg, #fa709a, #fee140)',
            'linear-gradient(135deg, #30cfd0, #330867)',
            'linear-gradient(135deg, #a8edea, #fed6e3)',
            'linear-gradient(135deg, #ff9a9e, #fecfef)',
        ];
        return colors[id % colors.length];
    };

    // Check if user is online
    const isUserOnline = (user) => {
        // Check if user has is_online field
        if (Object.prototype.hasOwnProperty.call(user, 'is_online')) {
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
        if (isUserOnline(user)) {
            return 'Online';
        }

        if (user.last_seen) {
            const lastSeen = new Date(user.last_seen);
            const now = new Date();
            const diffMinutes = Math.floor((now - lastSeen) / (1000 * 60));

            if (diffMinutes < 60) {
                return `${diffMinutes}m ago`;
            } else if (diffMinutes < 1440) {
                return `${Math.floor(diffMinutes / 60)}h ago`;
            } else {
                return `${Math.floor(diffMinutes / 1440)}d ago`;
            }
        }

        return 'Offline';
    };

    return (
        <div className="user-list-container">
            <div className="user-list-header">
                <h3>Chats</h3>
                <span className="user-count">{users.length}</span>
            </div>
            <div className="list-group">
                {users.length === 0 ? (
                    <div className="no-users">
                        <p>No users available</p>
                    </div>
                ) : (
                    users.map(user => (
                        <button
                            key={user.id}
                            onClick={() => onSelect(user)}
                            className={`list-group-item list-group-item-action${
                                activeUser === user.id ? ' active' : ''
                            }`}
                        >
                            <div
                                className="user-list-avatar"
                                style={{ background: getAvatarColor(user.id) }}
                            >
                                {getInitials(user.name)}
                            </div>
                            <div className="user-list-info">
                                <div className="user-list-name-row">
                                    <div className="user-list-name">{user.name}</div>
                                    {Number(user.unread_count) > 0 && (
                                        <span
                                            className="unread-badge"
                                            title={`${user.unread_count} unread message${Number(user.unread_count) > 1 ? 's' : ''}`}
                                        >
                                            {user.unread_count}
                                        </span>
                                    )}
                                </div>
                                <div className={`user-list-status ${isUserOnline(user) ? 'online' : 'offline'}`}>
                                    <span className={`status-dot ${isUserOnline(user) ? 'online' : 'offline'}`}></span>
                                    {getUserStatus(user)}
                                </div>
                            </div>
                        </button>
                    ))
                )}
            </div>
        </div>
    );
}

export default UserList;
