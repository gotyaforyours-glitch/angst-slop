import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "./site-footer";

describe("SiteFooter", () => {
  it("omits the social section when there are no visible accounts", () => {
    const html = renderToStaticMarkup(
      createElement(SiteFooter, { socialAccounts: [] }),
    );

    expect(html).not.toContain("Connect");
    expect(html).not.toContain("footer-social");
  });

  it("renders CMS-provided social accounts in the public footer", () => {
    const html = renderToStaticMarkup(
      createElement(SiteFooter, {
        socialAccounts: [
          {
            platform: "bluesky",
            label: "Bluesky",
            url: "https://bsky.app/profile/sorecandy.example",
            handle: "@sorecandy.example",
          },
        ],
      }),
    );

    expect(html).toContain("Connect");
    expect(html).toContain("Bluesky");
    expect(html).toContain("@sorecandy.example");
    expect(html).toContain("https://bsky.app/profile/sorecandy.example");
  });
});
