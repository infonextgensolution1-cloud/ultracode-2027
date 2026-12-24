"use client";

import { useCallback, useEffect, useState } from "react";
import { REPORT_PAIR_NUMBERS, REPORT_PHOTO_COUNT } from "@/lib/completion-report";

type Stage = "before" | "after";
type Photo = { id: string; stage: Stage; pair_no: number | null; original_name: string; url: string };
const STAGES: Array<{ key: Stage; label: string }> = [
  { key: "before", label: "Before" },
  { key: "after", label: "After" },
];
const MAX_EDGE = 2048;

export async function prepare(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) throw new Error("no image");
    return new File([blob], file.name.replace(/\.[^.]*$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    throw new Error(file.name + " could not be read as a photo.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function getJson(response: Response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "The request could not be completed.");
  return data;
}

export default function JobPhotosClient({ jobId, title, service }: { jobId: string; title: string; service: string }) {
  const endpoint = "/api/admin/jobs/" + encodeURIComponent(jobId) + "/photos";
  const publishEndpoint = "/api/admin/jobs/" + encodeURIComponent(jobId) + "/publish-portfolio";
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [gbpPost, setGbpPost] = useState("");
  const [copiedPost, setCopiedPost] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getJson(await fetch(endpoint, { cache: "no-store" }));
      setPhotos(data.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Photos could not be loaded.");
    }
  }, [endpoint]);
  useEffect(() => {
    void load();
  }, [load]);

  async function upload(stage: Stage, input: HTMLInputElement, pair: number | null = null) {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (!files.length) return;
    setError("");
    let saved = 0;
    try {
      for (const file of files) {
        setBusy(`Uploading ${saved + 1} of ${files.length}…`);
        const form = new FormData();
        form.set("stage", stage);
        if (pair !== null) form.set("pair", String(pair));
        form.set("file", await prepare(file));
        await getJson(await fetch(endpoint, { method: "POST", body: form }));
        saved++;
      }
    } catch (e) {
      setError(`${saved} of ${files.length} saved. ${e instanceof Error ? e.message : "Upload failed."}`);
    } finally {
      setBusy("");
      await load();
    }
  }

  async function remove(photo: Photo) {
    if (!window.confirm("Remove this photo from the job?")) return;
    setBusy("Removing…");
    setError("");
    try {
      await getJson(await fetch(endpoint + "/" + encodeURIComponent(photo.id), { method: "DELETE" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Photo could not be removed.");
    } finally {
      setBusy("");
      await load();
    }
  }

  async function publishToPortfolio() {
    setBusy("Publishing photos to Website Portfolio & Homepage Slider…");
    setError("");
    try {
      const data = await getJson(await fetch(publishEndpoint, { method: "POST" }));
      setGbpPost(String(data.gbp_post || ""));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not publish job photos.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-top">
        <div>
          <p className="eyebrow">NEXTGEN SOLAR / JOB PHOTOS</p>
          <h1>{title}</h1>
          <p>{service}. Photos stay private until you publish them to the Website Portfolio.</p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button
            type="button"
            className="button button-orange"
            disabled={!!busy || !photos?.length}
            onClick={() => void publishToPortfolio()}
          >
            Publish to Website Portfolio &amp; GBP
          </button>
          <a className="button button-outline button-dark-outline" href={"/admin/job-photos/" + encodeURIComponent(jobId) + "/report"}>
            Completion report
          </a>
          <a className="button button-outline button-dark-outline" href="/admin/jobs">
            Back to jobs
          </a>
        </div>
      </div>

      {busy && (
        <p className="inline-feedback" role="status">
          {busy}
        </p>
      )}
      {error && (
        <p className="action-result action-result-error" role="alert">
          {error}
        </p>
      )}
      {gbpPost && (
        <section className="data-panel" style={{ marginBottom: 16 }}>
          <h2>Published to Website Portfolio · Google Business Profile Update Ready</h2>
          <p style={{ fontSize: 13, marginBottom: 8 }}>
            Your job photos are now live on <code>/portfolio</code> (and the homepage Before/After slider if both Before &amp; After were uploaded). Copy this geo-tagged post for Google Business Profile:
          </p>
          <pre style={{ whiteSpace: "pre-wrap", padding: 12, background: "rgba(0,0,0,0.3)", borderRadius: 4, fontSize: 12.5 }}>
            {gbpPost}
          </pre>
          <p style={{ marginTop: 10 }}>
            <button
              type="button"
              className="button button-small button-orange"
              onClick={() => {
                navigator.clipboard.writeText(gbpPost).then(() => {
                  setCopiedPost(true);
                  setTimeout(() => setCopiedPost(false), 1800);
                });
              }}
            >
              {copiedPost ? "Copied Google Business Post!" : "Copy Google Business Post"}
            </button>
          </p>
        </section>
      )}

      <section className="data-panel" style={{ marginBottom: 16 }}>
        <h2>
          Completion report <small>{photos ? (photos.filter((photo) => photo.pair_no !== null).length) : "…"} of {REPORT_PHOTO_COUNT} photos</small>
        </h2>
        <p style={{ fontSize: 13, marginBottom: 12 }}>
          Three before and after pairs. Each slot holds one photo, so a new upload replaces the one already there. The printed report puts the NextGen Solar logo top left.
        </p>
        <div style={{ display: "grid", gap: 12 }}>
          {REPORT_PAIR_NUMBERS.map((pairNo) => (
            <div key={pairNo} style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              {STAGES.map((stage) => {
                const photo = (photos ?? []).find((item) => item.stage === stage.key && item.pair_no === pairNo);
                return (
                  <div key={stage.key} className="border border-[#383d45] p-3">
                    <strong className="text-sm uppercase">
                      Pair {pairNo} · {stage.label}
                    </strong>
                    {photo ? (
                      <img src={photo.url} alt={`${stage.label} photo, pair ${pairNo}`} style={{ marginTop: 8, width: "100%", aspectRatio: "4 / 3", objectFit: "cover" }} />
                    ) : (
                      <div style={{ marginTop: 8, aspectRatio: "4 / 3", display: "grid", placeItems: "center" }} className="text-xs text-mist">
                        No photo yet
                      </div>
                    )}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                      <label className="button button-small button-orange">
                        {photo ? "Replace" : "Add"} {stage.key} photo
                        <input
                          type="file"
                          accept="image/*"
                          aria-label={`${photo ? "Replace" : "Add"} ${stage.key} photo, pair ${pairNo}`}
                          disabled={!!busy}
                          onChange={(e) => void upload(stage.key, e.currentTarget, pairNo)}
                        />
                      </label>
                      {photo && (
                        <button type="button" className="text-orange underline text-xs" disabled={!!busy} onClick={() => void remove(photo)}>
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      {STAGES.map((stage) => {
        const items = (photos ?? []).filter((photo) => photo.stage === stage.key && photo.pair_no === null);
        return (
          <section className="data-panel job-photo-section" key={stage.key}>
            <h2>
              {stage.label} <small>{photos ? items.length : "…"}</small>
            </h2>
            <div className="job-photo-actions">
              <label className="button button-orange">
                Take photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  aria-label={"Take " + stage.key + " photo"}
                  disabled={!!busy}
                  onChange={(e) => void upload(stage.key, e.currentTarget)}
                />
              </label>
              <label className="button button-outline button-dark-outline">
                Choose photos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  aria-label={"Choose " + stage.key + " photos"}
                  disabled={!!busy}
                  onChange={(e) => void upload(stage.key, e.currentTarget)}
                />
              </label>
            </div>
            {items.length > 0 && (
              <ul className="job-photo-grid">
                {items.map((photo) => (
                  <li key={photo.id}>
                    <a href={photo.url} target="_blank" rel="noreferrer">
                      <img src={photo.url} alt={stage.label + " photo"} loading="lazy" />
                    </a>
                    <button type="button" className="button button-small" disabled={!!busy} onClick={() => void remove(photo)}>
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
