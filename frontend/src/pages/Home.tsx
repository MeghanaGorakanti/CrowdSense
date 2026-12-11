import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  MapPin,
  ShoppingBag,
  Hospital,
  TrainFront,
  BusFront,
  Landmark,
  UtensilsCrossed,
  Building2,
  ShieldCheck,
  Camera,
  Check,
  GraduationCap,
  CalendarDays,
  ChartNoAxesCombined,
  Sparkles,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const categories = [
  { name: "Shopping malls", slug: "shopping-malls", icon: ShoppingBag },
  { name: "Hospitals", slug: "hospitals", icon: Hospital },
  { name: "Railway stations", slug: "railway-stations", icon: TrainFront },
  { name: "Bus stations", slug: "bus-stations", icon: BusFront },
  { name: "Tourist places", slug: "tourist-places", icon: Landmark },
  { name: "Restaurants", slug: "restaurants", icon: UtensilsCrossed },
  { name: "Government offices", slug: "government-offices", icon: Building2 },
];

export default function Home() {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  return (
    <main>
      <section className="hero">
        <img
          className="hero-photo"
          src="/hero.jpg"
          alt="A tree-lined public street busy with pedestrians"
          fetchPriority="high"
        />
        <div className="container-page hero-inner">
          <div className="hero-eyebrow">
            <Sparkles size={13} />
            SMARTER PLANS. BETTER VISITS.
          </div>
          <h1>CrowdSense</h1>
          <p className="hero-tagline">Less waiting. More living.</p>
          <p className="hero-description">
            Find the best time to visit your favourite places with AI-powered crowd insights.
          </p>
          <div className="hero-buttons">
            <Link
              to="/register"
              className={buttonVariants({ className: "h-11 px-6" })}
              data-testid="hero-get-started"
            >
              Get started <ArrowUpRight />
            </Link>
            <Link
              to="/locations"
              className={buttonVariants({
                variant: "outline",
                className: "hero-outline h-11 px-5",
              })}
              data-testid="hero-explore-locations"
            >
              Explore locations <ArrowRight />
            </Link>
          </div>
          <form
            className="hero-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              void navigate(`/locations${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ""}`);
            }}
          >
            <MapPin size={20} className="text-primary" />
            <Input
              aria-label="Search locations"
              placeholder="Where are you planning to go?"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              maxLength={160}
              data-testid="hero-search-input"
            />
            <Button type="submit" className="h-10 px-5" data-testid="hero-search-button">
              <Search />
              Search
            </Button>
          </form>
          <div className="hero-buttons">
            <Link
              to="/predict"
              className={buttonOutlineHero}
              data-testid="hero-camera-predict-link"
            >
              <Camera size={17} />
              Predict using camera
            </Link>
          </div>
        </div>
        <span className="hero-caption">
          Illustrative public-place image · Not a live crowd feed
        </span>
      </section>
      <div className="trust-band">
        <div className="container-page trust-inner">
          <span className="trust-item">
            <MapPin size={15} />7 public-place categories
          </span>
          <span className="trust-item">
            <ShieldCheck size={15} />
            Transparent data sources
          </span>
          <span className="trust-item">
            <GraduationCap size={16} />
            Built for an academic project
          </span>
        </div>
      </div>
      <section className="section container-page">
        <div className="section-heading">
          <div>
            <span className="page-kicker">
              <MapPin size={13} />
              PLACES FOR EVERYDAY LIFE
            </span>
            <h2>Where would you like to go?</h2>
            <p className="section-description">
              From your daily commute to a weekend out, find your place.
            </p>
          </div>
          <Link
            to="/locations"
            className="text-primary text-sm font-semibold flex items-center gap-2 shrink-0"
          >
            View all places <ArrowRight size={16} />
          </Link>
        </div>
        <div className="category-grid">
          {categories.map(({ name, slug, icon: Icon }) => (
            <Link
              key={slug}
              to={`/locations?category=${slug}`}
              className="category-link"
              data-testid={`home-category-${slug}`}
            >
              <span className="icon-tile">
                <Icon size={23} strokeWidth={1.7} />
              </span>
              <span>{name}</span>
            </Link>
          ))}
        </div>
      </section>
      <section className="how-band">
        <div className="container-page section">
          <div className="section-heading">
            <div>
              <span className="page-kicker">
                <Sparkles size={13} />A LITTLE INSIGHT GOES A LONG WAY
              </span>
              <h2>Better visits, in three simple steps</h2>
              <p className="section-description">A thoughtful approach to choosing when to go.</p>
            </div>
            <Link
              to="/about"
              className="text-primary text-sm font-semibold inline-flex gap-2 items-center"
            >
              About CrowdSense <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="steps-grid">
            <div>
              <div className="step-top">
                <span className="icon-tile">
                  <Camera size={22} />
                </span>
                <span className="step-number">01</span>
              </div>
              <h3>Capture the scene</h3>
              <p className="mt-2">
                Open the camera at the place you are visiting, or upload a photo you already have.
              </p>
            </div>
            <div>
              <div className="step-top">
                <span className="icon-tile bg-info-soft text-info">
                  <ChartNoAxesCombined size={22} />
                </span>
                <span className="step-number">02</span>
              </div>
              <h3>Get an honest estimate</h3>
              <p className="mt-2">
                AI image analysis reports a crowd level — Low, Medium, High or Very High — with a
                clear disclaimer. No invented person counts.
              </p>
            </div>
            <div>
              <div className="step-top">
                <span className="icon-tile">
                  <CalendarDays size={22} />
                </span>
                <span className="step-number">03</span>
              </div>
              <h3>Make time for what matters</h3>
              <p className="mt-2">
                Use the estimate and the sample location directory to decide when to go.
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="section container-page">
        <div className="section-heading">
          <div>
            <span className="page-kicker">
              <ChartNoAxesCombined size={13} />
              THE BIGGER PICTURE
            </span>
            <h2>Built around a better day</h2>
            <p className="section-description">What CrowdSense can do for you today.</p>
          </div>
        </div>
        <div className="feature-grid">
          <Link to="/predict" className="feature-card" data-testid="home-feature-camera">
            <span className="icon-tile">
              <Camera />
            </span>
            <h3>Camera crowd estimates</h3>
            <p>
              Capture or upload a photo of a crowded place and receive an honest crowd level from
              AI image analysis — clearly labelled, never a made-up count.
            </p>
            <span className="feature-status text-primary">
              <Check size={12} />
              Available · Try the camera
            </span>
          </Link>
          <Link to="/locations" className="feature-card" data-testid="home-feature-directory">
            <span className="icon-tile bg-info-soft text-info">
              <MapPin />
            </span>
            <h3>Sample location directory</h3>
            <p>
              Browse clearly labelled examples across seven categories of public places, and tell
              us how accurate the estimates feel.
            </p>
            <span className="feature-status text-primary">
              <Check size={12} />
              Available · Explore locations
            </span>
          </Link>
          <Link to="/register" className="feature-card" data-testid="home-feature-accounts">
            <span className="icon-tile">
              <ShieldCheck />
            </span>
            <h3>Secure accounts</h3>
            <p>
              Register with your email and a private password. Your profile is yours alone, and
              your feedback helps the project improve.
            </p>
            <span className="feature-status text-primary">
              <Check size={12} />
              Available · Create an account
            </span>
          </Link>
        </div>
      </section>
      <section className="cta-band">
        <div className="container-page cta-inner">
          <div>
            <h2>Your next visit starts here.</h2>
            <p>Tell us how CrowdSense is working for you, or create a free account.</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <Link
              to="/feedback"
              className={buttonVariants({ className: "h-11 px-6" })}
              data-testid="cta-feedback-button"
            >
              Give feedback
            </Link>
            <Link
              to="/register"
              className={buttonVariants({ variant: "outline", className: "h-11 px-6" })}
              data-testid="cta-register-button"
            >
              Create a free account <ArrowUpRight />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

const buttonOutlineHero =
  "inline-flex items-center gap-2 h-11 px-5 rounded-md text-sm font-medium transition-colors border border-white/60 bg-white/[0.07] text-white hover:bg-white/16";
