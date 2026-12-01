import { useState } from "react";
import type { KeyboardEvent } from "react";
import { Button } from "../components/ui/Button";
import { Field, fieldClass } from "./AdminUi";
import { hasImageStorageSpace, resizeProductPhoto } from "./product-photos";

export default function ProductPhotos({ images, onChange, uploading, setUploading }: {
  images: string[];
  onChange: (images: string[]) => void;
  uploading: boolean;
  setUploading: (uploading: boolean) => void;
}) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  function append(next: string[]) {
    const photos = [...images, ...next];
    if (!hasImageStorageSpace(photos)) {
      setError("Estas fotos superan el espacio disponible para el producto. Quita algunas o agrégalas por URL.");
      return false;
    }
    onChange(photos);
    return true;
  }

  function addUrl() {
    setError("");
    try {
      const photo = new URL(url.trim());
      if (photo.protocol === "https:" || photo.protocol === "http:") {
        if (append([photo.href])) setUrl("");
        return;
      }
    } catch {
      // Una dirección incompleta también se informa junto al campo.
    }
    setError("Ingresa una URL de imagen que empiece con https:// o http://.");
  }

  function handleUrlKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      addUrl();
    }
  }

  async function upload(files: File[]) {
    setError("");
    setUploading(true);
    try {
      const added: string[] = [];
      const failed: string[] = [];
      for (const file of files) {
        try {
          added.push(await resizeProductPhoto(file));
        } catch {
          failed.push(file.name);
        }
      }
      const appended = !added.length || append(added);
      if (appended && failed.length) setError("No se pudieron procesar " + failed.join(", ") + ".");
    } finally {
      setUploading(false);
    }
  }

  function move(index: number, offset: number) {
    const newIndex = index + offset;
    if (newIndex < 0 || newIndex >= images.length) return;
    const next = [...images];
    const [moved] = next.splice(index, 1);
    next.splice(newIndex, 0, moved);
    onChange(next);
  }

  return (
    <fieldset disabled={uploading} className="min-w-0 space-y-4">
      <legend className="font-display text-2xl">Fotos del producto</legend>
      <p className="text-sm text-indigo">La primera foto es la portada. Las fotos subidas se ajustan a un máximo de 800 px por lado.</p>
      <div className="grid items-end gap-4 md:grid-cols-2">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1 basis-44">
            <Field label="URL de la foto">
              <input className={fieldClass} type="text" inputMode="url" placeholder="https://…" value={url} onChange={(event) => setUrl(event.target.value)} onKeyDown={handleUrlKey} />
            </Field>
          </div>
          <Button type="button" variant="outline" onClick={addUrl}>Agregar URL</Button>
        </div>
        <Field label="Subir fotos">
          <input
            className={fieldClass + " file:mr-3 file:border-0 file:bg-washi file:text-sumi"}
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              if (files.length) void upload(files);
            }}
          />
        </Field>
      </div>
      {uploading && <p role="status" className="text-sm text-indigo">Preparando fotos…</p>}
      {error && <p role="alert" className="break-words text-sm text-shu">{error}</p>}
      {images.length ? (
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image, index) => (
            <li key={index} className="min-w-0 overflow-hidden rounded-brand border border-border bg-washi/40">
              <img className="aspect-square w-full bg-washi object-cover text-sm" src={image} alt={"Vista previa de la foto " + (index + 1)} />
              <div className="p-2">
                <p className="px-1 text-xs font-medium">{index ? "Foto " + (index + 1) : "Portada"}</p>
                <div className="mt-1 flex flex-wrap">
                  <Button type="button" variant="ghost" className="!px-2" disabled={index === 0} aria-label={"Mover foto " + (index + 1) + " hacia atrás"} onClick={() => move(index, -1)}>←</Button>
                  <Button type="button" variant="ghost" className="!px-2" disabled={index + 1 === images.length} aria-label={"Mover foto " + (index + 1) + " hacia adelante"} onClick={() => move(index, 1)}>→</Button>
                  <Button type="button" variant="ghost" className="!px-2 text-shu" aria-label={"Quitar foto " + (index + 1)} onClick={() => { setError(""); onChange(images.filter((_, position) => position !== index)); }}>Quitar</Button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : <p className="text-sm text-indigo">Aún no hay fotos.</p>}
    </fieldset>
  );
}
