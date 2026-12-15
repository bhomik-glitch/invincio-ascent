// Photos and PDFs are picked up from src/assets/written/<exam>/ — see the README there.
const photos = import.meta.glob("../assets/written/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const pdfs = import.meta.glob("../assets/written/*/*.{pdf,PDF}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const filesFor = (files: Record<string, string>, folder: string) =>
  Object.entries(files)
    .filter(([path]) => path.includes(`/written/${folder}/`))
    .map(([path, url]) => ({ url, label: path.split("/").pop()!.replace(/\.\w+$/, "") }));

// Shown after everyone else (low-res source photo).
const LAST = ["Aarnav Malhan"];

export const writtenExams = [
  { id: "nda", label: "NDA Written Cleared" },
].map((exam) => ({
  ...exam,
  students: filesFor(photos, exam.id).map(({ url, label }) => {
    const [name, ...info] = label.split(" - ");
    return { name, info: info.join(" - "), image: url };
  }).sort((a, b) => Number(LAST.includes(a.name)) - Number(LAST.includes(b.name))),
  pdfs: filesFor(pdfs, exam.id),
}));
