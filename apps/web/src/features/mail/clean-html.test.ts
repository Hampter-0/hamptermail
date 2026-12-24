import { describe, expect, it } from "vitest";
import { cleanHtml } from "./clean-html.js";

function clean(html: string, showRemoteImages = false) {
  return cleanHtml(html, showRemoteImages).document;
}

describe("cleanHtml", () => {
  it("removes everything that could run or ask for a password", () => {
    const document = clean(`
      <p onclick="alert(1)">Hi</p><script>alert(1)</script><iframe src="https://evil.example"></iframe>
      <form action="https://evil.example"><input name="password"><button>Go</button></form>
      <meta http-equiv="refresh" content="0;url=https://evil.example"><base href="https://evil.example">
      <a href="javascript:alert(1)">click</a><svg onload="alert(1)"></svg>`);

    expect(document).toContain("Hi");
    expect(document).not.toMatch(/alert|evil|<(script|iframe|form|input|button|base)/);
  });

  it("puts a policy first that blocks images from other servers", () => {
    const html = '<style>p{color:red}</style><img src="https://shop.example/track.png">';

    expect(clean(html)).toMatch(/<head><meta http-equiv="Content-Security-Policy"/);
    expect(clean(html)).not.toMatch(/img-src[^;]* https:( |;)/);
    expect(clean(html, true)).toMatch(/img-src[^;]* https: http:;/);
    expect(clean(html)).toContain("p{color:red}");
  });

  it("notices remote images, also in styles, but not ordinary links", () => {
    const remote = (html: string) => cleanHtml(html, false).hasRemoteImages;

    expect(remote('<img src="https://shop.example/a.png">')).toBe(true);
    expect(remote('<table background="//shop.example/a.png"></table>')).toBe(true);
    expect(remote('<div style="background:url(https://shop.example/a.png)">x</div>')).toBe(true);
    expect(remote("<style>p{background:url('http://shop.example/a.png')}</style>")).toBe(true);
    expect(
      remote('<a href="https://shop.example">shop</a><img src="data:image/png;base64,AA">'),
    ).toBe(false);
  });

  it("opens links in a new tab without telling where they came from", () => {
    const document = clean('<a href="https://shop.example">a</a><a href="/settings">b</a>');

    expect(document).toContain(
      'href="https://shop.example" target="_blank" rel="noopener noreferrer"',
    );
    expect(document).not.toContain("/settings");
  });

  it("doesn't tell image servers where your webmail is", () => {
    const { document } = cleanHtml(
      '<img src="https://example.org/a.png" referrerpolicy="unsafe-url">',
      true,
    );
    expect(document).toContain('<meta name="referrer" content="no-referrer">');
    expect(document).not.toContain("unsafe-url");
  });
});
