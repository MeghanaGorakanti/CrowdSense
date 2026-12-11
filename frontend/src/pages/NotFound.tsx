import { Link } from "react-router-dom";

export default function NotFound() {
  return (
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
  );
}
