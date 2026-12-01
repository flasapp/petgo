import { defineStore } from 'pinia';
const PAGE_SIZE = import.meta.env.VITE_PAGE_SIZE;
export const useGeneralSettings = defineStore({
    id: 'useGeneralSettings ',

    state: () => ({
        _pageSize: parseInt(PAGE_SIZE)
    }),

    getters: {
        getPageSize: (state) => state._pageSize
    },

    actions: {
        setPageSize(param) {
            this._pageSize = param;
        }
    }
});
