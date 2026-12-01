import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../context/AuthContext.jsx';
import AdminLayout from '../../layouts/AdminLayout.jsx';
import { Login, ForgotPassword, ResetPassword } from './AuthPages.jsx';
import Overview from './Overview.jsx';
import Orders from './Orders.jsx';
import { Supports, Messages, AuditLog } from './Lists.jsx';
import ResourceManager from './ResourceManager.jsx';
import SingletonEditor, { profileFields, settingsSections } from './SingletonEditor.jsx';
import { resources } from './resources.js';
import NotFound from '../NotFound.jsx';

export default function AdminRoutes() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="profile" element={<SingletonEditor title="Profile" endpoint="/admin/profile" rootKey="profile" fields={profileFields} resume />} />
          {Object.entries(resources).map(([key, cfg]) => <Route key={key} path={key} element={<ResourceManager config={cfg} />} />)}
          <Route path="orders" element={<Orders />} />
          <Route path="supports" element={<Supports />} />
          <Route path="messages" element={<Messages />} />
          <Route path="audit" element={<AuditLog />} />
          {Object.entries(settingsSections).map(([key, s]) => <Route key={key} path={`settings/${key}`} element={<SingletonEditor title={s.title} endpoint="/admin/settings" rootKey="settings" fields={s.fields} />} />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
