import { createApp } from 'vue';
import App from './App.vue';
import router from './router';

import { createPinia } from 'pinia';
import i18nInstance from './plugins/i18n';

import { definePreset } from '@primevue/themes';
import Aura from '@primevue/themes/aura';
import PrimeVue from 'primevue/config';
import ConfirmationService from 'primevue/confirmationservice';
import ToastService from 'primevue/toastservice';

import '@/assets/general.css';
import '@/assets/styles.scss';
import '@/assets/tailwind.css';

//Instances
const pinia = createPinia();
const petwayGreen = {
    50: '#f3fbf5',
    100: '#e5f6eb',
    200: '#caecd8',
    300: '#9ce6bd',
    400: '#62b98a',
    500: '#27664b',
    600: '#205f45',
    700: '#1f553e',
    800: '#194632',
    900: '#123827',
    950: '#0d271c'
};
const petwayPrimary = {
    50: '#ffffff',
    100: '#f8fcf9',
    200: '#f3fbf5',
    300: '#eff9f2',
    400: '#e5f6eb',
    500: '#c4ebd2',
    600: '#a9dfbf',
    700: '#27664b',
    800: '#205f45',
    900: '#243a31',
    950: '#14271d'
};
const MyPreset = definePreset(Aura, {
    primitive: {
        green: petwayGreen,
        blue: petwayGreen,
        sky: petwayGreen
    },
    semantic: {
        primary: petwayPrimary,
        colorScheme: {
            light: {
                primary: {
                    color: '#c4ebd2',
                    contrastColor: '#243a31',
                    hoverColor: '#a9dfbf',
                    activeColor: '#9ce6bd'
                },
                highlight: {
                    background: '#e5f6eb',
                    focusBackground: '#c4ebd2',
                    color: '#243a31',
                    focusColor: '#243a31'
                },
                formField: {
                    focusBorderColor: '#27664b',
                    floatLabelFocusColor: '#27664b'
                },
                surface: {
                    0: '#ffffff',
                    50: '#fafcf8',
                    100: '#eff5f0',
                    200: '#cdded3',
                    300: '#b7cdbd',
                    400: '#96aa9c',
                    500: '#708d7d',
                    600: '#587465',
                    700: '#456455',
                    800: '#385b48',
                    900: '#243a31',
                    950: '#14271d'
                }
            },
            dark: {
                primary: {
                    color: '#c4ebd2',
                    contrastColor: '#243a31',
                    hoverColor: '#d6f1df',
                    activeColor: '#e5f6eb'
                },
                surface: {
                    0: '#ffffff',
                    50: '#f4f4f4',
                    100: '#e8e9e9',
                    200: '#d2d2d4',
                    300: '#bbbcbe',
                    400: '#a5a5a9',
                    500: '#8e8f93',
                    600: '#77787d',
                    700: '#616268',
                    800: '#4a4b52',
                    900: '#34343d',
                    950: '#1d1e27'
                }
            }
        }
    }
});
const app = createApp(App);

app.use(i18nInstance);
app.use(pinia);
app.use(router);
app.use(PrimeVue, {
    theme: {
        preset: MyPreset,
        options: {
            darkModeSelector: '.app-dark'
        }
    },
    locale: {
        dayNames: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
        dayNamesShort: ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'],
        dayNamesMin: ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'],
        monthNames: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'],
        monthNamesShort: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'],
        firstDayOfWeek: 1
    }
});
app.use(ToastService);
app.use(ConfirmationService);

app.mount('#app');
