export const isVideoUrl = (url: string) => /\.mp4(?:[?#]|$)/i.test(url);

// services/memeService.ts

// types/meme.ts
export interface Meme {
  id: number;
  imageUrl: string;
  createdAt: string;
  keywords: string[];
}

export interface MemeUploadResponse {
  id: number;
  imageUrl: string;
  createdAt: string;
  keywords: string[];
}

export interface ApiError {
  error: string;
}

export interface PaginatedResponse {
  data: Meme[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasMore: boolean;
}
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.meme.vividcats.org/api";


export interface AdjacentMemes {
  prevId: number | null;
  nextId: number | null;
}

const MEME_LIST_PAGE_SIZE = 50;

async function fetchMemesPage(page: number): Promise<PaginatedResponse> {
  const response = await fetch(
    `${API_BASE_URL}/memes?page=${page}&pageSize=${MEME_LIST_PAGE_SIZE}`,
    { next: { revalidate: 60 } },
  );
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return response.json();
}

/** Neighbors in the same order as the homepage gallery (newest / createdAt desc).
 *  prevId is the previous item in that list (newer); nextId is the next (older). */
export async function getAdjacentMemeIds(
  id: number,
): Promise<AdjacentMemes> {
  const first = await fetchMemesPage(1);
  const pages = [first];
  if (first.totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: first.totalPages - 1 }, (_, i) =>
        fetchMemesPage(i + 2),
      ),
    );
    pages.push(...rest);
  }
  const ids = pages.flatMap((page) => page.data.map((meme) => meme.id));
  const index = ids.indexOf(id);
  if (index === -1) {
    return { prevId: null, nextId: null };
  }
  return {
    prevId: index > 0 ? ids[index - 1] : null,
    nextId: index < ids.length - 1 ? ids[index + 1] : null,
  };
}

export class MemeService {
  static async uploadMeme(
    imageFile: File,
    keywords: string = "",
  ): Promise<MemeUploadResponse> {
    const formData = new FormData();
    formData.append("imageFile", imageFile);
    if (keywords.trim()) {
      formData.append("keywords", keywords.trim());
    }

    const response = await fetch(`${API_BASE_URL}/memes/upload`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      if (response.status === 413) {
        throw new Error("File is too large! Please choose a smaller file.");
      }
      const errorData = await response
        .json()
        .catch(() => ({ error: "Upload failed" }));
      console.log({ errorData });
      throw new Error(
        errorData.error || `HTTP error! status: ${response.status}`,
      );
    }

    return response.json();
  }

  static async getAllMemes(): Promise<Meme[]> {
    const response = await fetch(`${API_BASE_URL}/memes`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const result = await response.json();
    return result.data || result;
  }

  static async getMemesPaginated(
    page: number = 1,
    pageSize: number = 20,
  ): Promise<PaginatedResponse> {
    const response = await fetch(
      `${API_BASE_URL}/memes?page=${page}&pageSize=${pageSize}`,
    );
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  }

  static async deleteMeme(id: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/memes/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
  }
}
