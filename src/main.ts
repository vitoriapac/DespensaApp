// Ponto de entrada: registra as ações (A) e inicia estado, tema, rotas e sincronização.
import './styles/main.css';
import { A } from './core/registry';
import { initState, initToast, s } from './data/store';
import { applyTheme } from './ui/theme';
import { route } from './app/router';
import { connect } from './data/sync';
import { generalActions } from './actions/general';
import { agendaActions } from './actions/agenda';
import { freezerActions } from './actions/freezer';
import { cookActions } from './actions/cook';
import { timersActions } from './ui/timers';
import { shoppingActions } from './actions/shopping';
import { pantryActions } from './actions/pantry';
import { recipesActions } from './actions/recipes';
import { dataActions } from './actions/data';
import { firebaseActions } from './data/firebase';
import { quickActions } from './actions/quick';
import './ui/swipe';
import './ui/keys';
import './ui/dnd';
import { showKeys } from './ui/keys';

Object.assign(A,generalActions,agendaActions,freezerActions,cookActions,timersActions,shoppingActions,pantryActions,recipesActions,dataActions,firebaseActions,quickActions,{keys:showKeys});
initState();
initToast();
applyTheme();
route();
connect();
try{if(!localStorage.getItem('despensa-tour')&&s.sample)setTimeout(()=>A.tour(0),400)}catch(e){}
