import { Routes, Route, Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Toaster } from "@/components/ui/sonner";
import Home from "@/pages/Home";
import About from "@/pages/About";
import Features from "@/pages/Features";
import Locations from "@/pages/Locations";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Profile from "@/pages/Profile";
import CameraPredict from "@/pages/CameraPredict";
import Feedback from "@/pages/Feedback";
import NotFound from "@/pages/NotFound";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/features" element={<Features />} />
        <Route path="/locations" element={<Locations />} />
        <Route path="/predict" element={<CameraPredict />} />
        <Route path="/feedback" element={<Feedback />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/profile" element={<Profile />} />
        <Route
          path="*"
          element={
            <main className="page-content container-page">
              <span className="page-kicker">404</span>
              <h1 className="page-title">Page not found</h1>
              <p className="section-description">
                The page you were looking for does not exist.{" "}
                <Link to="/" className="text-primary font-semibold">
                  Return home
                </Link>
              </p>
            </main>
          }
        />
      </Routes>
      <Footer />
      <Toaster />
    </>
  );
}
