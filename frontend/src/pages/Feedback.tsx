import { useState } from "react";
import { Link } from "react-router-dom";
import { MessageSquare, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiPost } from "@/lib/api";
import { apiErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { FEEDBACK_CATEGORIES, type FeedbackCategory, type FeedbackResponse } from "@/lib/types";

export default function Feedback() {
  const { user } = useSession();
  const [name, setName] = useState(user?.display_name ?? "");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState<FeedbackCategory | "">("");
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (name.length > 80) {
      setError("Use 80 characters or fewer for your name.");
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address, or leave the field empty.");
      return;
    }
    if (!location.trim()) {
      setError("Enter the location or place name.");
      return;
    }
    if (!category) {
      setError("Choose a feedback category.");
      return;
    }
    if (rating < 1) {
      setError("Choose a rating from 1 to 5 stars.");
      return;
    }
    if (!message.trim()) {
      setError("Write your feedback message.");
      return;
    }
    setBusy(true);
    try {
      await apiPost<FeedbackResponse>("/feedback", {
        name: name.trim() || null,
        email: email.trim() || null,
        location: location.trim(),
        category,
        rating,
        message: message.trim(),
      });
      setSuccess(true);
      toast.success("Feedback received. Thank you!");
      setLocation("");
      setCategory("");
      setRating(0);
      setMessage("");
    } catch (e) {
      setError(apiErrorMessage(e, "The feedback could not be saved. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card feedback-card">
        <div className="icon-tile">
          <MessageSquare size={22} />
        </div>
        <h1>Give feedback</h1>
        <p>
          Tell the CrowdSense project how it is working for you — every submission is saved for the
          team.
        </p>
        {success && (
          <div className="form-success mt-6" role="status" data-testid="feedback-success">
            Your feedback was saved. Thank you for helping the project improve.
          </div>
        )}
        <form className="auth-form" onSubmit={submit} noValidate>
          <div className="grid gap-[18px] sm:grid-cols-2 sm:gap-4">
            <div className="field">
              <Label htmlFor="feedback-name">Your name (optional)</Label>
              <Input
                id="feedback-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                placeholder={user ? user.display_name : "Your name"}
                data-testid="feedback-name-input"
              />
            </div>
            <div className="field">
              <Label htmlFor="feedback-email">Email (optional)</Label>
              <Input
                id="feedback-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={254}
                placeholder="you@example.com"
                data-testid="feedback-email-input"
              />
            </div>
          </div>
          <div className="field">
            <Label htmlFor="feedback-location">Location or place name</Label>
            <Input
              id="feedback-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={160}
              placeholder="Which place is this about?"
              required
              data-testid="feedback-location-input"
            />
          </div>
          <div className="grid gap-[18px] sm:grid-cols-2 sm:gap-4">
            <div className="field">
              <Label htmlFor="feedback-category">Category</Label>
              <select
                id="feedback-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as FeedbackCategory | "")}
                className="border border-border rounded-md h-[43px] px-3 bg-card text-sm"
                required
                data-testid="feedback-category-select"
              >
                <option value="" disabled>
                  Choose a category
                </option>
                {FEEDBACK_CATEGORIES.map((c) => (
                  <option value={c} key={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <Label id="rating-label">Rating</Label>
              <div className="star-row" role="radiogroup" aria-labelledby="rating-label" data-testid="feedback-star-group">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={rating === value}
                    aria-label={`${value} star${value > 1 ? "s" : ""}`}
                    className={`star-button${value <= rating ? " star-on" : ""}`}
                    data-testid={`feedback-star-${value}`}
                    onClick={() => setRating(value)}
                  >
                    <Star size={22} fill={value <= rating ? "currentColor" : "none"} />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="field">
            <Label htmlFor="feedback-message">Your feedback</Label>
            <Textarea
              id="feedback-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={3000}
              rows={5}
              placeholder="What worked, and what could be better?"
              required
              data-testid="feedback-message-input"
            />
          </div>
          {error && (
            <div className="form-error" role="alert" data-testid="feedback-error">
              {error}
            </div>
          )}
          <Button type="submit" className="h-11 w-full" disabled={busy} data-testid="feedback-submit-button">
            {busy ? "Sending…" : "Submit feedback"}
          </Button>
        </form>
        <p className="text-center text-xs text-muted-foreground mt-6">
          Not sure yet? <Link to="/predict" className="text-primary font-semibold">Try the camera predictor</Link>{" "}
          first.
        </p>
      </div>
    </main>
  );
}
