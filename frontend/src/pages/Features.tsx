import { Link } from "react-router-dom";
import { ShieldCheck, MapPin, Camera, MessageSquare, Check, ArrowRight } from "lucide-react";

// Only features that are actually implemented end to end — no planned, dummy or
// non-functional cards. Every card links to the page where the feature works.
const features = [
  {
    icon: ShieldCheck,
    title: "Secure accounts",
    text: "Register with your email and a private password, log in, update your display name, and sign out securely.",
    to: "/register",
    action: "Create an account",
  },
  {
    icon: MapPin,
    title: "Sample location directory",
    text: "Browse clearly labelled examples across seven categories of public places, filtered by name or category.",
    to: "/locations",
    action: "Explore locations",
  },
  {
    icon: Camera,
    title: "Camera-based crowd estimate",
    text: "Capture a photo with your device camera or upload an image, and AI analysis reports an honest crowd level: Low, Medium, High or Very High. Clearly labelled as an estimate — no invented person counts.",
    to: "/predict",
    action: "Predict using camera",
  },
  {
    icon: MessageSquare,
    title: "Feedback form",
    text: "Rate CrowdSense from 1 to 5 stars and report prediction accuracy, website issues, camera issues or general feedback. Every submission is saved for the project team.",
    to: "/feedback",
    action: "Give feedback",
  },
];

export default function Features() {
  return (
    <main className="page-content container-page">
      <span className="page-kicker">
        <Check size={15} />
        PROJECT FEATURES
      </span>
      <h1 className="page-title">Every visit, a little better.</h1>
      <p className="section-description">
        Everything listed here is implemented and working — each card takes you straight to it.
      </p>
      <div className="feature-grid mt-8">
        {features.map(({ icon: Icon, title, text, to, action }) => (
          <Link key={title} to={to} className="feature-card" data-testid={`feature-card-${to.slice(1) || "home"}`}>
            <span className="icon-tile">
              <Icon />
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
            <span className="feature-status text-primary">
              <Check size={13} /> Available · {action}
              <ArrowRight size={13} />
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
