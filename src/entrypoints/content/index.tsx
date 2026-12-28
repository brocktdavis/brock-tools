import { createRoot } from "react-dom/client";

import './style.css';
import { Content } from "./Main";
import { WORD_SPAN_SELECTOR } from "@/lib/naver";

export default defineContentScript({
  matches: ['https://korean.dict.naver.com/*'],
  cssInjectionMode: "ui",
  async main(ctx) {

    const ui = await createShadowRootUi(ctx, {
      name: "download-audio-button",
      position: "inline",
      anchor: WORD_SPAN_SELECTOR,
      append: "after", // render as the next sibling of the site's button
      isolateEvents: true, // keep typing in the dialog from triggering the site's shortcuts
      onMount(container, _shadow, shadowHost) {
        const parent = shadowHost.parentElement;
        if (parent) {
          parent.style.setProperty('display', 'inline-flex', 'important');
          parent.style.setProperty('align-items', 'center', 'important');
          parent.style.setProperty('gap', '0.75rem');
        }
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
