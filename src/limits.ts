import { parse, defaultTreeAdapter } from 'parse5';

// 読み込むページの上限。深い入れ子や巨大なページは解析に時間がかかり、処理を占有されるため。
export const MAX_HTML_BYTES = 10 * 1024 * 1024;
export const MAX_HTML_DEPTH = 512; // Chromium の HTML パーサーの入れ子の上限と同じ

/** 入れ子が上限を超えた時点で解析を打ち切って例外にする */
export const assertHtmlDepth = (html: string): void => {
  let depth = 0;
  parse(html, {
    treeAdapter: {
      ...defaultTreeAdapter,
      onItemPush() {
        depth += 1;
        if (depth > MAX_HTML_DEPTH) {
          throw new Error(`HTML の入れ子が深すぎます (上限 ${MAX_HTML_DEPTH})`);
        }
      },
      onItemPop() {
        depth -= 1;
      },
    },
  });
};
