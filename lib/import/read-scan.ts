import "server-only";
import type { Language } from "../i18n/languages";
import type { Block } from "./scan";

const api = "https://api.sarvam.ai/doc-ai/v1/job";
/** Stop before the server does, so that people get an answer. */
const patience = 50_000;

type Results = {
  documents?: {
    pages?: {
      blocks?: { text?: string; layout_tag?: string; reading_order?: number }[];
    }[];
  }[];
};

/** The words on a picture of one page, from Sarvam's Document AI. Null if it failed. */
export async function readScan(
  picture: File,
  language: Language,
  key: string,
): Promise<Block[] | null> {
  const until = AbortSignal.timeout(patience);
  const call = async <T>(path: string, body?: FormData): Promise<T> => {
    const response = await fetch(`${api}/${path}`, {
      method: body ? "POST" : "GET",
      headers: { "api-subscription-key": key },
      body,
      cache: "no-store",
      signal: until,
    });
    if (!response.ok) throw new Error(`answered ${response.status}`);
    return response.json();
  };

  try {
    const form = new FormData();
    form.set("file", picture, "page.jpg");
    form.set("language", `${language}-IN`);
    form.set("output_format", "json");
    const job = await call<{ job_id: string }>("parse", form);
    const path = encodeURIComponent(job.job_id);

    for (;;) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const { status } = await call<{ status: string }>(`${path}/status`);
      if (status === "failed" || status === "rejected")
        throw new Error(`job ${status}`);
      if (status === "completed" || status === "partially_completed") break;
    }

    const { documents = [] } = await call<Results>(`${path}/results`);
    return documents
      .flatMap(({ pages = [] }) => pages)
      .flatMap(({ blocks = [] }) =>
        blocks.toSorted(
          (a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0),
        ),
      )
      .map(({ layout_tag = "paragraph", text = "" }) => ({
        tag: layout_tag,
        text,
      }));
  } catch (error) {
    console.error("Sarvam Document AI failed:", (error as Error).message);
    return null;
  }
}
