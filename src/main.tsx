import { render } from 'preact';
import '@fontsource-variable/inter';
import './ui/base.css';
import { App } from './app';
import { initStore } from './state/store';
import { startPwa } from './ui/pwa';

void initStore();
render(<App />, document.getElementById('app')!);
startPwa();
