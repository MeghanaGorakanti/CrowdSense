import { Link } from "react-router-dom";
import { GraduationCap, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function About() {
  return (
    <main className="page-content container-page">
      <div className="prose-content">
        <span className="page-kicker">
          <GraduationCap size={15} />
          THE PROJECT
        </span>
        <h1 className="page-title">A smarter time to visit.</h1>
        <p>
          CrowdSense – Smart Crowd Prediction System is a final-year computer science project
          exploring how image analysis and shared observations can help people plan visits to
          public places.
        </p>
        <h2>Less uncertainty. More choice.</h2>
        <p>
          A shopping trip, a hospital visit, or a daily commute can look very different depending
          on when you arrive. CrowdSense helps you gauge how busy a place is before you go, using
          an AI visual estimate from a photo of the scene.
        </p>
        <h2>An honest foundation</h2>
        <p>
          Account registration and login, a private profile, a sample location directory,
          camera-based crowd estimates and a feedback form are available today. There is no live
          crowd feed, and crowd estimates come from AI image analysis — clearly labelled as
          estimates, never presented as measured data or exact counts.
        </p>
        <div className="notice mt-6">
          Sample locations are development examples, not verified venue listings. No AI estimate is
          presented as observed or live data.
        </div>
        <h2>Built to be understood</h2>
        <p>
          The project follows a step-by-step development process: establish secure accounts and
          data, explore locations, and connect honest AI estimates with community feedback. Future
          phases will evaluate a trained model using chronological data splits and documented
          metrics.
        </p>
        <Link to="/features" className={buttonVariants({ className: "mt-7" })} data-testid="about-features-button">
          Explore the project features <ArrowRight />
        </Link>
      </div>
    </main>
  );
}
