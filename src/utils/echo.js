import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

// Make Pusher available globally for Laravel Echo
window.Pusher = Pusher;

// Initialize Laravel Echo with dynamic token retrieval
const echo = new Echo({
    broadcaster: 'pusher',
    key: import.meta.env.VITE_PUSHER_APP_KEY || '005da304bbc57dde253a',
    cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER || 'ap2',
    forceTLS: true,
    authEndpoint: 'http://127.0.0.1:8000/broadcasting/auth',
    auth: {
        headers: {
            // Get token dynamically on each request
            get Authorization() {
                const token = localStorage.getItem('token');
                console.log('🔑 Broadcasting auth token:', token ? 'Present' : 'Missing');
                return `Bearer ${token}`;
            },
            Accept: 'application/json',
        },
    },
});

// Add debugging listeners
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
