import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { Brand } from "./Brand";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container-page">
        <div className="footer-top">
          <div>
            <Brand />
            <p className="text-xs text-muted-foreground mt-3">
              A little insight. A better time to visit.
            </p>
          </div>
          <nav className="footer-links" aria-label="Footer navigation">
            <Link to="/about">About the project</Link>
            <Link to="/features">Features</Link>
            <Link to="/locations">Explore locations</Link>
            <Link to="/predict">Predict using camera</Link>
            <Link to="/feedback">Give feedback</Link>
            <Link to="/register">Create an account</Link>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>© 2026 CrowdSense. Smart Crowd Prediction System.</span>
          <span className="inline-flex gap-2 items-center">
            <GraduationCap size={14} />
            Built as a final-year academic project
          </span>
        </div>
      </div>
    </footer>
  );
}
