import '@fontsource-variable/sofia-sans/wght.css';
import '@fontsource-variable/sofia-sans-semi-condensed/wght.css';
import { createApp } from 'vue';
import App from './ui/App.vue';
import { startStore } from './ui/store.ts';
import './styles.css';

startStore();
createApp(App).mount('#app');
