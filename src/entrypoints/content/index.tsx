import { createRoot } from "react-dom/client";

import './style.css';
import { Content } from "./Main";
import { ENTRY_TITLE_SELECTOR } from "@/lib/naver";

export default defineContentScript({
  matches: ['https://korean.dict.naver.com/*'],
  cssInjectionMode: "ui",
  async main(ctx) {

    const ui = await createShadowRootUi(ctx, {
      name: "download-audio-button",
      position: "inline",
      anchor: ENTRY_TITLE_SELECTOR,
      append: "last", // render at the end of the title line
      isolateEvents: true, // keep typing in the dialog from triggering the site's shortcuts
      onMount(container) {
        container.classList.add('export-container');

        const root = createRoot(container);
        root.render(<Content />);
        return root;
      },
      onRemove(root) {
        root?.unmount();
      },
    });

    ui.autoMount();
  },
});
