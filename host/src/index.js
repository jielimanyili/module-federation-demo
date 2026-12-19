import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

// eager: true on shared React means no bootstrap boundary is needed — render directly.
createRoot(document.getElementById('root')).render(<App />);

