import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/global.css';
import { App } from './App.tsx';

const root = createRoot(document.getElementById('root')!);

if (import.meta.env.DEV && window.location.search.includes('preview=characters')) {
  void import('./dev/CharacterPreviewStudio.tsx').then(({ CharacterPreviewStudio }) => {
    root.render(
      <StrictMode>
        <CharacterPreviewStudio />
      </StrictMode>
    );
  });
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
