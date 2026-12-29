import "server-only";

// Every call spends the credits of SARVAM_API_KEY, so check who is asking
// before you call these.

async function callSarvam<T>(
  path: string,
  body: FormData | object,
  seconds: number,
): Promise<T | null> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) {
    console.error("SARVAM_API_KEY is missing.");
    return null;
  }
  const form = body instanceof FormData;
  try {
    const response = await fetch(`https://api.sarvam.ai/${path}`, {
      method: "POST",
      headers: {
        "api-subscription-key": key,
        ...(form ? {} : { "Content-Type": "application/json" }),
      },
      body: form ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(seconds * 1000),
    });
    if (response.ok) return (await response.json()) as T;
    console.error(`Sarvam ${path} failed:`, response.status);
  } catch {
    console.error(`Sarvam ${path} could not be reached.`);
  }
  return null;
}

/** Voice to text, in the language spoken. Up to 30 seconds. Null if it failed. */
export async function transcribe(audio: File): Promise<string | null> {
  // Sarvam wants the plain type, without ";codecs=…".
  const type = audio.type.split(";")[0];
  const body = new FormData();
  body.set("file", new File([audio], `talk.${type.split("/")[1] || "webm"}`, { type }));
  body.set("model", "saaras:v4");
  body.set("mode", "transcribe");
  body.set("language_code", "unknown");
  const result = await callSarvam<{
    transcript?: string;
    language_probability?: number | null;
  }>("speech-to-text", body, 9);
  // From silence it makes up a word, but then it is not sure of the language:
  // about 0.15, where real speech gets 1.
  if ((result?.language_probability ?? 1) < 0.5) return "";
  return result && (result.transcript ?? "").trim();
}

/** English to another language. Null if it failed. */
export async function translate(text: string, to: string): Promise<string | null> {
  const result = await callSarvam<{ translated_text?: string }>(
    "translate",
    {
      input: text,
      source_language_code: "en-IN",
      target_language_code: `${to}-IN`,
      model: "sarvam-translate:v1",
    },
    9,
  );
  return result?.translated_text?.trim() || null;
}

/** Asks the AI for an answer in the shape of a JSON schema. Null if it failed. */
export async function askAI<T>(
  rules: string,
  question: string,
  schema: object,
  /** Near 0 gives the same answer each time. Near 1 gives variety. */
  temperature = 0,
  /** Now and then it never stops writing. A lower limit makes that cheaper. */
  maxTokens = 4000,
  again = true,
): Promise<T | null> {
  const result = await callSarvam<{
    choices?: { finish_reason?: string; message?: { content?: string } }[];
  }>(
    "v2/chat/completions",
    {
      model: "sarvam-105b",
      messages: [
        { role: "system", content: rules },
        { role: "user", content: question },
      ],
      reasoning_effort: "low",
      temperature,
      max_tokens: maxTokens,
      response_format: {
        type: "json_schema",
        json_schema: { name: "answer", strict: true, schema },
      },
    },
    40,
  );
  try {
    return JSON.parse(result?.choices?.[0]?.message?.content ?? "") as T;
  } catch {
    if (!result) return null;
    console.error("Sarvam's answer was not JSON:", result.choices?.[0]?.finish_reason);
    // It got lost in the same words, so a little variety helps the second time.
    return again ? askAI(rules, question, schema, Math.max(temperature, 0.4), maxTokens, false) : null;
  }
}
