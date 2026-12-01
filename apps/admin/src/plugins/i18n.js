import messages from '@intlify/unplugin-vue-i18n/messages';
import { createI18n } from 'vue-i18n';

const instance = createI18n({
    legacy: false,
    globalInjection: true,
    locale: 'es',
    fallbackLocale: 'es',
    availableLocales: ['es'],
    messages
});

export default instance;
export const i18n = instance.global;

// // Agregamos la propiedad "t" a "globalProperties" de Vue
// const instance = getCurrentInstance()
// if (instance) {
//     instance.app.config.globalProperties.$t = i18n.global.$t
// }
