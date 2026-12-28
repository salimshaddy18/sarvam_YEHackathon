"""Turn the EPUBs in public/downloads into the texts in content/books.

Run from the project folder: python3 scripts/build_texts.py

Each book becomes one JSON file: { paragraphs, chapters, pages }.
Comments and notes point at paragraph numbers, so once people have commented,
do not change how paragraphs are split.
"""

import html.parser
import json
import pathlib
import posixpath
import re
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORDS_PER_PAGE = 275

# Where the story starts (the first heading that matches). Contents lists,
# prefaces by other people and publishers' adverts are left out.
START = {
    "alice-in-wonderland": r"CHAPTER I\.",
    "anne-of-green-gables": r"CHAPTER I\.",
    "around-the-world": r"CHAPTER I\.",
    "call-of-the-wild": r"Chapter I\.",
    "christmas-carol": r"STAVE ONE",
    "crescent-moon": r"THE HOME$",
    "doctor-moreau": r"INTRODUCTION\.",
    "dorian-gray": r"THE PREFACE",
    "dracula": r"CHAPTER I\b",
    "emma": r"VOLUME I$",
    "frankenstein": r"Letter 1",
    "gitanjali": r"1\.$",
    "golden-threshold": r"FOLK SONGS$",
    "great-expectations": r"Chapter I\.",
    "home-and-the-world": r"Chapter One",
    "hound-of-the-baskervilles": r"Chapter 1\.",
    "hungry-stones": r"THE HUNGRY STONES$",
    "indian-fairy-tales": r"The Lion and the Crane$",
    "invisible-man": r"CHAPTER I\.",
    "jane-eyre": r"CHAPTER I$",
    "jekyll-and-hyde": r"STORY OF THE DOOR$",
    "jungle-book": r"Mowgli’s Brothers",
    "kim": r"CHAPTER I$",
    "little-women": r"I\. Playing Pilgrims",
    "looking-glass": r"CHAPTER I\.",
    "moby-dick": r"CHAPTER 1\.",
    "moonstone": r"PROLOGUE$",
    "peter-pan": r"Chapter I\.",
    "phantom-of-the-opera": r"Prologue$",
    "pride-and-prejudice": r"Chapter I\.",
    "ramayana": r"Invocation",
    "secret-garden": r"CHAPTER I\.",
    "shakuntala": r"PROLOGUE$",
    "sherlock-holmes": r"I\.\s+A SCANDAL",
    "tale-of-two-cities": r"Book the First",
    "the-prophet": r"THE PROPHET$",
    "time-machine": r"I\.\s+Introduction",
    "tom-sawyer": r"CHAPTER I$",
    "treasure-island": r"PART ONE",
    "twenty-thousand-leagues": r"PART ONE",
    "twenty-two-goblins": r"INTRODUCTION$",
    "war-of-the-worlds": r"BOOK ONE",
    "wizard-of-oz": r"Chapter I\b",
    "wuthering-heights": r"CHAPTER I$",
}
STOP = {
    "dracula": r"THE END$|There’s More to Follow",
    "emma": r"FINIS$",
    "golden-threshold": r"\[end\]",
    "home-and-the-world": r"The Home and the World",
    "hound-of-the-baskervilles": r"THE END$",
    "indian-fairy-tales": r"(?i)NOTES AND REFERENCES",
    "little-women": r"The Works of Louisa",
    "looking-glass": r"THE END$",
    "phantom-of-the-opera": r"The Paris Opera House$",
    "pride-and-prejudice": r"CHISWICK PRESS",
    "ramayana": r"APPENDIX",
    "shakuntala": r"THE STORY OF SHAKUNTALA|CONTENTS$",
}
# These mark their chapters with smaller headings than the others do.
SMALL_CHAPTERS = {
    "golden-threshold": {"h3", "h4"},
    "moonstone": {"h3"},
    "twenty-two-goblins": {"h3"},
}

BLOCKS = set(
    "p div h1 h2 h3 h4 h5 h6 li blockquote td tr table section pre dt dd hr ul"
    " ol figure figcaption body center".split()
)
VOID = {"br", "img", "hr", "meta", "link", "input", "col"}
SKIP = re.compile(
    r"\b(pagenum|pageno|pg-boilerplate|pgheader|pg-header|pg-footer|toc"
    r"|x-ebookmaker-pageno|fnanchor|noteref|footnotes?|caption|fig|illus)\b",
    re.I,
)
# Little Women prints its captions and every chapter title a second time.
SKIP_ALSO = {"little-women": re.compile(r"\b(figcenter|figleft|figright|h2a?)\b")}
ROMAN = re.compile(r"[IVXL]+\.?$")


class Reader(html.parser.HTMLParser):
    """Collects (tag, text, group) for every block. A group is one verse."""

    def __init__(self, skip_also=None):
        super().__init__(convert_charrefs=True)
        self.skip_also = skip_also
        self.out, self.text, self.stack = [], [], []
        self.skipping = self.group = 0

    def flush(self):
        text = "".join(self.text)
        # Where a note number was dropped, keep the words around it apart.
        text = re.sub(r"(?<=[,;:.!?])\x01+(?=\w)", " ", text).replace("\x01", "")
        text = re.sub(r"[ \t\r\n\xa0]+", " ", text)
        text = re.sub(r" *\x00 *", "\n", text)
        text = re.sub(r"\n{2,}", "\n", text).strip()
        self.text = []
        if not text:
            return
        tags = [tag for tag, _, _ in self.stack]
        heading = next((t for t in reversed(tags) if re.match(r"h[1-6]$", t)), "p")
        verse = any("tei-lg" in css for _, css, _ in self.stack)
        self.out.append((heading, text, self.group if verse else None))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        css = " ".join(filter(None, [attrs.get("class"), attrs.get("id")]))
        if tag in BLOCKS:
            self.flush()
        if tag == "br":
            self.text.append("\x00")
        if tag in VOID:
            return
        if "tei-lg" in css:
            self.group += 1
        skip = tag in {"style", "script", "title", "sup"} or bool(
            SKIP.search(css) or (self.skip_also and self.skip_also.search(css))
        )
        self.stack.append((tag, css, skip))
        self.skipping += skip
        if skip:
            self.text.append("\x01")

    def handle_endtag(self, tag):
        if tag in BLOCKS:
            self.flush()
        if tag in VOID or all(open_tag != tag for open_tag, _, _ in self.stack):
            return
        while self.stack:
            open_tag, _, skip = self.stack.pop()
            self.skipping -= skip
            if open_tag == tag:
                break

    def handle_data(self, data):
        if not self.skipping:
            self.text.append(data)


def read_blocks(path, skip_also=None):
    book = zipfile.ZipFile(path)
    package = next(n for n in book.namelist() if n.endswith(".opf"))
    xml = book.read(package).decode()
    files = {}
    for item in re.findall(r"<item\b[^>]*>", xml):
        key = re.search(r'\bid="([^"]+)"', item)[1]
        files[key] = re.search(r'href="([^"]+)"', item)[1]
    blocks = []
    for key in re.findall(r'<itemref\b[^>]*idref="([^"]+)"', xml):
        name = posixpath.join(posixpath.dirname(package), files[key])
        if not re.search(r"html?$", name) or re.search(r"toc|wrap", name):
            continue
        reader = Reader(skip_also)
        reader.feed(book.read(name).decode())
        reader.flush()
        blocks += reader.out
    return blocks


def is_noise(text):
    return bool(
        re.match(r"[\[{]?(pg )?\d+[\]}]?$", text)
        or re.match(r"\[?Illustration", text)
        or re.match(r"(THE END|FINIS)\.?$", text, re.I)
        or not re.search(r"\w", text)
    )


def join_verse(blocks):
    """The Ramayana has one block per line. Rebuild short stanzas."""
    out, lines, last = [], [], None

    def close():
        if lines:
            out.append(("p", "\n".join(lines), None))
            lines.clear()

    for tag, text, group in blocks:
        if is_noise(text):
            continue
        if group is None:
            close()
            out.append((tag, text, None))
            continue
        if last is not None and group != last and len(lines) >= 4:
            close()
        last = group
        lines.append(text)
        ended = re.search(r"[.!?][”’\"')]*$", text)
        if (len(lines) >= 4 and ended) or len(lines) >= 12:
            close()
    close()
    return out


def join_first_letters(blocks):
    """Each tale starts with a picture of its first letter, as its own block."""
    out, first = [], ""
    for tag, text, group in blocks:
        if tag == "p" and re.match(r"([A-Z]|In)$", text):
            alone = text == "In" or text == "A"
            first = text + (" " if alone else "")
            continue
        if first == "A " and re.match(r"(s|t) ", text):
            first = "A"
        out.append((tag, first + text, group))
        first = ""
    return out


def mark_chapters(slug, blocks):
    """Yields (kind, text), where kind is chapter, heading or text."""
    if slug == "the-prophet":
        yield from mark_prophet(blocks)
        return
    for tag, text, _ in blocks:
        kind = "text"
        if slug == "shakuntala":
            if re.match(r"(ACT [IVX]+|PROLOGUE)\b", text):
                kind = "chapter"
            elif re.match(r"SCENE [IVX]+", text):
                kind = "heading"
            elif text.isupper() and len(text) < 60 and "\n" not in text:
                kind = "heading"
            scene = re.search(r"\s+(SCENE I)$", text)
            if kind == "chapter" and scene:
                yield kind, text[: scene.start()]
                kind, text = "heading", scene[1]
        elif slug == "home-and-the-world":
            if text.startswith("Chapter "):
                kind = "chapter"
            elif tag != "p" or re.match(r"\w+'s Story$", text):
                kind = "heading"
            elif re.match(r"\d+\. ", text):
                continue  # The footnotes at the end of each chapter.
            text = re.sub(r"\s*\[\d+\]", "", text)
        elif slug == "doctor-moreau" and re.match(
            r"The Island of Doctor Moreau$|\(The Story written", text
        ):
            continue  # The title again, after the introduction.
        elif slug == "crescent-moon" and text.startswith("["):
            continue  # Captions of pictures that are not in our text.
        elif slug == "golden-threshold" and tag == "h5":
            # Most are the first line of a verse, set in capitals.
            kind = "chapter" if text.startswith("ODE TO") else "text"
        elif tag in SMALL_CHAPTERS.get(slug, {"h1", "h2"}) and not (
            ROMAN.match(text) and slug != "gitanjali"
        ):
            kind = "chapter"
        elif tag != "p" or (slug == "hungry-stones" and ROMAN.match(text)):
            kind = "heading"
        yield kind, text


def mark_prophet(blocks):
    """Its chapters have no headings, only a question from the crowd."""
    texts = [text for _, text, _ in blocks]
    first = max(i for i, text in enumerate(texts) if text == "THE PROPHET")
    titles = texts[texts.index("CONTENTS") + 1 : first]
    starts, at = {first + 1: titles[0]}, first + 2
    for title in titles[1:]:
        topic = title.removeprefix("On ").split(" and ")[0]
        topic = {"The Farewell": "it was evening"}.get(topic, topic)
        asked = re.compile(
            rf"(Then|And)\b.*\b(said|saying)\b.*\b{topic}|And now {topic}", re.S
        )
        while not (asked.match(texts[at]) and len(texts[at]) < 260):
            at += 1
        starts[at] = title
        at += 1
    for i in range(first + 1, len(texts)):
        if i in starts:
            yield "chapter", starts[i]
        yield "text", texts[i]


def tidy_title(text):
    text = re.sub(r"^(Chapter [IVXL]+) (?=\S)", r"\1\n", text.strip())
    return re.sub(r"\.?\s*\n\s*", " · ", text).strip(" .")


def build(slug):
    blocks = read_blocks(
        ROOT / f"public/downloads/{slug}.epub", SKIP_ALSO.get(slug)
    )
    if slug == "indian-fairy-tales":
        blocks = join_first_letters(blocks)
    if slug == "ramayana":
        blocks = join_verse(blocks)
    if slug != "the-prophet":
        start = next(
            i
            for i, (tag, text, _) in enumerate(blocks)
            if re.match(START[slug], text) and (tag not in {"p", "h5"} or slug == "shakuntala")
        )
        blocks = blocks[start:]
        if slug in STOP:
            blocks = blocks[
                : next(i for i, b in enumerate(blocks) if re.match(STOP[slug], b[1]))
            ]

    paragraphs, chapters, part = [], [], None
    for kind, text in mark_chapters(slug, blocks):
        named = slug in {"gitanjali", "crescent-moon"} and kind == "chapter"
        if is_noise(text) and not named:
            continue
        empty = bool(chapters) and chapters[-1]["start"] == len(paragraphs)
        if kind == "chapter":
            if empty:  # "Part One" stands right before its first chapter.
                part = chapters.pop()["title"]
            chapters.append({"title": tidy_title(text), "start": len(paragraphs)})
            if part:
                chapters[-1]["part"] = part
        elif empty and (
            (slug == "christmas-carol" and kind == "heading")
            or (slug == "shakuntala" and kind == "heading" and "\n" not in text
                and "BENEDICTION" not in text and "·" not in chapters[-1]["title"])
        ):
            chapters[-1]["title"] += " · " + tidy_title(text)
        elif kind == "heading":
            if slug == "christmas-carol":
                continue  # Captions of pictures that are not in our text.
            paragraphs.append({"heading": text})
        else:
            paragraphs.append(text)

    # A page holds whole paragraphs, and every chapter starts on a new page.
    starts = {chapter["start"] for chapter in chapters}
    pages, count, words = [], 0, 0
    for i, paragraph in enumerate(paragraphs):
        text = paragraph if isinstance(paragraph, str) else paragraph["heading"]
        size = len(text.split())
        words += size
        if i in starts or count + size > WORDS_PER_PAGE:
            pages.append(i)
            count = 0
        count += size

    book = {"chapters": chapters, "pages": pages, "paragraphs": paragraphs}
    (ROOT / f"content/books/{slug}.json").write_text(
        json.dumps(book, ensure_ascii=False, indent=0) + "\n"
    )
    return {"words": words, "pages": len(pages)}


if __name__ == "__main__":
    sizes = {slug: build(slug) for slug in sorted(START)}
    (ROOT / "lib/books/sizes.json").write_text(json.dumps(sizes, indent=2) + "\n")
    for slug, size in sizes.items():
        print(f"{slug}: {size['pages']} pages, {size['words']} words")
