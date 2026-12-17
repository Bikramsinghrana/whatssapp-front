import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

// Make Pusher available globally for Laravel Echo
window.Pusher = Pusher;

const authEndpoint = 'http://127.0.0.1:8000/broadcasting/auth';

const echo = new Echo({
    broadcaster: 'pusher',
    key: import.meta.env.VITE_PUSHER_APP_KEY || '005da304bbc57dde253a',
    cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER || 'ap2',
    forceTLS: true,
    authorizer: (channel) => ({
        authorize: async (socketId, callback) => {
            const token = localStorage.getItem('token');
            try {
                const response = await fetch(authEndpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        socket_id: socketId,
                        channel_name: channel.name,
                    }),
                });

                const data = await response.json();
                if (!response.ok) {
                    callback(new Error(data?.message || `Auth failed (${response.status})`), null);
                    return;
                }
                callback(null, data);
            } catch (error) {
                callback(error, null);
            }
        },
    }),
});

if (import.meta.env.DEV) {
    echo.connector.pusher.connection.bind('connected', () => {
        console.log('✅ Pusher connected successfully!');
    });

    echo.connector.pusher.connection.bind('error', (err) => {
        console.error('❌ Pusher connection error:', err);
    });

    echo.connector.pusher.connection.bind('disconnected', () => {
        console.warn('⚠️ Pusher disconnected');
    });
}

export default echo;
