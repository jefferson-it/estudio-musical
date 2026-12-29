export type RenderedPdfPage = { uri: string; width: number; height: number };
export type StudioPdfReader = {
  pageCount(uri: string): Promise<number>;
  renderPage(uri: string, page: number, width: number): Promise<RenderedPdfPage>;
};
