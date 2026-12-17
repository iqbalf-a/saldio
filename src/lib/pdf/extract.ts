/**
 * Ekstraksi teks PDF dengan pdfjs-dist, diproses sepenuhnya di perangkat.
 *
 * pdfjs membutuhkan API DOM (DOMMatrix, worker) sehingga hanya andal di web.
 * Di Android/iOS ekstraksi tetap dicoba, dan kegagalan ditangani sebagai
 * error yang ramah di layar impor.
 */

export interface ExtractedPdf {
  lines: string[];
  pageCount: number;
}

/** PDF terkunci: butuh password, atau password yang diberikan salah. */
export class PdfPasswordError extends Error {
  constructor(public readonly wrongPassword: boolean) {
    super(wrongPassword ? "Password PDF salah" : "PDF membutuhkan password");
    this.name = "PdfPasswordError";
  }
}

export async function extractPdfLines(uri: string, password?: string): Promise<ExtractedPdf> {
  const pdfjs = await import("pdfjs-dist");
  if (typeof pdfjs.GlobalWorkerOptions !== "undefined") {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
  }

  const res = await fetch(uri);
  const data = await res.arrayBuffer();
  const loadingTask = pdfjs.getDocument({
    data,
    password,
    // Beberapa e-statement (mis. Neo Bank) memakai 14 font standar PDF yang
    // harus dimuat terpisah — tanpa ini ekstraksi teks bisa menggantung.
    standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/standard_fonts/`,
  });
  let doc: Awaited<typeof loadingTask.promise>;
  try {
    doc = await loadingTask.promise;
  } catch (e) {
    if ((e as Error)?.name === "PasswordException") {
      throw new PdfPasswordError(!!password);
    }
    throw e;
  }

  const lines: string[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();

    const items = (content.items as Array<{ str: string; transform: number[] }>)
      .filter((item) => item.str && item.str.trim())
      .map((item) => ({ x: item.transform[4], y: item.transform[5], str: item.str }));
    lines.push(...groupIntoLines(items));
  }
  const pageCount = doc.numPages;
  await loadingTask.destroy();
  return { lines, pageCount };
}

export interface PositionedText {
  x: number;
  /** Koordinat PDF: makin besar makin ke atas halaman. */
  y: number;
  str: string;
}

/** Selisih Y maksimum (satuan PDF) agar dua potongan teks dianggap satu baris. */
const LINE_TOLERANCE = 2.5;

/**
 * Susun potongan teks satu halaman menjadi baris, atas ke bawah lalu kiri ke
 * kanan. Potongan dikelompokkan berdasarkan kedekatan Y, bukan pembulatan ke
 * kelipatan tetap: pembulatan bisa membelah satu baris visual menjadi dua
 * (mis. y=100,4 dan y=101,6 jatuh ke "ember" berbeda), sehingga tanggal dan
 * nominal satu transaksi terpisah dan parser salah memasangkan tanggal.
 */
export function groupIntoLines(items: PositionedText[]): string[] {
  const sorted = [...items].sort((a, b) => b.y - a.y);
  const rows: { y: number; items: PositionedText[] }[] = [];
  for (const item of sorted) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row.y - item.y) <= LINE_TOLERANCE) {
      row.items.push(item);
    } else {
      rows.push({ y: item.y, items: [item] });
    }
  }
  return rows
    .map((r) =>
      r.items
        .sort((a, b) => a.x - b.x)
        .map((i) => i.str)
        .join(" ")
        .replace(/\s{2,}/g, " ")
        .trim()
    )
    .filter(Boolean);
}
