"use client";

import { useCallback, useEffect, useState } from "react";

type Stage = "before" | "after";
type Photo = { id: string; stage: Stage; original_name: string; url: string };
const STAGES: Array<{ key: Stage; label: string }> = [{ key: "before", label: "Before" }, { key: "after", label: "After" }];
const MAX_EDGE = 2048;

// Shrinks phone photos before upload. Re-encoding also drops location metadata.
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
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.85));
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
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await getJson(await fetch(endpoint, { cache: "no-store" }));
      setPhotos(data.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Photos could not be loaded.");
    }
  }, [endpoint]);
  useEffect(() => { void load(); }, [load]);

  async function upload(stage: Stage, input: HTMLInputElement) {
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

  return <div className="admin-page">
    <div className="admin-page-top">
      <div><p className="eyebrow">NEXTGEN SOLAR / JOB PHOTOS</p><h1>{title}</h1><p>{service}. Photos stay private until you publish them.</p></div>
      <a className="button button-outline button-dark-outline" href="/admin/jobs">Back to jobs</a>
    </div>
    {busy && <p className="inline-feedback" role="status">{busy}</p>}
    {error && <p className="action-result action-result-error" role="alert">{error}</p>}
    {STAGES.map(stage => {
      const items = (photos ?? []).filter(photo => photo.stage === stage.key);
      return <section className="data-panel job-photo-section" key={stage.key}>
        <h2>{stage.label} <small>{photos ? items.length : "…"}</small></h2>
        <div className="job-photo-actions">
          <label className="button button-orange">Take photo<input type="file" accept="image/*" capture="environment" aria-label={"Take " + stage.key + " photo"} disabled={!!busy} onChange={e => void upload(stage.key, e.currentTarget)} /></label>
          <label className="button button-outline button-dark-outline">Choose photos<input type="file" accept="image/*" multiple aria-label={"Choose " + stage.key + " photos"} disabled={!!busy} onChange={e => void upload(stage.key, e.currentTarget)} /></label>
        </div>
        {items.length > 0 && <ul className="job-photo-grid">{items.map(photo => <li key={photo.id}>
          <a href={photo.url} target="_blank" rel="noreferrer"><img src={photo.url} alt={stage.label + " photo"} loading="lazy" /></a>
          <button type="button" className="button button-small" disabled={!!busy} onClick={() => void remove(photo)}>Remove</button>
        </li>)}</ul>}
      </section>;
    })}
  </div>;
}
