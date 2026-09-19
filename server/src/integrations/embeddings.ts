// OpenAI embeddings — used only to vectorise episodic text for Atlas hop 4
// (SPONSORS tier 2: "a different model to grade than to write is defensible").
// Optional: without a key, the episodic store degrades to substring match.
const MODEL = process.env.OPENAI_EMBED_MODEL || 'text-embedding-3-small';

export function embeddingsLive(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

export async function embed(text: string): Promise<number[]> {
  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY!}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ model: MODEL, input: text }),
  });
  if (!res.ok) throw new Error(`OpenAI embeddings ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = (await res.json()) as { data: { embedding: number[] }[] };
  return json.data[0].embedding;
}
