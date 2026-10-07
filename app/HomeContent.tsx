"use client";

import { useState } from "react";
import { MemeUploader } from "@/app/UploadImage";
import { MemeDisplay } from "@/app/MemeDisplay";

export const HomeContent = () => {
  // Bumped after a batch upload so the gallery remounts and reloads from page 1
  const [galleryKey, setGalleryKey] = useState(0);

  return (
    <div>
      <div className="">
        <MemeUploader onBatchComplete={() => setGalleryKey((key) => key + 1)} />
      </div>
      <div className="lg:p-20 ">
        <MemeDisplay key={galleryKey} />
      </div>
    </div>
  );
};
