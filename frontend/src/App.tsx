import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useOutletContext,
  useNavigate,
} from 'react-router-dom';
import { getAuthSession, signOut } from './lib/auth';
import AuthLayout, { type AuthLayoutOutletContext } from './ui/AuthLayout';
import ImageUploadPage from './ui/ImageUploadPage';
import LoginPage from './ui/LoginPage';
import RegistrationPage from './ui/RegistrationPage';

function ProtectedUploadRoute() {
  const navigate = useNavigate();
  const { onImageSaved } = useOutletContext<AuthLayoutOutletContext>();
  const session = getAuthSession();

  if (!session) {
    return <Navigate replace to="/" />;
  }

  return (
    <ImageUploadPage
      email={session.email}
      onImageSaved={onImageSaved}
      onSignOut={() => {
        signOut();
        navigate('/', { replace: true });
      }}
      token={session.token}
    />
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route element={<LoginPage />} path="/" />
          <Route element={<RegistrationPage />} path="/register" />
          <Route
            element={<ProtectedUploadRoute />}
            path="/upload"
          />
          {import.meta.env.DEV && (
            <Route
              element={
                <ImageUploadPage
                  email="demo@example.com"
                  onSignOut={() => {}}
                  token="Bearer demo"
                />
              }
              path="/dev/upload"
            />
          )}
        </Route>
        <Route element={<Navigate replace to="/" />} path="*" />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
