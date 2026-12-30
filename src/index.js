import './generated.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import Valuation from './Valuation.jsx';
import ChristmasTheme from './ChristmasTheme.jsx';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

const extra = document.createElement('div');
extra.id = 'delta-extra';
document.body.appendChild(extra);
ReactDOM.createRoot(extra).render(<Valuation />);

const christmas = document.createElement('div');
christmas.id = 'delta-christmas';
document.body.appendChild(christmas);
ReactDOM.createRoot(christmas).render(<ChristmasTheme />);
