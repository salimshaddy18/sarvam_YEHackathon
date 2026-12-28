// node scripts/check-quizzes.mjs: every question is complete, in the right
// script and not too long, and every line really is in the book.
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { quizzes } from "../lib/battle/quizzes.ts";
import { quizBooks } from "../lib/battle/shared.ts";

const scripts = { hi: /\p{Script=Devanagari}/u, mr: /\p{Script=Devanagari}/u, ta: /\p{Script=Tamil}/u };
const check = (texts, longest) => {
  for (const [language, text] of Object.entries(texts)) {
    assert(text?.trim() && text.length <= longest, `${language}: ${text} (${text?.length})`);
    const script = scripts[language];
    assert(!script || (script.test(text) && !/[a-z]/i.test(text)), `${language} script: ${text}`);
  }
};
const plain = (text) => text.toLowerCase().replace(/[^\p{L}]+/gu, " ").trim();

assert.deepEqual(Object.keys(quizzes).toSorted(), [...quizBooks].toSorted());
for (const [slug, { facts, cast, lines }] of Object.entries(quizzes)) {
  assert(facts.length >= 5 && lines.length >= 3 && cast.length >= 4, slug);
  for (const { text, right, wrong } of facts) {
    assert.equal(wrong.length, 3, text.en);
    check(text, 110);
    for (const option of [right, ...wrong]) check(option, 48);
    for (const language of ["en", "hi", "mr", "ta"])
      assert.equal(new Set([right, ...wrong].map((one) => one[language])).size, 4, `${text.en} (${language})`);
  }
  cast.forEach((name) => check(name, 48));
  const book = JSON.parse(readFileSync(`content/books/${slug}.json`, "utf8"));
  // Without the "said Mary" in the middle of a line.
  const words = plain(book.paragraphs.map((one) => (typeof one === "string" ? one : one.heading)).join(" ").replace(/”[^“”]{1,120}“/g, " "));
  for (const { text, by } of lines) {
    check(text, 200);
    assert(cast[by], text.en);
    assert(words.includes(plain(text.en)), `Not in ${slug}: ${text.en}`);
  }
}
console.log("All quizzes are fine.");
