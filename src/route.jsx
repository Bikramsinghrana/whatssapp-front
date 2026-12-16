import Register from './Components/Register';
import Login from './Components/Login';
import ChatApp from './Components/Chat/ChatApp';
import ProtectedMiddleware from './Common/ProtectedMiddleware';
import AuthMiddleware from './Common/AuthMiddleware';
import { Navigate } from 'react-router-dom';

const routes = [
  {
    path: "/",
    element: <Navigate to="/login" replace />,
  },
  {
    path: "/register",
    element: <ProtectedMiddleware><Register /></ProtectedMiddleware>,
  },
  {
    path: "/login",
    element: <ProtectedMiddleware><Login /></ProtectedMiddleware>,
  },
  {
    path: "/chat",
    element: <AuthMiddleware><ChatApp /></AuthMiddleware>,
  },
];

export default routes;
