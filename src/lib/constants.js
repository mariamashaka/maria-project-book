export const STORAGE_KEY='maria-project-book-v1';
export const DEFAULT_CATEGORIES=[{id:'work',name:'Работа',color:'#d97757'},{id:'learning',name:'Обучение',color:'#5487bd'},{id:'money',name:'Финансы',color:'#399879'},{id:'creative',name:'Творчество',color:'#9a78bd'},{id:'personal',name:'Личное',color:'#c28a43'}];
export const STATUSES=[{value:'active',label:'В работе'},{value:'planned',label:'Запланирован'},{value:'paused',label:'Отложен'},{value:'done',label:'Завершён'}];
export const today=()=>new Date().toISOString().slice(0,10);