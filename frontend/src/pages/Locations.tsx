import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { MapPin, Search, ArrowRight, Info, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiGet } from "@/lib/api";
import type { LocationsResponse } from "@/lib/types";

export default function Locations() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";
  const [query, setQuery] = useState(q);
  const [categoryState, setCategoryState] = useState(category);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["locations"],
    queryFn: () => apiGet<LocationsResponse>("/locations"),
    retry: 1,
  });

  const categories = data?.categories ?? [];
  const locations = data?.locations ?? [];
  const filtered = locations.filter(
    (location) =>
      (!q || (location.name + " " + location.city).toLowerCase().includes(q.toLowerCase())) &&
      (!category || location.category_id === category),
  );

  function applyFilters(nextQuery: string, nextCategory: string) {
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextCategory) params.set("category", nextCategory);
    const qs = params.toString();
    void setSearchParams(qs ? `?${qs}` : "");
  }

  return (
    <main className="page-content container-page">
      <span className="page-kicker">
        <MapPin size={15} />
        EXPLORE THE DIRECTORY
      </span>
      <h1 className="page-title">Find your place.</h1>
      <p className="section-description">
        Browse sample locations for the CrowdSense academic project.
      </p>
      <div className="notice mt-6 flex items-start gap-3">
        <Info size={19} className="shrink-0 mt-1" />
        <span>
          These are sample locations for development, not verified venue listings. Point the camera
          predictor at any real place to estimate how crowded it looks right now.
        </span>
      </div>
      <form
        className="directory-form"
        onSubmit={(e) => {
          e.preventDefault();
          applyFilters(query, categoryState);
        }}
      >
        <Input
          aria-label="Search by place or city"
          placeholder="Search by place or city"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={160}
          data-testid="locations-search-input"
        />
        <select
          aria-label="Location category"
          value={categoryState}
          onChange={(e) => {
            setCategoryState(e.target.value);
          }}
          data-testid="locations-category-select"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option value={c.slug} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <Button type="submit" className="h-10" data-testid="locations-search-button">
          <Search />
          Search
        </Button>
        {(q || category) && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setQuery("");
              setCategoryState("");
              applyFilters("", "");
            }}
            data-testid="locations-clear-button"
          >
            Clear
          </Button>
        )}
      </form>

      {isError && (
        <div className="notice mt-8 flex items-center justify-between gap-4 flex-wrap" data-testid="locations-error">
          <span>The location directory could not be loaded right now.</span>
          <Button variant="outline" onClick={() => void refetch()}>
            <RotateCcw /> Try again
          </Button>
        </div>
      )}

      {!isError && (
        <>
          <p className="text-xs text-muted-foreground mt-5" data-testid="locations-count">
            {isPending
              ? "Loading sample locations…"
              : `${filtered.length} sample ${filtered.length === 1 ? "location" : "locations"}`}
          </p>
          <div className="directory-grid">
            {filtered.map((location) => (
              <article key={location.id} className="location-card" data-testid={`location-card-${location.id}`}>
                <div className="flex justify-between items-start gap-3">
                  <span className="icon-tile">
                    <MapPin size={23} />
                  </span>
                  <span className="sample-label">Sample location</span>
                </div>
                <h2>{location.name}</h2>
                <p>{categories.find((c) => c.id === location.category_id)?.name}</p>
                <p className="flex gap-2 items-center">
                  <MapPin size={14} />
                  {location.city}
                </p>
                <p>{location.address.replace("Sample: ", "")}</p>
              </article>
            ))}
          </div>
          {!isPending && filtered.length === 0 && (
            <div className="py-14 text-center">
              <Search className="mx-auto text-muted-foreground" size={30} />
              <h2 className="font-bold text-xl mt-4">No places found</h2>
              <p className="section-description">Try another name or choose a different category.</p>
              <Button
                variant="outline"
                className="mt-5"
                onClick={() => {
                  setQuery("");
                  setCategoryState("");
                  applyFilters("", "");
                }}
              >
                View all places <ArrowRight />
              </Button>
            </div>
          )}
        </>
      )}

      <div className="notice mt-10 flex items-center justify-between gap-4 flex-wrap">
        <span>Want to know how busy a real place is right now?</span>
        <Link to="/predict" className="text-primary font-semibold text-sm inline-flex items-center gap-2">
          Predict using camera <ArrowRight size={15} />
        </Link>
      </div>
    </main>
  );
}
