import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AuthLayout from './ui/AuthLayout';
import LoginPage from './ui/LoginPage';
import RegistrationPage from './ui/RegistrationPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route element={<LoginPage />} path="/" />
          <Route element={<RegistrationPage />} path="/register" />
        </Route>
        <Route element={<Navigate replace to="/" />} path="*" />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
