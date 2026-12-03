import { lazy, Suspense } from "react";
import { Toaster } from "react-hot-toast";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./pages/Layout";
import Loading from "./components/Loading";

const Attendence = lazy(() => import("./pages/Attendence"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Employees = lazy(() => import("./pages/Employees"));
const Leaves = lazy(() => import("./pages/Leaves"));
const LoginLanding = lazy(() => import("./pages/LoginLanding"));
const Payslips = lazy(() => import("./pages/Payslips"));
const PrintPayslips = lazy(() => import("./pages/PrintPayslips"));
const Settings = lazy(() => import("./pages/Settings"));
const LoginForm = lazy(() => import("./components/LoginForm"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));

const App = () => {
  return (
    <>  
      <Toaster />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/login" element={<LoginLanding />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route path="/login/admin" element={<LoginForm role="admin" subtitle="sign in to manage the organization" />} />
          <Route path="/login/employee" element={<LoginForm role="employee" subtitle="sign in to access the account" />} />
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/employees" element={<Employees />} />
            <Route path="/leaves" element={<Leaves />} />
            <Route path="/attendance" element={<Attendence />} />
            <Route path="/payslips" element={<Payslips />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
          <Route path="/print/payslips/:id" element={<PrintPayslips />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </>
  )
};

export default App;
