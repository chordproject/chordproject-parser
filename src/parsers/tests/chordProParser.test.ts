import { Lyrics, LyricsType, Tabs } from "../../models/sections";
import { TimeSignature } from "../../models";
import { ChordProParser } from "../../parsers";

test("parse chordpro", () => {
    const cp = new ChordProParser();
    const song = cp.parse(sheet);
    expect(song.albums[0]).toEqual("Chordpro");
    expect(song.arrangers[0]).toEqual("Ben");
    expect(song.artists[0]).toEqual("Paul Baloche");
    expect(song.capo).toEqual(4);
    expect(song.composers[0]).toEqual("Bill");
    expect(song.copyright).toEqual("2014 Shitting Bull Inc.");
    expect(song.duration).toEqual(4 * 60 + 32);
    expect(song.key?.toString()).toEqual("Am");
    expect(song.lyricists[0]).toEqual("John");
    expect(song.tempo).toEqual(120);
    expect(song.time).toEqual(<TimeSignature>{ topNumber: 6, bottomNumber: 8 });
    expect(song.title).toEqual("Praise Adonai");
    expect(song.subtitle).toEqual("ChordProject parser demo");
    expect(song.year).toEqual(2000);

    const tabSection = <Tabs>song.sections.find((f: any) => f instanceof Tabs);
    expect(tabSection?.lines.length).toEqual(6);
    expect(tabSection?.value).toBeNull();

    const chorusSection = <Lyrics>song.sections.find((f: any) => f instanceof Lyrics && f.type === LyricsType.Chorus);
    expect(chorusSection?.lines.length).toEqual(7);
    expect(chorusSection?.value).toEqual("Chorus 1");

    const uniqueChords = song.getUniqueChords();
    expect(uniqueChords.length).toEqual(10);
});

const sheet = `


{title: Praise Adonai}
{subtitle: ChordProject parser demo}
{artist: Paul Baloche}
{album: Chordpro}
{arranger: Ben}
{composer: Bill}
{lyricist: John}
{copyright: 2014 Shitting Bull Inc.}
{duration: 4:32}
{tempo: 120}
{time: 6/8}
{year: 2000}
{key: Am}
{capo: 4}

{sot}
E|-----2---2-----|-------3-3---
B|---3---3---3---|-----0-------
G|-2-------------|---0---------
D|---------------|---0---------
A|---------------|-2-----------
E|---------------|-------------
{eot}

{c:Verse 1}
[Am]Who is like [Bb11]Him,
The Lion and the [C#m]Lamb
Seated on the [Gm]throne    [E7]
[Am]Mountains bow [F]down
Every ocean [C]roars
To the Lord of [G]hosts  

{start_of_chorus: Chorus 1}
[F]Praise Ado[Am]nai
From the [G]rising of the sun
'Till the [Dm7]end of every [F]day[G]
[F]Praise Ado[Am]nai
All the [G]nations of the earth
All the [Dm7] Angels and the [F]Saints
[G]Sing [Bbsus2]praise
{end_of_chorus}

`.substring(1);

// Regression test: {meta: ...} tags used to fall through into start_of_block parsing
// (missing `break` in ChordProParser.parseTag's switch), silently injecting a bogus
// "Custom" lyrics section and splitting the surrounding verse in two.
test("parse custom meta tag without corrupting section structure", () => {
    const cp = new ChordProParser();
    const song = cp.parse(metaSheet);

    expect(song.customMetadatas).toContainEqual(["guitarist", "Ritchie Blackmore"]);

    const customSections = song.sections.filter(
        (s: any) => s instanceof Lyrics && s.type === LyricsType.Custom
    );
    expect(customSections.length).toEqual(0);

    const verseSection = <Lyrics>song.sections.find((f: any) => f instanceof Lyrics && f.type === LyricsType.Verse);
    expect(verseSection?.lines.length).toEqual(2);
});

test("warnings carry a stable code and interpolation params, not just an English message", () => {
    const cp = new ChordProParser();
    cp.parse(`{not a real tag}\n`);

    expect(cp.warnings).toHaveLength(1);
    expect(cp.warnings[0].code).toEqual("unknown_or_malformed_tag");
    expect(cp.warnings[0].params).toEqual({});
});

// Regression test: blank lines left between the metadata directives and an explicit
// {start_of_chorus}/{start_of_verse} used to be saved as their own "phantom" section (only
// EmptyLine entries, no real content), which counted as the song's first section - pushing
// the real chorus/verse down to "second section" and giving it a full top margin instead of
// being flush with the top like an actual first section should be.
test("does not create a phantom section from blank lines before the first start_of block", () => {
    const cp = new ChordProParser();
    const song = cp.parse(
        `
{title: Me gozare}
{key: B}


{start_of_chorus}
[Em]Me gozare, me alegrare,
{end_of_chorus}
`.substring(1)
    );

    expect(song.sections).toHaveLength(1);
    expect(song.sections[0]).toBeInstanceOf(Lyrics);
    expect((song.sections[0] as Lyrics).type).toEqual(LyricsType.Chorus);
});

const metaSheet = `
{title: Test Song}
{key: C}

{start_of_verse}
[C]Line one
{meta: guitarist Ritchie Blackmore}
[G]Line two
{end_of_verse}
`.substring(1);

describe("reusing a parser instance", () => {
    test("returns a fresh song and fresh warnings on each parse", () => {
        const cp = new ChordProParser();
        const first = cp.parse(`{title: First}\n{capo: x}\n[C]Hello\n`);
        const firstWarnings = cp.warnings;
        expect(firstWarnings.map((w) => w.code)).toEqual(["capo_metadata_invalid"]);

        const second = cp.parse(`{title: Second}\n[G]World\n`);
        expect(second).not.toBe(first);
        expect(second.title).toEqual("Second");
        expect(second.sections).toHaveLength(1);
        expect(second.rawContent).toEqual(`{title: Second}\n[G]World\n`);
        expect(cp.warnings).toHaveLength(0);
        expect(first.title).toEqual("First");
        expect(first.sections).toHaveLength(1);
        expect(firstWarnings).toHaveLength(1);
    });

    test("does not leak an open section or line index into the next parse", () => {
        const cp = new ChordProParser();
        cp.parse(`{start_of_chorus}\n[C]Unclosed\n`);
        cp.parse(`\n{bad tag}\n`);
        expect(cp.warnings.map((w) => [w.code, w.lineNumber])).toEqual([["unknown_or_malformed_tag", 2]]);
    });

    test("an empty sheet after a real one only reports the empty sheet", () => {
        const cp = new ChordProParser();
        cp.parse(`{capo: x}\n`);
        const song = cp.parse("  \n\n");
        expect(song.sections).toHaveLength(0);
        expect(cp.warnings.map((w) => w.code)).toEqual(["empty_sheet"]);
    });
});

test("warning line numbers account for leading blank lines", () => {
    const cp = new ChordProParser();
    cp.parse(`\n\n{capo: x}\n`);
    expect(cp.warnings).toHaveLength(1);
    expect(cp.warnings[0].lineNumber).toEqual(3);
});

test("parses CRLF input like LF input", () => {
    const lf = new ChordProParser().parse(sheet);
    const cp = new ChordProParser();
    const crlf = cp.parse(sheet.replace(/\n/g, "\r\n"));
    expect(cp.warnings).toHaveLength(0);
    expect(crlf.title).toEqual(lf.title);
    expect(crlf.duration).toEqual(lf.duration);
    expect(crlf.sections.length).toEqual(lf.sections.length);
    expect(crlf.sections.map((s) => s.lines.length)).toEqual(lf.sections.map((s) => s.lines.length));
    expect(crlf.getUniqueChords().length).toEqual(lf.getUniqueChords().length);
});

describe("numeric metadata validation", () => {
    const parse = (directive: string) => {
        const cp = new ChordProParser();
        const song = cp.parse(`${directive}\n`);
        return { song, codes: cp.warnings.map((w) => w.code) };
    };

    test.each(["5junk", "-1", "25", "1.5", "abc"])("rejects capo '%s'", (value) => {
        const { song, codes } = parse(`{capo: ${value}}`);
        expect(song.capo).toEqual(0);
        expect(codes).toEqual(["capo_metadata_invalid"]);
    });

    test.each([["0", 0], ["24", 24], ["3", 3]])("accepts capo '%s'", (value, expected) => {
        const { song, codes } = parse(`{capo: ${value}}`);
        expect(song.capo).toEqual(expected);
        expect(codes).toEqual([]);
    });

    test.each(["120bpm", "-90", "0", "100000", "fast"])("rejects tempo '%s'", (value) => {
        const { song, codes } = parse(`{tempo: ${value}}`);
        expect(song.tempo).toBeNull();
        expect(codes).toEqual(["tempo_metadata_invalid"]);
    });

    test.each([["120", 120], ["92.5", 92.5]])("accepts tempo '%s'", (value, expected) => {
        const { song, codes } = parse(`{tempo: ${value}}`);
        expect(song.tempo).toEqual(expected);
        expect(codes).toEqual([]);
    });

    test.each(["3:75", "4m", "-30", "1:2:3"])("rejects duration '%s'", (value) => {
        const { song, codes } = parse(`{duration: ${value}}`);
        expect(song.duration).toBeNull();
        expect(codes).toEqual(["duration_metadata_invalid"]);
    });

    test("accepts a duration in seconds without a time format warning", () => {
        const { song, codes } = parse(`{duration: 272}`);
        expect(song.duration).toEqual(272);
        expect(codes).toEqual([]);
    });

    test.each([["4:32", 272], ["04:05", 245], ["0:59", 59]])("accepts mm:ss duration '%s'", (value, expected) => {
        const { song, codes } = parse(`{duration: ${value}}`);
        expect(song.duration).toEqual(expected);
        expect(codes).toEqual([]);
    });
});

test("tab lines must start with a letter string name", () => {
    const cp = new ChordProParser();
    cp.parse(`{sot}\ne|-0-\nB|-1-\n_|-2-\n^|-3-\n[|-4-\n{eot}\n`);
    expect(cp.warnings.map((w) => [w.code, w.lineNumber])).toEqual([
        ["invalid_tabs_line", 4],
        ["invalid_tabs_line", 5],
        ["invalid_tabs_line", 6],
    ]);
});

describe("section block edge cases", () => {
    test("nested start_of block closes the outer section with a warning", () => {
        const cp = new ChordProParser();
        const song = cp.parse(`{start_of_verse}\n[C]Verse\n{start_of_chorus}\n[G]Chorus\n{end_of_chorus}\n{end_of_verse}\n`);
        expect(song.sections.map((s) => (s as Lyrics).type)).toEqual([LyricsType.Verse, LyricsType.Chorus]);
        expect(cp.warnings.map((w) => [w.code, w.lineNumber])).toEqual([
            ["section_not_closed", 3],
            ["end_of_section_useless", 6],
        ]);
    });

    test("mismatched end_of block still closes the section with a warning", () => {
        const cp = new ChordProParser();
        const song = cp.parse(`{start_of_verse}\n[C]Verse\n{end_of_chorus}\n[G]After\n`);
        expect(song.sections).toHaveLength(2);
        expect((song.sections[0] as Lyrics).type).toEqual(LyricsType.Verse);
        expect(song.sections[0].lines).toHaveLength(1);
        expect(cp.warnings.map((w) => w.code)).toEqual(["end_of_section_mismatch"]);
    });

    test("unclosed block is completed at the end of the sheet", () => {
        const cp = new ChordProParser();
        const song = cp.parse(`{start_of_chorus}\n[C]Unclosed\n`);
        expect(song.sections).toHaveLength(1);
        expect((song.sections[0] as Lyrics).type).toEqual(LyricsType.Chorus);
        expect(cp.warnings).toHaveLength(0);
    });

    test("unclosed tab block does not crash", () => {
        const cp = new ChordProParser();
        const song = cp.parse(`{sot}\nE|-0-\n`);
        expect(song.sections).toHaveLength(1);
        expect(song.sections[0]).toBeInstanceOf(Tabs);
        // the trailing blank line is still inside the open tab block
        expect(cp.warnings.map((w) => [w.code, w.lineNumber])).toEqual([["tabs_section_only_tabs_lines", 3]]);
    });
});
