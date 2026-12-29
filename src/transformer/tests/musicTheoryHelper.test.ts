import { MusicTheoryHelper } from "../MusicTheoryHelper";

test.each([
    ["C", ["C", "E", "G"]],
    ["Cm", ["C", "Eb", "G"]],
    ["G#m6", ["G#", "B", "D#", "E#"]],
    ["Bbmaj7", ["Bb", "D", "F", "A"]],
    ["C#dim7", ["C#", "E", "G", "Bb"]],
    ["Faug", ["F", "A", "C#"]],
    ["Dsus4", ["D", "G", "A"]],
    ["E7b9", ["E", "G#", "B", "D", "F"]],
    ["Gbmaj9", ["Gb", "Bb", "Db", "F", "Ab"]],
    ["C#m11", ["C#", "E", "G#", "B", "D#", "F#"]],
    ["B#maj7", ["B#", "D##", "F##", "A##"]],
    ["Cadd9", ["C", "E", "G", "D"]],
    ["Cmadd9", ["C", "Eb", "G", "D"]],
    ["Cadd11", ["C", "E", "G", "F"]],
    ["Cmadd11", ["C", "Eb", "G", "F"]],
    ["Cadd13", ["C", "E", "G", "A"]],
    ["C69", ["C", "E", "G", "A", "D"]],
    ["Cm69", ["C", "Eb", "G", "A", "D"]],
    ["C(add9)", ["C", "E", "G", "D"]],
    ["Csus4add9", ["C", "F", "G", "D"]],
    ["C7add11", ["C", "E", "G", "Bb", "F"]],
    ["Cmaj7add13", ["C", "E", "G", "B", "A"]],
    ["C69/G", ["C", "E", "G", "A", "D"]],
    ["C69/F", ["C", "E", "G", "A", "D", "F"]],
    ["C9", ["C", "E", "G", "Bb", "D"]],
    ["C13b9", ["C", "E", "G", "Bb", "Db", "F", "A"]],
])("spells %s by diatonic chord degree", (name, expected) => {
    expect(MusicTheoryHelper.getChordTones(name as string)).toEqual(expected);
});

test("returns no tones for an invalid chord", () => {
    expect(MusicTheoryHelper.getChordTones("not-a-chord")).toEqual([]);
});