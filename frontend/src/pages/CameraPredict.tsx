import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Camera, ImagePlus, RefreshCcw, ScanSearch, RotateCcw, ShieldQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PredictionCharts } from "@/components/predict/PredictionCharts";
import { apiGet, apiPost } from "@/lib/api";
import { apiErrorMessage } from "@/lib/errors";
import { LEVEL_COLOR, type CrowdLevel, type LocationsResponse, type PredictResponse } from "@/lib/types";

const LEVEL_TEXT: Record<CrowdLevel, string> = {
  Low: "Plenty of free space — a comfortable time to visit.",
  Medium: "Moderately busy — expect some people and short waits.",
  High: "Busy — expect congestion and longer waits.",
  "Very High": "Very crowded — consider visiting at another time.",
};

function nowLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatLocal(value: string): string {
  const [date, time] = value.split("T");
  return `${date} at ${time}`;
}

const LEVEL_CLASS: Record<CrowdLevel, string> = {
  Low: "level-low",
  Medium: "level-medium",
  High: "level-high",
  "Very High": "level-very-high",
};

type CameraState = "off" | "starting" | "on" | "denied" | "unavailable";

export default function CameraPredict() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraState, setCameraState] = useState<CameraState>("off");
  const [imageData, setImageData] = useState<string | null>(null); // jpeg data URL
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [error, setError] = useState("");
  const [locationName, setLocationName] = useState("");
  const [localTime, setLocalTime] = useState(nowLocal);

  const { data: directory } = useQuery({
    queryKey: ["locations"],
    queryFn: () => apiGet<LocationsResponse>("/locations"),
    retry: 1,
  });
  // Stop the camera whenever the page unmounts or a photo has been taken.
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraState("off");
  }

  async function openCamera() {
    setError("");
    setResult(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState("unavailable");
      return;
    }
    setCameraState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraState("on");
    } catch (e) {
      if (e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError")) {
        setCameraState("denied");
        setError(
          "Camera access was denied. Allow the camera in your browser settings, or upload a photo instead.",
        );
      } else if (e instanceof DOMException && e.name === "NotFoundError") {
        setCameraState("unavailable");
        setError("No camera was found on this device. You can upload a photo instead.");
      } else {
        setCameraState("unavailable");
        setError("The camera could not be started. You can upload a photo instead.");
      }
    }
  }

  function drawToJpeg(source: HTMLVideoElement | HTMLImageElement, width: number, height: number): string {
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not process the image.");
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || cameraState !== "on") return;
    try {
      setImageData(drawToJpeg(video, video.videoWidth, video.videoHeight));
      stopCamera();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The photo could not be captured. Please try again.");
    }
  }

  function onUploadFile(file: File | undefined) {
    setError("");
    setResult(null);
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setError("Please choose a JPEG, PNG or WebP image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          setImageData(drawToJpeg(img, img.naturalWidth, img.naturalHeight));
        } catch (e) {
          setError(e instanceof Error ? e.message : "The image could not be read. Please try another file.");
        }
      };
      img.onerror = () => setError("The image could not be read. Please try another file.");
      img.src = String(reader.result);
    };
    reader.onerror = () => setError("The image could not be read. Please try another file.");
    reader.readAsDataURL(file);
  }

  async function analyse() {
    if (!imageData || analyzing) return;
    if (!locationName.trim()) {
      setError("Enter the location or place name before analysing.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(localTime)) {
      setError("Choose the date and time the photo was taken.");
      return;
    }
    const match = directory?.locations.find(
      (l) => l.name.toLowerCase() === locationName.trim().toLowerCase(),
    );
    setAnalyzing(true);
    setError("");
    setResult(null);
    try {
      const response = await apiPost<PredictResponse>("/predict/image", {
        image_base64: imageData,
        mime_type: "image/jpeg",
        location_name: locationName.trim(),
        location_id: match?.id ?? null,
        local_time: localTime,
      });
      setResult(response);
    } catch (e) {
      setError(
        apiErrorMessage(
          e,
          "The image analysis did not complete. Please try again with a different photo.",
        ),
      );
    } finally {
      setAnalyzing(false);
    }
  }

  function reset() {
    stopCamera();
    setImageData(null);
    setResult(null);
    setError("");
  }

  return (
    <main className="page-content container-page">
      <span className="page-kicker">
        <Camera size={15} />
        PREDICT USING CAMERA
      </span>
      <h1 className="page-title">How busy does it look?</h1>
      <p className="section-description">
        Capture a photo of a public place — or upload one — and AI image analysis reports a crowd
        level from Low to Very High.
      </p>
      <div className="notice mt-6" data-testid="predict-disclaimer-top">
        This is an honest AI estimate from a single photo, not a trained crowd-counting model. The
        people count is shown only as an approximate range of people visible in the photo, never
        as an exact number.
      </div>

      <div className="predict-layout">
        <section className="predict-panel">
          <div className="camera-viewport" data-testid="camera-viewport">
            {imageData ? (
              <img src={imageData} alt="Captured scene ready for analysis" data-testid="predict-preview-image" />
            ) : cameraState === "on" || cameraState === "starting" ? (
              <video ref={videoRef} muted playsInline data-testid="camera-live-preview" />
            ) : (
              <div className="camera-placeholder">
                <Camera size={30} />
                <span>
                  {cameraState === "denied"
                    ? "Camera access was denied by your browser."
                    : cameraState === "unavailable"
                      ? "The camera is not available on this device."
                      : "Open the camera, or upload a photo to analyse."}
                </span>
              </div>
            )}
          </div>

          <div className="predict-actions">
            {cameraState === "on" ? (
              <>
                <Button onClick={capturePhoto} data-testid="camera-capture-button">
                  <Camera />
                  Capture photo
                </Button>
                <Button variant="outline" onClick={stopCamera} data-testid="camera-stop-button">
                  Stop camera
                </Button>
              </>
            ) : (
              <>
                <Button
                  onClick={() => void openCamera()}
                  disabled={cameraState === "starting" || analyzing}
                  data-testid="camera-open-button"
                >
                  <Camera />
                  {cameraState === "starting" ? "Opening camera…" : "Open camera"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={analyzing}
                  data-testid="predict-upload-button"
                >
                  <ImagePlus />
                  Upload image
                </Button>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              aria-label="Upload an image"
              data-testid="predict-upload-input"
              onChange={(e) => {
                onUploadFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
          {cameraState === "denied" && (
            <p className="text-xs text-muted-foreground mt-3">
              Tip: the camera needs permission in your browser. Uploading an existing photo gives
              the same result.
            </p>
          )}
        </section>

        <section className="predict-panel">
          <span className="page-kicker">
            <ScanSearch size={14} />
            AI CROWD ESTIMATE
          </span>
          {analyzing && (
            <p className="section-description mt-4" data-testid="predict-analyzing">
              Analysing the image — this usually takes a few seconds…
            </p>
          )}
          {!analyzing && !result && !imageData && (
            <p className="section-description mt-4" data-testid="predict-empty-state">
              Capture or upload a photo, then analyse it. The estimate appears here.
            </p>
          )}
          {!analyzing && !result && imageData && (
            <div className="mt-4" data-testid="predict-ready-state">
              <p className="section-description">
                The photo is ready. Tell us where and when it was taken, then start the analysis.
              </p>
              <div className="auth-form" style={{ marginTop: 16 }}>
                <div className="field">
                  <Label htmlFor="predict-location">Location or place name</Label>
                  <Input
                    id="predict-location"
                    list="predict-location-options"
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    maxLength={160}
                    placeholder="e.g. Metro Plaza Mall"
                    data-testid="predict-location-input"
                  />
                  <datalist id="predict-location-options">
                    {directory?.locations.map((l) => (
                      <option key={l.id} value={l.name}>
                        {l.city}
                      </option>
                    ))}
                  </datalist>
                </div>
                <div className="field">
                  <Label htmlFor="predict-time">Date and time of the photo</Label>
                  <Input
                    id="predict-time"
                    type="datetime-local"
                    value={localTime}
                    onChange={(e) => setLocalTime(e.target.value)}
                    data-testid="predict-time-input"
                  />
                </div>
              </div>
              <div className="predict-actions">
                <Button onClick={() => void analyse()} data-testid="predict-analyse-button">
                  <ScanSearch />
                  Analyse image
                </Button>
                <Button variant="outline" onClick={reset} data-testid="predict-reset-button">
                  <RotateCcw />
                  Start over
                </Button>
              </div>
            </div>
          )}
          {result && (
            <div className="mt-4" data-testid="predict-result">
              <span className={`level-badge ${LEVEL_CLASS[result.crowd_level]}`} data-testid="predict-crowd-level">
                <span className="level-dot" style={{ background: LEVEL_COLOR[result.crowd_level] }} />
                {result.crowd_level} crowd
              </span>
              <p className="text-sm mt-3 font-medium" data-testid="predict-level-meaning">
                {LEVEL_TEXT[result.crowd_level]}
              </p>
              {result.scene && (
                <p className="text-xs text-muted-foreground mt-3" data-testid="predict-scene">
                  {result.scene}
                </p>
              )}
              <p className="section-description mt-3" data-testid="predict-summary">
                {result.summary}
              </p>
              <div className="result-facts">
                <div className="result-fact" data-testid="predict-location-fact">
                  <span>Location</span>
                  {result.location_name}
                </div>
                <div className="result-fact" data-testid="predict-time-fact">
                  <span>Date and time</span>
                  {formatLocal(result.local_time)}
                </div>
                <div className="result-fact" data-testid="predict-count-fact">
                  <span>Estimated crowd count</span>
                  {result.crowd_count_min != null && result.crowd_count_max != null && (
                    <strong className="block" data-testid="predict-count-range">
                      About {result.crowd_count_min === result.crowd_count_max
                        ? result.crowd_count_min
                        : `${result.crowd_count_min}–${result.crowd_count_max}`}{" "}
                      people visible
                    </strong>
                  )}
                  {result.crowd_count_note}
                </div>
                <div className="result-fact" data-testid="predict-percentage-fact">
                  <span>Crowd percentage</span>
                  {result.crowd_percentage != null ? `${result.crowd_percentage}%` : result.crowd_percentage_note}
                </div>
                <div className="result-fact" style={{ gridColumn: "1 / -1" }} data-testid="predict-best-time">
                  <span>Best time to visit</span>
                  {result.insights.quiet_hour != null && (
                    <strong className="block">
                      Around {String(result.insights.quiet_hour).padStart(2, "0")}:00
                    </strong>
                  )}
                  {result.insights.verdict}
                </div>
              </div>
              <div className="notice mt-5 text-xs" data-testid="predict-disclaimer">
                {result.disclaimer}
              </div>
              <p className="text-xs text-muted-foreground mt-3">
                Estimate produced by {result.source} analysis ·{" "}
                {new Date(result.analyzed_at).toLocaleString()}
              </p>
              <div className="predict-actions">
                <Button variant="outline" onClick={reset} data-testid="predict-try-another">
                  <RefreshCcw />
                  Try another photo
                </Button>
              </div>
            </div>
          )}
          {error && (
            <div className="form-error mt-4" role="alert" data-testid="predict-error">
              {error}
            </div>
          )}
          <div className="mt-8 flex items-start gap-3 text-xs text-muted-foreground">
            <ShieldQuestion size={15} className="shrink-0 mt-0.5" />
            <span>
              Photos are sent to the analysis service over HTTPS and are not stored in your browser
              or on this site.
            </span>
          </div>
        </section>
      </div>
      {result && <PredictionCharts result={result} />}
    </main>
  );
}
