import { defineStore } from 'pinia';

const getStoredUser = () => {
    try {
        return JSON.parse(localStorage.getItem('userLogged') || '{}') || {};
    } catch (_error) {
        return {};
    }
};

export const useSession = defineStore({
    id: 'session',
    state: () => ({
        _session: {
            token: localStorage.getItem('token') || '',
            user: getStoredUser(),
            dark: localStorage.getItem('dark') === 'true',
            apiKey: import.meta.env.VITE_API_KEY
        }
    }),
    getters: {
        getSession: (state) => state._session
    },
    actions: {
        setSession(sess) {
            this._session = {
                ...this._session,
                token: sess?.token || '',
                user: sess?.user || {},
                dark: sess?.dark ?? this._session.dark,
                apiKey: import.meta.env.VITE_API_KEY
            };

            if (this._session.token) localStorage.setItem('token', this._session.token);
            else localStorage.removeItem('token');
            localStorage.setItem('userLogged', JSON.stringify(this._session.user));
        },
        setUserSession(user) {
            this._session.user = user || {};
            localStorage.setItem('userLogged', JSON.stringify(this._session.user));
        },
        logout() {
            this._session = {
                token: '',
                user: {},
                dark: false,
                apiKey: import.meta.env.VITE_API_KEY
            };
            localStorage.removeItem('token');
            localStorage.removeItem('userLogged');
            localStorage.removeItem('dark');
        }
    }
});
