import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import RecipeGenerator from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <RecipeGenerator />
  </React.StrictMode>
);
