declare module "h5p-standalone" {
  export const H5P: new (
    element: HTMLElement,
    options: {
      id: string;
      h5pJsonPath: string;
      contentJsonPath: string;
      librariesPath?: string;
      frameJs: string;
      frameCss: string;
      customCss: string[];
      assetsRequestFetchOptions: RequestInit;
    }
  ) => Promise<string>;
}
