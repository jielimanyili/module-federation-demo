import React from 'react';
import { createRoot } from 'react-dom/client';
import VersionSkew from './VersionSkew';

// Standalone render — lets remote-react18 run on its own dev server (port 3004).
createRoot(document.getElementById('root')).render(<VersionSkew />);
