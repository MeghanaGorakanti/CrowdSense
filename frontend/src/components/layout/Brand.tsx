import { Link } from "react-router-dom";
import { Radar } from "lucide-react";

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="CrowdSense home">
      <span className="brand-icon">
        <Radar strokeWidth={1.7} />
      </span>
      <span>
        Crowd<span className="text-primary">Sense</span>
      </span>
    </Link>
  );
}
