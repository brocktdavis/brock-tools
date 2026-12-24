export default defineBackground(() => {
  console.log('Hello background!', { id: browser.runtime.id });
  if (import.meta.env.DEV) {
    const modules = import.meta.glob("../{lib,utils}/**/*.ts", { eager: true });
    Object.assign(globalThis, { src: Object.assign({}, ...Object.values(modules)) });
  }
});