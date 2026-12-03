/** 개발 서버와 배포 빌드에서 같은 버전의 PDF 작업자를 불러옵니다. */
export async function loadPdfJs() {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = `/pdfjs/pdf.worker.min.mjs?v=${pdf.version}`;
  return pdf;
}
