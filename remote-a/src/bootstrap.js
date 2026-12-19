import React from 'react';
import { createRoot } from 'react-dom/client';
import Button from './Button';

// Standalone render — lets remote-a run on its own dev server for development.
createRoot(document.getElementById('root')).render(<Button label="remote-a standalone" />);
