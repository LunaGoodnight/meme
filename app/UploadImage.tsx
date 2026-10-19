// components/MemeUploader.tsx
"use client";
import { useRouter } from "next/navigation";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { MemeService, MemeUploadResponse } from "@/app/meme";
import imageCompression from "browser-image-compression";

interface MemeUploaderProps {
  onUploadSuccess?: (meme: MemeUploadResponse) => void;
  onUploadError?: (error: string) => void;
  onBatchComplete?: (memes: MemeUploadResponse[]) => void;
}

type UploadStatus = "pending" | "uploading" | "success" | "error";

interface UploadItem {
  id: number;
  file: File;
  previewUrl: string;
  keywords: string;
  status: UploadStatus;
  error?: string;
}

const isMp4 = (file: File) =>
  file.type === "video/mp4" || (!file.type && /\.mp4$/i.test(file.name));

const MAX_BATCH_SIZE = 20;
const UPLOAD_CONCURRENCY = 3;
// Formats the API stores, with the file extension used for each
const UPLOAD_TYPE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
};

export const MemeUploader = ({
  onUploadSuccess,
  onUploadError,
  onBatchComplete,
}: MemeUploaderProps) => {
  const [isUploading, setIsUploading] = useState(false);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [rejections, setRejections] = useState<string[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const nextIdRef = useRef(0);
  const itemsRef = useRef<UploadItem[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragDepthRef = useRef(0);
  const internalDragRef = useRef(false);
  const router = useRouter();

  const handleFilesSelect = useCallback(
    (files: File[]) => {
      if (files.length === 0 || isUploading) return;

      const errors: string[] = [];
      const accepted: UploadItem[] = [];
      let remaining = MAX_BATCH_SIZE - items.length;
      let skipped = 0;

      for (const file of files) {
        // Validate file type
        if (!file.type.startsWith("image/") && !isMp4(file)) {
          errors.push(`${file.name}: Only images and MP4 videos are allowed`);
          continue;
        }

        // Validate file size (10MB)
        if (file.size > 10 * 1024 * 1024) {
          errors.push(`${file.name}: File size cannot exceed 10MB`);
          continue;
        }

        if (remaining <= 0) {
          skipped++;
          continue;
        }
        remaining--;

        // Create preview
        accepted.push({
          id: nextIdRef.current++,
          file,
          previewUrl: URL.createObjectURL(file),
          keywords: "",
          status: "pending",
        });
      }

      if (skipped > 0) {
        errors.push(
          `You can upload up to ${MAX_BATCH_SIZE} files at a time (${skipped} skipped)`,
        );
      }

      if (accepted.length > 0) {
        setItems((prev) => [...prev, ...accepted]);
      }
      setRejections(errors);
      setSummary(null);
      if (errors.length > 0) {
        onUploadError?.(errors.join("\n"));
      }
    },
    [items.length, isUploading, onUploadError],
  );

  // Handle clipboard paste
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const clipboardItems = e.clipboardData?.items;
      if (!clipboardItems) return;

      const files: File[] = [];
      for (let i = 0; i < clipboardItems.length; i++) {
        const item = clipboardItems[i];
        if (item.type.startsWith("image/") || item.type === "video/mp4") {
          const file = item.getAsFile();
          if (file) {
            files.push(file);
          }
        }
      }

      if (files.length > 0) {
        e.preventDefault();
        handleFilesSelect(files);
      }
    };

    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [handleFilesSelect]);

  // Release preview object URLs when the uploader unmounts
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFilesSelect(Array.from(e.target.files ?? []));
    // Clear the input so the same files can be selected again
    e.target.value = "";
  };

  // Handle files dragged anywhere onto the page
  useEffect(() => {
    // Drags that start inside the page (e.g. a gallery image) are not uploads
    const isFileDrag = (e: DragEvent) =>
      !internalDragRef.current &&
      Array.from(e.dataTransfer?.types ?? []).includes("Files");

    const handleDragStart = () => {
      internalDragRef.current = true;
    };

    const handleDragEnd = () => {
      internalDragRef.current = false;
    };

    const handleDragEnter = (e: DragEvent) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
      // Enter/leave fire for every element crossed, so track the nesting depth
      dragDepthRef.current++;
      if (!isUploading) {
        setDragActive(true);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
    };

    const handleDragLeave = (e: DragEvent) => {
      if (!isFileDrag(e)) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setDragActive(false);
      }
    };

    const handleDrop = (e: DragEvent) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setDragActive(false);
      if (isUploading) return;

      handleFilesSelect(Array.from(e.dataTransfer?.files ?? []));
      containerRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    };

    window.addEventListener("dragstart", handleDragStart);
    window.addEventListener("dragend", handleDragEnd);
    window.addEventListener("dragenter", handleDragEnter);
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("dragleave", handleDragLeave);
    window.addEventListener("drop", handleDrop);
    return () => {
      window.removeEventListener("dragstart", handleDragStart);
      window.removeEventListener("dragend", handleDragEnd);
      window.removeEventListener("dragenter", handleDragEnter);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("dragleave", handleDragLeave);
      window.removeEventListener("drop", handleDrop);
    };
  }, [handleFilesSelect, isUploading]);

  const updateItem = ({
    id,
    patch,
  }: {
    id: number;
    patch: Partial<UploadItem>;
  }) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const uploadItem = async (
    item: UploadItem,
  ): Promise<MemeUploadResponse | null> => {
    updateItem({ id: item.id, patch: { status: "uploading" } });
    try {
      const file = item.file;
      console.log("originalFile instanceof Blob", file instanceof Blob); // true
      console.log(`originalFile size ${file.size / 1024 / 1024} MB`);

      const options = {
        maxSizeMB: 1,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
        // Other formats (BMP, AVIF, SVG, ...) are converted to WebP in the browser
        ...(file.type in UPLOAD_TYPE_EXTENSIONS
          ? {}
          : { fileType: "image/webp" }),
      };

      const compressedFile = isMp4(file)
        ? new File([file], file.name, { type: "video/mp4" })
        : await imageCompression(file, options).catch(() => {
            throw new Error(
              `Could not process this image. Your browser may not support the ${file.type} format.`,
            );
          });
      console.log(
        "compressedFile instanceof Blob",
        compressedFile instanceof Blob,
      ); // true
      console.log(
        `compressedFile size ${compressedFile.size / 1024 / 1024} MB`,
      ); // smaller than maxSizeMB

      // Name the upload after the format it was actually encoded in
      const extension = UPLOAD_TYPE_EXTENSIONS[compressedFile.type];
      const uploadFile = extension
        ? new File(
            [compressedFile],
            `${file.name.replace(/\.[^.]*$/, "")}${extension}`,
            { type: compressedFile.type },
          )
        : compressedFile;

      const result = await MemeService.uploadMeme(uploadFile, item.keywords);
      updateItem({ id: item.id, patch: { status: "success" } });
      onUploadSuccess?.(result);
      return result;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Upload failed";
      updateItem({ id: item.id, patch: { status: "error", error: errorMsg } });
      onUploadError?.(errorMsg);
      return null;
    }
  };

  const handleUpload = async () => {
    const queue = items;
    if (queue.length === 0) {
      const errorMsg = "Please select an image or MP4 file";
      alert(errorMsg);
      onUploadError?.(errorMsg);
      return;
    }

    setIsUploading(true);
    setRejections([]);
    setSummary(null);
    // Previously failed items are retried along with the new ones
    setItems((prev) =>
      prev.map((item) => ({ ...item, status: "pending", error: undefined })),
    );

    const uploaded: MemeUploadResponse[] = [];
    const succeededIds = new Set<number>();
    let cursor = 0;

    // Each worker pulls the next queued item until the queue is drained
    const worker = async () => {
      while (cursor < queue.length) {
        const item = queue[cursor++];
        const result = await uploadItem(item);
        if (result) {
          uploaded.push(result);
          succeededIds.add(item.id);
        }
      }
    };

    await Promise.all(
      Array.from(
        { length: Math.min(UPLOAD_CONCURRENCY, queue.length) },
        worker,
      ),
    );

    // Reset form
    queue
      .filter((item) => succeededIds.has(item.id))
      .forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setItems((prev) => prev.filter((item) => !succeededIds.has(item.id)));
    setIsUploading(false);

    if (queue.length === 1 && uploaded.length === 1) {
      router.push(`/${uploaded[0].id}`);
      return;
    }

    const failedCount = queue.length - uploaded.length;
    setSummary(
      failedCount === 0
        ? `Uploaded ${uploaded.length} memes`
        : `Uploaded ${uploaded.length} of ${queue.length} memes, ${failedCount} failed. You can retry the failed ones.`,
    );
    if (uploaded.length > 0) {
      onBatchComplete?.(uploaded);
    }
  };

  const removeItem = (id: number) => {
    const target = items.find((item) => item.id === id);
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const clearPreview = () => {
    items.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setItems([]);
    setRejections([]);
    setSummary(null);
  };

  const finishedCount = items.filter(
    (item) => item.status === "success" || item.status === "error",
  ).length;

  return (
    <div ref={containerRef} className="p-4 sm:p-20 ">
      {dragActive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center border-4 border-dashed border-blue-500 bg-blue-500/20 pointer-events-none">
          <p className="rounded-lg bg-white px-6 py-3 text-lg font-semibold text-blue-600 shadow-md">
            Drop images or MP4 videos anywhere to add them
          </p>
        </div>
      )}
      <div className="w-full max-w-xl mx-auto p-6 bg-white rounded-lg shadow-md ">
        <h2 className="text-2xl font-bold text-center mb-6">Upload Meme</h2>

        {/* File Drop Zone */}
        <div
          className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors
          ${dragActive ? "border-blue-500 bg-blue-50" : "border-gray-300"}
          ${isUploading ? "opacity-50 pointer-events-none" : ""}
        `}
        >
          <input
            type="file"
            accept="image/*,video/mp4,.mp4"
            multiple
            disabled={isUploading}
            onChange={handleFileInputChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <div className="space-y-2">
            <div className="text-gray-500">
              <svg
                className="mx-auto h-12 w-12"
                stroke="currentColor"
                fill="none"
                viewBox="0 0 48 48"
              >
                <path
                  d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="text-sm text-gray-600">
              <span className="font-semibold">Click to upload</span> or drag and
              drop anywhere on the page
            </div>
            <div className="text-xs text-gray-500 space-y-1">
              <div>
                Images or MP4 videos up to 10MB each, up to {MAX_BATCH_SIZE}{" "}
                files at a time
              </div>
              <div className="flex items-center justify-center space-x-1">
                <span>Or press</span>
                <kbd className="px-2 py-1 bg-gray-100 border border-gray-300 rounded text-xs font-mono">
                  Ctrl+V
                </kbd>
                <span>to paste from clipboard</span>
              </div>
            </div>
          </div>
        </div>

        {rejections.length > 0 && (
          <ul className="mt-3 space-y-1 text-xs text-red-600">
            {rejections.map((message, index) => (
              <li key={index} className="break-words">
                {message}
              </li>
            ))}
          </ul>
        )}

        {summary && <p className="mt-3 text-sm text-gray-700">{summary}</p>}

        {/* Image Preview */}
        {items.length > 0 && (
          <div className="space-y-4 mt-4">
            <p className="text-xs text-gray-500">
              Keywords are optional. Separate keywords with commas (maximum 10)
            </p>
            <ul className="space-y-3 max-h-96 overflow-y-auto">
              {items.map((item) => (
                <li key={item.id} className="flex items-start gap-3">
                  <div className="relative shrink-0">
                    <>
                      {isMp4(item.file) ? (
                        <video
                          src={item.previewUrl}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                      ) : (
                        <img
                          src={item.previewUrl}
                          alt="Preview"
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                      )}
                    </>
                    {item.status === "uploading" && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/40">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      </div>
                    )}
                    {item.status === "success" && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-green-600/60 text-white text-xl">
                        ✓
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700 truncate">
                      {item.file.name}
                    </p>
                    {/* Keywords Input */}
                    <input
                      type="text"
                      aria-label={`Keywords for ${item.file.name}`}
                      value={item.keywords}
                      onChange={(e) =>
                        updateItem({
                          id: item.id,
                          patch: { keywords: e.target.value },
                        })
                      }
                      disabled={isUploading}
                      placeholder="funny, cat, meme (comma-separated, max 10)"
                      className="text-gray-500 w-full mt-1 px-3 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                    />
                    {item.error && (
                      <p className="text-xs text-red-600 mt-1 break-words">
                        {item.error}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => removeItem(item.id)}
                    disabled={isUploading}
                    aria-label={`Remove ${item.file.name}`}
                    className="shrink-0 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>

            {/* Upload Button */}
            <div className="flex gap-2">
              <button
                onClick={clearPreview}
                disabled={isUploading}
                className="py-2 px-4 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Clear all
              </button>
              <button
                onClick={handleUpload}
                disabled={isUploading}
                className="flex-1 bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUploading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Uploading {finishedCount}/{items.length}...
                  </div>
                ) : items.length === 1 ? (
                  "Upload Meme"
                ) : (
                  `Upload ${items.length} Memes`
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
