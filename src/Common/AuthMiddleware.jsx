import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

const AuthMiddleware = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const token = localStorage.getItem("token");

    // Only navigate if no token AND we're not already on the login page
    if (!token && location.pathname !== "/") {
      navigate("/", { replace: true }); // go to login
    }
  }, [navigate, location.pathname]);

  // If token exists, allow access to children
  const token = localStorage.getItem("token");
  return token ? children : null;
};

export default AuthMiddleware;
