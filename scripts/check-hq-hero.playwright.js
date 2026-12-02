// Run with playwright-cli against the optimized production preview.
async (page) => {
  const expect = (ok, message) => { if (!ok) throw new Error(message); };
  const url = "http://127.0.0.1:4174/hq/";
  const errors = [];
  page.on("pageerror", error => errors.push(String(error)));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(url);

  const artwork = page.locator(".hero-artwork");
  const core = artwork.locator(".hero-artwork-core img");
  const tracks = artwork.locator("canvas");
  const toggle = artwork.getByRole("button");
  const snapshot = () => tracks.evaluateAll(layers => layers.map(canvas => canvas.toDataURL()).join());
  const waitForMovingFrame = (previous) => page.waitForFunction(before =>
    [...document.querySelectorAll(".hero-artwork-orbits")].map(canvas => canvas.toDataURL()).join() !== before,
    previous, { polling: 50 });
  const twoFrames = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await core.evaluate(image => image.decode());
  await page.evaluate(() => document.fonts.ready);

  const viewports = [[319, 667], [390, 844], [640, 900], [641, 900], [768, 1024], [844, 390], [937, 840], [1440, 900]];
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    const layout = await page.locator(".hero-inner").evaluate(hero => {
      const scene = hero.querySelector(".hero-artwork").getBoundingClientRect();
      const title = hero.querySelector("h1").getBoundingClientRect();
      const lede = hero.querySelector(".hero-lede").getBoundingClientRect();
      const control = hero.querySelector(".hero-artwork-toggle").getBoundingClientRect();
      const viewport = document.documentElement.clientWidth;
      return {
        sceneFits: scene.left >= 0 && scene.right <= viewport + 1 && Math.abs(scene.height - scene.width) < 1,
        stacked: title.bottom <= scene.top && scene.bottom <= lede.top,
        beside: Math.max(title.right, lede.right) <= scene.left,
        overflow: document.documentElement.scrollWidth - viewport,
        clippedText: [...hero.querySelectorAll("h1, p, .action, .eyebrow span")]
          .filter(el => el.scrollWidth > el.clientWidth + 1)
          .map(el => [el.textContent, el.scrollWidth, el.clientWidth]),
        touchTarget: control.width >= 44 && control.height >= 44 && control.left >= scene.left && control.right <= scene.right + 1,
      };
    });
    expect(layout.sceneFits && layout.overflow <= 0 && !layout.clippedText.length && layout.touchTarget &&
      (width <= 640 ? layout.stacked : layout.beside), `Hero layout at ${width}x${height}: ${JSON.stringify(layout)}`);
    await page.waitForFunction(() => {
      const artwork = document.querySelector(".hero-artwork");
      const resolution = Math.min(1000, Math.round(artwork.clientWidth * Math.min(devicePixelRatio, 2)));
      return [...artwork.querySelectorAll("canvas")].every(canvas => canvas.width === resolution && canvas.height === resolution);
    });
    await page.screenshot({ path: `output/playwright/hq-hero-${width}x${height}.png` });
  }

  await page.locator(".hero-artwork[data-motion-running]").waitFor();
  expect(await tracks.count() === 2, "Expected rear and foreground orbit layers");
  await waitForMovingFrame(await snapshot());

  await toggle.press("Space");
  await page.locator(".hero-artwork[data-motion-running]").waitFor({ state: "detached" });
  const pausedPose = await snapshot();
  await twoFrames();
  expect(await snapshot() === pausedPose, "Pause did not hold the current orbit");
  expect(await toggle.getAttribute("aria-label") === "Play hero animation", "Pause button label did not update");
  await toggle.press("Enter");
  await waitForMovingFrame(pausedPose);

  // A direct registry link must land correctly without starting offscreen motion.
  await page.goto("about:blank");
  await page.goto(url + "#ecosystem");
  await page.waitForFunction(() => {
    const top = document.getElementById("ecosystem").getBoundingClientRect().top;
    return Math.abs(top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)) <= 1;
  });
  await page.locator(".hero-artwork[data-in-view]").waitFor({ state: "detached" });
  const offscreenPose = await snapshot();
  await twoFrames();
  expect(await snapshot() === offscreenPose, "The offscreen hero kept animating");
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.locator(".hero-artwork[data-motion-running]").waitFor();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".hero-artwork[data-motion-running]").waitFor({ state: "detached" });
  const stillPose = await snapshot();
  await twoFrames();
  expect(await snapshot() === stillPose, "Reduced-motion orbit kept animating");
  expect(await artwork.evaluate(el => el.getAnimations({ subtree: true }).length === 0), "Reduced-motion hero still animates");
  expect(await core.isVisible() && !await toggle.isVisible(), "Reduced-motion view must show a complete still illustration");
  await page.screenshot({ path: "output/playwright/hq-hero-reduced-motion.png" });
  await page.emulateMedia({ reducedMotion: "no-preference" });

  const touch = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  try {
    const phone = await touch.newPage();
    await phone.goto(url);
    const control = phone.locator(".hero-artwork-toggle");
    await control.tap();
    expect(await control.getAttribute("aria-label") === "Play hero animation", "Pause did not respond to touch");
    await control.tap();
    expect(await control.getAttribute("aria-label") === "Pause hero animation", "Play did not respond to touch");
    const shortcuts = phone.getByRole("navigation", { name: "Featured project shortcuts" }).getByRole("link");
    expect(await shortcuts.count() === 3, "Expected three project shortcuts");
    for (const shortcut of await shortcuts.all()) {
      const target = await shortcut.getAttribute("href");
      await phone.getByRole("searchbox").fill("no such product");
      await shortcut.tap();
      await phone.waitForURL(url + target);
      expect(await phone.locator(target).isVisible(), "Project shortcut did not reveal its filtered card");
      expect(await phone.locator(target).evaluate(card => card === document.activeElement), "Project shortcut did not move focus");
    }
    await phone.getByRole("link", { name: "Explore projects" }).tap();
    await phone.waitForURL(url + "#ecosystem");
  } finally {
    await touch.close();
  }
  expect(errors.length === 0, `Page errors: ${errors.join(", ")}`);
  return { viewports, keyControls: "passed", touchControls: "passed", offscreenPause: "passed", reducedMotion: "passed" };
}
