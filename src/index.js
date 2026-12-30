import './generated.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import Valuation from './Valuation.jsx';
import Snow from './Snow.jsx';
import { Garland, Ornaments } from './Christmas.jsx';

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

// ثيم الكريسماس: تلج فوق الصفحة كلها في طبقة لوحدها، مش بيتفاعل مع أي حاجة تحته
const snowLayer = document.createElement('div');
snowLayer.id = 'delta-snow';
document.body.appendChild(snowLayer);
ReactDOM.createRoot(snowLayer).render(
  <>
    <Snow flakes={40} />
    <Garland bulbs={16} />
    <Ornaments />
  </>
);
